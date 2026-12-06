'use client';

import { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '../../lib/supabase';

const MODELS = [
  { id: 'gemini-3.8-flash', name: 'Google Gemini 3.8 Flash', cost: 1 },
  { id: 'gemini-3.5-flash-lite', name: 'Google Gemini 3.5 Flash Lite', cost: 1 },
  { id: 'gemma-4-31b-it', name: 'Google Gemma 4 31B', cost: 2 },
  { id: 'gemini-2.5-pro', name: 'Google Gemini 2.5 Pro', cost: 3 }
];

const TELEGRAM = 'https://t.me/poyan_oGo';

export default function ChatPage() {
  const router = useRouter();

  const [ready, setReady] = useState(false);
  const [email, setEmail] = useState('');
  const [credits, setCredits] = useState(0);
  const [plan, setPlan] = useState('free');
  const [model, setModel] = useState('gemini-3.8-flash');
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);

  const endRef = useRef(null);

  useEffect(() => {
    async function load() {
      const { data } = await supabase.auth.getSession();
      const session = data?.session;

      if (!session) {
        router.replace('/login');
        return;
      }

      setEmail(session.user.email || '');

      const { data: profile } = await supabase
        .from('profiles')
        .select('credits, plan')
        .eq('id', session.user.id)
        .single();

      if (profile) {
        setCredits(profile.credits);
        setPlan(profile.plan);
      }

      const saved = localStorage.getItem('chatogo_model');
      if (saved && MODELS.some(m => m.id === saved)) setModel(saved);

      setReady(true);
    }

    load();
  }, [router]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  function changeModel(id) {
    setModel(id);
    localStorage.setItem('chatogo_model', id);
  }

  async function logout() {
    await supabase.auth.signOut();
    router.replace('/login');
  }

  async function send() {
    const text = input.trim();
    if (!text || loading) return;

    const history = messages.filter(m => !m.error);
    setMessages(m => [...m, { role: 'user', text }]);
    setInput('');
    setLoading(true);

    try {
      const { data } = await supabase.auth.getSession();
      const token = data?.session?.access_token;

      if (!token) {
        router.replace('/login');
        return;
      }

      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer ' + token
        },
        body: JSON.stringify({ message: text, history, model })
      });

      const raw = await res.text();
      let out = {};
      try { out = JSON.parse(raw); } catch (e) {}

      if (typeof out.credits === 'number') setCredits(out.credits);
      if (out.plan) setPlan(out.plan);

      if (out.needLogin) {
        router.replace('/login');
        return;
      }

      if (out.reply) {
        const note = out.fallback ? 'مدل انتخابی شلوغ بود، ChatoGo Lite جواب داد' : '';
        setMessages(m => [...m, { role: 'ai', text: out.reply, note }]);
      } else {
        setMessages(m => [...m, {
          role: 'ai',
          text: out.error || 'خطای نامشخص',
          error: true,
          outOfCredits: !!out.outOfCredits
        }]);
      }
    } catch (e) {
      setMessages(m => [...m, { role: 'ai', text: 'اتصال برقرار نشد، دوباره امتحان کن', error: true }]);
    }

    setLoading(false);
  }

  if (!ready) {
    return (
      <div style={{ height: '100dvh', background: '#0f0f23', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'sans-serif' }}>
        در حال بارگذاری...
      </div>
    );
  }

  const cost = MODELS.find(m => m.id === model)?.cost || 1;

  return (
    <div dir="rtl" style={{ height: '100dvh', display: 'flex', flexDirection: 'column', background: '#0f0f23', color: 'white', fontFamily: 'sans-serif' }}>
      <header style={{ padding: '10px 12px', borderBottom: '1px solid #2a2a4a' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
          <a href="/" style={{ color: 'white', textDecoration: 'none', fontSize: '20px', fontWeight: 'bold' }}>ChatoGo</a>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ background: credits > 0 ? '#1f3d2f' : '#4a1f2a', color: credits > 0 ? '#9ff0c6' : '#ffb7c2', padding: '6px 10px', borderRadius: '9px', fontSize: '13px', fontWeight: 'bold' }}>
              {credits} کردیت
            </span>

            {plan === 'pro' && (
              <span style={{ background: '#6B3FE7', padding: '6px 9px', borderRadius: '9px', fontSize: '12px', fontWeight: 'bold' }}>ویژه</span>
            )}

            <button onClick={logout} style={{ background: 'transparent', border: '1px solid #393963', color: '#aaaac5', borderRadius: '9px', padding: '6px 10px', fontSize: '12px' }}>
              خروج
            </button>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          <select
            value={model}
            onChange={e => changeModel(e.target.value)}
            style={{ flex: 1, padding: '9px', borderRadius: '10px', border: '1px solid #2a2a4a', background: '#1a1a3e', color: 'white', fontSize: '14px' }}
          >
            {MODELS.map(m => (
              <option key={m.id} value={m.id}>{m.name} ({m.cost} کردیت)</option>
            ))}
          </select>

          <a href={TELEGRAM} target="_blank" rel="noreferrer" style={{ background: '#6B3FE7', color: 'white', padding: '9px 12px', borderRadius: '10px', textDecoration: 'none', fontSize: '13px', fontWeight: 'bold', whiteSpace: 'nowrap' }}>
            اشتراک
          </a>
        </div>
      </header>

      <div style={{ flex: 1, overflowY: 'auto', padding: '16px' }}>
        {messages.length === 0 && (
          <div style={{ textAlign: 'center', marginTop: '50px', opacity: 0.65, lineHeight: 2 }}>
            <p style={{ fontSize: '16px', margin: 0 }}>سلام! من ChatoGo هستم</p>
            <p style={{ fontSize: '13px', margin: 0 }}>{email}</p>
            <p style={{ fontSize: '13px', margin: 0 }}>هر پیام با این مدل {cost} کردیت کم می‌کند</p>
          </div>
        )}

        {messages.map((m, i) => (
          <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: m.role === 'user' ? 'flex-end' : 'flex-start', marginBottom: '12px' }}>
            <div style={{ maxWidth: '86%', padding: '10px 14px', borderRadius: '14px', background: m.role === 'user' ? '#6B3FE7' : (m.error ? '#4a1f2a' : '#1f1f3d'), whiteSpace: 'pre-wrap', lineHeight: 1.8, fontSize: '15px', wordBreak: 'break-word' }}>
              {m.text}
            </div>

            {m.note && (
              <span style={{ fontSize: '11px', opacity: 0.5, marginTop: '4px' }}>{m.note}</span>
            )}

            {m.outOfCredits && (
              <a href={TELEGRAM} target="_blank" rel="noreferrer" style={{ marginTop: '8px', background: '#6B3FE7', color: 'white', padding: '9px 14px', borderRadius: '10px', textDecoration: 'none', fontSize: '13px', fontWeight: 'bold' }}>
                تهیه اشتراک ویژه
              </a>
            )}
          </div>
        ))}

        {loading && (
          <div style={{ display: 'flex', justifyContent: 'flex-start' }}>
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
          style={{ flex: 1, padding: '12px', borderRadius: '12px', border: '1px solid #2a2a4a', background: '#1a1a3e', color: 'white', fontSize: '16px', outline: 'none' }}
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
