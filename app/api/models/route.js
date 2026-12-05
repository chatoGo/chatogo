export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const res = await fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=100', {
      headers: { 'x-goog-api-key': process.env.GEMINI_API_KEY }
    });
    const data = await res.json();
    if (!res.ok) {
      return Response.json({ error: data.error?.message || 'خطا' });
    }
    const chat = [];
    const other = [];
    for (const m of data.models || []) {
      const name = m.name.replace('models/', '');
      const methods = m.supportedGenerationMethods || [];
      if (methods.includes('generateContent')) {
        chat.push(name);
      } else {
        other.push(name);
      }
    }
    return Response.json({ chat_count: chat.length, chat: chat, other: other });
  } catch (e) {
    return Response.json({ error: e?.message || 'نامعلوم' });
  }
}
