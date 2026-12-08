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
const PENDING = 'chatogo_pending_message';

const FREE_CHARS = 8000;
const STEP_CHARS = 8000;
const MAX_CHARS = 30000;

const IDEAS = [
  'یک متن تبلیغاتی کوتاه برای اینستاگرام بنویس',
  'این جمله را به انگلیسی روان ترجمه کن',
  'یک برنامه مطالعه هفتگی بچین',
  'ایده اسم برای یک برند قهوه بده'
];

const css = `
*{box-sizing:border-box}
.drawer{background:#16141c !important;box-shadow:-20px 0 60px rgba(0,0,0,.55) !important}
.d-title{color:#f4f1f8 !important}
.drawer .icon{background:#221f2b !important;border-color:#332f3e !important;color:#cfc9da !important}
.d-label{color:#9b94aa !important}
.drawer .item{background:#211e2a !important;border-color:#332f3e !important}
.drawer .item.active{background:#2e2640 !important;border-color:#54427f !important}
.drawer .open{color:#eceaf2 !important}
.drawer .item.active .open{color:#c9b6ff !important}
.drawer .dt{color:#8f8899 !important}
.drawer .none{color:#8f8899 !important}
.drawer .del{background:#3a2026 !important;color:#ff8b8b !important}
.d-foot{color:#8f8899 !important;border-top-color:#2b2734 !important}
.d-foot a{color:#b79bff !important}
.dot-menu{background:#16141c !important;border-color:#2b2734 !important;box-shadow:0 16px 48px rgba(0,0,0,.5) !important}
.dot-item{color:#f1eef7 !important;border-bottom-color:#2b2734 !important}
.dot-item.red{color:#ff8b8b !important}
body{margin:0}
.app{height:100dvh;display:flex;flex-direction:column;font-family:sans-serif;color:#18181f;background:radial-gradient(circle at 18% 12%,rgba(107,63,231,.12),transparent 26%),radial-gradient(circle at 82% 72%,rgba(255,185,122,.2),transparent 28%),linear-gradient(180deg,#fff 0%,#fff7ee 100%)}
.bar{border-bottom:1px solid #f0e6dc;background:rgba(255,255,255,.86);backdrop-filter:blur(12px)}
.bar-in{max-width:860px;margin:0 auto;padding:10px 14px;display:flex;align-items:center;justify-content:space-between;gap:8px}
.bar-right{display:flex;align-items:center;gap:8px}
.bar-left{display:flex;align-items:center;gap:7px;position:relative}
.brand{display:flex;align-items:center;gap:8px;text-decoration:none;color:#111}
.mark{width:34px;height:34px;border-radius:11px;background:linear-gradient(135deg,#6B3FE7,#ff8a3d);display:grid;place-items:center}
.logo{font-size:20px;font-weight:900}
.chip{border-radius:999px;padding:7px 11px;font-size:12px;font-weight:900;background:#e9fff2;color:#129653;white-space:nowrap}
.chip.low{background:#ffefef;color:#d93a3a}
.pro{background:#6B3FE7;color:#fff;border-radius:999px;padding:7px 10px;font-size:12px;font-weight:900}
.icon{width:38px;height:38px;border-radius:12px;border:1px solid #eee2d8;background:#fff;display:grid;place-items:center;color:#3a3446;padding:0;flex-shrink:0}
.sub{max-width:860px;margin:0 auto;padding:0 14px 10px;display:flex;gap:8px;align-items:center}
.sel{flex:1;min-width:0;appearance:none;border:1px solid #eee2d8;background:#fff;color:#201c2c;border-radius:14px;padding:11px 12px;font-size:14px;font-weight:700;font-family:inherit}
.tab{text-decoration:none;border:1px solid #eee2d8;background:#fff;color:#4a4458;border-radius:14px;padding:11px 14px;font-size:13px;font-weight:800;white-space:nowrap}
.tab.on{background:#6B3FE7;color:#fff;border-color:#6B3FE7}
.dot-wrap{position:relative}
.dot-btn{width:38px;height:38px;border-radius:12px;border:1px solid #eee2d8;background:#fff;display:grid;place-items:center;color:#3a3446;padding:0}
.dot-menu{position:absolute;top:46px;left:0;min-width:170px;border:1px solid #f0e8df;border-radius:18px;z-index:30;overflow:hidden;display:none}
.dot-menu.open{display:block}
.dot-item{display:block;width:100%;text-align:right;padding:13px 16px;font-size:14px;font-weight:800;background:transparent;border:0;border-bottom:1px solid #f6efe8;font-family:inherit;text-decoration:none}
.dot-item:last-child{border-bottom:0}
.body{flex:1;overflow-y:auto}
.body-in{max-width:860px;margin:0 auto;padding:16px 14px}
.empty{text-align:center;padding:30px 0 10px}
.empty h2{font-size:25px;margin:0 0 8px;font-weight:900}
.empty p{color:#75707f;font-size:14px;margin:0 0 18px;line-height:2}
.ideas{display:grid;grid-template-columns:1fr 1fr;gap:10px;max-width:640px;margin:0 auto}
.idea{background:#fff;border:1px solid #f0e9e2;border-radius:16px;padding:13px;font-size:13px;color:#3c3747;text-align:right;font-family:inherit;line-height:1.8;box-shadow:0 10px 26px rgba(40,25,15,.05)}
.warn{max-width:640px;margin:0 auto 14px;background:#fff2f2;border:1px solid #ffd9d9;color:#b02a2a;border-radius:16px;padding:11px 13px;font-size:12px;line-height:1.9}
.row{display:flex;margin-bottom:14px}
.row.me{justify-content:flex-start}
.row.ai{justify-content:flex-end}
.bub{padding:13px 15px;border-radius:20px;font-size:15px;line-height:2;white-space:pre-wrap;word-break:break-word}
.me .bub{background:#6B3FE7;color:#fff;border-bottom-right-radius:7px}
.ai .bub{background:#fff;border:1px solid #f0e9e2;border-bottom-left-radius:7px;box-shadow:0 10px 30px rgba(40,25,15,.06)}
.err .bub{background:#fff2f2;border-color:#ffd9d9;color:#b02a2a}
.note{font-size:11px;color:#9a95a6;margin:5px 2px 0;text-align:left}
.msg-actions{display:flex;gap:6px;flex-wrap:wrap;margin-top:7px;justify-content:flex-start}
.msg-action{border:1px solid #eee2d8;background:#fff;color:#4a4458;border-radius:999px;padding:6px 10px;font-size:11px;font-weight:900;font-family:inherit}
.msg-action.on{background:#f6f1ff;border-color:#d7c8ff;color:#4a25c8}
.msg-action.bad{background:#fff2f2;border-color:#ffd9d9;color:#b02a2a}
.cta{display:inline-block;margin-top:9px;background:#6B3FE7;color:#fff;text-decoration:none;padding:9px 14px;border-radius:12px;font-size:13px;font-weight:900}
.typing{display:flex;gap:4px;padding:14px 16px}
.dot{width:7px;height:7px;border-radius:50%;background:#c3bcd2;animation:b 1.3s infinite}
.dot:nth-child(2){animation-delay:.18s}
.dot:nth-child(3){animation-delay:.36s}
@keyframes b{0%,60%,100%{opacity:.3}30%{opacity:1;transform:translateY(-4px)}}
.cursor{display:inline-block;width:8px;height:16px;background:#6B3FE7;border-radius:2px;margin-top:4px;animation:c 1s infinite}
@keyframes c{0%,50%{opacity:1}51%,100%{opacity:0}}
.foot{border-top:1px solid #f0e6dc;background:rgba(255,255,255,.9)}
.foot-in{max-width:860px;margin:0 auto;padding:10px 14px 12px}
.meta{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:0 6px 7px;font-size:11px;font-weight:800}
.meta-l{color:#9a95a6}
.meta-r{color:#6B3FE7}
.meta-r.warn-c{color:#d93a3a}
.box{background:#fff;border:1px solid #f0e8df;border-radius:24px;box-shadow:0 18px 50px rgba(60,35,20,.1);padding:10px 12px;display:flex;align-items:flex-end;gap:9px}
.box.over{border-color:#ffd0d0}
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
.none{color:#9a95a6;font-size:12px;text-align:center;padding:16px 8px;line-height:2}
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

function dateText(iso) {
  try {
    const d = iso ? new Date(iso) : new Date();
    return new Intl.DateTimeFormat('fa-IR', { month: 'short', day: 'numeric' }).format(d);
  } catch (e) { return ''; }
}

function safeTitle(text) {
  const t = (text || '').replace(/\s+/g, ' ').trim();
  if (!t) return 'چت جدید';
  return t.length > 40 ? t.slice(0, 40) + '...' : t;
}

function extraCost(length) {
  if (length <= FREE_CHARS) return 0;
  return Math.ceil((length - FREE_CHARS) / STEP_CHARS);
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
  const [currentId, setCurrentId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [streamText, setStreamText] = useState('');
  const [menu, setMenu] = useState(false);
  const [dotMenu, setDotMenu] = useState(false);
  const [copiedIndex, setCopiedIndex] = useState(null);
  const [saveError, setSaveError] = useState('');

  const endRef = useRef(null);
  const taRef = useRef(null);
  const pendingRef = useRef('');
  const currentRef = useRef(null);
  const dotRef = useRef(null);

  useEffect(() => { currentRef.current = currentId; }, [currentId]);

  useEffect(() => {
    function handleClick(e) {
      if (dotRef.current && !dotRef.current.contains(e.target)) setDotMenu(false);
    }
    document.addEventListener('mousedown', handleClick);
    document.addEventListener('touchstart', handleClick);
    return () => {
      document.removeEventListener('mousedown', handleClick);
      document.removeEventListener('touchstart', handleClick);
    };
  }, []);

  async function token() {
    const { data } = await supabase.auth.getSession();
    return data?.session?.access_token || '';
  }

  async function api(path, options) {
    const t = await token();
    if (!t) { router.replace('/login'); return null; }

    const res = await fetch('/api/conversations' + (path || ''), {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer ' + t,
        ...(options?.headers || {})
      }
    });

    const raw = await res.text();
    let out = {};
    try { out = JSON.parse(raw); } catch (e) {}
    if (out?.needLogin) { router.replace('/login'); return null; }
    return out;
  }

  async function loadChats() {
    const out = await api('', { method: 'GET' });
    const list = Array.isArray(out?.conversations) ? out.conversations : [];
    setChats(list);
    return list;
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
      } catch (e) { setEmail(session.user.email || ''); }

      const savedModel = localStorage.getItem('chatogo_model');
      if (savedModel && MODELS.some(m => m.id === savedModel)) setModel(savedModel);

      const list = await loadChats();

      let pending = '';
      try { pending = (localStorage.getItem(PENDING) || '').trim(); localStorage.removeItem(PENDING); } catch (e) {}

      if (pending) {
        pendingRef.current = pending;
        setCurrentId(null);
        setMessages([]);
      } else if (list.length > 0) {
        const out = await api('?id=' + list[0].id, { method: 'GET' });
        if (out?.conversation) {
          setCurrentId(out.conversation.id);
          setMessages(Array.isArray(out.conversation.messages) ? out.conversation.messages : []);
        }
      }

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
    endRef.current?.scrollIntoView({ behavior: streamText ? 'auto' : 'smooth' });
  }, [messages, loading, streamText]);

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
    if (currentId === null && messages.length === 0) return;
    setCurrentId(null);
    setMessages([]);
    setInput('');
    setSaveError('');
  }

  async function openChat(id) {
    if (loading) return;
    setMenu(false);
    const out = await api('?id=' + id, { method: 'GET' });
    if (out?.conversation) {
      setCurrentId(out.conversation.id);
      setMessages(Array.isArray(out.conversation.messages) ? out.conversation.messages : []);
      setInput('');
      setSaveError('');
    }
  }

  async function deleteChat(id) {
    if (loading) return;
    if (!confirm('این چت حذف شود؟')) return;
    await api('?id=' + id, { method: 'DELETE' });
    const list = await loadChats();
    if (id === currentId) {
      if (list.length > 0) { await openChat(list[0].id); }
      else { setCurrentId(null); setMessages([]); }
    }
  }

  async function logout() {
    await supabase.auth.signOut();
    router.replace('/login');
  }

  async function copyAnswer(text, index) {
    try {
      await navigator.clipboard.writeText(text || '');
      setCopiedIndex(index);
      setTimeout(() => setCopiedIndex(null), 1400);
    } catch (e) { alert('کپی نشد. متن را دستی انتخاب کن.'); }
  }

  async function setFeedback(index, value) {
    const next = messages.map((m, i) => {
      if (i !== index) return m;
      return { ...m, feedback: m.feedback === value ? '' : value };
    });
    setMessages(next);
    const id = currentRef.current;
    if (id) await api('', { method: 'PUT', body: JSON.stringify({ id, messages: next }) });
  }

  function askAgain(index) {
    let lastUser = '';
    for (let i = index - 1; i >= 0; i--) {
      if (messages[i]?.role === 'user') { lastUser = messages[i].text || ''; break; }
    }
    if (lastUser) {
      setInput(lastUser);
      setTimeout(() => { taRef.current?.focus(); grow(); }, 50);
    }
  }

  async function saveChat(allMessages) {
    const id = currentRef.current;
    const firstUser = allMessages.find(m => m.role === 'user');
    const title = safeTitle(firstUser ? firstUser.text : '');

    if (id) {
      const out = await api('', { method: 'PUT', body: JSON.stringify({ id, title, messages: allMessages }) });
      if (out?.error) { setSaveError('گفتگو ذخیره نشد: ' + out.error); return; }
    } else {
      const out = await api('', { method: 'POST', body: JSON.stringify({ title, messages: allMessages }) });
      if (out?.error || !out?.conversation?.id) {
        setSaveError('گفتگو ذخیره نشد: ' + (out?.error || 'خطای نامشخص'));
        return;
      }
      setCurrentId(out.conversation.id);
      currentRef.current = out.conversation.id;
    }
    setSaveError('');
    await loadChats();
  }

  async function readStream(res) {
    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buf = '';
    let text = '';
    let fallback = false;
    let error = '';

    function handle(line) {
      if (!line || !line.trim()) return;
      let ev;
      try { ev = JSON.parse(line); } catch (e) { return; }
      if (typeof ev.credits === 'number') setCredits(ev.credits);
      if (ev.plan) setPlan(ev.plan);
      if (ev.type === 'chunk') text += ev.text || '';
      if (ev.type === 'done') fallback = !!ev.fallback;
      if (ev.type === 'error') error = ev.error || 'خطای نامشخص';
    }

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buf += decoder.decode(value, { stream: true });
      const lines = buf.split('\n');
      buf = lines.pop();
      lines.forEach(handle);
      setStreamText(text);
    }
    handle(buf);
    return { text, fallback, error };
  }

  async function send(preset) {
    const text = (preset !== undefined ? preset : input).trim();
    if (!text || loading) return;
    if (text.length > MAX_CHARS) {
      setSaveError('پیامت خیلی طولانیه. حداکثر ' + MAX_CHARS + ' کاراکتر. متن را در چند پیام جدا بفرست.');
      return;
    }

    const history = messages.filter(m => !m.error);
    const withUser = [...messages, { role: 'user', text }];

    setMessages(withUser);
    setInput('');
    setLoading(true);
    setStreamText('');
    setSaveError('');

    if (taRef.current) taRef.current.style.height = 'auto';

    let finalMessages = withUser;

    try {
      const t = await token();
      if (!t) { router.replace('/login'); return; }

      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + t },
        body: JSON.stringify({ message: text, history, model, stream: true })
      });

      const type = res.headers.get('content-type') || '';

      if (res.ok && res.body && type.includes('ndjson')) {
        const result = await readStream(res);
        if (result.text.trim()) {
          const note = result.fallback ? 'مدل انتخابی شلوغ بود، مدل سریع‌تر جواب داد' : '';
          finalMessages = [...withUser, { role: 'ai', text: result.text, note }];
        } else {
          finalMessages = [...withUser, { role: 'ai', text: result.error || 'خطای نامشخص', error: true }];
        }
      } else {
        const raw = await res.text();
        let out = {};
        try { out = JSON.parse(raw); } catch (e) {}
        if (typeof out.credits === 'number') setCredits(out.credits);
        if (out.plan) setPlan(out.plan);
        if (out.needLogin) { router.replace('/login'); return; }
        if (out.reply) {
          const note = out.fallback ? 'مدل انتخابی شلوغ بود، مدل سریع‌تر جواب داد' : '';
          finalMessages = [...withUser, { role: 'ai', text: out.reply, note }];
        } else {
          finalMessages = [...withUser, { role: 'ai', text: out.error || 'خطای نامشخص', error: true, outOfCredits: !!out.outOfCredits }];
        }
      }
    } catch (e) {
      finalMessages = [...withUser, { role: 'ai', text: 'اتصال برقرار نشد، دوباره امتحان کن', error: true }];
    }

    setStreamText('');
    setMessages(finalMessages);
    setLoading(false);

    const hasReply = finalMessages.some(m => m.role === 'ai' && !m.error);
    if (hasReply) await saveChat(finalMessages);
  }

  if (!ready) return <div className="load">در حال بارگذاری...</div>;

  const current = MODELS.find(m => m.id === model) || MODELS[0];
  const low = credits < current.cost;

  const len = input.length;
  const extra = extraCost(len);
  const totalCost = current.cost + extra;
  const over = len > MAX_CHARS;
  const nearMax = len > MAX_CHARS - 3000;

  return (
    <div dir="rtl" className="app">
      <style dangerouslySetInnerHTML={{ __html: css }} />

      <div className={'overlay' + (menu ? ' open' : '')} onClick={() => setMenu(false)} />

      <aside className={'drawer' + (menu ? ' open' : '')}>
        <div className="d-head">
          <span className="d-title">گفتگوها</span>
          <button className="icon" onClick={() => setMenu(false)} aria-label="بستن">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
              <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"/>
            </svg>
          </button>
        </div>

        <button className="newchat" onClick={newChat}>+ چت جدید</button>
        <div className="d-label">چت‌های قبلی</div>

        <div className="list">
          {chats.length === 0 && <div className="none">هنوز گفتگویی ذخیره نشده</div>}
          {chats.map(c => (
            <div key={c.id} className={'item' + (c.id === currentId ? ' active' : '')}>
              <button className="open" onClick={() => openChat(c.id)}>
                <span className="t">{c.title || 'چت جدید'}</span>
                <span className="dt">{dateText(c.updated_at)}</span>
              </button>
              <button className="del" onClick={() => deleteChat(c.id)} aria-label="حذف">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                  <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </button>
            </div>
          ))}
        </div>

        <div className="d-foot">{email}</div>
      </aside>

      <header className="bar">
        <div className="bar-in">
          <div className="bar-right">
            <button className="icon" onClick={() => setMenu(true)} aria-label="گفتگوها">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                <path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"/>
              </svg>
            </button>
          </div>

          <a href="/" className="brand">
            <span className="mark">
              <svg viewBox="0 0 24 24" width="19" height="19" fill="none">
                <path d="M12 3l2.2 4.5L19 9.1l-4.3 2.6L13.5 17 12 13.2 10.5 17l-1.2-5.3L5 9.1l4.8-1.6L12 3z" fill="white"/>
              </svg>
            </span>
            <span className="logo">چت‌اُگو</span>
          </a>

          <div className="bar-left">
            <span className={low ? 'chip low' : 'chip'}>{credits} / {limit}</span>
            {plan === 'pro' && <span className="pro">ویژه</span>}

            <div className="dot-wrap" ref={dotRef}>
              <button className="dot-btn" onClick={() => setDotMenu(v => !v)} aria-label="بیشتر">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                  <circle cx="12" cy="5" r="1.5" fill="currentColor"/>
                  <circle cx="12" cy="12" r="1.5" fill="currentColor"/>
                  <circle cx="12" cy="19" r="1.5" fill="currentColor"/>
                </svg>
              </button>

              <div className={'dot-menu' + (dotMenu ? ' open' : '')}>
                <button className="dot-item" onClick={() => { setDotMenu(false); newChat(); }}>
                  + چت جدید
                </button>
                <a className="dot-item" href="/image" onClick={() => setDotMenu(false)}>
                  ساخت عکس
                </a>
                <a className="dot-item" href="/account" onClick={() => setDotMenu(false)}>
                  حساب من
                </a>
                <a className="dot-item" href={TELEGRAM} target="_blank" rel="noreferrer" onClick={() => setDotMenu(false)}>
                  اشتراک ویژه
                </a>
                <button className="dot-item red" onClick={() => { setDotMenu(false); logout(); }}>
                  خروج از حساب
                </button>
              </div>
            </div>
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
        </div>
      </header>

      <main className="body">
        <div className="body-in">
          {saveError && <div className="warn">{saveError}</div>}

          {messages.length === 0 && !loading && (
            <div className="empty">
              <h2>چی می‌خوای برات انجام بدم؟</h2>
              <p>مدل فعلی: {current.name} · هر پیام {current.cost} کردیت</p>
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
                <div className="bub">
                  {m.role === 'ai' && !m.error ? <Markdown text={m.text} /> : m.text}
                </div>
                {m.note && <div className="note">{m.note}</div>}
                {m.role === 'ai' && !m.error && (
                  <div className="msg-actions">
                    <button className="msg-action" onClick={() => copyAnswer(m.text, i)}>
                      {copiedIndex === i ? 'کپی شد' : 'کپی پاسخ'}
                    </button>
                    <button className={'msg-action ' + (m.feedback === 'like' ? 'on' : '')} onClick={() => setFeedback(i, 'like')}>پسندیدم</button>
                    <button className={'msg-action ' + (m.feedback === 'dislike' ? 'bad' : '')} onClick={() => setFeedback(i, 'dislike')}>نپسندیدم</button>
                    <button className="msg-action" onClick={() => askAgain(i)}>دوباره بپرس</button>
                  </div>
                )}
                {m.outOfCredits && (
                  <a className="cta" href={TELEGRAM} target="_blank" rel="noreferrer">تهیه اشتراک ویژه</a>
                )}
              </div>
            </div>
          ))}

          {loading && streamText && (
            <div className="row ai">
              <div style={{ maxWidth: '86%' }}>
                <div className="bub">
                  <Markdown text={streamText} />
                  <span className="cursor" />
                </div>
              </div>
            </div>
          )}

          {loading && !streamText && (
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
          {len > 0 && (
            <div className="meta">
              <span className="meta-l">{len.toLocaleString('fa-IR')} کاراکتر</span>
              <span className={over || nearMax ? 'meta-r warn-c' : 'meta-r'}>
                {over
                  ? 'خیلی طولانی، کوتاه‌ترش کن'
                  : extra > 0
                    ? 'پیام بلند · ' + totalCost + ' کردیت'
                    : totalCost + ' کردیت'}
              </span>
            </div>
          )}

          <div className={'box' + (over ? ' over' : '')}>
            <textarea
              ref={taRef}
              className="ta"
              rows={1}
              value={input}
              onChange={e => { setInput(e.target.value); grow(); }}
              onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } }}
              placeholder="هرچی می‌خوای بپرس..."
            />
            <button className="send" onClick={() => send()} disabled={loading || over} aria-label="ارسال">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                <path d="M12 19V5M12 5l-6 6M12 5l6 6" stroke="white" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
