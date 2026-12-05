'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '../../lib/supabase';

const TELEGRAM = 'https://t.me/poyan_oGo';
const COST = 3;

const SAMPLES = [
  'گربه فضانورد روی ماه، سبک سینمایی',
  'شهر آینده با نورهای نئون در شب',
  'کافه دنج بارانی، نقاشی آبرنگ',
  'اژدهای طلایی بر فراز کوه برفی'
];

export default function ImagePage() {
  const router = useRouter();

  const [ready, setReady] = useState(false);
  const [credits, setCredits] = useState(0);
  const [plan, setPlan] = useState('free');
  const [prompt, setPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [imageUrl, setImageUrl] = useState('');
  const [imageLoaded, setImageLoaded] = useState(false);
  const [error, setError] = useState('');
  const [outOfCredits, setOutOfCredits] = useState(false);

  useEffect(() => {
    async function load() {
      const { data } = await supabase.auth.getSession();
      const session = data?.session;

      if (!session) {
        router.replace('/login');
        return;
      }

      const { data: profile } = await supabase
        .from('profiles')
        .select('credits, plan')
        .eq('id', session.user.id)
        .single();

      if (profile) {
        setCredits(profile.credits);
        setPlan(profile.plan);
      }

      setReady(true);
    }

    load();
  }, [router]);

  async function generate() {
    const text = prompt.trim();
    if (!text || loading) return;

    setLoading(true);
    setError('');
    setOutOfCredits(false);
    setImageUrl('');
    setImageLoaded(false);

    try {
      const { data } = await supabase.auth.getSession();
      const token = data?.session?.access_token;

      if (!token) {
        router.replace('/login');
        return;
      }

      const res = await fetch('/api/image', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer ' + token
        },
        body: JSON.stringify({ prompt: text })
      });

      const raw = await res.text();
      let out = {};
      try { out = JSON.parse(raw); } catch (e) {}

      if (typeof out.credits === 'number') setCredits(out.credits);
      if (out.plan) setPlan(out.plan);

      if (out.needLogin) {
        router.replace('/login');
        return;
      }

      if (out.imageUrl) {
        setImageUrl(out.imageUrl);
      } else {
        setError(out.error || 'خطای نامشخص');
        setOutOfCredits(!!out.outOfCredits);
        setLoading(false);
      }
    } catch (e) {
      setError('اتصال برقرار نشد، دوباره امتحان کن');
      setLoading(false);
    }
  }

  if (!ready) {
    return (
      <div style={{ height: '100dvh', background: '#0f0f23', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'sans-serif' }}>
        در حال بارگذاری...
      </div>
    );
  }

  return (
    <div dir="rtl" style={{ minHeight: '100dvh', background: '#0f0f23', color: 'white', fontFamily: 'sans-serif', display: 'flex', flexDirection: 'column' }}>
      <header style={{ padding: '10px 12px', borderBottom: '1px solid #2a2a4a' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
          <a href="/" style={{ color: 'white', textDecoration: 'none', fontSize: '20px', fontWeight: 'bold' }}>ChatoGo</a>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ background: credits >= COST ? '#1f3d2f' : '#4a1f2a', color: credits >= COST ? '#9ff0c6' : '#ffb7c2', padding: '6px 10px', borderRadius: '9px', fontSize: '13px', fontWeight: 'bold' }}>
              {credits} کردیت
            </span>

            {plan === 'pro' && (
              <span style={{ background: '#6B3FE7', padding: '6px 9px', borderRadius: '9px', fontSize: '12px', fontWeight: 'bold' }}>ویژه</span>
            )}
          </div>
        </div>

        <div style={{ display: 'flex', gap: '8px' }}>
          <a href="/chat" style={{ flex: 1, textAlign: 'center', background: '#1a1a3e', color: 'white', border: '1px solid #2a2a4a', padding: '9px', borderRadius: '10px', textDecoration: 'none', fontSize: '14px' }}>
            چت
          </a>

          <span style={{ flex: 1, textAlign: 'center', background: '#6B3FE7', padding: '9px', borderRadius: '10px', fontSize: '14px', fontWeight: 'bold' }}>
            تصویرسازی
          </span>
        </div>
      </header>

      <div style={{ flex: 1, padding: '16px', maxWidth: '620px', width: '100%', margin: '0 auto', boxSizing: 'border-box' }}>
        <p style={{ fontSize: '14px', opacity: 0.7, marginTop: 0, lineHeight: 1.8 }}>
          توضیح تصویرت رو بنویس. هر تصویر {COST} کردیت کم می‌کند.
        </p>

        <textarea
          value={prompt}
          onChange={e => setPrompt(e.target.value)}
          placeholder="مثلاً: گربه فضانورد روی ماه، سبک سینمایی"
          rows={3}
          style={{ width: '100%', boxSizing: 'border-box', padding: '12px', borderRadius: '12px', border: '1px solid #2a2a4a', background: '#1a1a3e', color: 'white', fontSize: '16px', outline: 'none', fontFamily: 'sans-serif', lineHeight: 1.8, resize: 'vertical' }}
        />

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '10px' }}>
          {SAMPLES.map((s, i) => (
            <button
              key={i}
              onClick={() => setPrompt(s)}
              style={{ background: '#17173a', border: '1px solid #2a2a4a', color: '#b9b9d6', borderRadius: '9px', padding: '7px 10px', fontSize: '12px' }}
            >
              {s}
            </button>
          ))}
        </div>

        <button
          onClick={generate}
          disabled={loading}
          style={{ width: '100%', marginTop: '14px', background: loading ? '#3d2a8a' : '#6B3FE7', color: 'white', border: 'none', borderRadius: '12px', padding: '14px', fontSize: '16px', fontWeight: 'bold' }}
        >
          {loading ? 'در حال ساخت تصویر...' : 'بساز (' + COST + ' کردیت)'}
        </button>

        {error && (
          <div style={{ marginTop: '14px', background: '#4a1f2a', color: '#ffb7c2', padding: '12px', borderRadius: '11px', fontSize: '14px', lineHeight: 1.8 }}>
            {error}

            {outOfCredits && (
              <div style={{ marginTop: '10px' }}>
                <a href={TELEGRAM} target="_blank" rel="noreferrer" style={{ display: 'inline-block', background: '#6B3FE7', color: 'white', padding: '9px 14px', borderRadius: '10px', textDecoration: 'none', fontSize: '13px', fontWeight: 'bold' }}>
                  تهیه اشتراک ویژه
                </a>
              </div>
            )}
          </div>
        )}

        {loading && (
          <p style={{ textAlign: 'center', opacity: 0.6, fontSize: '13px', marginTop: '16px', lineHeight: 1.8 }}>
            ساخت تصویر ۱۰ تا ۳۰ ثانیه طول می‌کشد. صبر کن.
          </p>
        )}

        {imageUrl && (
          <div style={{ marginTop: '16px' }}>
            <img
              src={imageUrl}
              alt="تصویر ساخته‌شده"
              onLoad={() => { setImageLoaded(true); setLoading(false); }}
              onError={() => { setLoading(false); setError('تصویر ساخته نشد. دوباره امتحان کن.'); }}
              style={{ width: '100%', borderRadius: '14px', border: '1px solid #2a2a4a', display: 'block' }}
            />

            {imageLoaded && (
              <a
                href={imageUrl}
                target="_blank"
                rel="noreferrer"
                style={{ display: 'block', textAlign: 'center', marginTop: '10px', background: '#1a1a3e', border: '1px solid #2a2a4a', color: 'white', padding: '12px', borderRadius: '11px', textDecoration: 'none', fontSize: '14px', fontWeight: 'bold' }}
              >
                باز کردن و ذخیره تصویر
              </a>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
