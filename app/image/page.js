'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '../../lib/supabase';

const TELEGRAM = 'https://t.me/poyan_oGo';
const COST = 3;

const IDEAS = [
  'گربه فضانورد روی ماه، سبک سینمایی',
  'شهر آینده با نورهای نئون در شب',
  'پرتره یک مرد جوان در نور غروب',
  'کافه دنج بارانی، نقاشی آبرنگ',
  'اژدهای طلایی بر فراز کوه برفی',
  'یک فنجان قهوه روی میز چوبی، نور نرم'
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
.app{min-height:100dvh;display:flex;flex-direction:column;font-family:sans-serif;color:#18181f;
  background:radial-gradient(circle at 18% 12%,rgba(107,63,231,.12),transparent 26%),
  radial-gradient(circle at 82% 72%,rgba(255,185,122,.2),transparent 28%),
  linear-gradient(180deg,#fff 0%,#fff7ee 100%)}
.bar{border-bottom:1px solid #f0e6dc;background:rgba(255,255,255,.86);backdrop-filter:blur(12px);position:sticky;top:0;z-index:5}
.bar-in{max-width:860px;margin:0 auto;padding:10px 14px;display:flex;align-items:center;justify-content:space-between;gap:8px}
.bar-right{display:flex;align-items:center;gap:8px}
.bar-left{display:flex;align-items:center;gap:7px;position:relative}
.brand{display:flex;align-items:center;gap:8px;text-decoration:none;color:#111}
.mark{width:34px;height:34px;border-radius:11px;background:linear-gradient(135deg,#6B3FE7,#ff8a3d);display:grid;place-items:center}
.logo{font-size:20px;font-weight:900}
.chip{border-radius:999px;padding:7px 11px;font-size:12px;font-weight:900;background:#e9fff2;color:#129653;white-space:nowrap}
.chip.low{background:#ffefef;color:#d93a3a}
.pro{background:#6B3FE7;color:#fff;border-radius:999px;padding:7px 10px;font-size:12px;font-weight:900}
.sub{max-width:860px;margin:0 auto;padding:0 14px 10px;display:flex;gap:8px}
.tab{text-decoration:none;border:1px solid #eee2d8;background:#fff;color:#4a4458;border-radius:14px;padding:11px 14px;font-size:13px;font-weight:800;flex:1;text-align:center}
.tab.on{background:#6B3FE7;color:#fff;border-color:#6B3FE7}
.dot-wrap{position:relative}
.dot-btn{width:38px;height:38px;border-radius:12px;border:1px solid #eee2d8;background:#fff;display:grid;place-items:center;color:#3a3446;padding:0}
.dot-menu{position:absolute;top:46px;left:0;min-width:170px;border:1px solid #f0e8df;border-radius:18px;z-index:30;overflow:hidden;display:none}
.dot-menu.open{display:block}
.dot-item{display:block;width:100%;text-align:right;padding:13px 16px;font-size:14px;font-weight:800;background:transparent;border:0;border-bottom:1px solid #f6efe8;font-family:inherit;text-decoration:none}
.dot-item:last-child{border-bottom:0}
.body{flex:1}
.body-in{max-width:860px;margin:0 auto;padding:18px 14px 30px}
.head{text-align:center;margin-bottom:16px}
.head h1{font-size:26px;margin:0 0 8px;font-weight:900}
.head p{color:#75707f;font-size:14px;margin:0;line-height:2}
.quota{max-width:520px;margin:0 auto 16px;background:#fff;border:1px solid #f0e8df;border-radius:20px;padding:13px 15px;box-shadow:0 12px 34px rgba(60,35,20,.07)}
.quota-top{display:flex;align-items:center;justify-content:space-between;gap:10px;font-size:13px;font-weight:900}
.quota-left{color:#4a4458}
.quota-num{color:#6B3FE7}
.quota-num.full{color:#d93a3a}
.meter{height:9px;background:#f3eee9;border-radius:999px;overflow:hidden;margin-top:10px}
.fill{height:100%;background:linear-gradient(90deg,#6B3FE7,#ff8a3d);border-radius:999px;transition:width .3s}
.fill.full{background:#e59a9a}
.quota-note{color:#9a95a6;font-size:11px;margin:8px 0 0;line-height:1.8}
.card{background:#fff;border:1px solid #f0e8df;border-radius:26px;box-shadow:0 18px 50px rgba(60,35,20,.1);padding:16px}
.ta{width:100%;border:0;outline:0;resize:none;font-family:inherit;font-size:16px;line-height:2;color:#18181f;background:transparent;min-height:76px;padding:4px 2px}
.ideas{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}
.idea{background:#fff7ee;border:1px solid #f3e6d8;border-radius:999px;padding:9px 13px;font-size:12px;color:#5c5668;font-family:inherit}
.go{width:100%;margin-top:14px;border:0;border-radius:18px;background:#6B3FE7;color:#fff;padding:15px;font-size:16px;font-weight:900;font-family:inherit;display:flex;align-items:center;justify-content:center;gap:9px}
.go:disabled{background:#d8cdf5}
.err{margin-top:14px;background:#fff2f2;border:1px solid #ffd9d9;color:#b02a2a;border-radius:18px;padding:14px;font-size:14px;line-height:2}
.okmsg{margin-top:14px;background:#e9fff2;border:1px solid #c9f5dd;color:#12884d;border-radius:18px;padding:12px 14px;font-size:13px;line-height:1.9}
.cta{display:inline-block;margin-top:10px;background:#6B3FE7;color:#fff;text-decoration:none;padding:10px 15px;border-radius:12px;font-size:13px;font-weight:900}
.wait{margin-top:16px;background:#fff;border:1px solid #f0e9e2;border-radius:24px;padding:26px;text-align:center;color:#75707f;font-size:14px;line-height:2}
.spin{width:34px;height:34px;margin:0 auto 12px;border-radius:50%;border:3px solid #ece4f8;border-top-color:#6B3FE7;animation:sp .9s linear infinite}
@keyframes sp{to{transform:rotate(360deg)}}
.out{margin-top:16px}
.frame{background:#fff;border:1px solid #f0e9e2;border-radius:24px;padding:10px;box-shadow:0 18px 50px rgba(60,35,20,.1)}
.frame img{width:100%;border-radius:17px;display:block}
.used{margin-top:10px;background:#fff7ee;border:1px solid #f3e6d8;border-radius:16px;padding:12px;font-size:12px;color:#6c6578;line-height:1.9;direction:ltr;text-align:left;word-break:break-word}
.save{display:block;text-align:center;margin-top:10px;background:#fff;border:1px solid #eee2d8;color:#201c2c;text-decoration:none;padding:13px;border-radius:16px;font-size:14px;font-weight:900}
.tip{text-align:center;color:#9a95a6;font-size:12px;margin:12px 0 0;line-height:2}
.hist{margin-top:26px}
.hist-head{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:12px}
.hist-title{font-size:18px;font-weight:900}
.hist-sub{font-size:12px;color:#8c8797;font-weight:800}
.grid{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.item{background:#fff;border:1px solid #f0e9e2;border-radius:22px;padding:9px;box-shadow:0 12px 32px rgba(60,35,20,.07)}
.item img{width:100%;aspect-ratio:1/1;border-radius:16px;object-fit:cover;display:block;background:#fff7ee}
.item-prompt{font-size:11px;color:#6c6578;line-height:1.8;margin:8px 2px 0;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.item-actions{display:grid;grid-template-columns:1fr 1fr;gap:7px;margin-top:8px}
.item-a,.item-del{border:1px solid #eee2d8;background:#fff;color:#201c2c;text-decoration:none;text-align:center;padding:9px;border-radius:13px;font-size:12px;font-weight:900;font-family:inherit}
.item-del{background:#fff2f2;border-color:#ffd9d9;color:#b02a2a}
.empty{background:#fff;border:1px solid #f0e9e2;border-radius:22px;padding:20px;text-align:center;color:#9a95a6;font-size:13px;line-height:2}
.load{height:100dvh;display:grid;place-items:center;color:#6b6676;font-family:sans-serif;background:#fff7ee}
@media(max-width:600px){.head h1{font-size:22px}.logo{font-size:18px}.grid{grid-template-columns:1fr}}
`;

function dateText(iso) {
  try {
    return new Intl.DateTimeFormat('fa-IR', { month: 'short', day: 'numeric' }).format(new Date(iso));
  } catch (e) { return ''; }
}

export default function ImagePage() {
  const router = useRouter();

  const [ready, setReady] = useState(false);
  const [credits, setCredits] = useState(0);
  const [plan, setPlan] = useState('free');
  const [limit, setLimit] = useState(15);
  const [prompt, setPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [imageUrl, setImageUrl] = useState('');
  const [usedPrompt, setUsedPrompt] = useState('');
  const [error, setError] = useState('');
  const [historyError, setHistoryError] = useState('');
  const [historyMessage, setHistoryMessage] = useState('');
  const [outOfCredits, setOutOfCredits] = useState(false);
  const [outOfImages, setOutOfImages] = useState(false);
  const [images, setImages] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [deleting, setDeleting] = useState('');
  const [dotMenu, setDotMenu] = useState(false);

  const [imageUsed, setImageUsed] = useState(0);
  const [imageLimit, setImageLimit] = useState(3);

  const taRef = useRef(null);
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

  async function token() {
    const { data } = await supabase.auth.getSession();
    return data?.session?.access_token || '';
  }

  function applyUsage(out) {
    if (typeof out?.imageUsed === 'number') setImageUsed(out.imageUsed);
    if (typeof out?.imageLimit === 'number') setImageLimit(out.imageLimit);
  }

  async function loadQuota() {
    try {
      const t = await token();
      if (!t) return;

      const res = await fetch('/api/image', {
        headers: { Authorization: 'Bearer ' + t }
      });

      const raw = await res.text();
      let out = {};
      try { out = JSON.parse(raw); } catch (e) {}

      if (out?.imageUsage) {
        setImageUsed(out.imageUsage.used ?? 0);
        setImageLimit(out.imageUsage.limit ?? 3);
      }
    } catch (e) {}
  }

  async function loadHistory() {
    setHistoryLoading(true);
    setHistoryError('');
    try {
      const t = await token();
      if (!t) { router.replace('/login'); return; }
      const res = await fetch('/api/images', { headers: { Authorization: 'Bearer ' + t } });
      const raw = await res.text();
      let out = {};
      try { out = JSON.parse(raw); } catch (e) {}
      if (out.needLogin) { router.replace('/login'); return; }
      if (out.error) { setHistoryError(out.error); }
      else { setImages(Array.isArray(out.images) ? out.images : []); }
    } catch (e) { setHistoryError('تاریخچه عکس‌ها خوانده نشد'); }
    setHistoryLoading(false);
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
        setCredits(typeof out.credits === 'number' ? out.credits : 0);
        setPlan(out.plan || 'free');
        setLimit(out.limit || 15);
      } catch (e) {}

      await loadQuota();
      await loadHistory();
      setReady(true);
    }
    load();
  }, [router]);

  async function logout() {
    await supabase.auth.signOut();
    router.replace('/login');
  }

  async function saveToHistory(originalPrompt, dataUrl) {
    if (!dataUrl || !dataUrl.startsWith('data:image/')) {
      setHistoryError('عکس ساخته شد، ولی فرمتش برای ذخیره مناسب نبود');
      return;
    }
    setHistoryError('');
    setHistoryMessage('در حال ذخیره در تاریخچه...');
    try {
      const t = await token();
      if (!t) { router.replace('/login'); return; }
      const res = await fetch('/api/images', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + t },
        body: JSON.stringify({ prompt: originalPrompt, imageData: dataUrl })
      });
      const raw = await res.text();
      let out = {};
      try { out = JSON.parse(raw); } catch (e) {}
      if (out.needLogin) { router.replace('/login'); return; }
      if (out.success && out.image) {
        setImages(prev => [out.image, ...prev].slice(0, 60));
        setImageUrl(out.image.url || dataUrl);
        setHistoryMessage('عکس در تاریخچه ذخیره شد');
        setTimeout(() => setHistoryMessage(''), 1800);
      } else {
        setHistoryMessage('');
        setHistoryError(out.error || 'عکس ساخته شد، ولی در تاریخچه ذخیره نشد');
      }
    } catch (e) {
      setHistoryMessage('');
      setHistoryError('عکس ساخته شد، ولی ذخیره انجام نشد');
    }
  }

  async function deleteImage(id) {
    if (!id || deleting) return;
    if (!confirm('این عکس از تاریخچه حذف شود؟')) return;
    setDeleting(id);
    setHistoryError('');
    try {
      const t = await token();
      if (!t) { router.replace('/login'); return; }
      const res = await fetch('/api/images?id=' + encodeURIComponent(id), {
        method: 'DELETE',
        headers: { Authorization: 'Bearer ' + t }
      });
      const raw = await res.text();
      let out = {};
      try { out = JSON.parse(raw); } catch (e) {}
      if (out.success) { setImages(prev => prev.filter(x => x.id !== id)); }
      else { setHistoryError(out.error || 'عکس حذف نشد'); }
    } catch (e) { setHistoryError('اتصال برقرار نشد'); }
    setDeleting('');
  }

  async function generate() {
    const text = prompt.trim();
    if (!text || loading) return;

    setLoading(true);
    setError('');
    setHistoryError('');
    setHistoryMessage('');
    setOutOfCredits(false);
    setOutOfImages(false);
    setImageUrl('');
    setUsedPrompt('');

    try {
      const t = await token();
      if (!t) { router.replace('/login'); return; }

      const res = await fetch('/api/image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + t },
        body: JSON.stringify({ prompt: text })
      });

      const raw = await res.text();
      let out = {};
      try { out = JSON.parse(raw); } catch (e) {}

      if (typeof out.credits === 'number') setCredits(out.credits);
      if (out.plan) setPlan(out.plan);
      applyUsage(out);

      if (out.needLogin) { router.replace('/login'); return; }

      if (out.imageUrl) {
        setImageUrl(out.imageUrl);
        setUsedPrompt(out.usedPrompt || '');
        await saveToHistory(text, out.imageUrl);
      } else {
        setError(out.error || 'خطای نامشخص');
        setOutOfCredits(!!out.outOfCredits);
        setOutOfImages(!!out.outOfImages);
      }
    } catch (e) {
      setError('اتصال برقرار نشد، دوباره امتحان کن');
    }

    setLoading(false);
  }

  if (!ready) return <div className="load">در حال بارگذاری...</div>;

  const low = credits < COST;
  const remaining = Math.max(imageLimit - imageUsed, 0);
  const quotaFull = remaining <= 0;
  const percent = imageLimit > 0 ? Math.min(100, Math.round((imageUsed / imageLimit) * 100)) : 0;

  return (
    <div dir="rtl" className="app">
      <style dangerouslySetInnerHTML={{ __html: css }} />

      <header className="bar">
        <div className="bar-in">
          <div className="bar-right">
            <a href="/" className="brand">
              <span className="mark">
                <svg viewBox="0 0 24 24" width="19" height="19" fill="none">
                  <path d="M12 3l2.2 4.5L19 9.1l-4.3 2.6L13.5 17 12 13.2 10.5 17l-1.2-5.3L5 9.1l4.8-1.6L12 3z" fill="white"/>
                </svg>
              </span>
              <span className="logo">چت‌اُگو</span>
            </a>
          </div>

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
                <a className="dot-item" href="/chat" onClick={() => setDotMenu(false)}>چت</a>
                <a className="dot-item" href="/account" onClick={() => setDotMenu(false)}>حساب من</a>
                <a className="dot-item" href={TELEGRAM} target="_blank" rel="noreferrer" onClick={() => setDotMenu(false)}>اشتراک ویژه</a>
                <button className="dot-item red" onClick={() => { setDotMenu(false); logout(); }}>خروج از حساب</button>
              </div>
            </div>
          </div>
        </div>

        <div className="sub">
          <a className="tab" href="/chat">چت</a>
          <span className="tab on">ساخت عکس</span>
        </div>
      </header>

      <main className="body">
        <div className="body-in">
          <div className="head">
            <h1>چه عکسی برات بسازم؟</h1>
            <p>توضیحت را فارسی بنویس. هر تصویر {COST} کردیت کم می‌کند.</p>
          </div>

          <div className="quota">
            <div className="quota-top">
              <span className="quota-left">عکس امروز</span>
              <span className={quotaFull ? 'quota-num full' : 'quota-num'}>
                {imageUsed} از {imageLimit}
              </span>
            </div>

            <div className="meter">
              <div className={quotaFull ? 'fill full' : 'fill'} style={{ width: percent + '%' }} />
            </div>

            <p className="quota-note">
              {quotaFull
                ? 'سقف امروزت پر شده. فردا دوباره باز می‌شود.'
                : 'امروز ' + remaining + ' تصویر دیگر می‌توانی بسازی. هر شب به وقت ایران دوباره پر می‌شود.'}
            </p>
          </div>

          <div className="card">
            <textarea
              ref={taRef}
              className="ta"
              value={prompt}
              onChange={e => setPrompt(e.target.value)}
              placeholder="مثلاً: پرتره یک مرد جوان با ریش کوتاه در نور غروب"
            />

            <div className="ideas">
              {IDEAS.map((t, i) => <button key={i} className="idea" onClick={() => setPrompt(t)}>{t}</button>)}
            </div>

            <button className="go" onClick={generate} disabled={loading || quotaFull}>
              <svg width="19" height="19" viewBox="0 0 24 24" fill="none">
                <path d="M12 3l2.2 4.5L19 9.1l-4.3 2.6L13.5 17 12 13.2 10.5 17l-1.2-5.3L5 9.1l4.8-1.6L12 3z" fill="white"/>
              </svg>
              {loading
                ? 'در حال ساخت...'
                : quotaFull
                  ? 'سقف امروز پر شده'
                  : 'بساز (' + COST + ' کردیت)'}
            </button>
          </div>

          {error && (
            <div className="err">
              {error}
              {(outOfCredits || outOfImages) && (
                <div>
                  <a className="cta" href={TELEGRAM} target="_blank" rel="noreferrer">
                    {outOfImages ? 'سقف بیشتر با اشتراک ویژه' : 'تهیه اشتراک ویژه'}
                  </a>
                </div>
              )}
            </div>
          )}

          {historyError && <div className="err">{historyError}</div>}
          {historyMessage && <div className="okmsg">{historyMessage}</div>}

          {loading && (
            <div className="wait">
              <div className="spin" />
              هوش مصنوعی در حال نقاشی کردن است<br />معمولاً ۵ تا ۲۰ ثانیه طول می‌کشد
            </div>
          )}

          {imageUrl && !loading && (
            <div className="out">
              <div className="frame"><img src={imageUrl} alt="تصویر ساخته‌شده" /></div>
              <a className="save" href={imageUrl} download="chatogo.jpg">ذخیره تصویر</a>
              {usedPrompt && <div className="used">{usedPrompt}</div>}
              <p className="tip">اگر دکمه ذخیره کار نکرد، انگشتت را روی تصویر نگه دار و گزینه ذخیره را بزن</p>
            </div>
          )}

          <section className="hist">
            <div className="hist-head">
              <span className="hist-title">تاریخچه عکس‌ها</span>
              <span className="hist-sub">{historyLoading ? 'در حال خواندن...' : images.length + ' عکس'}</span>
            </div>

            {images.length === 0 && !historyLoading && (
              <div className="empty">هنوز عکسی در تاریخچه ذخیره نشده.<br />اولین عکس را بساز تا اینجا بماند.</div>
            )}

            {images.length > 0 && (
              <div className="grid">
                {images.map(img => (
                  <div key={img.id} className="item">
                    <img src={img.url} alt={img.prompt || 'تصویر'} />
                    <div className="item-prompt">{img.prompt || 'بدون توضیح'} · {dateText(img.created_at)}</div>
                    <div className="item-actions">
                      <a className="item-a" href={img.url} target="_blank" rel="noreferrer">باز کردن</a>
                      <button className="item-del" onClick={() => deleteImage(img.id)} disabled={deleting === img.id}>
                        {deleting === img.id ? '...' : 'حذف'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
