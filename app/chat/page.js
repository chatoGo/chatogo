'use client';
import { useState, useRef, useEffect } from 'react';

export default function Chat() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const endRef = useRef(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  async function send() {
    const text = input.trim();
    if (!text || loading) return;
    setMessages(m => [...m, { role: 'user', text }]);
    setInput('');
    setLoading(true);
    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: text })
      });
      const data = await res.json();
      const answer = data.reply || ('خطا: ' + (data.error || 'نامشخص'));
      setMessages(m => [...m, { role: 'ai', text: answer }]);
    } catch (e) {
      setMessages(m => [...m, { role: 'ai', text: 'اتصال برقرار نشد، دوباره امتحان کن' }]);
    }
    setLoading(false);
  }

  return (
    <div style={{ height: '100dvh', display: 'flex', flexDirection: 'column', background: '#0f0f23', color: 'white', fontFamily: 'sans-serif' }}>
      <header style={{ padding: '14px 16px', borderBottom: '1px solid #2a2a4a', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <a href="/" style={{ color: 'white', textDecoration: 'none', fontSize: '22px', fontWeight: 'bold' }}>ChatoGo</a>
        <a href="https://t.me/poyan_oGo" target="_blank" rel="noreferrer" style={{ background: '#6B3FE7', color: 'white', padding: '8px 14px', borderRadius: '10px', textDecoration: 'none', fontSize: '13px', fontWeight: 'bold' }}>اشتراک ویژه</a>
      </header>

      <div style={{ flex: 1, overflowY: 'auto', padding: '16px' }}>
        {messages.length === 0 && (
          <p style={{ textAlign: 'center', opacity: 0.5, marginTop: '40px' }}>سلام! هر سوالی داری بپرس</p>
        )}
        {messages.map((m, i) => (
          <div key={i} style={{ display: 'flex', justifyContent: m.role === 'user' ? 'flex-start' : 'flex-end', marginBottom: '12px' }}>
            <div style={{ maxWidth: '85%', padding: '10px 14px', borderRadius: '14px', background: m.role === 'user' ? '#6B3FE7' : '#1f1f3d', whiteSpace: 'pre-wrap', lineHeight: 1.7, fontSize: '15px' }}>
              {m.text}
            </div>
          </div>
        ))}
        {loading && (
          <p style={{ textAlign: 'left', opacity: 0.6 }}>در حال فکر کردن...</p>
        )}
        <div ref={endRef} />
      </div>

      <div style={{ display: 'flex', gap: '8px', padding: '12px', borderTop: '1px solid #2a2a4a' }}>
        <input
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter') send(); }}
          placeholder="پیامت رو بنویس..."
          style={{ flex: 1, padding: '12px', borderRadius: '12px', border: '1px solid #2a2a4a', background: '#1a1a3e', color: 'white', fontSize: '16px', outline: 'none' }}
        />
        <button
          onClick={send}
          disabled={loading}
          style={{ background: '#6B3FE7', color: 'white', border: 'none', borderRadius: '12px', padding: '0 18px', fontSize: '15px', fontWeight: 'bold', opacity: loading ? 0.5 : 1 }}
        >
          ارسال
        </button>
      </div>
    </div>
  );
}
