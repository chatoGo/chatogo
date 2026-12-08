export const dynamic = 'force-dynamic';

import { createClient } from '@supabase/supabase-js';

const DEFAULT_MODEL = 'gemini-3.8-flash';
const BACKUP_MODEL = 'gemini-3.5-flash-lite';
const TIME_LIMIT = 9000;

const FREE_CHARS = 8000;
const STEP_CHARS = 8000;
const MAX_CHARS = 30000;
const HISTORY_ITEM_CHARS = 6000;

const MODELS = {
  'gemini-3.8-flash': { name: 'ChatoGo Flash', cost: 1 },
  'gemini-3.5-flash-lite': { name: 'ChatoGo Lite', cost: 1 },
  'gemma-4-31b-it': { name: 'Gemma 4', cost: 2 },
  'gemini-2.5-pro': { name: 'ChatoGo Pro', cost: 3 }
};

function extraCost(length) {
  if (length <= FREE_CHARS) return 0;
  return Math.ceil((length - FREE_CHARS) / STEP_CHARS);
}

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
    models: Object.keys(MODELS),
    freeChars: FREE_CHARS,
    stepChars: STEP_CHARS,
    maxChars: MAX_CHARS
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

function buildBody(model, contents) {
  const sys = buildSystemText();

  if (model.startsWith('gemma')) {
    return {
      contents: [
        { role: 'user', parts: [{ text: sys }] },
        { role: 'model', parts: [{ text: 'باشه، متوجه شدم.' }] },
        ...contents
      ]
    };
  }

  return {
    systemInstruction: { parts: [{ text: sys }] },
    contents
  };
}

async function callGemini(model, contents, ms) {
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
      body: JSON.stringify(buildBody(model, contents)),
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

async function openGeminiStream(model, contents, ms) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);

  try {
    const url = 'https://generativelanguage.googleapis.com/v1beta/models/' + model + ':streamGenerateContent?alt=sse';
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': process.env.GEMINI_API_KEY
      },
      body: JSON.stringify(buildBody(model, contents)),
      signal: controller.signal
    });

    clearTimeout(timer);

    if (!res.ok || !res.body) {
      const raw = await res.text().catch(() => '');
      let data = null;
      try { data = JSON.parse(raw); } catch (e) {}
      return { ok: false, status: res.status, data, raw, timeout: false };
    }

    return { ok: true, res, controller };
  } catch (e) {
    clearTimeout(timer);
    const isTimeout = e?.name === 'AbortError';
    return { ok: false, status: isTimeout ? 408 : 0, data: null, raw: e?.message || '', timeout: isTimeout };
  }
}

async function* readGeminiStream(res, controller) {
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buf = '';
  let idle;

  const arm = () => {
    clearTimeout(idle);
    idle = setTimeout(() => controller.abort(), 25000);
  };

  arm();

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      arm();

      buf += decoder.decode(value, { stream: true });

      let idx;
      while ((idx = buf.indexOf('\n')) >= 0) {
        const line = buf.slice(0, idx).trim();
        buf = buf.slice(idx + 1);

        if (!line.startsWith('data:')) continue;

        const json = line.slice(5).trim();
        if (!json || json === '[DONE]') continue;

        try {
          const obj = JSON.parse(json);
          const parts = obj?.candidates?.[0]?.content?.parts;
          if (Array.isArray(parts)) {
            const t = parts.map(p => (p.thought ? '' : (p.text || ''))).join('');
            if (t) yield t;
          }
        } catch (e) {}
      }
    }
  } finally {
    clearTimeout(idle);
  }
}

function getText(r) {
  const parts = r.data?.candidates?.[0]?.content?.parts;
  return Array.isArray(parts) ? parts.map(p => p.text || '').join('').trim() : '';
}

function failMessage(r) {
  if (r?.timeout) return 'هوش مصنوعی دیر جواب داد. کردیتت برگشت، دوباره بفرست.';
  if (r?.status === 503) return 'سرور هوش مصنوعی شلوغه. کردیتت برگشت، چند لحظه دیگه بفرست.';
  if (r?.status === 429) return 'درخواست‌ها زیاد شد. کردیتت برگشت، یه دقیقه صبر کن.';
  const msg = r?.data?.error?.message || (r?.raw ? String(r.raw).slice(0, 160) : 'نامعلوم');
  return 'خطای هوش مصنوعی. کردیتت برگشت. ' + msg;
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

    if (message.length > MAX_CHARS) {
      return Response.json({
        error: 'پیامت ' + message.length + ' کاراکتره. حداکثر ' + MAX_CHARS + ' کاراکتر می‌تونی بفرستی. متن را در چند پیام جدا بفرست. کردیتی کم نشد.',
        tooLong: true
      }, { status: 400 });
    }

    const wantStream = body.stream === true;
    const model = MODELS[body.model] ? body.model : DEFAULT_MODEL;
    const extra = extraCost(message.length);
    const cost = MODELS[model].cost + extra;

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
      const why = extra > 0
        ? 'این پیام بلند ' + cost + ' کردیت لازم دارد و کردیتت کافی نیست. متن را کوتاه‌تر کن.'
        : (result?.error_message || 'کردیت کافی نداری');

      return Response.json({
        error: why,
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
      const t = String(h.text || '').trim().slice(0, HISTORY_ITEM_CHARS);
      if (t) contents.push({ role, parts: [{ text: t }] });
    }
    contents.push({ role: 'user', parts: [{ text: message }] });

    async function refund() {
      try {
        await db.from('profiles').update({ credits: creditsAfter + cost }).eq('id', user.id);
      } catch (e) {}
    }

    if (wantStream) {
      const encoder = new TextEncoder();

      const stream = new ReadableStream({
        async start(ctrl) {
          const send = obj => ctrl.enqueue(encoder.encode(JSON.stringify(obj) + '\n'));

          try {
            send({ type: 'meta', credits: creditsAfter, plan, cost, extra });

            const order = model === BACKUP_MODEL ? [model] : [model, BACKUP_MODEL];
            let full = '';
            let used = model;
            let lastErr = null;

            for (const m of order) {
              if (full) break;
              used = m;

              const opened = await openGeminiStream(m, contents, 15000);
              if (!opened.ok) {
                lastErr = opened;
                continue;
              }

              try {
                for await (const piece of readGeminiStream(opened.res, opened.controller)) {
                  full += piece;
                  send({ type: 'chunk', text: piece });
                }
              } catch (e) {
                lastErr = { timeout: e?.name === 'AbortError', status: 0, raw: e?.message || '' };
              }
            }

            if (full.trim()) {
              send({ type: 'done', model: used, fallback: used !== model, cost, extra });
            } else {
              await refund();
              send({ type: 'error', error: failMessage(lastErr), credits: creditsAfter + cost, plan, refunded: true });
            }
          } catch (e) {
            await refund();
            send({ type: 'error', error: 'خطای سرور. کردیتت برگشت.', credits: creditsAfter + cost, plan, refunded: true });
          }

          ctrl.close();
        }
      });

      return new Response(stream, {
        headers: {
          'Content-Type': 'application/x-ndjson; charset=utf-8',
          'Cache-Control': 'no-cache, no-transform',
          'X-Accel-Buffering': 'no'
        }
      });
    }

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
      return Response.json({ reply: text, credits: creditsAfter, plan, model: used, fallback: used !== model, cost, extra });
    }

    await refund();

    const status = r.timeout ? 504 : (r.status === 503 || r.status === 429 ? r.status : 500);
    return Response.json({ error: failMessage(r), credits: creditsAfter + cost, plan, refunded: true }, { status });

  } catch (e) {
    return Response.json({ error: 'خطای سرور | ' + (e?.message || 'نامعلوم') }, { status: 500 });
  }
}
