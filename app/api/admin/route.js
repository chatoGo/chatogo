export const dynamic = 'force-dynamic';

import { createClient } from '@supabase/supabase-js';

function admin() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY,
    { auth: { persistSession: false } }
  );
}

async function getUser(request) {
  const authHeader = request.headers.get('authorization') || '';
  const token = authHeader.startsWith('Bearer ')
    ? authHeader.slice(7)
    : '';

  if (!token) return null;

  const db = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    { auth: { persistSession: false } }
  );

  const { data, error } = await db.auth.getUser(token);
  if (error || !data?.user) return null;
  return data.user;
}

async function checkAdmin(request) {
  const user = await getUser(request);
  if (!user) return null;

  const adminEmail = process.env.ADMIN_EMAIL || '';
  if (!adminEmail || user.email?.toLowerCase() !== adminEmail.toLowerCase()) {
    return null;
  }

  return user;
}

export async function GET(request) {
  try {
    const admin_user = await checkAdmin(request);
    if (!admin_user) {
      return Response.json(
        { error: 'دسترسی ندارید' },
        { status: 403 }
      );
    }

    const url = new URL(request.url);
    const action = url.searchParams.get('action');
    const db = admin();

    if (action === 'search') {
      const email = (url.searchParams.get('email') || '').trim().toLowerCase();

      if (!email || email.length < 4) {
        return Response.json(
          { error: 'ایمیل را وارد کن' },
          { status: 400 }
        );
      }

      const { data: authUsers, error: authError } = await db.auth.admin.listUsers({
        page: 1,
        perPage: 50
      });

      if (authError) {
        return Response.json(
          { error: 'خطا در جستجو: ' + authError.message },
          { status: 500 }
        );
      }

      const matched = (authUsers?.users || []).filter(u =>
        (u.email || '').toLowerCase().includes(email)
      );

      if (matched.length === 0) {
        return Response.json({ users: [] });
      }

      const ids = matched.map(u => u.id);

      const { data: profiles, error: profileError } = await db
        .from('profiles')
        .select('id, plan, credits, plan_expires_at, last_reset')
        .in('id', ids);

      if (profileError) {
        return Response.json(
          { error: 'خطا در خواندن پروفایل: ' + profileError.message },
          { status: 500 }
        );
      }

      const profileMap = {};
      (profiles || []).forEach(p => { profileMap[p.id] = p; });

      const users = matched.map(u => ({
        id: u.id,
        email: u.email,
        created_at: u.created_at,
        profile: profileMap[u.id] || null
      }));

      return Response.json({ users });
    }

    if (action === 'stats') {
      const { count: totalUsers } = await db
        .from('profiles')
        .select('*', { count: 'exact', head: true });

      const { count: proUsers } = await db
        .from('profiles')
        .select('*', { count: 'exact', head: true })
        .eq('plan', 'pro');

      const { count: totalChats } = await db
        .from('conversations')
        .select('*', { count: 'exact', head: true });

      return Response.json({
        stats: {
          totalUsers: totalUsers || 0,
          proUsers: proUsers || 0,
          totalChats: totalChats || 0
        }
      });
    }

    return Response.json({ error: 'action نامعتبر' }, { status: 400 });
  } catch (error) {
    return Response.json(
      { error: 'خطای سرور: ' + (error?.message || '') },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    const admin_user = await checkAdmin(request);
    if (!admin_user) {
      return Response.json(
        { error: 'دسترسی ندارید' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const action = body?.action;
    const userId = body?.userId;
    const db = admin();

    if (!userId) {
      return Response.json(
        { error: 'شناسه کاربر وجود ندارد' },
        { status: 400 }
      );
    }

    if (action === 'set_pro') {
      const days = parseInt(body?.days || '30', 10);
      const expires = new Date();
      expires.setDate(expires.getDate() + days);

      const expiresStr = expires.toISOString();

      const { error } = await db
        .from('profiles')
        .update({
          plan: 'pro',
          credits: 150,
          plan_expires_at: expiresStr
        })
        .eq('id', userId);

      if (error) {
        return Response.json(
          { error: 'تغییر نشد: ' + error.message },
          { status: 500 }
        );
      }

      return Response.json({
        success: true,
        message: days + ' روز اشتراک ویژه فعال شد',
        expires: expiresStr
      });
    }

    if (action === 'set_free') {
      const { error } = await db
        .from('profiles')
        .update({
          plan: 'free',
          credits: 15,
          plan_expires_at: null
        })
        .eq('id', userId);

      if (error) {
        return Response.json(
          { error: 'تغییر نشد: ' + error.message },
          { status: 500 }
        );
      }

      return Response.json({
        success: true,
        message: 'کاربر به رایگان برگشت'
      });
    }

    if (action === 'add_credits') {
      const amount = parseInt(body?.amount || '0', 10);

      if (amount <= 0 || amount > 10000) {
        return Response.json(
          { error: 'مقدار کردیت نامعتبر است' },
          { status: 400 }
        );
      }

      const { data: profile, error: fetchError } = await db
        .from('profiles')
        .select('credits')
        .eq('id', userId)
        .single();

      if (fetchError) {
        return Response.json(
          { error: 'خطا در خواندن کردیت: ' + fetchError.message },
          { status: 500 }
        );
      }

      const newCredits = (profile?.credits || 0) + amount;

      const { error } = await db
        .from('profiles')
        .update({ credits: newCredits })
        .eq('id', userId);

      if (error) {
        return Response.json(
          { error: 'اضافه نشد: ' + error.message },
          { status: 500 }
        );
      }

      return Response.json({
        success: true,
        message: amount + ' کردیت اضافه شد. مجموع: ' + newCredits
      });
    }

    return Response.json({ error: 'action نامعتبر' }, { status: 400 });
  } catch (error) {
    return Response.json(
      { error: 'خطای سرور: ' + (error?.message || '') },
      { status: 500 }
    );
  }
}
