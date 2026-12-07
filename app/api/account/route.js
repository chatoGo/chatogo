export const dynamic = 'force-dynamic';

import { createClient } from '@supabase/supabase-js';

const FREE_LIMIT = 15;
const PRO_LIMIT = 150;

function admin() {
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

async function getUser(request) {
  const authHeader = request.headers.get('authorization') || '';
  const token = authHeader.startsWith('Bearer ')
    ? authHeader.slice(7)
    : '';

  if (!token) return null;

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

  if (error || !data?.user) return null;

  return data.user;
}

function errorText(error) {
  if (!error) return 'خطای نامشخص';

  const parts = [];

  if (error.message) parts.push(error.message);
  if (error.code) parts.push('کد ' + error.code);

  return parts.length > 0
    ? parts.join(' | ')
    : 'خطای نامشخص';
}

export async function GET(request) {
  try {
    const user = await getUser(request);

    if (!user) {
      return Response.json(
        {
          error: 'ابتدا وارد حساب شو',
          needLogin: true
        },
        { status: 401 }
      );
    }

    const db = admin();

    const { data: profile, error: profileError } = await db
      .from('profiles')
      .select('plan, credits, plan_expires_at, last_reset')
      .eq('id', user.id)
      .maybeSingle();

    if (profileError) {
      return Response.json(
        {
          error: 'اطلاعات حساب خوانده نشد: ' + errorText(profileError)
        },
        { status: 500 }
      );
    }

    const plan = profile?.plan === 'pro' ? 'pro' : 'free';
    const limit = plan === 'pro' ? PRO_LIMIT : FREE_LIMIT;

    const { count: chatCount } = await db
      .from('conversations')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', user.id);

    const { count: imageCount } = await db
      .from('images')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', user.id);

    let daysLeft = null;

    if (plan === 'pro' && profile?.plan_expires_at) {
      const expires = new Date(profile.plan_expires_at).getTime();
      const now = Date.now();
      const diff = Math.ceil((expires - now) / 86400000);
      daysLeft = diff > 0 ? diff : 0;
    }

    return Response.json({
      account: {
        email: user.email || '',
        createdAt: user.created_at || null,
        plan,
        credits: typeof profile?.credits === 'number' ? profile.credits : 0,
        limit,
        planExpiresAt: profile?.plan_expires_at || null,
        daysLeft,
        chatCount: chatCount || 0,
        imageCount: imageCount || 0
      }
    });
  } catch (error) {
    return Response.json(
      {
        error: 'خطای سرور: ' + errorText(error)
      },
      { status: 500 }
    );
  }
}
