export const dynamic = 'force-dynamic';

const LIST = [
  'gemini-3.1-flash-lite-image',
  'gemini-3.1-flash-image',
  'gemini-3.1-flash-image-preview',
  'gemini-2.5-flash-image',
  'gemini-3-pro-image',
  'gemini-3-pro-image-preview'
];

async function tryModel(model) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 25000);
  const start = Date.now();
  try {
    const url = 'https://generativelanguage.googleapis.com/v1beta/models/' + model + ':generateContent';
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': process.env.GEMINI_API_KEY
      },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: 'A red apple on a white table, photo' }] }],
        generationConfig: { responseModalities: ['TEXT', 'IMAGE'] }
      }),
      signal: controller.signal
    });
    const data = await res.json().catch(() => null);
    const parts = data?.candidates?.[0]?.content?.parts || [];
    const img = parts.find(p => (p.inlineData || p.inline_data)?.data);
    const size = img ? ((img.inlineData || img.inline_data).data.length) : 0;
    return {
      model: model,
      status: res.status,
      image: !!img,
      kb: Math.round(size / 1024),
      sec: Math.round((Date.now() - start) / 100) / 10,
      error: data?.error?.message ? data.error.message.slice(0, 90) : null
    };
  } catch (e) {
    return {
      model: model,
      status: e?.name === 'AbortError' ? 'TIMEOUT' : 'FAIL',
      image: false,
      kb: 0,
      sec: Math.round((Date.now() - start) / 100) / 10,
      error: (e?.message || '').slice(0, 90)
    };
  } finally {
    clearTimeout(timer);
  }
}

export async function GET() {
  const results = [];
  for (const m of LIST) {
    const r = await tryModel(m);
    results.push(r);
    if (r.image) break;
  }
  const winner = results.find(r => r.image);
  return Response.json({ winner: winner ? winner.model : null, results: results });
}
