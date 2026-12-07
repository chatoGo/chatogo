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
    'User description: '
