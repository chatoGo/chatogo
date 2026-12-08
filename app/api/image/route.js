export const dynamic = 'force-dynamic';

import { createClient } from '@supabase/supabase-js';
import { getCloudflareContext } from '@opennextjs/cloudflare';

const IMAGE_COST = 3;
const PROMPT_MODEL = 'gemini-3.5-flash-lite';
const FLUX = '@cf/black-forest-labs/flux-1-schnell';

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

function tokenOf(request) {
  const authHeader = request.headers.get('authorization') || '';
  return authHeader.startsWith('Bearer ')
    ? authHeader.slice(7)
    : '';
}

async function buildPrompt(text) {
  if (!process.env.GEMINI_API_KEY) return text;

  const instruction =
    'You write prompts for a photorealistic AI image generator.\n' +
    'Rewrite the user description (it may be Persian) into ONE clear English prompt of 35 to 60 words.\n' +
    'Rules:\n' +
    '1. Keep every subject the user mentioned and keep them clearly SEPARATE. Never merge two creatures or objects.\n' +
    '2. If there are two or more subjects, state their positions, for example: a man on the left, a large eagle flying on the right.\n' +
    '3. Make the main subject large in the frame unless the user asks for a wide view.\n' +
    '4. If there is a person, add: detailed realistic face, clear eyes, natural skin.\n' +
    '5. Add fitting lighting, background and camera details.\n' +
    '6. Return ONLY the prompt. No quotes, no explanation.\n\n' +
    'User description: ' + text;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 6000);

  try {
    const url = 'https://generativelanguage.googleapis.com/v1beta/models/' + PROMPT_MODEL + ':generateContent';

    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': process.env.GEMINI_API_KEY
      },
      body: JSON.stringify({
        contents: [
          {
            role: 'user',
            parts: [{ text: instruction }]
          }
        ]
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

    return out.replace(/^["'`]+|["'`]+$/g, '').slice(0, 900);
  } catch (e) {
    return text;
  } finally {
    clearTimeout(timer);
  }
}

async function makeImage(prompt) {
  const { env } = await getCloudflareContext({ async: true });

  if (!env?.AI) {
    throw new Error('AI binding not found');
  }

  const out = await env.AI.run(FLUX, {
    prompt: prompt + ', ultra detailed, sharp focus, high quality photo',
    steps: 8
  });

  if (!out?.image) {
    throw new Error('no image returned');
  }

  return 'data:image/jpeg;base64,' + out.image;
}

async function refundCredits(db, userId, back) {
  try {
    await db
      .from('profiles')
      .update({ credits: back })
      .eq('id', userId);
  } catch (e) {}
}

async function refundImageSlot(db, userId) {
  try {
    await db.rpc('refund_image_slot', {
      p_user_id: userId
    });
  } catch (e) {}
}

export async function GET(request) {
  const token = tokenOf(request);

  if (token) {
    const user = await getUser(token);

    if (!user) {
      return Response.json(
        {
          error: 'نشست منقضی شده',
          needLogin: true
        },
        { status: 401 }
      );
    }

    const db = admin();

    const { data: usageRows, error: usageError } = await db.rpc('get_image_usage', {
      p_user_id: user.id
    });

    if (usageError) {
      return Response.json(
        {
          error: 'وضعیت سقف عکس خوانده نشد'
        },
        { status: 500 }
      );
    }

    const usage = Array.isArray(usageRows)
      ? usageRows[0]
      : usageRows;

    return Response.json({
      ok: true,
      type: 'image',
      engine: 'flux',
      cost: IMAGE_COST,
      imageUsage: {
        used: usage?.used_count ?? 0,
        limit: usage?.daily_limit ?? 3,
        remaining: usage?.remaining_count ?? 3,
        plan: usage?.current_plan || 'free'
      }
    });
  }

  let ai = false;

  try {
    const { env } = await getCloudflareContext({ async: true });
    ai = !!env?.AI;
  } catch (e) {}

  return Response.json({
    ok: true,
    type: 'image',
    engine: 'flux',
    ai: ai,
    cost: IMAGE_COST
  });
}

export async function POST(request) {
  try {
    if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
      return Response.json(
        { error: 'سرور درست تنظیم نشده' },
        { status: 500 }
      );
    }

    const token = tokenOf(request);

    if (!token) {
      return Response.json(
        {
          error: 'برای ساخت تصویر اول وارد شو',
          needLogin: true
        },
        { status: 401 }
      );
    }

    const user = await getUser(token);

    if (!user) {
      return Response.json(
        {
          error: 'نشست منقضی شده. دوباره وارد شو.',
          needLogin: true
        },
        { status: 401 }
      );
    }

    const body = await request.json();
    const prompt = (body.prompt || '').trim();

    if (!prompt) {
      return Response.json(
        { error: 'متن تصویر خالیه' },
        { status: 400 }
      );
    }

    if (prompt.length > 700) {
      return Response.json(
        { error: 'متن تصویر خیلی طولانیه. کوتاه‌ترش کن.' },
        { status: 400 }
      );
    }

    const db = admin();

    const { data: slotRows, error: slotError } = await db.rpc('consume_image_slot', {
      p_user_id: user.id
    });

    if (slotError) {
      return Response.json(
        {
          error: 'خطا در بررسی سقف عکس'
        },
        { status: 500 }
      );
    }

    const slot = Array.isArray(slotRows)
      ? slotRows[0]
      : slotRows;

    if (!slot || !slot.success) {
      return Response.json(
        {
          error: slot?.error_message || 'سقف ساخت تصویر امروزت پر شده',
          outOfImages: true,
          imageUsed: slot?.used_count ?? 0,
          imageLimit: slot?.daily_limit ?? 3,
          imageRemaining: 0,
          plan: slot?.current_plan || 'free'
        },
        { status: 429 }
      );
    }

    const { data: rows, error: rpcError } = await db.rpc('consume_credits', {
      p_user_id: user.id,
      p_cost: IMAGE_COST
    });

    if (rpcError) {
      await refundImageSlot(db, user.id);

      return Response.json(
        {
          error: 'خطا در بررسی کردیت'
        },
        { status: 500 }
      );
    }

    const result = Array.isArray(rows) ? rows[0] : rows;

    if (!result || !result.success) {
      await refundImageSlot(db, user.id);

      return Response.json(
        {
          error: result?.error_message || 'کردیت کافی نداری',
          credits: result?.remaining_credits ?? 0,
          plan: result?.current_plan || 'free',
          outOfCredits: true,
          imageUsed: Math.max((slot.used_count || 1) - 1, 0),
          imageLimit: slot.daily_limit || 3,
          imageRemaining: Math.max((slot.daily_limit || 3) - Math.max((slot.used_count || 1) - 1, 0), 0)
        },
        { status: 402 }
      );
    }

    const betterPrompt = await buildPrompt(prompt);

    try {
      const imageUrl = await makeImage(betterPrompt);

      return Response.json({
        imageUrl: imageUrl,
        engine: 'flux',
        usedPrompt: betterPrompt,
        credits: result.remaining_credits,
        plan: result.current_plan,
        imageUsed: slot.used_count,
        imageLimit: slot.daily_limit,
        imageRemaining: Math.max((slot.daily_limit || 0) - (slot.used_count || 0), 0)
      });
    } catch (e) {
      const back = result.remaining_credits + IMAGE_COST;

      await refundCredits(db, user.id, back);
      await refundImageSlot(db, user.id);

      return Response.json(
        {
          error: 'تصویر ساخته نشد و کردیتت برگشت. | ' + (e?.message || 'نامعلوم').slice(0, 120),
          credits: back,
          plan: result.current_plan,
          refunded: true,
          imageUsed: Math.max((slot.used_count || 1) - 1, 0),
          imageLimit: slot.daily_limit || 3,
          imageRemaining: Math.max((slot.daily_limit || 3) - Math.max((slot.used_count || 1) - 1, 0), 0)
        },
        { status: 500 }
      );
    }
  } catch (e) {
    return Response.json(
      {
        error: 'خطای سرور | ' + (e?.message || 'نامعلوم')
      },
      { status: 500 }
    );
  }
}
