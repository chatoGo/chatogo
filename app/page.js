'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '../lib/supabase';

const TELEGRAM = 'https://t.me/poyan_oGo';
const PENDING = 'chatogo_pending_message';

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
.page{min-height:100dvh;font-family:sans-serif;color:#18181f;
background:radial-gradient(circle at 20% 15%,rgba(107,63,231,.13),transparent 26%),
radial-gradient(circle at 80% 70%,rgba(255,185,122,.23),transparent 28%),
linear-gradient(180deg,#fff 0%,#fff7ee 100%)}
.wrap{max-width:980px;margin:0 auto;padding:0 18px}
.nav{height:76px;display:flex;align-items:center;justify-content:space-between;gap:12px}
.nav-side{display:flex;align-items:center;gap:9px;position:relative}
.brand{display:flex;align-items:center;gap:10px;text-decoration:none;color:#111}
.mark{width:42px;height:42px;border-radius:14px;background:linear-gradient(135deg,#6B3FE7,#ff8a3d);display:grid;place-items:center;box-shadow:0 10px 25px rgba(107,63,231,.24)}
.logo-text{font-size:28px;font-weight:900;letter-spacing:-.5px}
.hicon{width:42px;height:42px;border-radius:13px;border:1px solid #eee2d8;background:#fff;display:grid;place-items:center;color:#3a3446;padding:0}
.dot-wrap{position:relative}
.dot-menu{position:absolute;top:50px;left:0;min-width:175px;background:#fff;border:1px solid #f0e8df;border-radius:18px;box-shadow:0 16px 48px rgba(40,25,15,.14);z-index:30;overflow:hidden;display:none}
.dot-menu.open{display:block}
.dot-item{display:block;width:100%;text-align:right;padding:13px 16px;font-size:14px;font-weight:800;color:#201c2c;background:transparent;border:0;border-bottom:1px solid #f6efe8;font-family:inherit;text-decoration:none}
.dot-item:last-child{border-bottom:0}
.dot-item.red{color:#b02a2a}
.alert{background:#080808;color:#fff;margin:0 -18px;padding:12px 18px;display:flex;align-items:center;justify-content:center;gap:10px;font-size:14px;line-height:1.8;text-align:center}
.hero{padding:40px 0 24px;text-align:center}
.hero h1{font-size:34px;line-height:1.35;margin:0 0 12px;font-weight:900;letter-spacing:-.8px}
.hero p{margin:0 auto;max-width:560px;color:#666273;font-size:15px;line-height:2}
.tools{margin:20px auto 18px;display:flex;justify-content:center;gap:10px;flex-wrap:wrap;max-width:760px}
.tool{display:flex;align-items:center;gap:9px;min-height:52px;padding:0 18px;border:1px solid #eee6df;border-radius:999px;color:#373241;background:rgba(255,255,255,.78);text-decoration:none;font-size:14px;font-weight:700}
.tool.active{border-color:#d9c9ff;background:#fff}
.ico{width:30px;height:30px;border-radius:10px;display:grid;place-items:center;color:#fff;flex:0 0 auto}
.purple{background:#6B3FE7}
.orange{background:#ff8a3d}
.blue{background:#2377ff}
.input-card{margin:30px auto 0;max-width:720px;background:#fff;border:1px solid #f0e8df;border-radius:28px;box-shadow:0 28px 70px rgba(60,35,20,.13);padding:14px}
.ta{width:100%;border:0;outline:0;resize:none;font-family:inherit;font-size:17px;line-height:2;color:#18181f;background:transparent;min-height:72px;padding:6px 4px;text-align:right}
.actions{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:6px}
.chip{font-size:12px;color:#8a8793;font-weight:900}
.go{border:0;border-radius:16px;background:#6B3FE7;color:#fff;padding:12px 20px;font-size:15px;font-weight:900;font-family:inherit;display:flex;align-items:center;gap:8px}
.start{display:flex;gap:12px;justify-content:center;flex-wrap:wrap;margin:16px 0 0}
.btn{text-decoration:none;border-radius:16px;padding:12px 22px;font-weight:900;font-size:14px}
.primary{background:#6B3FE7;color:#fff}
.ghost{background:#fff;color:#201c2c;border:1px solid #eee2d8}
.models{margin:36px auto 20px;max-width:840px;background:rgba(255,255,255,.66);border:1px solid #f0e4d9;border-radius:26px;padding:18px}
.models h2{font-size:20px;margin:0 0 14px;text-align:center}
.model-list{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.model{display:flex;align-items:center;justify-content:space-between;gap:10px;background:#fff;border:1px solid #f0e9e2;border-radius:18px;padding:14px}
.model strong{font-size:14px}
.model span{display:block;color:#777282;font-size:12px;margin-top:5px;line-height:1.6}
.badge{background:#e9fff2;color:#129653;border-radius:999px;padding:5px 9px;font-size:11px;font-weight:900;white-space:nowrap}
.badge.pro{background:#fff0df;color:#e36a16}
.footer{padding:30px 0 24px;color:#8b8794;text-align:center;font-size:13px}
.footer a{color:#6B3FE7;text-decoration:none;font-weight:800}
.overlay{position:fixed;inset:0;background:rgba(20,15,30,.35);z-index:20;opacity:0;pointer-events:none;transition:opacity .2s}
.overlay.open{opacity:1;pointer-events:auto}
.drawer{position:fixed;top:0;right:0;height:100dvh;width:300px;max-width:86vw;background:#fff;z-index:21;transform:translateX(105%);transition:transform .25s;display:flex;flex-direction:column;border-radius:24px 0 0 24px;box-shadow:-20px 0 60px rgba(40,25,15,.18)}
.drawer.open{transform:translateX(0)}
.d-head{display:flex;align-items:center;justify-content:space-between;padding:16px}
.d-title{font-size:17px;font-weight:900}
.icon{width:38px;height:38px;border-radius:12px;border:1px solid #eee2d8;background:#fff;display:grid;place-items:center;color:#3a3446;padding:0}
.newchat{margin:0 16px 12px;border:0;border-radius:16px;background:#6B3FE7;color:#fff;padding:14px;font-size:15px;font-weight:900;font-family:inherit;text-decoration:none;text-align:center;display:block}
.d-label{font-size:12px;color:#8c8797;margin:4px 18px 8px;font-weight:900}
.list{flex:1;overflow-y:auto;padding:0 12px 12px;display:flex;flex-direction:column;gap:7px}
.none{color:#9a95a6;font-size:12px;text-align:center;padding:16px 8px;line-height:2}
.item{display:flex;align-items:center;border:1px solid #f0e8df;border-radius:15px;background:#fff;padding:4px}
.open{flex:1;min-width:0;border:0;background:transparent;text-align:right;padding:8px;font-family:inherit;font-size:13px;color:#332d40;line-height:1.6}
.t{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dt{display:block;color:#9a95a6;font-size:10px;font-weight:400}
.d-foot{padding:12px 16px 18px;border-top:1px solid #f3ece4;color:#9a95a6;font-size:11px;line-height:1.9;text-align:center}
.d-foot a{color:#6B3FE7;text-decoration:none;font-weight:900}
@media(min-width:900px){.hero h1{font-size:46px}}
@media(max-width:680px){
.nav{height:68px}
.logo-text{font-size:25px}
.hero{padding:30px 0 18px}
.hero h1{font-size:28px}
.tool{min-height:50px;padding:0 14px;font-size:13px}
.model-list{grid-template-columns:1fr}
}
`;

function dateText(iso) {
  try {
    const d = iso ? new Date(iso) : new Date();
    return new Intl.DateTimeFormat('fa-IR', { month: 'short', day: 'numeric' }).format(d);
  } catch (e) { return ''; }
}

export default function Home() {
  const router = useRouter();
  const [text, setText] = useState('');
  const [menu, setMenu] = useState(false);
  const [dotMenu, setDotMenu] = useState(false);
  const [loggedIn, setLoggedIn] = useState(false);
  const [chats, setChats] = useState([]);
  const dotRef = useRef(null);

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

  useEffect(() => {
    async function load() {
      const { data } = await supabase.auth.getSession();
      const session = data?.session;
      if (!session) { setLoggedIn(false); return; }

      setLoggedIn(true);
      try {
        const res = await fetch('/api/conversations', {
          headers: { Authorization: 'Bearer ' + session.access_token }
        });
        const out = await res.json();
        setChats(Array.isArray(out?.conversations) ? out.conversations : []);
      } catch (e) {}
    }
    load();
  }, []);

  function handleSend() {
    const t = text.trim();
    if (t) {
      try { localStorage.setItem(PENDING, t); } catch (e) {}
    }
    router.push('/chat');
  }

  function handleKey(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  }

  async function logout() {
    await supabase.auth.signOut();
    setLoggedIn(false);
    setChats([]);
    setDotMenu(false);
  }

  return (
    <main dir="rtl" className="page">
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

        <a className="newchat" href="/chat">+ چت جدید</a>
        <div className="d-label">چت‌های قبلی</div>

        <div className="list">
          {!loggedIn && (
            <div className="none">
              برای دیدن چت‌هایت
              <br />
              اول وارد شو
            </div>
          )}

          {loggedIn && chats.length === 0 && (
            <div className="none">هنوز گفتگویی ذخیره نشده</div>
          )}

          {chats.map(c => (
            <div key={c.id} className="item">
              <a className="open" href="/chat">
                <span className="t">{c.title || 'چت جدید'}</span>
                <span className="dt">{dateText(c.updated_at)}</span>
              </a>
            </div>
          ))}
        </div>

        <div className="d-foot">
          {loggedIn
            ? <a href="/account">حساب من</a>
            : <a href="/login">ورود به حساب</a>}
        </div>
      </aside>

      <div className="wrap">
        <nav className="nav">
          <div className="nav-side">
            <button className="hicon" onClick={() => setMenu(true)} aria-label="گفتگوها">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                <path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"/>
              </svg>
            </button>
          </div>

          <a href="/" className="brand">
            <span className="mark">
              <svg viewBox="0 0 24 24" width="24" height="24" fill="none">
                <path d="M12 3l2.2 4.5L19 9.1l-4.3 2.6L13.5 17 12 13.2 10.5 17l-1.2-5.3L5 9.1l4.8-1.6L12 3z" fill="white"/>
              </svg>
            </span>
            <span className="logo-text">چت‌اُگو</span>
          </a>

          <div className="nav-side">
            <div className="dot-wrap" ref={dotRef}>
              <button className="hicon" onClick={() => setDotMenu(v => !v)} aria-label="بیشتر">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                  <circle cx="12" cy="5" r="1.5" fill="currentColor"/>
                  <circle cx="12" cy="12" r="1.5" fill="currentColor"/>
                  <circle cx="12" cy="19" r="1.5" fill="currentColor"/>
                </svg>
              </button>

              <div className={'dot-menu' + (dotMenu ? ' open' : '')}>
                <a className="dot-item" href="/chat" onClick={() => setDotMenu(false)}>چت</a>
                <a className="dot-item" href="/image" onClick={() => setDotMenu(false)}>ساخت عکس</a>
                {loggedIn && (
                  <a className="dot-item" href="/account" onClick={() => setDotMenu(false)}>حساب من</a>
                )}
                <a className="dot-item" href={TELEGRAM} target="_blank" rel="noreferrer" onClick={() => setDotMenu(false)}>اشتراک ویژه</a>
                {loggedIn
                  ? <button className="dot-item red" onClick={logout}>خروج از حساب</button>
                  : <a className="dot-item" href="/login" onClick={() => setDotMenu(false)}>ورود</a>}
              </div>
            </div>
          </div>
        </nav>

        <div className="alert">
          <span>برای تجربه بهتر، اگر سایت باز نشد یا کند بود، فیلترشکن را روشن کنید.</span>
        </div>

        <section className="hero">
          <h1>چی می‌خوای برات انجام بدم؟</h1>
          <p>فارسی بنویس، جواب بگیر یا تصویر بساز. هر روز ۱۵ کردیت رایگان داری.</p>

          <div className="tools">
            <a className="tool active" href="/chat">
              <span className="ico purple">✦</span>
              چت هوش مصنوعی
            </a>
            <a className="tool" href="/image">
              <span className="ico blue">▣</span>
              ساخت عکس
            </a>
            <a className="tool" href={TELEGRAM} target="_blank" rel="noreferrer">
              <span className="ico orange">★</span>
              اشتراک ویژه
            </a>
          </div>

          <div className="input-card">
            <textarea
              className="ta"
              value={text}
              onChange={e => setText(e.target.value)}
              onKeyDown={handleKey}
              placeholder="هرچی می‌خوای بپرس..."
              rows={2}
            />

            <div className="actions">
              <span className="chip">ثبت‌نام رایگان · ۱۵ کردیت روزانه</span>
              <button className="go" onClick={handleSend}>
                بفرست
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                  <path d="M12 19V5M12 5l-6 6M12 5l6 6" stroke="white" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </button>
            </div>
          </div>

          <div className="start">
            <a className="btn primary" href="/chat">رفتن به چت</a>
            <a className="btn ghost" href="/image">ساخت تصویر</a>
          </div>
        </section>

        <section className="models">
          <h2>مدل‌های فعال</h2>

          <div className="model-list">
            <div className="model">
              <div>
                <strong>Google Gemini 3.8 Flash</strong>
                <span>سریع، مناسب چت روزمره، نوشتن و ایده‌پردازی</span>
              </div>
              <b className="badge">۱ کردیت</b>
            </div>

            <div className="model">
              <div>
                <strong>Google Gemini 3.5 Flash Lite</strong>
                <span>خیلی سریع و کم‌هزینه برای جواب‌های کوتاه</span>
              </div>
              <b className="badge">۱ کردیت</b>
            </div>

            <div className="model">
              <div>
                <strong>Google Gemma 4 31B</strong>
                <span>مدل متن‌باز گوگل، مناسب پاسخ‌های عمومی</span>
              </div>
              <b className="badge pro">۲ کردیت</b>
            </div>

            <div className="model">
              <div>
                <strong>Google Gemini 2.5 Pro</strong>
                <span>مدل قوی‌تر برای تحلیل، کدنویسی و جواب‌های دقیق‌تر</span>
              </div>
              <b className="badge pro">۳ کردیت</b>
            </div>
          </div>
        </section>

        <footer className="footer">
          <div>حساب رایگان: ۱۵ کردیت در روز · حساب ویژه: ۱۵۰ کردیت در روز</div>
          <div>
            <a href="/chat">چت</a> · <a href="/image">تصویرسازی</a> · <a href={TELEGRAM} target="_blank" rel="noreferrer">پشتیبانی تلگرام</a> · <a href="/privacy">حریم خصوصی</a>
          </div>
        </footer>
      </div>
    </main>
  );
}
