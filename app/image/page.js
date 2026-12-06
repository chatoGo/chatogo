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
body{margin:0}
.app{
  min-height:100dvh;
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
  position:sticky;top:0;z-index:5;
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
.tab{
  text-decoration:none;border:1px solid #eee2d8;background:#fff;
  color:#4a4458;border-radius:14px;padding:11px 14px;font-size:13px;font-weight:800;
  white-space:nowrap;flex:1;text-align:center;
}
.tab.on{background:#6B3FE7;color:#fff;border-color:#6B3FE7}
.body{flex:1}
.body-in{max-width:900px;margin:0 auto;padding:18px 16px 30px}
.head{text-align:center;margin-bottom:18px}
.head h1{font-size:27px;margin:0 0 8px;font-weight:900;letter-spacing:-.6px}
.head p{color:#75707f;font-size:14px;margin:0;line-height:2}
.card{
  background:#fff;border:1px solid #f0e8df;border-radius:26px;
  box-shadow:0 18px 50px rgba(60,35,20,.1);padding:16px;
}
.ta{
  width:100%;border:0;outline:0;resize:none;font-family:inherit;
  font-size:16px;line-height:2;color:#18181f;background:transparent;
  min-height:76px;padding:4px 2px;
}
.ideas{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}
.idea{
  background:#fff7ee;border:1px solid #f3e6d8;border-radius:999px;
  padding:9px 13px;font-size:12px;color:#5c5668;font-family:inherit;
}
.go{
  width:100%;margin-top:14px;border:0;border-radius:18px;
  background:#6B3FE7;color:#fff;padding:15px;font-size:16px;font-weight:900;
  font-family:inherit;display:flex;align-items:center;justify-content:center;gap:9px;
}
.go:disabled{background:#d8cdf5}
.err{
  margin-top:14px;background:#fff2f2;border:1px solid #ffd9d9;color:#b02a2a;
  border-radius:18px;padding:14px;font-size:14px;line-height:2;
}
.cta{
  display:inline-block;margin-top:10px;background:#6B3FE7;color:#fff;
  text-decoration:none;padding:10px 15px;border-radius:12px;font-size:13px;font-weight:900;
}
.wait{
  margin-top:16px;background:#fff;border:1px solid #f0e9e2;border-radius:24px;
  padding:26px;text-align:center;color:#75707f;font-size:14px;line-height:2;
}
.spin{
  width:34px;height:34px;margin:0 auto 12px;border-radius:50%;
  border:3px solid #ece4f8;border-top-color:#6B3FE7;animation:sp .9s linear infinite;
}
@keyframes sp{to{transform:rotate(360deg)}}
.out{margin-top:16px}
.frame{
  background:#fff;border:1px solid #f0e9e2;border-radius:24px;padding:10px;
  box-shadow:0 18px 50px rgba(60,35,20,.1);
}
.frame img{width:100%;border-radius:17px;display:block}
.used{
  margin-top:10px;background:#fff7ee;border:1px solid #f3e6d8;border-radius:16px;
  padding:12px;font-size:12px;color:#6c6578;line-height:1.9;direction:ltr;text-align:left;
  word-break:break-word;
}
.save{
  display:block;text-align:center;margin-top:10px;background:#fff;
  border:1px solid #eee2d8;color:#201c2c;text-decoration:none;
  padding:13px;border-radius:16px;font-size:14px;font-weight:900;
}
.tip{text-align:center;color:#9a95a6;font-size:12px;margin:12px 0 0;line-height:2}
.load{height:100dvh;display:grid;place-items:center;color:#6b6676;font-family:sans-serif;background:#fff7ee}
@media(max-width:680px){
  .head h1{font-size:23px}
  .logo{font-size:19px}
}
`;

export default function ImagePage() {
  const router = useRouter();

  const [ready, setReady] = useState(false);
  const [credits, setCredits] = useState(0);
  const [plan, setPlan] = useState('free');
  const [prompt, setPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [imageUrl, setImageUrl] = useState('');
  const [usedPrompt, setUsedPrompt] = useState('');
  const [error, setError] = useState('');
  const [outOfCredits, setOutOfCredits] = useState(false);

  const taRef = useRef(null);

  useEffect(() => {
    async function load() {
      const { data } = await supabase.auth.getSession();
      const session = data?.session;
      if (!session) { router.replace('/login'); return; }

      const { data: profile } = await supabase
        .from('profiles')
        .select('credits, plan')
        .eq('id', session.user.id)
        .single();

      if (profile) { setCredits(profile.credits); setPlan(profile.plan); }
      setReady(true);
    }
    load();
  }, [router]);

  async function logout() {
    await supabase.auth.signOut();
    router.replace('/login');
  }

  async function generate(preset) {
    const text = (preset !== undefined ? preset : prompt).trim();
    if (!text || loading) return;

    if (preset !== undefined) setPrompt(preset);

    setLoading(true);
    setError('');
    setOutOfCredits(false);
    setImageUrl('');
    setUsedPrompt('');

    try {
      const { data } = await supabase.auth.getSession();
      const token = data?.session?.access_token;
      if (!token) { router.replace('/login'); return; }

      const res = await fetch('/api/image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + token },
        body: JSON.stringify({ prompt: text })
      });

      const raw = await res.text();
      let out = {};
      try { out = JSON.parse(raw); } catch (e) {}

      if (typeof out.credits === 'number') setCredits(out.credits);
      if (out.plan) setPlan(out.plan);
      if (out.needLogin) { router.replace('/login'); return; }

      if (out.imageUrl) {
        setImageUrl(out.imageUrl);
        setUsedPrompt(out.usedPrompt || '');
      } else {
        setError(out.error || 'خطای نامشخص');
        setOutOfCredits(!!out.outOfCredits);
      }
    } catch (e) {
      setError('اتصال برقرار نشد، دوباره امتحان کن');
    }

    setLoading(false);
  }

  if (!ready) {
    return <div className="load">در حال بارگذاری...</div>;
  }

  const low = credits < COST;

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
          <a className="tab" href="/chat">چت</a>
          <span className="tab on">ساخت عکس</span>
          <a className="tab" href={TELEGRAM} target="_blank" rel="noreferrer">اشتراک</a>
        </div>
      </header>

      <main className="body">
        <div className="body-in">
          <div className="head">
            <h1>چه عکسی برات بسازم؟</h1>
            <p>توضیحت را فارسی بنویس. هر تصویر {COST} کردیت کم می‌کند.</p>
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
              {IDEAS.map((t, i) => (
                <button key={i} className="idea" onClick={() => setPrompt(t)}>{t}</button>
              ))}
            </div>

            <button className="go" onClick={() => generate()} disabled={loading}>
              <svg width="19" height="19" viewBox="0 0 24 24" fill="none">
                <path d="M12 3l2.2 4.5L19 9.1l-4.3 2.6L13.5 17 12 13.2 10.5 17l-1.2-5.3L5 9.1l4.8-1.6L12 3z" fill="white"/>
              </svg>
              {loading ? 'در حال ساخت...' : 'بساز (' + COST + ' کردیت)'}
            </button>
          </div>

          {error && (
            <div className="err">
              {error}
              {outOfCredits && (
                <div>
                  <a className="cta" href={TELEGRAM} target="_blank" rel="noreferrer">تهیه اشتراک ویژه</a>
                </div>
              )}
            </div>
          )}

          {loading && (
            <div className="wait">
              <div className="spin" />
              هوش مصنوعی در حال نقاشی کردن است
              <br />
              معمولاً ۵ تا ۲۰ ثانیه طول می‌کشد
            </div>
          )}

          {imageUrl && !loading && (
            <div className="out">
              <div className="frame">
                <img src={imageUrl} alt="تصویر ساخته‌شده" />
              </div>

              <a className="save" href={imageUrl} download="chatogo.jpg">
                ذخیره تصویر
              </a>

              {usedPrompt && (
                <div className="used">{usedPrompt}</div>
              )}

              <p className="tip">
                اگر دکمه ذخیره کار نکرد، انگشتت را روی تصویر نگه دار و گزینه ذخیره را بزن
              </p>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
