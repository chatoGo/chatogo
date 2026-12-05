const MODEL = 'gemini-flash-latest';

export async function GET() {
  return Response.json({ ok: true, key: !!process.env.GEMINI_API_KEY, model: MODEL });
}

function buildSystemText() {
  const now = new Date();
  const fa = new Intl.DateTimeFormat('fa-IR', {
    timeZone: 'Asia/Tehran', dateStyle: 'full', timeStyle: 'short'
  }).format(now);
  const en = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Tehran', dateStyle: 'full', timeStyle: 'short'
  }).format(now);

  return 'تو «ChatoGo» هستی، یک دستیار هوش مصنوعی فارسی‌زبان، دوستانه و کاربردی.\n' +
    'همیشه فارسی روان جواب بده مگر کاربر زبان دیگری بخواهد.\n' +
    'تاریخ و ساعت دقیق همین لحظه به وقت تهران: ' + fa + '\n' +
    'معادل میلادی: ' + en + '\n' +
    'هر وقت درباره تاریخ، سال، ماه یا روز امروز پرسیدند، دقیقاً از همین تاریخ استفاده کن و هرگز تاریخ دیگری نگو.';
}

async function callGemini(contents) {
  const url = 'https://generativelanguage.googleapis.com/v1beta/models/' + MODEL + ':generateContent';
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': process.env.GEMINI_API_KEY
    },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: buildSystemText() }] },
      contents: contents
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

    const history = Array.isArray(body.history) ? body.history.slice(-12) : [];
    const contents = [];
    for (const h of history) {
      const role = h.role === 'ai' ? 'model' : 'user';
      const text = (h.text || '').trim();
      if (text) contents.push({ role: role, parts: [{ text: text }] });
    }
    contents.push({ role: 'user', parts: [{ text: message }] });

    let r = await callGemini(contents);

    if (r.status === 429 || r.status === 503) {
      await new Promise(res => setTimeout(res, 2500));
      r = await callGemini(contents);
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
