'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '../../lib/supabase';

const css = `
*{box-sizing:border-box}
body{margin:0}
.page{min-height:100dvh;font-family:sans-serif;color:#18181f;background:linear-gradient(180deg,#fff 0%,#fff7ee 100%);padding:16px}
.wrap{max-width:720px;margin:0 auto}
.head{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:16px}
.title{font-size:22px;font-weight:900}
.back{text-decoration:none;border:1px solid #eee2d8;background:#fff;color:#4a4458;border-radius:14px;padding:10px 14px;font-size:13px;font-weight:800}
.stats{display:grid;grid-template-columns:1fr 1fr 1fr;gap:9px;margin-bottom:16px}
.stat{background:#fff;border:1px solid #f0e8df;border-radius:18px;padding:13px;text-align:center}
.stat b{display:block;font-size:22px;color:#6B3FE7}
.stat span{display:block;font-size:11px;color:#8c8797;margin-top:4px;font-weight:800}
.card{background:#fff;border:1px solid #f0e8df;border-radius:24px;padding:16px;box-shadow:0 18px 50px rgba(60,35,20,.08);margin-bottom:14px}
.label{display:block;font-size:13px;font-weight:900;color:#3b3547;margin:0 0 8px}
.input{width:100%;border:1px solid #eee2d8;background:#fff;border-radius:16px;padding:14px;font-size:16px;outline:none;color:#18181f;font-family:inherit;direction:ltr;text-align:left}
.btn{width:100%;margin-top:12px;border:0;border-radius:16px;background:#6B3FE7;color:#fff;padding:14px;font-size:15px;font-weight:900;font-family:inherit}
.btn:disabled{background:#d8cdf5}
.msg{border-radius:16px;padding:12px 13px;font-size:14px;line-height:1.9;margin-top:12px}
.err{background:#fff2f2;border:1px solid #ffd9d9;color:#b02a2a}
.ok{background:#e9fff2;border:1px solid #c9f5dd;color:#12884d}
.user{background:#fff;border:1px solid #f0e8df;border-radius:20px;padding:15px;margin-bottom:11px}
.email{font-size:14px;font-weight:900;direction:ltr;text-align:left;word-break:break-all;margin-bottom:9px}
.info{display:flex;gap:7px;flex-wrap:wrap;margin-bottom:12px}
.tag{border-radius:999px;padding:5px 10px;font-size:11px;font-weight:900}
.tag.free{background:#f3f0f7;color:#625b70}
.tag.pro{background:#fff0df;color:#e36a16}
.tag.credits{background:#e9fff2;color:#129653}
.tag.date{background:#f6f1ff;color:#4a25c8}
.acts{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.act{border:1px solid #eee2d8;background:#fff;color:#332d40;border-radius:14px;padding:11px;font-size:12px;font-weight:900;font-family:inherit}
.act.main{background:#6B3FE7;color:#fff;border-color:#6B3FE7}
.act.danger{background:#fff2f2;color:#b02a2a;border-color:#ffd9d9}
.act:disabled{opacity:.5}
.none{text-align:center;color:#9a95a6;font-size:13px;padding:18px;line-height:2}
.load{height:100dvh;display:grid;place-items:center;color:#6b6676;font-family:sans-serif;background:#fff7ee}
.deny{max-width:460px;margin:40px auto;background:#fff;border:1px solid #ffd9d9;border-radius:24px;padding:22px;text-align:center}
.deny h2{color:#b02a2a;font-size:19px;margin:0 0 12px}
.deny p{color:#75707f;font-size:13px;line-height:2;margin:0 0 10px}
.box{background:#fff7ee;border:1px solid #f3e6d8;border-radius:14px;padding:11px;margin:12px 0;font-size:12px;direction:ltr;text-align:left;word-break:break-all;color:#332d40;line-height:1.8}
@media(max-width:480px){.stats{grid-template-columns:1fr}.acts{grid-template-columns:1fr}}
`;

function dateText(iso) {
  if (!iso) return 'بدون انقضا';
  try {
    return new Intl.DateTimeFormat('fa-IR', { year: 'numeric', month: 'long', day: 'numeric' }).format(new Date(iso));
  } catch (e) {
    return '';
  }
}

export default function AdminPage() {
  const router = useRouter();

  const [ready, setReady] = useState(false);
  const [allowed, setAllowed] = useState(false);
  const [debug, setDebug] = useState(null);
  const [stats, setStats] = useState(null);
  const [email, setEmail] = useState('');
  const [users, setUsers] = useState([]);
  const [searching, setSearching] = useState(false);
  const [working, setWorking] = useState('');
  const [message, setMessage] = useState('');
  const [isError, setIsError] = useState(false);

  async function token() {
    const { data } = await supabase.auth.getSession();
    return data?.session?.access_token || '';
  }

  async function api(path, options) {
    const t = await token();
    if (!t) {
      router.replace('/login');
      return null;
    }

    const res = await fetch('/api/admin' + (path || ''), {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer ' + t,
        ...(options?.headers || {})
      }
    });

    const raw = await res.text();
    let out = {};
    try {
      out = JSON.parse(raw);
    } catch (e) {
      out = { error: 'پاسخ نامفهوم از سرور' };
    }

    return out;
  }

  useEffect(() => {
    async function load() {
      const { data } = await supabase.auth.getSession();
      if (!data?.session) {
        router.replace('/login');
        return;
      }

      const out = await api('?action=stats', { method: 'GET' });

      if (out?.stats) {
        setAllowed(true);
        setStats(out.stats);
      } else {
        setAllowed(false);
        setDebug({
          error: out?.error || 'بدون پیام',
          signedInEmail: out?.signedInEmail || '',
          adminEmail: out?.adminEmail || '',
          browserEmail: data.session.user.email || ''
        });
      }

      setReady(true);
    }

    load();
  }, [router]);

  async function search() {
    const clean = email.trim().toLowerCase();

    if (clean.length < 4) {
      setIsError(true);
      setMessage('حداقل ۴ حرف از ایمیل را بنویس');
      return;
    }

    setSearching(true);
    setMessage('');
    setIsError(false);
    setUsers([]);

    const out = await api('?action=search&email=' + encodeURIComponent(clean), { method: 'GET' });

    if (out?.error) {
      setIsError(true);
      setMessage(out.error);
    } else if (Array.isArray(out?.users)) {
      setUsers(out.users);
      if (out.users.length === 0) {
        setIsError(true);
        setMessage('کاربری با این ایمیل پیدا نشد');
      }
    }

    setSearching(false);
  }

  async function doAction(userId, action, extra) {
    setWorking(userId + action);
    setMessage('');
    setIsError(false);

    const out = await api('', {
      method: 'POST',
      body: JSON.stringify({ action, userId, ...(extra || {}) })
    });

    if (out?.error) {
      setIsError(true);
      setMessage(out.error);
    } else if (out?.success) {
      setIsError(false);
      setMessage(out.message || 'انجام شد');
      await search();
    }

    setWorking('');
  }

  if (!ready) {
    return <div className="load">در حال بارگذاری...</div>;
  }

  if (!allowed) {
    return (
      <main dir="rtl" className="page">
        <style dangerouslySetInnerHTML={{ __html: css }} />
        <div className="deny">
          <h2>دسترسی ندارید</h2>
          <p>اطلاعات زیر را برای بررسی بفرست:</p>

          <div className="box">
            پیام سرور: {debug?.error || '-'}
            <br />
            ایمیل در مرورگر: {debug?.browserEmail || '-'}
            <br />
            ایمیل دیده‌شده در سرور: {debug?.signedInEmail || '-'}
            <br />
            ایمیل ادمین در کد: {debug?.adminEmail || '-'}
          </div>

          <a className="back" href="/chat">بازگشت به چت</a>
        </div>
      </main>
    );
  }

  return (
    <main dir="rtl" className="page">
      <style dangerouslySetInnerHTML={{ __html: css }} />

      <div className="wrap">
        <div className="head">
          <span className="title">پنل مدیریت</span>
          <a className="back" href="/chat">بازگشت به چت</a>
        </div>

        {stats && (
          <div className="stats">
            <div className="stat">
              <b>{stats.totalUsers}</b>
              <span>کل کاربران</span>
            </div>
            <div className="stat">
              <b>{stats.proUsers}</b>
              <span>کاربر ویژه</span>
            </div>
            <div className="stat">
              <b>{stats.totalChats}</b>
              <span>کل گفتگوها</span>
            </div>
          </div>
        )}

        <div className="card">
          <label className="label" htmlFor="search">جستجوی کاربر با ایمیل</label>
          <input
            id="search"
            className="input"
            type="text"
            value={email}
            onChange={e => setEmail(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter') search(); }}
            placeholder="example@gmail.com"
          />

          <button className="btn" onClick={search} disabled={searching}>
            {searching ? 'در حال جستجو...' : 'جستجو'}
          </button>

          {message && <div className={isError ? 'msg err' : 'msg ok'}>{message}</div>}
        </div>

        {users.length === 0 && !searching && (
          <div className="none">بخشی از ایمیل کاربر را بنویس و جستجو کن</div>
        )}

        {users.map(u => (
          <div key={u.id} className="user">
            <div className="email">{u.email}</div>

            <div className="info">
              <span className={'tag ' + (u.profile?.plan === 'pro' ? 'pro' : 'free')}>
                {u.profile?.plan === 'pro' ? 'ویژه' : 'رایگان'}
              </span>

              <span className="tag credits">{u.profile?.credits ?? 0} کردیت</span>

              {u.profile?.plan === 'pro' && (
                <span className="tag date">تا {dateText(u.profile?.plan_expires_at)}</span>
              )}
            </div>

            <div className="acts">
              <button
                className="act main"
                disabled={working === u.id + 'set_pro'}
                onClick={() => doAction(u.id, 'set_pro', { days: 30 })}
              >
                ویژه ۳۰ روزه
              </button>

              <button
                className="act"
                disabled={working === u.id + 'set_pro'}
                onClick={() => doAction(u.id, 'set_pro', { days: 90 })}
              >
                ویژه ۹۰ روزه
              </button>

              <button
                className="act"
                disabled={working === u.id + 'add_credits'}
                onClick={() => doAction(u.id, 'add_credits', { amount: 50 })}
              >
                +۵۰ کردیت
              </button>

              <button
                className="act danger"
                disabled={working === u.id + 'set_free'}
                onClick={() => {
                  if (confirm('این کاربر به حساب رایگان برگردد؟')) {
                    doAction(u.id, 'set_free');
                  }
                }}
              >
                برگشت به رایگان
              </button>
            </div>
          </div>
        ))}
      </div>
    </main>
  );
}
