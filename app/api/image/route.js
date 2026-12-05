export const dynamic = 'force-dynamic';

import { createClient } from '@supabase/supabase-js';

const IMAGE_COST = 3;
const PROMPT_MODEL = 'gemini-3.5-flash-lite';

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
    'Rewrite the user description (it may be Persian) into ONE detailed English prompt of 40 to 70 words.\n' +
    'Rules:\n' +
    '1. Keep every subject and object the user mentioned. Do not add new main subjects.\n' +
    '2. Make the main subject large in the frame (medium shot or close-up), unless the user clearly asks for a wide or far view.\n' +
    '3. If there is a person, describe the face clearly: sharp detailed face, clear eyes, natural skin texture, visible expression.\n' +
    '4. Add lighting, background, camera and style details that fit the description.\n' +
    '5. Return ONLY the prompt text. No quotes, no explanations.\n\n' +
    'User description: ' + text;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);

  try {
    const url =
      'https://generativelanguage.googleapis.com/v1beta/models/' +
      PROMPT_MODEL +
      ':generateContent';

    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': process.env.GEMINI_API_KEY
      },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: instruction }] }]
      }),
      signal: controller.signal
    });

    if (!res.ok) return text;

    const data = await res.json();
    const parts = data?.candidates?.[0]?.content?.parts;
    const out = Array.isArray(parts)
      ? parts.map(p => p.text || '').join('').trim()
      : '';

    if (!out) return text;

    return out.replace(/^["'`]+|["'`]+$/g, '').slice(0, 700);
  } catch (e) {
    return text;
  } finally {
    clearTimeout(timer);
  }
}

export async function GET() {
  return Response.json({
    ok: true,
    type: 'image',
    cost: IMAGE_COST,
    promptAI: !!process.env.GEMINI_API_KEY,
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

    const finalPrompt =
      betterPrompt +
      ', masterpiece, ultra detailed, sharp focus, high resolution, professional photography, 8k';

    const encoded = encodeURIComponent(finalPrompt);
    const seed = Math.floor(Math.random() * 1000000000);

    const imageUrl =
      'https://image.pollinations.ai/prompt/' +
      encoded +
      '?width=1024&height=1024&seed=' +
      seed +
      '&nologo=true&model=flux';

    return Response.json({
      imageUrl,
      usedPrompt: betterPrompt,
      credits: result.remaining_credits,
      plan: result.current_plan,
      cost: IMAGE_COST
    });

  } catch (e) {
    return Response.json({
      error: 'خطای سرور | ' + (e?.message || 'نامعلوم')
    }, { status: 500 });
  }
}
