'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '../../lib/supabase';

const css = `
*{box-sizing:border-box}
body{margin:0}
.page{
  min-height:100dvh;
  font-family:sans-serif;
  color:#18181f;
  background:
    radial-gradient(circle at 18% 12%, rgba(107,63,231,.14), transparent 26%),
    radial-gradient(circle at 82% 72%, rgba(255,185,122,.24), transparent 28%),
    linear-gradient(180deg,#fff 0%,#fff7ee 100%);
  display:flex;
  align-items:center;
  justify-content:center;
  padding:20px;
}
.card{
  width:100%;
  max-width:430px;
  background:rgba(255,255,255,.86);
  border:1px solid #f0e8df;
  border-radius:30px;
  box-shadow:0 28px 80px rgba(60,35,20,.14);
  padding:22px;
  backdrop-filter:blur(12px);
}
.brand{
  display:flex;
  align-items:center;
  justify-content:center;
  gap:10px;
  text-decoration:none;
  color:#111;
  margin-bottom:8px;
}
.mark{
  width:44px;height:44px;border-radius:15px;
  background:linear-gradient(135deg,#6B3FE7,#ff8a3d);
  display:grid;place-items:center;
  box-shadow:0 10px 25px rgba(107,63,231,.22);
}
.logo{font-size:29px;font-weight:900;letter-spacing:-.5px}
.sub{text-align:center;color:#716c7c;font-size:14px;line-height:2;margin:0 0 18px}
.google{
  width:100%;
  border:1px solid #eee2d8;
  background:#fff;
  border-radius:18px;
  padding:14px;
  font-size:15px;
  font-weight:900;
  font-family:inherit;
  color:#201c2c;
  display:flex;
  align-items:center;
  justify-content:center;
  gap:10px;
  box-shadow:0 10px 26px rgba(40,25,15,.07);
}
.google:disabled{opacity:.6}
.or{
  display:flex;
  align-items:center;
  gap:10px;
  margin:16px 0;
  color:#9a95a6;
  font-size:12px;
  font-weight:900;
}
.or:before,.or:after{
  content:'';
  flex:1;
  height:1px;
  background:#f0e4d9;
}
.switch{
  display:grid;
  grid-template-columns:1fr 1fr;
  background:#fff7ee;
  border:1px solid #f1e3d6;
  border-radius:18px;
  padding:5px;
  margin-bottom:18px;
}
.sw{
  border:0;
  border-radius:14px;
  background:transparent;
  color:#625b70;
  padding:12px;
  font-size:15px;
  font-weight:900;
  font-family:inherit;
}
.sw.on{background:#6B3FE7;color:#fff;box-shadow:0 10px 25px rgba(107,63,231,.18)}
label{display:block;font-size:13px;font-weight:900;color:#3b3547;margin:0 0 8px}
.input{
  width:100%;
  border:1px solid #eee2d8;
  background:#fff;
  border-radius:16px;
  padding:14px;
  font-size:16px;
  outline:none;
  margin-bottom:14px;
  color:#18181f;
  font-family:inherit;
}
.input:focus{border-color:#cfc0ff;box-shadow:0 0 0 4px rgba(107,63,231,.09)}
.ltr{direction:ltr;text-align:left}
.msg{
  border-radius:16px;
  padding:12px 13px;
  font-size:14px;
  line-height:1.9;
  margin:2px 0 14px;
}
.err{background:#fff2f2;border:1px solid #ffd9d9;color:#b02a2a}
.ok{background:#e9fff2;border:1px solid #c9f5dd;color:#12884d}
.submit{
  width:100%;
  border:0;
  border-radius:18px;
  background:#6B3FE7;
  color:#fff;
  padding:15px;
  font-size:16px;
  font-weight:900;
  font-family:inherit;
  box-shadow:0 14px 30px rgba(107,63,231,.22);
}
.submit:disabled{background:#d8cdf5;box-shadow:none}
.features{
  display:grid;
  grid-template-columns:1fr 1fr;
  gap:8px;
  margin-top:16px;
}
.feat{
  background:#fff;
  border:1px solid #f0e9e2;
  border-radius:16px;
  padding:11px;
  font-size:12px;
  color:#625b70;
  line-height:1.7;
}
.feat b{display:block;color:#201c2c;font-size:13px;margin-bottom:3px}
.foot{text-align:center;color:#9a95a6;font-size:12px;line-height:2;margin:16px 0 0}
.foot a{color:#6B3FE7;text-decoration:none;font-weight:900}
@media(max-width:420px){
  .page{padding:14px}
  .card{border-radius:26px}
  .features{grid-template-columns:1fr}
}
`;

export default function LoginPage() {
  const router = useRouter();

  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [isError, setIsError] = useState(false);

  async function loginWithGoogle() {
    setGoogleLoading(true);
    setMessage('');
    setIsError(false);

    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: window.location.origin + '/chat'
        }
      });

      if (error) throw error;
    } catch (error) {
      setGoogleLoading(false);
      setIsError(true);
      setMessage('ورود با گوگل انجام نشد: ' + (error?.message || 'خطای نامشخص'));
    }
  }

  async function submit(event) {
    event.preventDefault();

    const cleanEmail = email.trim().toLowerCase();

    if (!cleanEmail || !password) {
      setIsError(true);
      setMessage('ایمیل و رمز عبور را کامل وارد کن.');
      return;
    }

    if (password.length < 6) {
      setIsError(true);
      setMessage('رمز عبور باید حداقل ۶ کاراکتر باشد.');
      return;
    }

    setLoading(true);
    setMessage('');
    setIsError(false);

    try {
      if (mode === 'signup') {
        const { error } = await supabase.auth.signUp({
          email: cleanEmail,
          password
        });

        if (error) throw error;

        setMessage('لینک تأیید به ایمیلت فرستاده شد. ایمیلت را باز کن و روی لینک بزن، بعد وارد شو. اگر نیامد، پوشه اسپم را چک کن.');
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password
        });

        if (error) throw error;

        setMessage('ورود موفق بود. در حال انتقال...');
        setTimeout(() => router.push('/chat'), 700);
      }
    } catch (error) {
      setIsError(true);

      const text = error?.message || '';

      if (text.includes('Invalid login credentials')) {
        setMessage('ایمیل یا رمز عبور اشتباه است.');
      } else if (text.includes('User already registered')) {
        setMessage('این ایمیل قبلاً ثبت‌نام کرده است.');
      } else if (text.toLowerCase().includes('rate limit')) {
        setMessage('تعداد تلاش‌ها زیاد شد. کمی صبر کن و دوباره امتحان کن.');
      } else {
        setMessage('خطا: ' + (text || 'مشکلی پیش آمد.'));
      }
    }

    setLoading(false);
  }

  function changeMode(newMode) {
    setMode(newMode);
    setMessage('');
    setIsError(false);
  }

  return (
    <main dir="rtl" className="page">
      <style dangerouslySetInnerHTML={{ __html: css }} />

      <section className="card">
        <a href="/" className="brand">
          <span className="mark">
            <svg viewBox="0 0 24 24" width="24" height="24" fill="none">
              <path d="M12 3l2.2 4.5L19 9.1l-4.3 2.6L13.5 17 12 13.2 10.5 17l-1.2-5.3L5 9.1l4.8-1.6L12 3z" fill="white"/>
            </svg>
          </span>
          <span className="logo">چت‌اُگو</span>
        </a>

        <p className="sub">
          وارد حسابت شو یا رایگان ثبت‌نام کن.
          <br />
          هر روز ۱۵ کردیت رایگان دریافت می‌کنی.
        </p>

        <button className="google" onClick={loginWithGoogle} disabled={googleLoading || loading}>
          <svg width="20" height="20" viewBox="0 0 24 24">
            <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 01-2.2 3.32v2.76h3.57c2.08-1.92 3.27-4.74 3.27-8.09z"/>
            <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.76c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0012 23z"/>
            <path fill="#FBBC05" d="M5.84 14.11a6.6 6.6 0 010-4.22V7.05H2.18a11 11 0 000 9.9l3.66-2.84z"/>
            <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.05l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38z"/>
          </svg>
          {googleLoading ? 'در حال انتقال به گوگل...' : 'ورود با حساب گوگل'}
        </button>

        <div className="or">یا با ایمیل</div>

        <div className="switch">
          <button type="button" className={mode === 'login' ? 'sw on' : 'sw'} onClick={() => changeMode('login')}>
            ورود
          </button>
          <button type="button" className={mode === 'signup' ? 'sw on' : 'sw'} onClick={() => changeMode('signup')}>
            ثبت‌نام
          </button>
        </div>

        <form onSubmit={submit}>
          <label htmlFor="email">ایمیل</label>
          <input
            id="email"
            className="input ltr"
            type="email"
            inputMode="email"
            autoComplete="email"
            value={email}
            onChange={event => setEmail(event.target.value)}
            placeholder="example@gmail.com"
          />

          <label htmlFor="password">رمز عبور</label>
          <input
            id="password"
            className="input"
            type="password"
            autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
            value={password}
            onChange={event => setPassword(event.target.value)}
            placeholder="حداقل ۶ کاراکتر"
          />

          {message && (
            <div className={isError ? 'msg err' : 'msg ok'}>
              {message}
            </div>
          )}

          <button className="submit" type="submit" disabled={loading || googleLoading}>
            {loading
              ? 'کمی صبر کن...'
              : mode === 'signup'
                ? 'ساخت حساب رایگان'
                : 'ورود به چت‌اُگو'}
          </button>
        </form>

        <div className="features">
          <div className="feat">
            <b>چت فارسی</b>
            با چند مدل هوش مصنوعی گفتگو کن.
          </div>
          <div className="feat">
            <b>ساخت عکس</b>
            فارسی بنویس و تصویر بساز.
          </div>
          <div className="feat">
            <b>کردیت روزانه</b>
            هر روز دوباره شارژ می‌شود.
          </div>
          <div className="feat">
            <b>اشتراک ویژه</b>
            ۱۵۰ کردیت روزانه با تلگرام.
          </div>
        </div>

        <p className="foot">
          مشکل داری؟ از طریق <a href="https://t.me/poyan_oGo" target="_blank" rel="noreferrer">تلگرام</a> پیام بده.
        </p>
      </section>
    </main>
  );
}
