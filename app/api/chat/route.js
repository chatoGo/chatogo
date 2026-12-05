export const dynamic = 'force-dynamic';

const DEFAULT_MODEL = 'gemini-3.8-flash';
const BACKUP_MODEL = 'gemini-3.5-flash-lite';
const TIME_LIMIT = 9000;

const MODELS = {
  'gemini-3.8-flash': 'ChatoGo Flash',
  'gemini-3.5-flash-lite': 'ChatoGo Lite',
  'gemini-2.5-pro': 'ChatoGo Pro',
  'gemma-4-31b-it': 'Gemma 4'
};

export async function GET() {
  return Response.json({
    ok: true,
    key: !!process.env.GEMINI_API_KEY,
    default: DEFAULT_MODEL,
    backup: BACKUP_MODEL,
    models: Object.keys(MODELS)
  });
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

async function callGemini(model, contents, ms) {
  const sys = buildSystemText();
  let body;

  if (model.startsWith('gemma')) {
    body = {
      contents: [
        { role: 'user', parts: [{ text: sys }] },
        { role: 'model', parts: [{ text: 'باشه، متوجه شدم.' }] },
        ...contents
      ]
    };
  } else {
    body = {
      systemInstruction: { parts: [{ text: sys }] },
      contents: contents
    };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);

  try {
    const url = 'https://generativelanguage.googleapis.com/v1beta/models/' + model + ':generateContent';
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': process.env.GEMINI_API_KEY
      },
      body: JSON.stringify(body),
      signal: controller.signal
    });
    const raw = await res.text();
    let data = null;
    try { data = JSON.parse(raw); } catch (e) {}
    return { status: res.status, ok: res.ok, data, raw, timeout: false };
  } catch (e) {
    const isTimeout = e?.name === 'AbortError';
    return { status: isTimeout ? 408 : 0, ok: false, data: null, raw: e?.message || '', timeout: isTimeout };
  } finally {
    clearTimeout(timer);
  }
}

function getText(r) {
  const parts = r.data?.candidates?.[0]?.content?.parts;
  return Array.isArray(parts) ? parts.map(p => p.text || '').join('').trim() : '';
}

export async function POST(request) {
  const start = Date.now();
  try {
    if (!process.env.GEMINI_API_KEY) {
      return Response.json({ error: 'کلید هوش مصنوعی روی سرور پیدا نشد' }, { status: 500 });
    }

    const body = await request.json();
    const message = (body.message || '').trim();
    if (!message) {
      return Response.json({ error: 'پیام خالیه' }, { status: 400 });
    }

    const model = MODELS[body.model] ? body.model : DEFAULT_MODEL;

    const history = Array.isArray(body.history) ? body.history.slice(-12) : [];
    const contents = [];
    for (const h of history) {
      const role = h.role === 'ai' ? 'model' : 'user';
      const text = (h.text || '').trim();
      if (text) contents.push({ role: role, parts: [{ text: text }] });
    }
    contents.push({ role: 'user', parts: [{ text: message }] });

    let used = model;
    const firstTime = model === BACKUP_MODEL ? 8500 : 6000;
    let r = await callGemini(model, contents, firstTime);

    if ((!r.ok || !getText(r)) && model !== BACKUP_MODEL) {
      const left = TIME_LIMIT - (Date.now() - start);
      if (left > 1500) {
        used = BACKUP_MODEL;
        r = await callGemini(BACKUP_MODEL, contents, left);
      }
    }

    const text = getText(r);
    if (r.ok && text) {
      return Response.json({ reply: text, model: used, fallback: used !== model });
    }

    if (r.timeout) {
      return Response.json({ error: 'هوش مصنوعی دیر جواب داد. دوباره بفرست یا از منو ChatoGo Lite رو انتخاب کن.' }, { status: 504 });
    }
    if (r.status === 503) {
      return Response.json({ error: 'سرور هوش مصنوعی الان شلوغه. چند ثانیه دیگه دوباره بفرست.' }, { status: 503 });
    }
    if (r.status === 429) {
      return Response.json({ error: 'تعداد درخواست‌ها زیاد شد. یه دقیقه صبر کن و دوباره بفرست.' }, { status: 429 });
    }
    if (r.ok) {
      const cand = r.data?.candidates?.[0];
      const reason = cand?.finishReason || r.data?.promptFeedback?.blockReason || 'نامعلوم';
      return Response.json({ error: 'جواب خالی برگشت | دلیل: ' + reason }, { status: 500 });
    }

    const msg = r.data?.error?.message || (r.raw ? r.raw.slice(0, 200) : 'بدون توضیح');
    return Response.json({ error: 'کد ' + r.status + ' | ' + msg }, { status: 500 });

  } catch (e) {
    return Response.json({ error: 'خطای سرور | ' + (e?.message || 'نامعلوم') }, { status: 500 });
  }
}
