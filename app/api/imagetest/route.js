export const dynamic = 'force-dynamic';

async function tryModel(model) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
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
        contents: [{ role: 'user', parts: [{ text: 'A small red apple on a white table, photo' }] }],
        generationConfig: { responseModalities: ['TEXT', 'IMAGE'] }
      }),
      signal: controller.signal
    });
    const data = await res.json().catch(() => null);
    const parts = data?.candidates?.[0]?.content?.parts || [];
    const hasImage = parts.some(p => (p.inlineData || p.inline_data)?.data);
    return {
      model: model,
      status: res.status,
      image: hasImage,
      seconds: Math.round((Date.now() - start) / 100) / 10,
      error: data?.error?.message ? data.error.message.slice(0, 200) : null
    };
  } catch (e) {
    return {
      model: model,
      status: e?.name === 'AbortError' ? 'TIMEOUT' : 'FAIL',
      image: false,
      seconds: Math.round((Date.now() - start) / 100) / 10,
      error: e?.message || null
    };
  } finally {
    clearTimeout(timer);
  }
}

export async function GET() {
  const list = await fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=100', {
    headers: { 'x-goog-api-key': process.env.GEMINI_API_KEY }
  }).then(r => r.json()).catch(() => ({}));

  const imageModels = (list.models || [])
    .map(m => m.name.replace('models/', ''))
    .filter(n => n.includes('image') || n.includes('imagen'));

  const toTest = imageModels.filter(n => n.includes('image') && !n.includes('imagen')).slice(0, 1);
  const results = [];
  for (const m of toTest) {
    results.push(await tryModel(m));
  }

  return Response.json({ imageModels: imageModels, test: results });
}
