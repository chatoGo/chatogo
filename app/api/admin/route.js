export const dynamic = 'force-dynamic';

import { createClient } from '@supabase/supabase-js';

const ADMIN_EMAIL = 'vatpoyanhas@gmail.com';

function adminClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY,
    { auth: { persistSession: false, autoRefreshToken: false } }
  );
}

async function getSignedInUser(request) {
  const authHeader = request.headers.get('authorization') || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : '';
  if (!token) return null;

  const authClient = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    { auth: { persistSession: false, autoRefreshToken: false } }
  );

  const { data, error } = await authClient.auth.getUser(token);
  if (error || !data?.user) return null;
  return data.user;
}

async function isAdmin(request) {
  const user = await getSignedInUser(request);
  if (!user) return false;
  const email = String(user.email || '').trim().toLowerCase();
  return email === ADMIN_EMAIL.trim().toLowerCase();
}

function denied() {
  return Response.json({ error: 'دسترسی ندارید' }, { status: 403 });
}

function errorText(error) {
  if (!error) return 'خطای نامشخص';
  const parts = [];
  if (error.message) parts.push(error.message);
  if (error.code) parts.push('کد ' + error.code);
  return parts.length > 0 ? parts.join(' | ') : 'خطای نامشخص';
}

export async function GET(request) {
  try {
    if (!(await isAdmin(request))) return denied();

    const url = new URL(request.url);
    const action = url.searchParams.get('action');
    const db = adminClient();

    if (action === 'stats') {
      const { count: totalUsers, error: e1 } = await db
        .from('profiles')
        .select('id', { count: 'exact', head: true });
      if (e1) return Response.json({ error: 'آمار خوانده نشد: ' + errorText(e1) }, { status: 500 });

      const { count: proUsers, error: e2 } = await db
        .from('profiles')
        .select('id', { count: 'exact', head: true })
        .eq('plan', 'pro');
      if (e2) return Response.json({ error: 'آمار خوانده نشد: ' + errorText(e2) }, { status: 500 });

      const { count: totalChats, error: e3 } = await db
        .from('conversations')
        .select('id', { count: 'exact', head: true });
      if (e3) return Response.json({ error: 'آمار خوانده نشد: ' + errorText(e3) }, { status: 500 });

      return Response.json({
        stats: {
          totalUsers: totalUsers || 0,
          proUsers: proUsers || 0,
          totalChats: totalChats || 0
        }
      });
    }

    if (action === 'search') {
      const email = String(url.searchParams.get('email') || '').trim().toLowerCase();

      if (email.length < 4) {
        return Response.json({ error: 'حداقل ۴ حرف از ایمیل را وارد کن' }, { status: 400 });
      }

      const { data: authData, error: authError } = await db.auth.admin.listUsers({
        page: 1,
        perPage: 1000
      });

      if (authError) {
        return Response.json({ error: 'جستجو انجام نشد: ' + errorText(authError) }, { status: 500 });
      }

      const matched = (authData?.users || [])
        .filter(u => String(u.email || '').toLowerCase().includes(email))
        .slice(0, 20);

      if (matched.length === 0) return Response.json({ users: [] });

      const { data: profiles, error: pError } = await db
        .from('profiles')
        .select('id, plan, credits, plan_expires_at, last_reset')
        .in('id', matched.map(u => u.id));

      if (pError) {
        return Response.json({ error: 'پروفایل‌ها خوانده نشدند: ' + errorText(pError) }, { status: 500 });
      }

      const byId = {};
      (profiles || []).forEach(p => { byId[p.id] = p; });

      return Response.json({
        users: matched.map(u => ({
          id: u.id,
          email: u.email || '',
          created_at: u.created_at,
          profile: byId[u.id] || null
        }))
      });
    }

    return Response.json({ error: 'درخواست نامعتبر است' }, { status: 400 });
  } catch (error) {
    return Response.json({ error: 'خطای سرور' }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    if (!(await isAdmin(request))) return denied();

    const body = await request.json();
    const action = String(body?.action || '');
    const userId = String(body?.userId || '').trim();

    if (!userId) {
      return Response.json({ error: 'شناسه کاربر وجود ندارد' }, { status: 400 });
    }

    const db = adminClient();

    const { data: profile, error: readError } = await db
      .from('profiles')
      .select('id, plan, credits')
      .eq('id', userId)
      .maybeSingle();

    if (readError) {
      return Response.json({ error: 'پروفایل خوانده نشد: ' + errorText(readError) }, { status: 500 });
    }

    if (!profile) {
      return Response.json({ error: 'پروفایل این کاربر پیدا نشد' }, { status: 404 });
    }

    if (action === 'set_pro') {
      const days = Number(body?.days) === 90 ? 90 : 30;
      const expiresAt = new Date();
      expiresAt.setUTCDate(expiresAt.getUTCDate() + days);

      const { error } = await db
        .from('profiles')
        .update({ plan: 'pro', credits: 150, plan_expires_at: expiresAt.toISOString() })
        .eq('id', userId);

      if (error) return Response.json({ error: 'اشتراک فعال نشد: ' + errorText(error) }, { status: 500 });

      return Response.json({
        success: true,
        message: 'اشتراک ویژه ' + days + ' روزه فعال شد',
        expires: expiresAt.toISOString()
      });
    }

    if (action === 'set_free') {
      const { error } = await db
        .from('profiles')
        .update({ plan: 'free', credits: 15, plan_expires_at: null })
        .eq('id', userId);

      if (error) return Response.json({ error: 'کاربر رایگان نشد: ' + errorText(error) }, { status: 500 });

      return Response.json({ success: true, message: 'کاربر به حساب رایگان برگشت' });
    }

    if (action === 'add_credits') {
      const amount = Number(body?.amount || 0);

      if (!Number.isInteger(amount) || amount < 1 || amount > 10000) {
        return Response.json({ error: 'تعداد کردیت نامعتبر است' }, { status: 400 });
      }

      const newCredits = Number(profile.credits || 0) + amount;

      const { error } = await db
        .from('profiles')
        .update({ credits: newCredits })
        .eq('id', userId);

      if (error) return Response.json({ error: 'کردیت اضافه نشد: ' + errorText(error) }, { status: 500 });

      return Response.json({
        success: true,
        message: amount + ' کردیت اضافه شد. مجموع: ' + newCredits
      });
    }

    return Response.json({ error: 'درخواست نامعتبر است' }, { status: 400 });
  } catch (error) {
    return Response.json({ error: 'خطای سرور' }, { status: 500 });
  }
}
