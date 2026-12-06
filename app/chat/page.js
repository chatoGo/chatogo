'use client';

import { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '../../lib/supabase';
import Markdown from './Markdown';

const MODELS = [
  { id: 'gemini-3.8-flash', name: 'Google Gemini 3.8 Flash', short: 'Gemini 3.8 Flash', cost: 1 },
  { id: 'gemini-3.5-flash-lite', name: 'Google Gemini 3.5 Flash Lite', short: 'Gemini 3.5 Lite', cost: 1 },
  { id: 'gemma-4-31b-it', name: 'Google Gemma 4 31B', short: 'Gemma 4 31B', cost: 2 },
  { id: 'gemini-2.5-pro', name: 'Google Gemini 2.5 Pro', short: 'Gemini 2.5 Pro', cost: 3 }
];

const TELEGRAM = 'https://t.me/poyan_oGo';
const STORE_KEY = 'chatogo_chats_v1';
const ACTIVE_KEY = 'chatogo_active_chat_v1';
const PENDING = 'chatogo_pending_message';

const IDEAS = [
  'یک متن تبلیغاتی کوتاه برای اینستاگرام بنویس',
  'این جمله را به انگلیسی روان ترجمه کن',
  'یک برنامه مطالعه هفتگی بچین',
  'ایده اسم برای یک برند قهوه بده'
];

const css = `
*{box-sizing:border-box}
body{margin:0}
.app{height:100dvh;display:flex;flex-direction:column;font-family:sans-serif;color:#18181f;
  background:radial-gradient(circle at 18% 12%,rgba(107,63,231,.12),transparent 26%),
  radial-gradient(circle at 82% 72%,rgba(255,185,122,.2),transparent 28%),
  linear-gradient(180deg,#fff 0%,#fff7ee 100%)}
.bar{border-bottom:1px solid #f0e6dc;background:rgba(255,255,255,.86);backdrop-filter:blur(12px)}
.bar-in{max-width:860px;margin:0 auto;padding:10px 14px;display:flex;align-items:center;justify-content:space-between;gap:8px}
.start{display:flex;align-items:center;gap:8px}
.brand{display:flex;align-items:center;gap:8px;text-decoration:none;color:#111}
.mark{width:34px;height:34px;border-radius:11px;background:linear-gradient(135deg,#6B3FE7,#ff8a3d);display:grid;place-items:center}
.logo{font-size:20px;font-weight:900}
.end{display:flex;align-items:center;gap:7px}
.chip{border-radius:999px;padding:7px 11px;font-size:12px;font-weight:900;background:#e9fff2;color:#129653;white-space:nowrap}
.chip.low{background:#ffefef;color:#d93a3a}
.pro{background:#6B3FE7;color:#fff;border-radius:999px;padding:7px 10px;font-size:12px;font-weight:900}
.icon{width:38px;height:38px;border-radius:12px;border:1px solid #eee2d8;background:#fff;display:grid;place-items:center;color:#3a3446;padding:0}
.sub{max-width:860px;margin:0 auto;padding:0 14px 10px;display:flex;gap:8px}
.sel{flex:1;min-width:0;appearance:none;border:1px solid #eee2d8;background:#fff;color:#201c2c;border-radius:14px;padding:11px 12px;font-size:14px;font-weight:700;font-family:inherit}
.tab{text-decoration:none;border:1px solid #eee2d8;background:#fff;color:#4a4458;border-radius:14px;padding:11px 13px;font-size:13px;font-weight:800;white-space:nowrap}
.tab.on{background:#6B3FE7;color:#fff;border-color:#6B3FE7}
.body{flex:1;overflow-y:auto}
.body-in{max-width:860px;margin:0 auto;padding:16px 14px}
.empty{text-align:center;padding:30px 0 10px}
.empty h2{font-size:25px;margin:0 0 8px;font-weight:900}
.empty p{color:#75707f;font-size:14px;margin:0 0 18px;line-height:2}
.ideas{display:grid;grid-template-columns:1fr 1fr;gap:10px;max-width:640px;margin:0 auto}
.idea{background:#fff;border:1px solid #f0e9e2;border-radius:16px;padding:13px;font-size:13px;color:#3c3747;text-align:right;font-family:inherit;line-height:1.8;box-shadow:0 10px 26px rgba(40,25,15,.05)}
.row{display:flex;margin-bottom:14px}
.row.me{justify-content:flex-start}
.row.ai{justify-content:flex-end}
.bub{padding:13px 15px;border-radius:20px;font-size:15px;line-height:2;white-space:pre-wrap;word-break:break-word}
.me .bub{background:#6B3FE7;color:#fff;border-bottom-right-radius:7px}
.ai .bub{background:#fff;border:1px solid #f0e9e2;border-bottom-left-radius:7px;box-shadow:0 10px 30px rgba(40,25,15,.06)}
.err .bub{background:#fff2f2;border-color:#ffd9d9;color:#b02a2a}
.note{font-size:11px;color:#9a95a6;margin:5px 2px 0;text-align:left}
.cta{display:inline-block;margin-top:9px;background:#6B3FE7;color:#fff;text-decoration:none;padding:9px 14px;border-radius:12px;font-size:13px;font-weight:900}
.typing{display:flex;gap:4px;padding:14px 16px}
.dot{width:7px;height:7px;border-radius:50%;background:#c3bcd2;animation:b 1.3s infinite}
.dot:nth-child(2){animation-delay:.18s}
.dot:nth-child(3){animation-delay:.36s}
@keyframes b{0%,60%,100%{opacity:.3}30%{opacity:1;transform:translateY(-4px)}}
.foot{border-top:1px solid #f0e6dc;background:rgba(255,255,255,.9)}
.foot-in{max-width:860px;margin:0 auto;padding:12px 14px}
.box{background:#fff;border:1px solid #f0e8df;border-radius:24px;box-shadow:0 18px 50px rgba(60,35,20,.1);padding:10px 12px;display:flex;align-items:flex-end;gap:9px}
.ta{flex:1;border:0;outline:0;resize:none;font-family:inherit;font-size:16px;line-height:1.9;color:#18181f;background:transparent;max-height:120px;padding:8px 2px}
.send{width:44px;height:44px;border-radius:15px;border:0;background:#6B3FE7;display:grid;place-items:center}
.send:disabled{background:#d8cdf5}
.overlay{position:fixed;inset:0;background:rgba(20,15,30,.35);z-index:20;opacity:0;pointer-events:none;transition:opacity .2s}
.overlay.open{opacity:1;pointer-events:auto}
.drawer{position:fixed;top:0;right:0;height:100dvh;width:300px;max-width:86vw;background:#fff;z-index:21;transform:translateX(105%);transition:transform .25s;display:flex;flex-direction:column;border-radius:24px 0 0 24px;box-shadow:-20px 0 60px rgba(40,25,15,.18)}
.drawer.open{transform:translateX(0)}
.d-head{display:flex;align-items:center;justify-content:space-between;padding:16px}
.d-title{font-size:17px;font-weight:900}
.newchat{margin:0 16px 12px;border:0;border-radius:16px;background:#6B3FE7;color:#fff;padding:14px;font-size:15px;font-weight:900;font-family:inherit}
.d-label{font-size:12px;color:#8c8797;margin:4px 18px 8px;font-weight:900}
.list{flex:1;overflow-y:auto;padding:0 12px 12px;display:flex;flex-direction:column;gap:7px}
.item{display:flex;align-items:center;gap:6px;border:1px solid #f0e8df;border-radius:15px;background:#fff;padding:4px}
.item.active{border-color:#d7c8ff;background:#f6f1ff}
.open{flex:1;min-width:0;border:0;background:transparent;text-align:right;padding:8px;font-family:inherit;font-size:13px;color:#332d40;line-height:1.6}
.item.active .open{color:#4a25c8;font-weight:900}
.t{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dt{display:block;color:#9a95a6;font-size:10px;font-weight:400}
.del{width:34px;height:34px;border:0;border-radius:11px;background:#fff2f2;color:#d93a3a;display:grid;place-items:center;flex:0 0 auto;padding:0}
.d-foot{padding:12px 16px 18px;border-top:1px solid #f3ece4;color:#9a95a6;font-size:11px;line-height:1.9;text-align:center}
.load{height:100dvh;display:grid;place-items:center;color:#6b6676;font-family:sans-serif;background:#fff7ee}
@media(max-width:600px){.ideas{grid-template-columns:1fr}.logo{font-size:18px}.empty h2{font-size:21px}}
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
  return t.length > 40 ? t.slice(0, 40) + '...' : t;
}

function emptyChat() {
  return { id: makeId(), title: 'چت جدید', date: todayText(), messages: [] };
}

export default function ChatPage() {
  const router = useRouter();

  const [ready, setReady] = useState(false);
  const [email, setEmail] = useState('');
  const [credits, setCredits] = useState(0);
  const [plan, setPlan] = useState('free');
  const [limit, setLimit] = useState(15);
  const [model, setModel] = useState('gemini-3.8-flash');
  const [chats, setChats] = useState([]);
  const [currentId, setCurrentId] = useState('');
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [menu, setMenu] = useState(false);

  const endRef = useRef(null);
  const taRef = useRef(null);
  const pendingRef = useRef('');

  function save(list, activeId) {
    localStorage.setItem(STORE_KEY, JSON.stringify(list.slice(0, 40)));
    localStorage.setItem(ACTIVE_KEY, activeId);
  }

  useEffect(() => {
    async function load() {
      const { data } = await supabase.auth.getSession();
      const session = data?.session;
      if (!session) { router.replace('/login'); return; }

      try {
        const res = await fetch('/api/me', { headers: { Authorization: 'Bearer ' + session.access_token } });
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
      try { list = JSON.parse(localStorage.getItem(STORE_KEY) || '[]'); } catch (e) { list = []; }
      if (!Array.isArray(list) || list.length === 0) list = [emptyChat()];

      let pending = '';
      try {
        pending = (localStorage.getItem(PENDING) || '').trim();
        localStorage.removeItem(PENDING);
      } catch (e) {}

      let active;

      if (pending) {
        const first = list[0];
        if (first && Array.isArray(first.messages) && first.messages.length === 0) {
          active = first.id;
        } else {
          const fresh = emptyChat();
          list = [fresh, ...list];
          active = fresh.id;
        }
        pendingRef.current = pending;
      } else {
        active = localStorage.getItem(ACTIVE_KEY);
        if (!active || !list.some(c => c.id === active)) active = list[0].id;
      }

      const cur = list.find(c => c.id === active) || list[0];

      setChats(list);
      setCurrentId(cur.id);
      setMessages(Array.isArray(cur.messages) ? cur.messages : []);
      setReady(true);
    }
    load();
  }, [router]);

  useEffect(() => {
    if (!ready || !pendingRef.current) return;
    const p = pendingRef.current;
    pendingRef.current = '';
    send(p);
  }, [ready]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  useEffect(() => {
    if (!ready || !currentId) return;
    setChats(prev => {
      const updated = prev.map(c => {
        if (c.id !== currentId) return c;
        let title = c.title;
        if ((!title || title === 'چت جدید') && messages.length > 0) {
          const first = messages.find(m => m.role === 'user');
          if (first) title = safeTitle(first.text);
        }
        return { ...c, title, messages };
      });
      save(updated, currentId);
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
    if (loading) return;
    setMenu(false);
    if (messages.length === 0) return;
    const item = emptyChat();
    const next = [item, ...chats];
    setChats(next);
    setCurrentId(item.id);
    setMessages([]);
    setInput('');
    save(next, item.id);
  }

  function openChat(id) {
    if (loading) return;
    const c = chats.find(x => x.id === id);
    if (!c) return;
    setCurrentId(id);
    setMessages(Array.isArray(c.messages) ? c.messages : []);
    setInput('');
    setMenu(false);
    localStorage.setItem(ACTIVE_KEY, id);
  }

  function deleteChat(id) {
    if (loading) return;
    if (!confirm('این چت حذف شود؟')) return;
    let next = chats.filter(c => c.id !== id);
    if (next.length === 0) next = [emptyChat()];
    let active = currentId;
    if (id === currentId) {
      active = next[0].id;
      setMessages(Array.isArray(next[0].messages) ? next[0].messages : []);
      setCurrentId(active);
    }
    setChats(next);
    save(next, active);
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
        setMessages(m => [...m, { role: 'ai', text: out.error || 'خطای نامشخص', error: true, outOfCredits: !!out.outOfCredits }]);
      }
    } catch (e) {
      setMessages(m => [...m, { role: 'ai', text: 'اتصال برقرار نشد، دوباره امتحان کن', error: true }]);
    }

    setLoading(false);
  }

  if (!ready) return <div className="load">در حال بارگذاری...</div>;

  const current = MODELS.find(m => m.id === model) || MODELS[0];
  const low = credits < current.cost;

  return (
    <div dir="rtl" className="app">
      <style dangerouslySetInnerHTML={{ __html: css }} />

      <div className={'overlay' + (menu ? ' open' : '')} onClick={() => setMenu(false)} />

      <aside className={'drawer' + (menu ? ' open' : '')}>
        <div className="d-head">
          <span className="d-title">گفتگوها</span>
          <button className="icon" onClick={() => setMenu(false)} aria-label="بستن">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"/></svg>
          </button>
        </div>

        <button className="newchat" onClick={newChat}>+ چت جدید</button>

        <div className="d-label">چت‌های قبلی</div>

        <div className="list">
          {chats.map(c => (
            <div key={c.id} className={'item' + (c.id === currentId ? ' active' : '')}>
              <button className="open" onClick={() => openChat(c.id)}>
                <span className="t">{c.title || 'چت جدید'}</span>
                <span className="dt">{c.date || ''}</span>
              </button>
              <button className="del" onClick={() => deleteChat(c.id)} aria-label="حذف">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
              </button>
            </div>
          ))}
        </div>

        <div className="d-foot">
          {email}
          <br />
          چت‌ها روی همین دستگاه ذخیره می‌شوند
        </div>
      </aside>

      <header className="bar">
        <div className="bar-in">
          <div className="start">
            <button className="icon" onClick={() => setMenu(true)} aria-label="منو">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none"><path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"/></svg>
            </button>
            <a href="/" className="brand">
              <span className="mark">
                <svg viewBox="0 0 24 24" width="19" height="19" fill="none"><path d="M12 3l2.2 4.5L19 9.1l-4.3 2.6L13.5 17 12 13.2 10.5 17l-1.2-5.3L5 9.1l4.8-1.6L12 3z" fill="white"/></svg>
              </span>
              <span className="logo">چت‌اُگو</span>
            </a>
          </div>

          <div className="end">
            <span className={low ? 'chip low' : 'chip'}>{credits} / {limit}</span>
            {plan === 'pro' && <span className="pro">ویژه</span>}
            <button className="icon" onClick={newChat} aria-label="چت جدید">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"/></svg>
            </button>
            <button className="icon" onClick={logout} aria-label="خروج">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none"><path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
            </button>
          </div>
        </div>

        <div className="sub">
          <select className="sel" value={model} onChange={e => changeModel(e.target.value)}>
            {MODELS.map(m => <option key={m.id} value={m.id}>{m.short} · {m.cost} کردیت</option>)}
          </select>
          <span className="tab on">چت</span>
          <a className="tab" href="/image">عکس</a>
          <a className="tab" href={TELEGRAM} target="_blank" rel="noreferrer">اشتراک</a>
        </div>
      </header>

      <main className="body">
        <div className="body-in">
          {messages.length === 0 && !loading && (
            <div className="empty">
              <h2>چی می‌خوای برات انجام بدم؟</h2>
              <p>مدل فعلی: {current.name} · هر پیام {current.cost} کردیت</p>
              <div className="ideas">
                {IDEAS.map((t, i) => <button key={i} className="idea" onClick={() => send(t)}>{t}</button>)}
              </div>
            </div>
          )}

          {messages.map((m, i) => (
            <div key={i} className={'row ' + (m.role === 'user' ? 'me' : 'ai') + (m.error ? ' err' : '')}>
              <div style={{ maxWidth: '86%' }}>
                <div className="bub">{m.role === 'ai' && !m.error ? <Markdown text={m.text} /> : m.text}</div>
                {m.note && <div className="note">{m.note}</div>}
                {m.outOfCredits && <a className="cta" href={TELEGRAM} target="_blank" rel="noreferrer">تهیه اشتراک ویژه</a>}
              </div>
            </div>
          ))}

          {loading && (
            <div className="row ai">
              <div className="bub" style={{ padding: 0 }}>
                <div className="typing"><span className="dot" /><span className="dot" /><span className="dot" /></div>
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
              onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } }}
              placeholder="هرچی می‌خوای بپرس..."
            />
            <button className="send" onClick={() => send()} disabled={loading} aria-label="ارسال">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none"><path d="M12 19V5M12 5l-6 6M12 5l6 6" stroke="white" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"/></svg>
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
