'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '../../lib/supabase';

export default function LoginPage() {
  const router = useRouter();

  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [isError, setIsError] = useState(false);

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

        setMessage('حساب ساخته شد. در حال ورود...');
        setTimeout(() => router.push('/chat'), 800);
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password
        });

        if (error) throw error;

        setMessage('ورود موفق بود. در حال انتقال...');
        setTimeout(() => router.push('/chat'), 800);
      }
    } catch (error) {
      setIsError(true);

      const text = error?.message || '';

      if (text.includes('Invalid login credentials')) {
        setMessage('ایمیل یا رمز عبور اشتباه است.');
      } else if (text.includes('User already registered')) {
        setMessage('این ایمیل قبلاً ثبت‌نام کرده است.');
      } else if (text.includes('rate limit')) {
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
    <main
      dir="rtl"
      style={{
        minHeight: '100dvh',
        background: 'linear-gradient(160deg, #090917 0%, #171738 100%)',
        color: 'white',
        fontFamily: 'sans-serif',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px'
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '420px',
          background: 'rgba(26, 26, 62, 0.92)',
          border: '1px solid #30305a',
          borderRadius: '22px',
          padding: '24px',
          boxShadow: '0 20px 60px rgba(0,0,0,0.35)'
        }}
      >
        <a
          href="/"
          style={{
            display: 'block',
            color: 'white',
            textDecoration: 'none',
            textAlign: 'center',
            fontSize: '32px',
            fontWeight: 'bold',
            marginBottom: '8px'
          }}
        >
          ChatoGo
        </a>

        <p
          style={{
            textAlign: 'center',
            color: '#aaaac5',
            marginTop: 0,
            marginBottom: '24px'
          }}
        >
          دستیار هوش مصنوعی فارسی
        </p>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            background: '#101027',
            padding: '5px',
            borderRadius: '12px',
            marginBottom: '22px'
          }}
        >
          <button
            type="button"
            onClick={() => changeMode('login')}
            style={{
              border: 'none',
              borderRadius: '9px',
              padding: '11px',
              background: mode === 'login' ? '#6B3FE7' : 'transparent',
              color: 'white',
              fontSize: '15px',
              fontWeight: 'bold'
            }}
          >
            ورود
          </button>

          <button
            type="button"
            onClick={() => changeMode('signup')}
            style={{
              border: 'none',
              borderRadius: '9px',
              padding: '11px',
              background: mode === 'signup' ? '#6B3FE7' : 'transparent',
              color: 'white',
              fontSize: '15px',
              fontWeight: 'bold'
            }}
          >
            ثبت‌نام
          </button>
        </div>

        <form onSubmit={submit}>
          <label
            htmlFor="email"
            style={{
              display: 'block',
              fontSize: '14px',
              marginBottom: '8px'
            }}
          >
            ایمیل
          </label>

          <input
            id="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            value={email}
            onChange={event => setEmail(event.target.value)}
            placeholder="example@gmail.com"
            style={{
              width: '100%',
              boxSizing: 'border-box',
              padding: '13px',
              marginBottom: '16px',
              border: '1px solid #393963',
              borderRadius: '11px',
              background: '#101027',
              color: 'white',
              fontSize: '16px',
              outline: 'none',
              direction: 'ltr',
              textAlign: 'left'
            }}
          />

          <label
            htmlFor="password"
            style={{
              display: 'block',
              fontSize: '14px',
              marginBottom: '8px'
            }}
          >
            رمز عبور
          </label>

          <input
            id="password"
            type="password"
            autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
            value={password}
            onChange={event => setPassword(event.target.value)}
            placeholder="حداقل ۶ کاراکتر"
            style={{
              width: '100%',
              boxSizing: 'border-box',
              padding: '13px',
              marginBottom: '18px',
              border: '1px solid #393963',
              borderRadius: '11px',
              background: '#101027',
              color: 'white',
              fontSize: '16px',
              outline: 'none'
            }}
          />

          {message && (
            <div
              style={{
                background: isError ? '#4a1f2a' : '#173d31',
                color: isError ? '#ffb7c2' : '#a8f1d4',
                borderRadius: '10px',
                padding: '11px',
                marginBottom: '16px',
                fontSize: '14px',
                lineHeight: 1.7
              }}
            >
              {message}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            style={{
              width: '100%',
              border: 'none',
              borderRadius: '11px',
              padding: '14px',
              background: loading ? '#463080' : '#6B3FE7',
              color: 'white',
              fontSize: '16px',
              fontWeight: 'bold'
            }}
          >
            {loading
              ? 'کمی صبر کن...'
              : mode === 'signup'
                ? 'ساخت حساب رایگان'
                : 'ورود به ChatoGo'}
          </button>
        </form>

        <p
          style={{
            color: '#8989a5',
            textAlign: 'center',
            fontSize: '12px',
            lineHeight: 1.8,
            marginTop: '18px',
            marginBottom: 0
          }}
        >
          با ثبت‌نام، ۱۵ کردیت رایگان روزانه دریافت می‌کنی.
        </p>
      </div>
    </main>
  );
}
