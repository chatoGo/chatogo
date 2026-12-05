export const dynamic = 'force-dynamic';

import { createClient } from '@supabase/supabase-js';

const DEFAULT_MODEL = 'gemini-3.8-flash';
const BACKUP_MODEL = 'gemini-3.5-flash-lite';
const TIME_LIMIT = 9000;

const MODELS = {
  'gemini-3.8-flash': { name: 'ChatoGo Flash', cost: 1 },
  'gemini-3.5-flash-lite': { name: 'ChatoGo Lite', cost: 1 },
  'gemma-4-31b-it': { name: 'Gemma 4', cost: 2 },
  'gemini-2.5-pro': { name: 'ChatoGo Pro', cost: 3 }
};

function admin() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY,
    { auth: { persistSession: false } }
  );
}

async function getUser(token) {
  const db = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    { auth: { persistSession: false } }
  );
  const { data, error } = await db.auth.getUser(token);
  if (error || !data?.user) return null;
  return data.user;
}

export async function GET() {
  return Response.json({
    ok: true,
    key: !!process.env.GEMINI_API_KEY,
    supabase: !!process.env.SUPABASE_SERVICE_ROLE_KEY,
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
    if (!process.env.GEMINI_API_KEY || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
      return Response.json({ error: 'سرور درست تنظیم نشده' }, { status: 500 });
    }

    const authHeader = request.headers.get('authorization') || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : '';
    if (!token) {
      return Response.json({ error: 'برای چت اول وارد شو', needLogin: true }, { status: 401 });
    }

    const user = await getUser(token);
    if (!user) {
      return Response.json({ error: 'نشست منقضی شده. دوباره وارد شو.', needLogin: true }, { status: 401 });
    }

    const body = await request.json();
    const message = (body.message || '').trim();
    if (!message) {
      return Response.json({ error: 'پیام خالیه' }, { status: 400 });
    }

    const model = MODELS[body.model] ? body.model : DEFAULT_MODEL;
    const cost = MODELS[model].cost;

    const db = admin();
    const { data: rows, error: rpcError } = await db.rpc('consume_credits', {
      p_user_id: user.id,
      p_cost: cost
    });

    if (rpcError) {
      return Response.json({ error: 'خطا در بررسی کردیت' }, { status: 500 });
    }

    const result = Array.isArray(rows) ? rows[0] : rows;

    if (!result || !result.success) {
      return Response.json({
        error: result?.error_message || 'کردیت کافی نداری',
        credits: result?.remaining_credits ?? 0,
        plan: result?.current_plan || 'free',
        outOfCredits: true
      }, { status: 402 });
    }

    const creditsAfter = result.remaining_credits;
    const plan = result.current_plan;

    const history = Array.isArray(body.history) ? body.history.slice(-12) : [];
    const contents = [];
    for (const h of history) {
      const role = h.role === 'ai' ? 'model' : 'user';
      const t = (h.text || '').trim();
      if (t) contents.push({ role, parts: [{ text: t }] });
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
      return Response.json({ reply: text, credits: creditsAfter, plan, model: used, fallback: used !== model });
    }

    await db.from('profiles').update({ credits: creditsAfter + cost }).eq('id', user.id);

    if (r.timeout) {
      return Response.json({ error: 'هوش مصنوعی دیر جواب داد. کردیتت برنگشت، دوباره بفرست.', credits: creditsAfter + cost, plan, refunded: true }, { status: 504 });
    }
    if (r.status === 503) {
      return Response.json({ error: 'سرور هوش مصنوعی شلوغه. کردیتت برگشت، چند لحظه دیگه بفرست.', credits: creditsAfter + cost, plan, refunded: true }, { status: 503 });
    }
    if (r.status === 429) {
      return Response.json({ error: 'درخواست‌ها زیاد شد. کردیتت برگشت، یه دقیقه صبر کن.', credits: creditsAfter + cost, plan, refunded: true }, { status: 429 });
    }

    const msg = r.data?.error?.message || (r.raw ? r.raw.slice(0, 160) : 'نامعلوم');
    return Response.json({ error: 'خطای هوش مصنوعی. کردیتت برگشت. ' + msg, credits: creditsAfter + cost, plan, refunded: true }, { status: 500 });

  } catch (e) {
    return Response.json({ error: 'خطای سرور | ' + (e?.message || 'نامعلوم') }, { status: 500 });
  }
}
