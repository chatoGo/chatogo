export const dynamic = 'force-dynamic';

import { createClient } from '@supabase/supabase-js';

const IMAGE_COST = 3;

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
    type: 'image',
    cost: IMAGE_COST,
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

    const cleanPrompt =
      prompt +
      ', high quality, detailed, cinematic lighting, clean composition';

    const encoded = encodeURIComponent(cleanPrompt);
    const seed = Math.floor(Math.random() * 1000000000);

    const imageUrl =
      'https://image.pollinations.ai/prompt/' +
      encoded +
      '?width=1024&height=1024&seed=' +
      seed +
      '&nologo=true&enhance=true';

    return Response.json({
      imageUrl,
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
