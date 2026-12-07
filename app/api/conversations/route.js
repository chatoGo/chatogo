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

function cleanMessages(value) {
  if (!Array.isArray(value)) return [];

  return value.slice(-100).map(message => ({
    role: message?.role === 'user' ? 'user' : 'ai',
    text: String(message?.text || '').slice(0, 30000),
    note: String(message?.note || '').slice(0, 300),
    error: Boolean(message?.error),
    outOfCredits: Boolean(message?.outOfCredits),
    feedback:
      message?.feedback === 'like' || message?.feedback === 'dislike'
        ? message.feedback
        : ''
  }));
}

function describe(error) {
  if (!error) return 'بدون جزئیات';

  const parts = [];
  if (error.message) parts.push(error.message);
  if (error.code) parts.push('code ' + error.code);
  if (error.details) parts.push(error.details);
  if (error.hint) parts.push(error.hint);

  if (parts.length === 0) {
    try {
      return JSON.stringify(error).slice(0, 400);
    } catch (e) {
      return String(error).slice(0, 400);
    }
  }

  return parts.join(' | ');
}

export async function GET(request) {
  try {
    const user = await getUser(request);
    if (!user) {
      return Response.json(
        { error: 'نشست منقضی شده', needLogin: true },
        { status: 401 }
      );
    }

    const url = new URL(request.url);
    const id = url.searchParams.get('id');
    const db = admin();

    if (id) {
      const { data, error } = await db
        .from('conversations')
        .select('id, title, messages, created_at, updated_at')
        .eq('id', id)
        .eq('user_id', user.id)
        .maybeSingle();

      if (error) {
        return Response.json(
          { error: 'باز نشد: ' + describe(error) },
          { status: 500 }
        );
      }

      if (!data) {
        return Response.json({ error: 'گفتگو پیدا نشد' }, { status: 404 });
      }

      return Response.json({ conversation: data });
    }

    const { data, error } = await db
      .from('conversations')
      .select('id, title, created_at, updated_at')
      .eq('user_id', user.id)
      .order('updated_at', { ascending: false })
      .limit(50);

    if (error) {
      return Response.json(
        { error: 'خواندن نشد: ' + describe(error) },
        { status: 500 }
      );
    }

    return Response.json({
      conversations: Array.isArray(data) ? data : []
    });
  } catch (error) {
    return Response.json(
      { error: 'خطای سرور: ' + describe(error) },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    const user = await getUser(request);
    if (!user) {
      return Response.json(
        { error: 'نشست منقضی شده', needLogin: true },
        { status: 401 }
      );
    }

    const body = await request.json();
    const title = String(body?.title || 'چت جدید').trim().slice(0, 120);
    const messages = cleanMessages(body?.messages);
    const db = admin();

    const { data, error } = await db
      .from('conversations')
      .insert({
        user_id: user.id,
        title: title || 'چت جدید',
        messages
      })
      .select('id, title, created_at, updated_at')
      .single();

    if (error) {
      return Response.json(
        { error: 'ساخت نشد: ' + describe(error) },
        { status: 500 }
      );
    }

    return Response.json({ conversation: data });
  } catch (error) {
    return Response.json(
      { error: 'خطای سرور: ' + describe(error) },
      { status: 500 }
    );
  }
}

export async function PUT(request) {
  try {
    const user = await getUser(request);
    if (!user) {
      return Response.json(
        { error: 'نشست منقضی شده', needLogin: true },
        { status: 401 }
      );
    }

    const body = await request.json();
    const id = String(body?.id || '');
    const title = String(body?.title || '').trim().slice(0, 120);
    const messages = cleanMessages(body?.messages);

    if (!id) {
      return Response.json({ error: 'شناسه نداری' }, { status: 400 });
    }

    const changes = {
      messages,
      updated_at: new Date().toISOString()
    };

    if (title) changes.title = title;

    const db = admin();

    const { data, error } = await db
      .from('conversations')
      .update(changes)
      .eq('id', id)
      .eq('user_id', user.id)
      .select('id, title, created_at, updated_at')
      .maybeSingle();

    if (error) {
      return Response.json(
        { error: 'ذخیره نشد: ' + describe(error) },
        { status: 500 }
      );
    }

    if (!data) {
      return Response.json({ error: 'گفتگو پیدا نشد' }, { status: 404 });
    }

    return Response.json({ conversation: data });
  } catch (error) {
    return Response.json(
      { error: 'خطای سرور: ' + describe(error) },
      { status: 500 }
    );
  }
}

export async function DELETE(request) {
  try {
    const user = await getUser(request);
    if (!user) {
      return Response.json(
        { error: 'نشست منقضی شده', needLogin: true },
        { status: 401 }
      );
    }

    const url = new URL(request.url);
    const id = url.searchParams.get('id');

    if (!id) {
      return Response.json({ error: 'شناسه نداری' }, { status: 400 });
    }

    const db = admin();

    const { error } = await db
      .from('conversations')
      .delete()
      .eq('id', id)
      .eq('user_id', user.id);

    if (error) {
      return Response.json(
        { error: 'حذف نشد: ' + describe(error) },
        { status: 500 }
      );
    }

    return Response.json({ success: true });
  } catch (error) {
    return Response.json(
      { error: 'خطای سرور: ' + describe(error) },
      { status: 500 }
    );
  }
}
