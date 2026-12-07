'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '../../lib/supabase';

const TELEGRAM = 'https://t.me/poyan_oGo';

const css = `
*{box-sizing:border-box}
body{margin:0}
.app{min-height:100dvh;display:flex;flex-direction:column;font-family:sans-serif;color:#18181f;
  background:radial-gradient(circle at 18% 12%,rgba(107,63,231,.12),transparent 26%),
  radial-gradient(circle at 82% 72%,rgba(255,185,122,.2),transparent 28%),
  linear-gradient(180deg,#fff 0%,#fff7ee 100%)}
.bar{border-bottom:1px solid #f0e6dc;background:rgba(255,255,255,.86);backdrop-filter:blur(12px);position:sticky;top:0;z-index:5}
.bar-in{max-width:860px;margin:0 auto;padding:10px 14px;display:flex;align-items:center;justify-content:space-between;gap:8px}
.brand{display:flex;align-items:center;gap:8px;text-decoration:none;color:#111}
.mark{width:34px;height:34px;border-radius:11px;background:linear-gradient(135deg,#6B3FE7,#ff8a3d);display:grid;place-items:center}
.logo{font-size:20px;font-weight:900}
.end{display:flex;align-items:center;gap:7px}
.chip{border-radius:999px;padding:7px 11px;font-size:12px;font-weight:900;background:#e9fff2;color:#129653;white-space:nowrap}
.chip.low{background:#ffefef;color:#d93a3a}
.pro{background:#6B3FE7;color:#fff;border-radius:999px;padding:7px 10px;font-size:12px;font-weight:900}
.icon{width:38px;height:38px;border-radius:12px;border:1px solid #eee2d8;background:#fff;display:grid;place-items:center;color:#3a3446;padding:0}
.sub{max-width:860px;margin:0 auto;padding:0 14px 10px;display:flex;gap:8px}
.tab{text-decoration:none;border:1px solid #eee2d8;background:#fff;color:#4a4458;border-radius:14px;padding:11px 14px;font-size:13px;font-weight:800;flex:1;text-align:center}
.tab.on{background:#6B3FE7;color:#fff;border-color:#6B3FE7}
.body{flex:1}
.body-in{max-width:860px;margin:0 auto;padding:18px 14px 34px}
.head{text-align:center;margin-bottom:18px}
.head h1{font-size:25px;margin:0 0 8px;font-weight:900}
.head p{color:#75707f;font-size:14px;margin:0;line-height:2}
.card{background:#fff;border:1px solid #f0e8df;border-radius:24px;box-shadow:0 18px 50px rgba(60,35,20,.09);padding:16px;margin-bottom:14px}
.card h2{font-size:16px;margin:0 0 13px;font-weight:900}
.line{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:11px 0;border-bottom:1px solid #f6efe8;font-size:14px}
.line:last-child{border-bottom:0}
.k{color:#75707f;font-weight:800;font-size:13px}
.v{font-weight:900;text-align:left;word-break:break-all}
.v.ltr{direction:ltr}
.badge{border-radius:999px;padding:5px 11px;font-size:12px;font-weight:900}
.badge.free{background:#f3f0f7;color:#625b70}
.badge.pro{background:#fff0df;color:#e36a16}
.meter{height:10px;background:#f3eee9;border-radius:999px;overflow:hidden;margin-top:11px}
.fill{height:100%;background:linear-gradient(90deg,#6B3FE7,#ff8a3d);border-radius:999px}
.hint{color:#9a95a6;font-size:12px;margin:9px 0 0;line-height:1.9}
.stats{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.stat{background:#fff7ee;border:1px solid #f3e6d8;border-radius:18px;padding:14px;text-align:center}
.stat b{display:block;font-size:24px;color:#6B3FE7}
.stat span{display:block;font-size:12px;color:#8c8797;margin-top:5px;font-weight:800}
.links{display:grid;grid-template-columns:1fr 1fr;gap:9px}
.link{text-decoration:none;text-align:center;border:1px solid #eee2d8;background:#fff;color:#201c2c;border-radius:16px;padding:13px;font-size:13px;font-weight:900}
.link.main{background:#6B3FE7;color:#fff;border-color:#6B3FE7}
.link.out{background:#fff2f2;border-color:#ffd9d9;color:#b02a2a;font-family:inherit}
.err{background:#fff2f2;border:1px solid #ffd9d9;color:#b02a2a;border-radius:18px;padding:14px;font-size:14px;line-height:2;margin-bottom:14px}
.load{height:100dvh;display:grid;place-items:center;color:#6b6676;font-family:sans-serif;background:#fff7ee}
@media(max-width:600px){.head h1{font-size:21px}.logo{font-size:18px}.links{grid-template-columns:1fr}}
`;

function dateText(iso) {
  if (!iso) return '-';
  try {
    return new Intl.DateTimeFormat('fa-IR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    }).format(new Date(iso));
  } catch (e) {
    return '-';
  }
}

export default function AccountPage() {
  const router = useRouter();

  const [ready, setReady] = useState(false);
  const [account, setAccount] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    async function load() {
      const { data } = await supabase.auth.getSession();
      const session = data?.session;

      if (!session) {
        router.replace('/login');
        return;
      }

      try {
        const res = await fetch('/api/account', {
          headers: { Authorization: 'Bearer ' + session.access_token }
        });

        const raw = await res.text();
        let out = {};
        try { out = JSON.parse(raw); } catch (e) {}

        if (out.needLogin) {
          router.replace('/login');
          return;
        }

        if (out.account) {
          setAccount(out.account);
        } else {
          setError(out.error || 'اطلاعات حساب خوانده نشد');
        }
      } catch (e) {
        setError('اتصال برقرار نشد، دوباره امتحان کن');
      }

      setReady(true);
    }

    load();
  }, [router]);

  async function logout() {
    await supabase.auth.signOut();
    router.replace('/login');
  }

  if (!ready) return <div className="load">در حال بارگذاری...</div>;

  const plan = account?.plan === 'pro' ? 'pro' : 'free';
  const credits = account?.credits ?? 0;
  const limit = account?.limit || 15;
  const low = credits < 3;
  const percent = limit > 0 ? Math.min(100, Math.round((credits / limit) * 100)) : 0;

  return (
    <div dir="rtl" className="app">
      <style dangerouslySetInnerHTML={{ __html: css }} />

      <header className="bar">
        <div className="bar-in">
          <a href="/" className="brand">
            <span className="mark">
              <svg viewBox="0 0 24 24" width="19" height="19" fill="none">
                <path d="M12 3l2.2 4.5L19 9.1l-4.3 2.6L13.5 17 12 13.2 10.5 17l-1.2-5.3L5 9.1l4.8-1.6L12 3z" fill="white"/>
              </svg>
            </span>
            <span className="logo">چت‌اُگو</span>
          </a>

          <div className="end">
            <span className={low ? 'chip low' : 'chip'}>{credits} / {limit}</span>
            {plan === 'pro' && <span className="pro">ویژه</span>}
            <button className="icon" onClick={logout} aria-label="خروج">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none">
                <path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </button>
          </div>
        </div>

        <div className="sub">
          <a className="tab" href="/chat">چت</a>
          <a className="tab" href="/image">ساخت عکس</a>
          <span className="tab on">حساب من</span>
        </div>
      </header>

      <main className="body">
        <div className="body-in">
          <div className="head">
            <h1>حساب من</h1>
            <p>وضعیت اشتراک، کردیت و فعالیت تو در چت‌اُگو</p>
          </div>

          {error && <div className="err">{error}</div>}

          {account && (
            <>
              <div className="card">
                <h2>کردیت امروز</h2>

                <div className="line">
                  <span className="k">باقی‌مانده</span>
                  <span className="v">{credits} از {limit}</span>
                </div>

                <div className="meter">
                  <div className="fill" style={{ width: percent + '%' }} />
                </div>

                <p className="hint">
                  کردیت هر روز به صورت خودکار پر می‌شود. هر پیام چت ۱ تا ۳ کردیت و هر تصویر ۳ کردیت کم می‌کند.
                </p>
              </div>

              <div className="card">
                <h2>مشخصات حساب</h2>

                <div className="line">
                  <span className="k">ایمیل</span>
                  <span className="v ltr">{account.email || '-'}</span>
                </div>

                <div className="line">
                  <span className="k">نوع حساب</span>
                  <span className={'badge ' + plan}>
                    {plan === 'pro' ? 'ویژه' : 'رایگان'}
                  </span>
                </div>

                {plan === 'pro' && (
                  <div className="line">
                    <span className="k">پایان اشتراک</span>
                    <span className="v">
                      {account.planExpiresAt ? dateText(account.planExpiresAt) : 'بدون انقضا'}
                    </span>
                  </div>
                )}

                {plan === 'pro' && typeof account.daysLeft === 'number' && (
                  <div className="line">
                    <span className="k">روزهای باقی‌مانده</span>
                    <span className="v">{account.daysLeft} روز</span>
                  </div>
                )}

                <div className="line">
                  <span className="k">تاریخ عضویت</span>
                  <span className="v">{dateText(account.createdAt)}</span>
                </div>
              </div>

              <div className="card">
                <h2>فعالیت من</h2>

                <div className="stats">
                  <div className="stat">
                    <b>{account.chatCount}</b>
                    <span>گفتگوی ذخیره‌شده</span>
                  </div>

                  <div className="stat">
                    <b>{account.imageCount}</b>
                    <span>عکس ساخته‌شده</span>
                  </div>
                </div>
              </div>

              <div className="card">
                <h2>{plan === 'pro' ? 'تمدید اشتراک' : 'ارتقا به ویژه'}</h2>

                <p className="hint" style={{ margin: '0 0 13px' }}>
                  {plan === 'pro'
                    ? 'برای تمدید اشتراک ویژه، در تلگرام پیام بده.'
                    : 'با حساب ویژه روزانه ۱۵۰ کردیت می‌گیری، یعنی ده برابر حساب رایگان.'}
                </p>

                <div className="links">
                  <a className="link main" href={TELEGRAM} target="_blank" rel="noreferrer">
                    {plan === 'pro' ? 'تمدید از تلگرام' : 'تهیه اشتراک ویژه'}
                  </a>

                  <a className="link" href="/chat">رفتن به چت</a>
                </div>
              </div>

              <div className="card">
                <h2>بیشتر</h2>

                <div className="links">
                  <a className="link" href="/privacy">حریم خصوصی و قوانین</a>
                  <button className="link out" onClick={logout}>خروج از حساب</button>
                </div>
              </div>
            </>
          )}
        </div>
      </main>
    </div>
  );
}
