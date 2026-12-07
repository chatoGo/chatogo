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
const OLD_KEY = 'chatogo_chats_v1';
const OLD_ACTIVE = 'chatogo_active_chat_v1';
const MIGRATED = 'chatogo_migrated_v2';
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
.app{height:100dvh;display:flex;flex-direction:column;font-family:sans-serif;color:#18181f;background:radial-gradient(circle at 18% 12%,rgba(107,63,231,.12),transparent 26%),radial-gradient(circle at 82% 72%,rgba(255,185,122,.2),transparent 28%),linear-gradient(180deg,#fff 0%,#fff7ee 100%)}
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

function todayText(iso) {
  try {
    const d = iso ? new Date(iso) : new Date();
    return new Intl.DateTimeFormat('fa-IR', { month: 'short', day: 'numeric' }).format(d);
  } catch (e) {
    return '';
  }
}

function safeTitle(text) {
  const t = (text || '').replace(/\s+/g, ' ').trim();
  if (!t) return 'چت جدید';
  return t.length > 40 ? t.slice(0, 40) + '...' : t;
}

export default function ChatPage() {
  const router = useRouter();

  const [ready, setReady] = useState(false);
  const [userId, setUserId] = useState('');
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
  const [menu, setMenu] = useState(false);
  const [copiedIndex, setCopiedIndex] = useState(null);

  const endRef = useRef(null);
  const taRef = useRef(null);
  const pendingRef = useRef('');
  const currentRef = useRef(null);

  useEffect(() => {
    currentRef.current = currentId;
  }, [currentId]);

  async function loadChats(uid) {
    const { data } = await supabase
      .from('conversations')
      .select('id, title, updated_at')
      .eq('user_id', uid)
      .order('updated_at', { ascending: false })
      .limit(50);

    const list = Array.isArray(data) ? data : [];
    setChats(list);
    return list;
  }

  async function migrateOld(uid) {
    try {
      if (localStorage.getItem(MIGRATED)) return;

      const raw = localStorage.getItem(OLD_KEY);
      localStorage.setItem(MIGRATED, '1');

      if (!raw) return;

      const list = JSON.parse(raw);
      if (!Array.isArray(list)) return;

      const rows = list
        .filter(c => Array.isArray(c.messages) && c.messages.length > 0)
        .slice(0, 20)
        .map(c => ({
          user_id: uid,
          title: c.title || 'چت جدید',
          messages: c.messages
        }));

      if (rows.length > 0) {
        await supabase.from('conversations').insert(rows);
      }

      localStorage.removeItem(OLD_KEY);
      localStorage.removeItem(OLD_ACTIVE);
    } catch (e) {}
  }

  useEffect(() => {
    async function load() {
      const { data } = await supabase.auth.getSession();
      const session = data?.session;

      if (!session) {
        router.replace('/login');
        return;
      }

      const uid = session.user.id;
      setUserId(uid);

      try {
        const res = await fetch('/api/me', {
          headers: { Authorization: 'Bearer ' + session.access_token }
        });

        const out = await res.json();

        if (out.needLogin) {
          router.replace('/login');
          return;
        }

        setEmail(out.email || session.user.email || '');
        setCredits(typeof out.credits === 'number' ? out.credits : 0);
        setPlan(out.plan || 'free');
        setLimit(out.limit || 15);
      } catch (e) {
        setEmail(session.user.email || '');
      }

      const savedModel = localStorage.getItem('chatogo_model');
      if (savedModel && MODELS.some(m => m.id === savedModel)) {
        setModel(savedModel);
      }

      await migrateOld(uid);

      const list = await loadChats(uid);

      let pending = '';
      try {
        pending = (localStorage.getItem(PENDING) || '').trim();
        localStorage.removeItem(PENDING);
      } catch (e) {}

      if (pending) {
        pendingRef.current = pending;
        setCurrentId(null);
        setMessages([]);
      } else if (list.length > 0) {
        const { data: full } = await supabase
          .from('conversations')
          .select('id, messages')
          .eq('id', list[0].id)
          .single();

        setCurrentId(list[0].id);
        setMessages(Array.isArray(full?.messages) ? full.messages : []);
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

  function newChat() {
    if (loading) return;

    setMenu(false);

    if (currentId === null && messages.length === 0) return;

    setCurrentId(null);
    setMessages([]);
    setInput('');
  }

  async function openChat(id) {
    if (loading) return;

    setMenu(false);

    const { data } = await supabase
      .from('conversations')
      .select('id, messages')
      .eq('id', id)
      .single();

    setCurrentId(id);
    setMessages(Array.isArray(data?.messages) ? data.messages : []);
    setInput('');
  }

  async function deleteChat(id) {
    if (loading) return;

    if (!confirm('این چت حذف شود؟')) return;

    await supabase.from('conversations').delete().eq('id', id);

    const list = await loadChats(userId);

    if (id === currentId) {
      if (list.length > 0) {
        await openChat(list[0].id);
      } else {
        setCurrentId(null);
        setMessages([]);
      }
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
    } catch (e) {
      alert('کپی نشد. متن را دستی انتخاب کن.');
    }
  }

  async function setFeedback(index, value) {
    const next = messages.map((m, i) => {
      if (i !== index) return m;
      return { ...m, feedback: m.feedback === value ? '' : value };
    });

    setMessages(next);

    if (currentId) {
      try {
        await supabase
          .from('conversations')
          .update({
            messages: next,
            updated_at: new Date().toISOString()
          })
          .eq('id', currentId);

        await loadChats(userId);
      } catch (e) {}
    }
  }

  function askAgain(index) {
    let lastUser = '';

    for (let i = index - 1; i >= 0; i--) {
      if (messages[i]?.role === 'user') {
        lastUser = messages[i].text || '';
        break;
      }
    }

    if (lastUser) {
      setInput(lastUser);
      setTimeout(() => {
        taRef.current?.focus();
        grow();
      }, 50);
    }
  }

  async function saveChat(allMessages) {
    try {
      const id = currentRef.current;
      const firstUser = allMessages.find(m => m.role === 'user');
      const title = safeTitle(firstUser ? firstUser.text : '');

      if (id) {
        await supabase
          .from('conversations')
          .update({
            messages: allMessages,
            updated_at: new Date().toISOString()
          })
          .eq('id', id);
      } else {
        const { data } = await supabase
          .from('conversations')
          .insert({
            user_id: userId,
            title,
            messages: allMessages
          })
          .select('id')
          .single();

        if (data?.id) {
          setCurrentId(data.id);
          currentRef.current = data.id;
        }
      }

      await loadChats(userId);
    } catch (e) {}
  }

  async function send(preset) {
    const text = (preset !== undefined ? preset : input).trim();

    if (!text || loading) return;

    const history = messages.filter(m => !m.error);
    const withUser = [...messages, { role: 'user', text }];

    setMessages(withUser);
    setInput('');
    setLoading(true);

    if (taRef.current) {
      taRef.current.style.height = 'auto';
    }

    let finalMessages = withUser;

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
        body: JSON.stringify({
          message: text,
          history,
          model
        })
      });

      const raw = await res.text();
      let out = {};

      try {
        out = JSON.parse(raw);
      } catch (e) {}

      if (typeof out.credits === 'number') setCredits(out.credits);
      if (out.plan) setPlan(out.plan);

      if (out.needLogin) {
        router.replace('/login');
        return;
      }

      if (out.reply) {
        const note = out.fallback ? 'مدل انتخابی شلوغ بود، مدل سریع‌تر جواب داد' : '';
        finalMessages = [...withUser, { role: 'ai', text: out.reply, note }];
      } else {
        finalMessages = [
          ...withUser,
          {
            role: 'ai',
            text: out.error || 'خطای نامشخص',
            error: true,
            outOfCredits: !!out.outOfCredits
          }
        ];
      }
    } catch (e) {
      finalMessages = [
        ...withUser,
        {
          role: 'ai',
          text: 'اتصال برقرار نشد، دوباره امتحان کن',
          error: true
        }
      ];
    }

    setMessages(finalMessages);
    setLoading(false);

    const hasReply = finalMessages.some(m => m.role === 'ai' && !m.error);

    if (hasReply) {
      await saveChat(finalMessages);
    }
  }

  if (!ready) {
    return <div className="load">در حال بارگذاری...</div>;
  }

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
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
              <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"/>
            </svg>
          </button>
        </div>

        <button className="newchat" onClick={newChat}>+ چت جدید</button>

        <div className="d-label">چت‌های قبلی</div>

        <div className="list">
          {chats.map(c => (
            <div key={c.id} className={'item' + (c.id === currentId ? ' active' : '')}>
              <button className="open" onClick={() => openChat(c.id)}>
                <span className="t">{c.title || 'چت جدید'}</span>
                <span className="dt">{todayText(c.updated_at)}</span>
              </button>

              <button className="del" onClick={() => deleteChat(c.id)} aria-label="حذف">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                  <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </button>
            </div>
          ))}
        </div>

        <div className="d-foot">
          {email}
          <br />
          چت‌ها در حساب تو ذخیره می‌شوند
        </div>
      </aside>

      <header className="bar">
        <div className="bar-in">
          <div className="start">
            <button className="icon" onClick={() => setMenu(true)} aria-label="منو">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                <path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"/>
              </svg>
            </button>

            <a href="/" className="brand">
              <span className="mark">
                <svg viewBox="0 0 24 24" width="19" height="19" fill="none">
                  <path d="M12 3l2.2 4.5L19 9.1l-4.3 2.6L13.5 17 12 13.2 10.5 17l-1.2-5.3L5 9.1l4.8-1.6L12 3z" fill="white"/>
                </svg>
              </span>

              <span className="logo">چت‌اُگو</span>
            </a>
          </div>

          <div className="end">
            <span className={low ? 'chip low' : 'chip'}>{credits} / {limit}</span>

            {plan === 'pro' && <span className="pro">ویژه</span>}

            <button className="icon" onClick={newChat} aria-label="چت جدید">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"/>
              </svg>
            </button>

            <button className="icon" onClick={logout} aria-label="خروج">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none">
                <path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </button>
          </div>
        </div>

        <div className="sub">
          <select className="sel" value={model} onChange={e => changeModel(e.target.value)}>
            {MODELS.map(m => (
              <option key={m.id} value={m.id}>
                {m.short} · {m.cost} کردیت
              </option>
            ))}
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
                {IDEAS.map((t, i) => (
                  <button key={i} className="idea" onClick={() => send(t)}>
                    {t}
                  </button>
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

                    <button
                      className={'msg-action ' + (m.feedback === 'like' ? 'on' : '')}
                      onClick={() => setFeedback(i, 'like')}
                    >
                      پسندیدم
                    </button>

                    <button
                      className={'msg-action ' + (m.feedback === 'dislike' ? 'bad' : '')}
                      onClick={() => setFeedback(i, 'dislike')}
                    >
                      نپسندیدم
                    </button>

                    <button className="msg-action" onClick={() => askAgain(i)}>
                      دوباره بپرس
                    </button>
                  </div>
                )}

                {m.outOfCredits && (
                  <a className="cta" href={TELEGRAM} target="_blank" rel="noreferrer">
                    تهیه اشتراک ویژه
                  </a>
                )}
              </div>
            </div>
          ))}

          {loading && (
            <div className="row ai">
              <div className="bub" style={{ padding: 0 }}>
                <div className="typing">
                  <span className="dot" />
                  <span className="dot" />
                  <span className="dot" />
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
              onChange={e => {
                setInput(e.target.value);
                grow();
              }}
              onKeyDown={e => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  send();
                }
              }}
              placeholder="هرچی می‌خوای بپرس..."
            />

            <button className="send" onClick={() => send()} disabled={loading} aria-label="ارسال">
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
