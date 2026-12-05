export const dynamic = 'force-dynamic';

import { createClient } from '@supabase/supabase-js';

const IMAGE_COST = 3;
const PROMPT_MODEL = 'gemini-3.5-flash-lite';
const IMAGE_MODEL = 'gemini-3.1-flash-image';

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

async function buildPrompt(text) {
  if (!process.env.GEMINI_API_KEY) return text;

  const instruction =
    'You are an expert prompt writer for a photorealistic AI image generator.\n' +
    'Rewrite the user description (it may be Persian) into ONE clear English prompt of 35 to 60 words.\n' +
    'Rules:\n' +
    '1. Keep every subject the user mentioned, and keep them clearly SEPARATE. Never merge two creatures or objects into one.\n' +
    '2. If there are two or more subjects, state their positions clearly, for example: a man standing on the left, a large eagle flying beside him on the right.\n' +
    '3. Make the main subject large in the frame unless the user asks for a wide view.\n' +
    '4. If there is a person, add: detailed realistic face, clear eyes, natural skin.\n' +
    '5. Add lighting, background and camera details that fit.\n' +
    '6. Return ONLY the prompt text. No quotes, no explanation.\n\n' +
    'User description: ' + text;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4500);

  try {
    const url = 'https://generativelanguage.googleapis.com/v1beta/models/' + PROMPT_MODEL + ':generateContent';
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': process.env.GEMINI_API_KEY
      },
      body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: instruction }] }] }),
      signal: controller.signal
    });

    if (!res.ok) return text;

    const data = await res.json();
    const parts = data?.candidates?.[0]?.content?.parts;
    const out = Array.isArray(parts) ? parts.map(p => p.text || '').join('').trim() : '';

    if (!out) return text;
    return out.replace(/^["'`]+|["'`]+$/g, '').slice(0, 700);
  } catch (e) {
    return text;
  } finally {
    clearTimeout(timer);
  }
}

async function geminiImage(prompt) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20000);

  try {
    const url = 'https://generativelanguage.googleapis.com/v1beta/models/' + IMAGE_MODEL + ':generateContent';
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': process.env.GEMINI_API_KEY
      },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: prompt }] }]
      }),
      signal: controller.signal
    });

    if (!res.ok) return null;

    const data = await res.json();
    const parts = data?.candidates?.[0]?.content?.parts || [];

    for (const p of parts) {
      const inline = p.inlineData || p.inline_data;
      if (inline?.data) {
        const type = inline.mimeType || inline.mime_type || 'image/png';
        return 'data:' + type + ';base64,' + inline.data;
      }
    }
    return null;
  } catch (e) {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function pollinationsUrl(prompt) {
  const finalPrompt = prompt + ', masterpiece, ultra detailed, sharp focus, professional photography, 8k';
  const encoded = encodeURIComponent(finalPrompt);
  const seed = Math.floor(Math.random() * 1000000000);
  return 'https://image.pollinations.ai/prompt/' + encoded + '?width=1024&height=1024&seed=' + seed + '&nologo=true&model=flux';
}

export async function GET() {
  return Response.json({
    ok: true,
    type: 'image',
    cost: IMAGE_COST,
    engine: IMAGE_MODEL,
    supabase: !!process.env.SUPABASE_SERVICE_ROLE_KEY
  });
}

export async function POST(request) {
  try {
    if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
      return Response.json({ error: 'سرور درست تنظیم نشده' }, { status: 500 });
    }

    const authHeader = request.headers.get('authorization') || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : '';

    if (!token) {
      return Response.json({ error: 'برای ساخت تصویر اول وارد شو', needLogin: true }, { status: 401 });
    }

    const user = await getUser(token);
    if (!user) {
      return Response.json({ error: 'نشست منقضی شده. دوباره وارد شو.', needLogin: true }, { status: 401 });
    }

    const body = await request.json();
    const prompt = (body.prompt || '').trim();

    if (!prompt) {
      return Response.json({ error: 'متن تصویر خالیه' }, { status: 400 });
    }
    if (prompt.length > 700) {
      return Response.json({ error: 'متن تصویر خیلی طولانیه. کوتاه‌ترش کن.' }, { status: 400 });
    }

    const db = admin();
    const { data: rows, error: rpcError } = await db.rpc('consume_credits', {
      p_user_id: user.id,
      p_cost: IMAGE_COST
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

    const betterPrompt = await buildPrompt(prompt);

    const geminiResult = await geminiImage(betterPrompt);

    if (geminiResult) {
      return Response.json({
        imageUrl: geminiResult,
        engine: 'gemini',
        usedPrompt: betterPrompt,
        credits: result.remaining_credits,
        plan: result.current_plan
      });
    }

    return Response.json({
      imageUrl: pollinationsUrl(betterPrompt),
      engine: 'pollinations',
      usedPrompt: betterPrompt,
      credits: result.remaining_credits,
      plan: result.current_plan
    });

  } catch (e) {
    return Response.json({ error: 'خطای سرور | ' + (e?.message || 'نامعلوم') }, { status: 500 });
  }
}
