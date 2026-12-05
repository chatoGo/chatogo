export async function GET() {
return Response.json({ ok: true, key: !!process.env.GEMINI_API_KEY });
}

export async function POST(request) {
try {
const { message } = await request.json();
if (!message) {
return Response.json({ error: 'پیام خالیه' }, { status: 400 });
}
const res = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-latest:generateContent', {
method: 'POST',
headers: {
'Content-Type': 'application/json',
'x-goog-api-key': process.env.GEMINI_API_KEY
},
body: JSON.stringify({
contents: [{ role: 'user', parts: [{ text: message }] }]
})
});
const data = await res.json();
if (!res.ok) {
return Response.json({ error: data.error?.message || 'خطا از هوش مصنوعی' }, { status: 500 });
}
const reply = data.candidates?.[0]?.content?.parts?.map(p => p.text).join('') || 'جوابی نیومد';
return Response.json({ reply });
} catch (e) {
return Response.json({ error: 'خطای سرور' }, { status: 500 });
}
}
