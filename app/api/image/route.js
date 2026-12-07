export const dynamic = 'force-dynamic';

import { createClient } from '@supabase/supabase-js';
import { getCloudflareContext } from '@opennextjs/cloudflare';

const IMAGE_COST = 3;
const PROMPT_MODEL = 'gemini-3.5-flash-lite';
const FLUX = '@cf/black-forest-labs/flux-1-schnell';
const BUCKET = 'images';
const KEEP = 60;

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
  return authHeader.startsWith('Bearer ') ? authHeader.slice(7) : '';
}

function b64ToBytes(b64) {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return bytes;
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
      body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: instruction }] }] }),
      signal: controller.signal
    });
    if (!res.ok) return text;
    const data = await res.json();
    const parts = data?.candidates?.[0]?.content?.parts;
    const out = Array.isArray(parts) ? parts.map(p => p.text || '').join('').trim() : '';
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
  if (!env?.AI) throw new Error('AI binding not found');
  const out = await env.AI.run(FLUX, {
    prompt: prompt + ', ultra detailed, sharp focus, high quality photo',
    steps: 8
  });
  if (!out?.image) throw new Error('no image returned');
  return out.image;
}

async function saveImage(db, userId, base64, prompt) {
  const bytes = b64ToBytes(base64);
  const name = Date.now() + '-' + Math.random().toString(16).slice(2, 8) + '.jpg';
  const path = userId + '/' + name;

  const { error: upError } = await db.storage
    .from(BUCKET)
    .upload(path, bytes, { contentType: 'image/jpeg', upsert: false });

  if (upError) {
    return { ok: false, reason: 'upload: ' + (upError.message || 'نامشخص') };
  }

  const { data: pub } = db.storage.from(BUCKET).getPublicUrl(path);
  const url = pub?.publicUrl || '';

  if (!url) {
    return { ok: false, reason: 'no public url' };
  }

  const { data, error } = await db
    .from('images')
    .insert({ user_id: userId, prompt: prompt.slice(0, 700), url, path })
    .select('id, prompt, url, created_at')
    .single();

  if (error) {
    return { ok: false, reason: 'insert: ' + (error.message || 'نامشخص') };
  }

  return { ok: true, row: data };
}

async function trimOld(db, userId) {
  try {
    const { data } = await db
      .from('images')
      .select('id, path')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (!Array.isArray(data) || data.length <= KEEP) return;

    const extra = data.slice(KEEP);
    const paths = extra.map(r => r.path).filter(Boolean);
    const ids = extra.map(r => r.id);

    if (paths.length > 0) await db.storage.from(BUCKET).remove(paths);
    if (ids.length > 0) await db.from('images').delete().in('id', ids);
  } catch (e) {}
}

export async function GET(request) {
  const token = tokenOf(request);

  if (token) {
    const user = await getUser(token);
    if (!user) {
      return Response.json({ error: 'نشست منقضی شده', needLogin: true }, { status: 401 });
    }

    const db = admin();
    const { data, error } = await db
      .from('images')
      .select('id, prompt, url, created_at')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(KEEP);

    if (error) {
      return Response.json({ error: 'تاریخچه خوانده نشد' }, { status: 500 });
    }

    return Response.json({ images: Array.isArray(data) ? data : [] });
  }

  let ai = false;
  try {
    const { env } = await getCloudflareContext({ async: true });
    ai = !!env?.AI;
  } catch (e) {}

  return Response.json({ ok: true, type: 'image', engine: 'flux', ai: ai, cost: IMAGE_COST });
}

export async function DELETE(request) {
  try {
    const token = tokenOf(request);
    if (!token) {
      return Response.json({ error: 'اول وارد شو', needLogin: true }, { status: 401 });
    }

    const user = await getUser(token);
    if (!user) {
      return Response.json({ error: 'نشست منقضی شده', needLogin: true }, { status: 401 });
    }

    const url = new URL(request.url);
    const id = url.searchParams.get('id');
    if (!id) {
      return Response.json({ error: 'شناسه تصویر وجود ندارد' }, { status: 400 });
    }

    const db = admin();

    const { data: row } = await db
      .from('images')
      .select('id, path')
      .eq('id', id)
      .eq('user_id', user.id)
      .maybeSingle();

    if (!row) {
      return Response.json({ error: 'تصویر پیدا نشد' }, { status: 404 });
    }

    if (row.path) {
      await db.storage.from(BUCKET).remove([row.path]);
    }

    const { error } = await db
      .from('images')
      .delete()
      .eq('id', id)
      .eq('user_id', user.id);

    if (error) {
      return Response.json({ error: 'تصویر حذف نشد' }, { status: 500 });
    }

    return Response.json({ success: true });
  } catch (e) {
    return Response.json({ error: 'خطای سرور' }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
      return Response.json({ error: 'سرور درست تنظیم نشده' }, { status: 500 });
    }

    const token = tokenOf(request);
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

    try {
            const base64 = await makeImage(betterPrompt);
      const saved = await saveImage(db, user.id, base64, prompt);

      if (saved.ok) {
        trimOld(db, user.id);
        return Response.json({
          imageUrl: saved.row.url,
          imageId: saved.row.id,
          saved: true,
          engine: 'flux',
          usedPrompt: betterPrompt,
          credits: result.remaining_credits,
          plan: result.current_plan
        });
      }

      return Response.json({
        imageUrl: 'data:image/jpeg;base64,' + base64,
        saved: false,
        saveError: saved.reason,
        engine: 'flux',
        usedPrompt: betterPrompt,
        credits: result.remaining_credits,
        plan: result.current_plan
      });
      }

      return Response.json({
        imageUrl: 'data:image/jpeg;base64,' + base64,
        saved: false,
        engine: 'flux',
        usedPrompt: betterPrompt,
        credits: result.remaining_credits,
        plan: result.current_plan
      });
    } catch (e) {
      const back = result.remaining_credits + IMAGE_COST;
      await db.from('profiles').update({ credits: back }).eq('id', user.id);
      return Response.json({
        error: 'تصویر ساخته نشد و کردیتت برگشت. | ' + (e?.message || 'نامعلوم').slice(0, 120),
        credits: back,
        plan: result.current_plan,
        refunded: true
      }, { status: 500 });
    }

  } catch (e) {
    return Response.json({ error: 'خطای سرور | ' + (e?.message || 'نامعلوم') }, { status: 500 });
  }
}
