export const dynamic = 'force-dynamic';

import { createClient } from '@supabase/supabase-js';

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

export async function GET(request) {
  try {
    const authHeader = request.headers.get('authorization') || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : '';
    if (!token) {
      return Response.json({ error: 'وارد نشدی', needLogin: true }, { status: 401 });
    }

    const user = await getUser(token);
    if (!user) {
      return Response.json({ error: 'نشست منقضی شده', needLogin: true }, { status: 401 });
    }

    const db = admin();
    const { data: rows, error } = await db.rpc('sync_credits', { p_user_id: user.id });

    if (error) {
      return Response.json({ error: 'خطا در خواندن کردیت' }, { status: 500 });
    }

    const r = Array.isArray(rows) ? rows[0] : rows;

    return Response.json({
      email: user.email || '',
      credits: r?.remaining_credits ?? 0,
      plan: r?.current_plan || 'free',
      limit: r?.daily_limit ?? 15
    });
  } catch (e) {
    return Response.json({ error: 'خطای سرور' }, { status: 500 });
  }
}
