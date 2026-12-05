const MODEL = 'gemini-flash-latest';

export async function GET() {
  return Response.json({ ok: true, key: !!process.env.GEMINI_API_KEY, model: MODEL });
}

async function callGemini(message) {
  const url = 'https://generativelanguage.googleapis.com/v1beta/models/' + MODEL + ':generateContent';
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': process.env.GEMINI_API_KEY
    },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: message }] }]
    })
  });
  const raw = await res.text();
  let data = null;
  try { data = JSON.parse(raw); } catch (e) {}
  return { status: res.status, ok: res.ok, data, raw };
}

export async function POST(request) {
  try {
    if (!process.env.GEMINI_API_KEY) {
      return Response.json({ error: 'کلید هوش مصنوعی روی سرور پیدا نشد' }, { status: 500 });
    }

    const body = await request.json();
    const message = (body.message || '').trim();
    if (!message) {
      return Response.json({ error: 'پیام خالیه' }, { status: 400 });
    }

    let r = await callGemini(message);

    if (r.status === 429 || r.status === 503) {
      await new Promise(res => setTimeout(res, 2500));
      r = await callGemini(message);
    }

    if (!r.ok) {
      if (r.status === 429) {
        return Response.json({ error: 'تعداد درخواست‌ها زیاد شد. چند ثانیه صبر کن و دوباره بفرست.' }, { status: 429 });
      }
      const msg = r.data?.error?.message || r.raw?.slice(0, 200) || 'بدون توضیح';
      return Response.json({ error: 'کد ' + r.status + ' | ' + msg }, { status: 500 });
    }

    const cand = r.data?.candidates?.[0];
    const parts = cand?.content?.parts;
    const text = Array.isArray(parts) ? parts.map(p => p.text || '').join('').trim() : '';

    if (text) {
      return Response.json({ reply: text });
    }

    const reason = cand?.finishReason || r.data?.promptFeedback?.blockReason || 'نامعلوم';
    return Response.json({ error: 'جواب خالی برگشت | دلیل: ' + reason }, { status: 500 });

  } catch (e) {
    return Response.json({ error: 'خطای سرور | ' + (e?.message || 'نامعلوم') }, { status: 500 });
  }
}
