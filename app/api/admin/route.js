export const dynamic = 'force-dynamic';

import { createClient } from '@supabase/supabase-js';

const ADMIN_EMAIL = 'vatpoyanhas@gmail.com';

function adminClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY,
    {
      auth: {
        persistSession: false,
        autoRefreshToken: false
      }
    }
  );
}

async function getSignedInUser(request) {
  const authHeader = request.headers.get('authorization') || '';

  const token = authHeader.startsWith('Bearer ')
    ? authHeader.slice(7)
    : '';

  if (!token) {
    return null;
  }

  const authClient = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      auth: {
        persistSession: false,
        autoRefreshToken: false
      }
    }
  );

  const { data, error } = await authClient.auth.getUser(token);

  if (error || !data?.user) {
    return null;
  }

  return data.user;
}

async function verifyAdmin(request) {
  const user = await getSignedInUser(request);

  if (!user) {
    return {
      ok: false,
      status: 401,
      error: 'ابتدا وارد حساب شو'
    };
  }

  const signedInEmail = String(user.email || '')
    .trim()
    .toLowerCase();

  const allowedEmail = ADMIN_EMAIL.trim().toLowerCase();

    if (signedInEmail !== allowedEmail) {
    return {
      ok: false,
      status: 403,
      error: 'این حساب مدیر نیست',
      signedInEmail,
      adminEmail: allowedEmail
    };
  }

  return {
    ok: true,
    user
  };
}

function errorText(error) {
  if (!error) return 'خطای نامشخص';

  const parts = [];

  if (error.message) parts.push(error.message);
  if (error.code) parts.push('کد ' + error.code);
  if (error.details) parts.push(error.details);
  if (error.hint) parts.push(error.hint);

  return parts.length > 0
    ? parts.join(' | ')
    : 'خطای نامشخص';
}

export async function GET(request) {
  try {
    const access = await verifyAdmin(request);

    if (!access.ok) {
      return Response.json(
        {
          error: access.error,
          signedInEmail: access.signedInEmail || ''
        },
        { status: access.status }
      );
    }

    const url = new URL(request.url);
    const action = url.searchParams.get('action');
    const db = adminClient();

    if (action === 'stats') {
      const { count: totalUsers, error: usersError } = await db
        .from('profiles')
        .select('id', {
          count: 'exact',
          head: true
        });

      if (usersError) {
        return Response.json(
          {
            error: 'آمار کاربران خوانده نشد: ' + errorText(usersError)
          },
          { status: 500 }
        );
      }

      const { count: proUsers, error: proError } = await db
        .from('profiles')
        .select('id', {
          count: 'exact',
          head: true
        })
        .eq('plan', 'pro');

      if (proError) {
        return Response.json(
          {
            error: 'آمار کاربران ویژه خوانده نشد: ' + errorText(proError)
          },
          { status: 500 }
        );
      }

      const { count: totalChats, error: chatsError } = await db
        .from('conversations')
        .select('id', {
          count: 'exact',
          head: true
        });

      if (chatsError) {
        return Response.json(
          {
            error: 'آمار گفتگوها خوانده نشد: ' + errorText(chatsError)
          },
          { status: 500 }
        );
      }

      return Response.json({
        stats: {
          totalUsers: totalUsers || 0,
          proUsers: proUsers || 0,
          totalChats: totalChats || 0
        }
      });
    }

    if (action === 'search') {
      const email = String(
        url.searchParams.get('email') || ''
      )
        .trim()
        .toLowerCase();

      if (email.length < 4) {
        return Response.json(
          {
            error: 'حداقل ۴ حرف از ایمیل را وارد کن'
          },
          { status: 400 }
        );
      }

      const { data: authData, error: authError } =
        await db.auth.admin.listUsers({
          page: 1,
          perPage: 1000
        });

      if (authError) {
        return Response.json(
          {
            error: 'جستجوی کاربران انجام نشد: ' + errorText(authError)
          },
          { status: 500 }
        );
      }

      const matchedUsers = (authData?.users || [])
        .filter(user =>
          String(user.email || '')
            .toLowerCase()
            .includes(email)
        )
        .slice(0, 20);

      if (matchedUsers.length === 0) {
        return Response.json({
          users: []
        });
      }

      const userIds = matchedUsers.map(user => user.id);

      const { data: profiles, error: profilesError } = await db
        .from('profiles')
        .select('id, plan, credits, plan_expires_at, last_reset')
        .in('id', userIds);

      if (profilesError) {
        return Response.json(
          {
            error: 'پروفایل‌ها خوانده نشدند: ' +
              errorText(profilesError)
          },
          { status: 500 }
        );
      }

      const profileById = {};

      (profiles || []).forEach(profile => {
        profileById[profile.id] = profile;
      });

      const users = matchedUsers.map(user => ({
        id: user.id,
        email: user.email || '',
        created_at: user.created_at,
        profile: profileById[user.id] || null
      }));

      return Response.json({
        users
      });
    }

    return Response.json(
      {
        error: 'درخواست نامعتبر است'
      },
      { status: 400 }
    );
  } catch (error) {
    return Response.json(
      {
        error: 'خطای سرور: ' + errorText(error)
      },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    const access = await verifyAdmin(request);

    if (!access.ok) {
      return Response.json(
                {
          error: access.error,
          signedInEmail: access.signedInEmail || '',
          adminEmail: access.adminEmail || ''
        },
        { status: access.status }
      );
    }

    const body = await request.json();

    const action = String(body?.action || '');
    const userId = String(body?.userId || '').trim();

    if (!userId) {
      return Response.json(
        {
          error: 'شناسه کاربر وجود ندارد'
        },
        { status: 400 }
      );
    }

    const db = adminClient();

    const { data: existingProfile, error: profileError } = await db
      .from('profiles')
      .select('id, plan, credits')
      .eq('id', userId)
      .maybeSingle();

    if (profileError) {
      return Response.json(
        {
          error: 'پروفایل خوانده نشد: ' + errorText(profileError)
        },
        { status: 500 }
      );
    }

    if (!existingProfile) {
      return Response.json(
        {
          error: 'پروفایل این کاربر پیدا نشد'
        },
        { status: 404 }
      );
    }

    if (action === 'set_pro') {
      const requestedDays = Number(body?.days || 30);

      const days = requestedDays === 90
        ? 90
        : 30;

      const expiresAt = new Date();
      expiresAt.setUTCDate(expiresAt.getUTCDate() + days);

      const { error } = await db
        .from('profiles')
        .update({
          plan: 'pro',
          credits: 150,
          plan_expires_at: expiresAt.toISOString()
        })
        .eq('id', userId);

      if (error) {
        return Response.json(
          {
            error: 'اشتراک فعال نشد: ' + errorText(error)
          },
          { status: 500 }
        );
      }

      return Response.json({
        success: true,
        message: `اشتراک ویژه ${days} روزه فعال شد`,
        expires: expiresAt.toISOString()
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
          {
            error: 'کاربر رایگان نشد: ' + errorText(error)
          },
          { status: 500 }
        );
      }

      return Response.json({
        success: true,
        message: 'کاربر به حساب رایگان برگشت'
      });
    }

    if (action === 'add_credits') {
      const amount = Number(body?.amount || 0);

      if (
        !Number.isInteger(amount) ||
        amount < 1 ||
        amount > 10000
      ) {
        return Response.json(
          {
            error: 'تعداد کردیت نامعتبر است'
          },
          { status: 400 }
        );
      }

      const currentCredits = Number(
        existingProfile.credits || 0
      );

      const newCredits = currentCredits + amount;

      const { error } = await db
        .from('profiles')
        .update({
          credits: newCredits
        })
        .eq('id', userId);

      if (error) {
        return Response.json(
          {
            error: 'کردیت اضافه نشد: ' + errorText(error)
          },
          { status: 500 }
        );
      }

      return Response.json({
        success: true,
        message: `${amount} کردیت اضافه شد. مجموع: ${newCredits}`
      });
    }

    return Response.json(
      {
        error: 'درخواست نامعتبر است'
      },
      { status: 400 }
    );
  } catch (error) {
    return Response.json(
      {
        error: 'خطای سرور: ' + errorText(error)
      },
      { status: 500 }
    );
  }
}
