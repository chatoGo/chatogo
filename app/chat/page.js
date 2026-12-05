'use client';
import { useState, useRef, useEffect } from 'react';

const MODELS = [
  { id: 'gemini-3.8-flash', name: 'ChatoGo Flash' },
  { id: 'gemini-3.5-flash-lite', name: 'ChatoGo Lite' },
  { id: 'gemini-2.5-pro', name: 'ChatoGo Pro' },
  { id: 'gemma-4-31b-it', name: 'Gemma 4' }
];

export default function Chat() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [model, setModel] = useState('gemini-3.8-flash');
  const endRef = useRef(null);

  useEffect(() => {
    const saved = localStorage.getItem('chatogo_model');
    if (saved && MODELS.some(m => m.id === saved)) setModel(saved);
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  function changeModel(id) {
    setModel(id);
    localStorage.setItem('chatogo_model', id);
  }

  async function send() {
    const text = input.trim();
    if (!text || loading) return;
    const history = messages.filter(m => !m.error);
    setMessages(m => [...m, { role: 'user', text }]);
    setInput('');
    setLoading(true);
    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: text, history: history, model: model })
      });
      const raw = await res.text();
      let data = {};
      try { data = JSON.parse(raw); } catch (e) {}
      if (data.reply) {
        const note = data.fallback ? 'مدل انتخابی جواب نداد، ChatoGo Flash جواب داد' : '';
        setMessages(m => [...m, { role: 'ai', text: data.reply, note: note }]);
      } else {
        const detail = data.error || data.errorMessage || ('کد ' + res.status + ' | ' + (raw ? raw.slice(0, 300) : 'بدون متن'));
        setMessages(m => [...m, { role: 'ai', text: 'خطا: ' + detail, error: true }]);
      }
    } catch (e) {
      setMessages(m => [...m, { role: 'ai', text: 'اتصال برقرار نشد، دوباره امتحان کن', error: true }]);
    }
    setLoading(false);
  }

  return (
    <div style={{ height: '100dvh', display: 'flex', flexDirection: 'column', background: '#0f0f23', color: 'white', fontFamily: 'sans-serif' }}>
      <header style={{ padding: '12px 14px', borderBottom: '1px solid #2a2a4a', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
        <a href="/" style={{ color: 'white', textDecoration: 'none', fontSize: '20px', fontWeight: 'bold' }}>ChatoGo</a>
        <select
          value={model}
          onChange={e => changeModel(e.target.value)}
          style={{ flex: 1, maxWidth: '170px', padding: '8px', borderRadius: '10px', border: '1px solid #2a2a4a', background: '#1a1a3e', color: 'white', fontSize: '14px' }}
        >
          {MODELS.map(m => (
            <option key={m.id} value={m.id}>{m.name}</option>
          ))}
        </select>
        <a href="https://t.me/poyan_oGo" target="_blank" rel="noreferrer" style={{ background: '#6B3FE7', color: 'white', padding: '8px 12px', borderRadius: '10px', textDecoration: 'none', fontSize: '13px', fontWeight: 'bold', whiteSpace: 'nowrap' }}>اشتراک</a>
      </header>

      <div style={{ flex: 1, overflowY: 'auto', padding: '16px' }}>
        {messages.length === 0 && (
          <div style={{ textAlign: 'center', marginTop: '60px', opacity: 0.6 }}>
            <p style={{ fontSize: '16px' }}>سلام! من ChatoGo هستم</p>
            <p style={{ fontSize: '14px', opacity: 0.7 }}>از منوی بالا مدل رو انتخاب کن و سوالت رو بپرس</p>
          </div>
        )}
        {messages.map((m, i) => (
          <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: m.role === 'user' ? 'flex-end' : 'flex-start', marginBottom: '12px' }}>
            <div style={{ maxWidth: '85%', padding: '10px 14px', borderRadius: '14px', background: m.role === 'user' ? '#6B3FE7' : (m.error ? '#4a1f2a' : '#1f1f3d'), whiteSpace: 'pre-wrap', lineHeight: 1.7, fontSize: '15px', direction: 'rtl', wordBreak: 'break-word' }}>
              {m.text}
            </div>
            {m.note && (
              <span style={{ fontSize: '11px', opacity: 0.5, marginTop: '4px' }}>{m.note}</span>
            )}
          </div>
        ))}
        {loading && (
          <div style={{ display: 'flex', justifyContent: 'flex-start', marginBottom: '12px' }}>
            <div style={{ padding: '10px 14px', borderRadius: '14px', background: '#1f1f3d', opacity: 0.7, fontSize: '15px' }}>
              در حال فکر کردن...
            </div>
          </div>
        )}
        <div ref={endRef} />
      </div>

      <div style={{ display: 'flex', gap: '8px', padding: '12px', borderTop: '1px solid #2a2a4a' }}>
        <input
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter') send(); }}
          placeholder="پیامت رو بنویس..."
          style={{ flex: 1, padding: '12px', borderRadius: '12px', border: '1px solid #2a2a4a', background: '#1a1a3e', color: 'white', fontSize: '16px', outline: 'none', direction: 'rtl' }}
        />
        <button
          onClick={send}
          disabled={loading}
          style={{ background: loading ? '#3d2a8a' : '#6B3FE7', color: 'white', border: 'none', borderRadius: '12px', padding: '0 18px', fontSize: '15px', fontWeight: 'bold' }}
        >
          ارسال
        </button>
      </div>
    </div>
  );
}
