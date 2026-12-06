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
const STORE_KEY = 'chatogo_chats_v1';
const ACTIVE_KEY = 'chatogo_active_chat_v1';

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
  background:rgba(255,255,255,.86);
  backdrop-filter:blur(12px);
}
.bar-in{
  max-width:980px;margin:0 auto;padding:10px 16px;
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
  max-width:980px;margin:0 auto;padding:0 16px 10px;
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
.main{
  flex:1;
  overflow:hidden;
  display:flex;
  justify-content:center;
}
.layout{
  width:100%;
  max-width:980px;
  display:grid;
  grid-template-columns:240px 1fr;
  gap:12px;
  padding:12px 16px;
  overflow:hidden;
}
.side{
  min-height:0;
  background:rgba(255,255,255,.7);
  border:1px solid #f0e8df;
  border-radius:24px;
  padding:12px;
  box-shadow:0 16px 45px rgba(60,35,20,.07);
  display:flex;
  flex-direction:column;
}
.newchat{
  width:100%;
  border:0;
  border-radius:16px;
  background:#6B3FE7;
  color:#fff;
  padding:13px;
  font-size:14px;
  font-weight:900;
  font-family:inherit;
  display:flex;
  align-items:center;
  justify-content:center;
  gap:8px;
}
.side-title{
  font-size:12px;
  color:#8c8797;
  margin:14px 4px 8px;
  font-weight:900;
}
.chatlist{
  overflow:auto;
  display:flex;
  flex-direction:column;
  gap:7px;
  padding-bottom:4px;
}
.chatitem{
  width:100%;
  border:1px solid #f0e8df;
  background:#fff;
  color:#332d40;
  border-radius:15px;
  padding:10px 11px;
  text-align:right;
  font-family:inherit;
  font-size:13px;
  line-height:1.6;
}
.chatitem.active{
  border-color:#d7c8ff;
  background:#f6f1ff;
  color:#4a25c8;
  font-weight:900;
}
.chatdate{
  display:block;
  color:#9a95a6;
  font-size:10px;
  margin-top:3px;
  font-weight:400;
}
.clear{
  margin-top:10px;
  border:1px solid #ffd9d9;
  background:#fff2f2;
  color:#b02a2a;
  border-radius:14px;
  padding:10px;
  font-size:12px;
  font-weight:900;
  font-family:inherit;
}
.chat{
  min-width:0;
  min-height:0;
  display:flex;
  flex-direction:column;
  overflow:hidden;
}
.body{
  flex:1;
  overflow-y:auto;
  padding:4px 0 10px;
}
.empty{text-align:center;padding:34px 0 10px}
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
.foot{padding-top:4px}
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
@media(max-width:760px){
  .layout{
    display:flex;
    flex-direction:column;
    padding:10px 12px;
  }
  .side{
    flex:0 0 auto;
    border-radius:20px;
    padding:10px;
  }
  .chatlist{
    flex-direction:row;
    overflow-x:auto;
    padding-bottom:2px;
  }
  .chatitem{
    min-width:150px;
    max-width:180px;
  }
  .side-title{display:none}
  .clear{display:none}
  .ideas{grid-template-columns:1fr}
  .empty h2{font-size:22px}
  .logo{font-size:19px}
}
`;

function makeId() {
  return 'chat_' + Date.now() + '_' + Math.random().toString(16).slice(2);
}

function todayText() {
  try {
    return new Intl.DateTimeFormat('fa-IR', { month: 'short', day: 'numeric' }).format(new Date());
  } catch (e) {
    return '';
  }
}

function safeTitle(text) {
  const t = (text || '').replace(/\s+/g, ' ').trim();
  if (!t) return 'چت جدید';
  return t.length > 34 ? t.slice(0, 34) + '...' : t;
}

export default function ChatPage() {
  const router = useRouter();

  const [ready, setReady] = useState(false);
  const [email, setEmail] = useState('');
  const [credits, setCredits] = useState(0);
  const [plan, setPlan] = useState('free');
  const [limit, setLimit] = useState(15);
  const [model, setModel] = useState('gemini-3.8-flash');
  const [conversations, setConversations] = useState([]);
  const [currentId, setCurrentId] = useState('');
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);

  const endRef = useRef(null);
  const taRef = useRef(null);
  const loadedRef = useRef(false);

  useEffect(() => {
    async function load() {
      const { data } = await supabase.auth.getSession();
      const session = data?.session;
      if (!session) { router.replace('/login'); return; }

      const token = session.access_token;

      try {
        const res = await fetch('/api/me', {
          headers: { Authorization: 'Bearer ' + token }
        });
        const out = await res.json();

        if (out.needLogin) { router.replace('/login'); return; }

        setEmail(out.email || session.user.email || '');
        setCredits(typeof out.credits === 'number' ? out.credits : 0);
        setPlan(out.plan || 'free');
        setLimit(out.limit || 15);
      } catch (e) {
        setEmail(session.user.email || '');
      }

      const savedModel = localStorage.getItem('chatogo_model');
      if (savedModel && MODELS.some(m => m.id === savedModel)) setModel(savedModel);

      let list = [];
      try {
        list = JSON.parse(localStorage.getItem(STORE_KEY) || '[]');
      } catch (e) {
        list = [];
      }

      if (!Array.isArray(list) || list.length === 0) {
        const id = makeId();
        list = [{ id, title: 'چت جدید', date: todayText(), messages: [] }];
      }

      let active = localStorage.getItem(ACTIVE_KEY);
      if (!active || !list.some(c => c.id === active)) active = list[0].id;

      const current = list.find(c => c.id === active) || list[0];

      setConversations(list);
      setCurrentId(current.id);
      setMessages(Array.isArray(current.messages) ? current.messages : []);

      loadedRef.current = true;
      setReady(true);
    }

    load();
  }, [router]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  useEffect(() => {
    if (!ready || !loadedRef.current || !currentId) return;

    setConversations(prev => {
      const updated = prev.map(c => {
        if (c.id !== currentId) return c;
        let title = c.title;
        if ((!title || title === 'چت جدید') && messages.length > 0) {
          const firstUser = messages.find(m => m.role === 'user');
          if (firstUser) title = safeTitle(firstUser.text);
        }
        return { ...c, title, messages };
      });

      localStorage.setItem(STORE_KEY, JSON.stringify(updated.slice(0, 30)));
      localStorage.setItem(ACTIVE_KEY, currentId);

      return updated;
    });
  }, [messages, currentId, ready]);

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

  function newChat() {
    const id = makeId();
    const item = { id, title: 'چت جدید', date: todayText(), messages: [] };
    const next = [item, ...conversations].slice(0, 30);

    setConversations(next);
    setCurrentId(id);
    setMessages([]);
    setInput('');
    localStorage.setItem(STORE_KEY, JSON.stringify(next));
    localStorage.setItem(ACTIVE_KEY, id);
  }

  function openChat(id) {
    if (loading) return;
    const c = conversations.find(x => x.id === id);
    if (!c) return;
    setCurrentId(id);
    setMessages(Array.isArray(c.messages) ? c.messages : []);
    setInput('');
    localStorage.setItem(ACTIVE_KEY, id);
  }

  function clearChats() {
    if (!confirm('همه چت‌های ذخیره‌شده روی این دستگاه پاک شود؟')) return;
    const id = makeId();
    const list = [{ id, title: 'چت جدید', date: todayText(), messages: [] }];
    setConversations(list);
    setCurrentId(id);
    setMessages([]);
    localStorage.setItem(STORE_KEY, JSON.stringify(list));
    localStorage.setItem(ACTIVE_KEY, id);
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
            <span className={low ? 'chip low' : 'chip'}>{credits} / {limit} کردیت</span>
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

      <main className="main">
        <div className="layout">
          <aside className="side">
            <button className="newchat" onClick={newChat}>
              <span>＋</span>
              چت جدید
            </button>

            <div className="side-title">گفتگوهای این دستگاه</div>

            <div className="chatlist">
              {conversations.map(c => (
                <button
                  key={c.id}
                  className={'chatitem ' + (c.id === currentId ? 'active' : '')}
                  onClick={() => openChat(c.id)}
                >
                  {c.title || 'چت جدید'}
                  <span className="chatdate">{c.date || ''}</span>
                </button>
              ))}
            </div>

            {conversations.length > 1 && (
              <button className="clear" onClick={clearChats}>پاک کردن گفتگوها</button>
            )}
          </aside>

          <section className="chat">
            <div className="body">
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

            <footer className="foot">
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
              <p className="hint">چت‌ها فعلاً روی همین دستگاه ذخیره می‌شوند</p>
            </footer>
          </section>
        </div>
      </main>
    </div>
  );
}
