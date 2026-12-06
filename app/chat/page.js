'use client';

import { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '../../lib/supabase';

const MODELS = [
  { id: 'gemini-3.8-flash', name: 'Google Gemini 3.8 Flash', short: 'Gemini 3.8 Flash', desc: 'سریع و متعادل، مناسب چت روزمره', cost: 1 },
  { id: 'gemini-3.5-flash-lite', name: 'Google Gemini 3.5 Flash Lite', short: 'Gemini 3.5 Lite', desc: 'خیلی سریع برای جواب‌های کوتاه', cost: 1 },
  { id: 'gemma-4-31b-it', name: 'Google Gemma 4 31B', short: 'Gemma 4 31B', desc: 'مدل متن‌باز گوگل', cost: 2 },
  { id: 'gemini-2.5-pro', name: 'Google Gemini 2.5 Pro', short: 'Gemini 2.5 Pro', desc: 'دقیق‌تر برای تحلیل و کدنویسی', cost: 3 }
];

const TELEGRAM = 'https://t.me/poyan_oGo';

const IDEAS = [
  'یک متن تبلیغاتی کوتاه برای اینستاگرام بنویس',
  'این جمله را به انگلیسی روان ترجمه کن',
  'یک برنامه مطالعه هفتگی بچین',
  'ایده اسم برای یک برند قهوه بده'
];

const css = `
*{box-sizing:border-box}
body{margin:0}
.app{
  height:100dvh;
  display:flex;
  flex-direction:column;
  font-family:sans-serif;
  color:#18181f;
  background:
    radial-gradient(circle at 18% 12%, rgba(107,63,231,.12), transparent 26%),
    radial-gradient(circle at 82% 72%, rgba(255,185,122,.2), transparent 28%),
    linear-gradient(180deg,#fff 0%,#fff7ee 100%);
}
.bar{
  border-bottom:1px solid #f0e6dc;
  background:rgba(255,255,255,.82);
  backdrop-filter:blur(12px);
}
.bar-in{
  max-width:900px;margin:0 auto;padding:10px 16px;
  display:flex;align-items:center;justify-content:space-between;gap:10px;
}
.brand{display:flex;align-items:center;gap:9px;text-decoration:none;color:#111}
.mark{
  width:36px;height:36px;border-radius:12px;
  background:linear-gradient(135deg,#6B3FE7,#ff8a3d);
  display:grid;place-items:center;
  box-shadow:0 8px 20px rgba(107,63,231,.22);
}
.logo{font-size:21px;font-weight:900;letter-spacing:-.4px}
.right{display:flex;align-items:center;gap:8px}
.chip{
  border-radius:999px;padding:7px 12px;font-size:13px;font-weight:900;
  background:#e9fff2;color:#129653;white-space:nowrap;
}
.chip.low{background:#ffefef;color:#d93a3a}
.pro{background:#6B3FE7;color:#fff;border-radius:999px;padding:7px 10px;font-size:12px;font-weight:900}
.icon-btn{
  width:36px;height:36px;border-radius:12px;border:1px solid #eee2d8;
  background:#fff;display:grid;place-items:center;color:#4a4458;
}
.sub{
  max-width:900px;margin:0 auto;padding:0 16px 10px;
  display:flex;gap:8px;align-items:center;
}
.sel{
  flex:1;appearance:none;
  border:1px solid #eee2d8;background:#fff;color:#201c2c;
  border-radius:14px;padding:11px 12px;font-size:14px;font-weight:700;
  font-family:inherit;
}
.tab{
  text-decoration:none;border:1px solid #eee2d8;background:#fff;
  color:#4a4458;border-radius:14px;padding:11px 13px;font-size:13px;font-weight:800;
  white-space:nowrap;
}
.tab.on{background:#6B3FE7;color:#fff;border-color:#6B3FE7}
.body{flex:1;overflow-y:auto}
.body-in{max-width:900px;margin:0 auto;padding:16px}
.empty{text-align:center;padding:26px 0 10px}
.empty h2{font-size:26px;margin:0 0 8px;font-weight:900;letter-spacing:-.5px}
.empty p{color:#75707f;font-size:14px;margin:0 0 18px;line-height:2}
.ideas{display:grid;grid-template-columns:1fr 1fr;gap:10px;max-width:640px;margin:0 auto}
.idea{
  background:#fff;border:1px solid #f0e9e2;border-radius:16px;
  padding:13px;font-size:13px;color:#3c3747;text-align:right;
  font-family:inherit;line-height:1.8;
  box-shadow:0 10px 26px rgba(40,25,15,.05);
}
.row{display:flex;margin-bottom:14px}
.row.me{justify-content:flex-start}
.row.ai{justify-content:flex-end}
.bub{
  max-width:86%;padding:13px 15px;border-radius:20px;
  font-size:15px;line-height:2;white-space:pre-wrap;word-break:break-word;
}
.me .bub{background:#6B3FE7;color:#fff;border-bottom-right-radius:7px}
.ai .bub{background:#fff;border:1px solid #f0e9e2;border-bottom-left-radius:7px;box-shadow:0 10px 30px rgba(40,25,15,.06)}
.err .bub{background:#fff2f2;border-color:#ffd9d9;color:#b02a2a}
.note{font-size:11px;color:#9a95a6;margin:5px 2px 0;text-align:left}
.cta{
  display:inline-block;margin-top:9px;background:#6B3FE7;color:#fff;
  text-decoration:none;padding:9px 14px;border-radius:12px;font-size:13px;font-weight:900;
}
.typing{display:flex;gap:4px;padding:14px 16px}
.dot{width:7px;height:7px;border-radius:50%;background:#c3bcd2;animation:b 1.3s infinite}
.dot:nth-child(2){animation-delay:.18s}
.dot:nth-child(3){animation-delay:.36s}
@keyframes b{0%,60%,100%{opacity:.3;transform:translateY(0)}30%{opacity:1;transform:translateY(-4px)}}
.foot{border-top:1px solid #f0e6dc;background:rgba(255,255,255,.9);backdrop-filter:blur(12px)}
.foot-in{max-width:900px;margin:0 auto;padding:12px 16px}
.box{
  background:#fff;border:1px solid #f0e8df;border-radius:24px;
  box-shadow:0 18px 50px rgba(60,35,20,.1);padding:10px 12px;
  display:flex;align-items:flex-end;gap:9px;
}
.ta{
  flex:1;border:0;outline:0;resize:none;font-family:inherit;
  font-size:16px;line-height:1.9;color:#18181f;background:transparent;
  max-height:120px;padding:8px 2px;
}
.send{
  width:44px;height:44px;border-radius:15px;border:0;flex:0 0 auto;
  background:#6B3FE7;color:#fff;display:grid;place-items:center;
}
.send:disabled{background:#d8cdf5}
.hint{text-align:center;color:#9a95a6;font-size:11px;margin:8px 0 0}
.load{height:100dvh;display:grid;place-items:center;color:#6b6676;font-family:sans-serif;background:#fff7ee}
@media(max-width:680px){
  .ideas{grid-template-columns:1fr}
  .empty h2{font-size:22px}
  .logo{font-size:19px}
}
`;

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
  const taRef = useRef(null);

  useEffect(() => {
    async function load() {
      const { data } = await supabase.auth.getSession();
      const session = data?.session;
      if (!session) { router.replace('/login'); return; }

      setEmail(session.user.email || '');

      const { data: profile } = await supabase
        .from('profiles')
        .select('credits, plan')
        .eq('id', session.user.id)
        .single();

      if (profile) { setCredits(profile.credits); setPlan(profile.plan); }

      const saved = localStorage.getItem('chatogo_model');
      if (saved && MODELS.some(m => m.id === saved)) setModel(saved);

      setReady(true);
    }
    load();
  }, [router]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  function grow() {
    const el = taRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = Math.min(el.scrollHeight, 120) + 'px';
  }

  function changeModel(id) {
    setModel(id);
    localStorage.setItem('chatogo_model', id);
  }

  async function logout() {
    await supabase.auth.signOut();
    router.replace('/login');
  }

  async function send(preset) {
    const text = (preset !== undefined ? preset : input).trim();
    if (!text || loading) return;

    const history = messages.filter(m => !m.error);
    setMessages(m => [...m, { role: 'user', text }]);
    setInput('');
    setLoading(true);
    if (taRef.current) taRef.current.style.height = 'auto';

    try {
      const { data } = await supabase.auth.getSession();
      const token = data?.session?.access_token;
      if (!token) { router.replace('/login'); return; }

      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + token },
        body: JSON.stringify({ message: text, history, model })
      });

      const raw = await res.text();
      let out = {};
      try { out = JSON.parse(raw); } catch (e) {}

      if (typeof out.credits === 'number') setCredits(out.credits);
      if (out.plan) setPlan(out.plan);
      if (out.needLogin) { router.replace('/login'); return; }

      if (out.reply) {
        const note = out.fallback ? 'مدل انتخابی شلوغ بود، مدل سریع‌تر جواب داد' : '';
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
    return <div className="load">در حال بارگذاری...</div>;
  }

  const current = MODELS.find(m => m.id === model) || MODELS[0];
  const low = credits < current.cost;

  return (
    <div dir="rtl" className="app">
      <style dangerouslySetInnerHTML={{ __html: css }} />

      <header className="bar">
        <div className="bar-in">
          <a href="/" className="brand">
            <span className="mark">
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none">
                <path d="M12 3l2.2 4.5L19 9.1l-4.3 2.6L13.5 17 12 13.2 10.5 17l-1.2-5.3L5 9.1l4.8-1.6L12 3z" fill="white"/>
              </svg>
            </span>
            <span className="logo">چت‌اُگو</span>
          </a>

          <div className="right">
            <span className={low ? 'chip low' : 'chip'}>{credits} کردیت</span>
            {plan === 'pro' && <span className="pro">ویژه</span>}
            <button className="icon-btn" onClick={logout} aria-label="خروج">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none">
                <path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </button>
          </div>
        </div>

        <div className="sub">
          <select className="sel" value={model} onChange={e => changeModel(e.target.value)}>
            {MODELS.map(m => (
              <option key={m.id} value={m.id}>{m.short} · {m.cost} کردیت</option>
            ))}
          </select>
          <span className="tab on">چت</span>
          <a className="tab" href="/image">عکس</a>
          <a className="tab" href={TELEGRAM} target="_blank" rel="noreferrer">اشتراک</a>
        </div>
      </header>

      <main className="body">
        <div className="body-in">
          {messages.length === 0 && (
            <div className="empty">
              <h2>چی می‌خوای برات انجام بدم؟</h2>
              <p>
                {email}
                <br />
                مدل فعلی: {current.name} · هر پیام {current.cost} کردیت
              </p>
              <div className="ideas">
                {IDEAS.map((t, i) => (
                  <button key={i} className="idea" onClick={() => send(t)}>{t}</button>
                ))}
              </div>
            </div>
          )}

          {messages.map((m, i) => (
            <div key={i} className={'row ' + (m.role === 'user' ? 'me' : 'ai') + (m.error ? ' err' : '')}>
              <div style={{ maxWidth: '86%' }}>
                <div className="bub">{m.text}</div>
                {m.note && <div className="note">{m.note}</div>}
                {m.outOfCredits && (
                  <a className="cta" href={TELEGRAM} target="_blank" rel="noreferrer">تهیه اشتراک ویژه</a>
                )}
              </div>
            </div>
          ))}

          {loading && (
            <div className="row ai">
              <div className="bub" style={{ padding: 0 }}>
                <div className="typing">
                  <span className="dot" /><span className="dot" /><span className="dot" />
                </div>
              </div>
            </div>
          )}

          <div ref={endRef} />
        </div>
      </main>

      <footer className="foot">
        <div className="foot-in">
          <div className="box">
            <textarea
              ref={taRef}
              className="ta"
              rows={1}
              value={input}
              onChange={e => { setInput(e.target.value); grow(); }}
              onKeyDown={e => {
                if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); }
              }}
              placeholder="هرچی می‌خوای بپرس..."
            />
            <button className="send" onClick={() => send()} disabled={loading} aria-label="ارسال">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                <path d="M12 19V5M12 5l-6 6M12 5l6 6" stroke="white" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </button>
          </div>
          <p className="hint">هر روز کردیت رایگانت دوباره پر می‌شود</p>
        </div>
      </footer>
    </div>
  );
}
