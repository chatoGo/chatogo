export const dynamic = 'force-dynamic';

import { createClient } from '@supabase/supabase-js';

const BUCKET = 'images';
const MAX_IMAGES = 60;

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
  if (error.details) parts.push(error.details);
  if (error.hint) parts.push(error.hint);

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

    const { data, error } = await db
      .from('images')
      .select('id, prompt, url, created_at')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(MAX_IMAGES);

    if (error) {
      return Response.json(
        {
          error: 'تاریخچه خوانده نشد: ' + errorText(error)
        },
        { status: 500 }
      );
    }

    return Response.json({
      images: Array.isArray(data) ? data : []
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

export async function POST(request) {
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

    const body = await request.json();

    const prompt = String(body?.prompt || '')
      .trim()
      .slice(0, 700);

    const imageData = String(body?.imageData || '');

    if (!imageData.startsWith('data:image/')) {
      return Response.json(
        {
          error: 'اطلاعات تصویر معتبر نیست'
        },
        { status: 400 }
      );
    }

    const comma = imageData.indexOf(',');

    if (comma < 0) {
      return Response.json(
        {
          error: 'ساختار تصویر معتبر نیست'
        },
        { status: 400 }
      );
    }

    const header = imageData.slice(0, comma);
    const base64 = imageData.slice(comma + 1);

    const contentType = header.includes('image/png')
      ? 'image/png'
      : 'image/jpeg';

    const extension = contentType === 'image/png'
      ? 'png'
      : 'jpg';

    let bytes;

    try {
      const binary = atob(base64);
      bytes = new Uint8Array(binary.length);

      for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
      }
    } catch (error) {
      return Response.json(
        {
          error: 'تصویر قابل خواندن نیست'
        },
        { status: 400 }
      );
    }

    const fileName =
      Date.now() +
      '-' +
      Math.random().toString(16).slice(2, 10) +
      '.' +
      extension;

    const path = user.id + '/' + fileName;
    const db = admin();

    const { error: uploadError } = await db.storage
      .from(BUCKET)
      .upload(path, bytes, {
        contentType,
        upsert: false
      });

    if (uploadError) {
      return Response.json(
        {
          error: 'فایل ذخیره نشد: ' + errorText(uploadError)
        },
        { status: 500 }
      );
    }

    const { data: publicData } = db.storage
      .from(BUCKET)
      .getPublicUrl(path);

    const publicUrl = publicData?.publicUrl || '';

    if (!publicUrl) {
      await db.storage.from(BUCKET).remove([path]);

      return Response.json(
        {
          error: 'آدرس تصویر ساخته نشد'
        },
        { status: 500 }
      );
    }

    const { data: row, error: insertError } = await db
      .from('images')
      .insert({
        user_id: user.id,
        prompt,
        url: publicUrl,
        path
      })
      .select('id, prompt, url, created_at')
      .single();

    if (insertError) {
      await db.storage.from(BUCKET).remove([path]);

      return Response.json(
        {
          error: 'تصویر ثبت نشد: ' + errorText(insertError)
        },
        { status: 500 }
      );
    }

    return Response.json({
      success: true,
      image: row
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

export async function DELETE(request) {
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

    const url = new URL(request.url);
    const id = String(url.searchParams.get('id') || '');

    if (!id) {
      return Response.json(
        {
          error: 'شناسه تصویر وجود ندارد'
        },
        { status: 400 }
      );
    }

    const db = admin();

    const { data: image, error: readError } = await db
      .from('images')
      .select('id, path')
      .eq('id', id)
      .eq('user_id', user.id)
      .maybeSingle();

    if (readError) {
      return Response.json(
        {
          error: 'تصویر خوانده نشد: ' + errorText(readError)
        },
        { status: 500 }
      );
    }

    if (!image) {
      return Response.json(
        {
          error: 'تصویر پیدا نشد'
        },
        { status: 404 }
      );
    }

    if (image.path) {
      const { error: removeError } = await db.storage
        .from(BUCKET)
        .remove([image.path]);

      if (removeError) {
        return Response.json(
          {
            error: 'فایل حذف نشد: ' + errorText(removeError)
          },
          { status: 500 }
        );
      }
    }

    const { error: deleteError } = await db
      .from('images')
      .delete()
      .eq('id', id)
      .eq('user_id', user.id);

    if (deleteError) {
      return Response.json(
        {
          error: 'تصویر از تاریخچه حذف نشد: ' + errorText(deleteError)
        },
        { status: 500 }
      );
    }

    return Response.json({
      success: true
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
