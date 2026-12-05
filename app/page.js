export default function Home() {
  return (
    <main style={{
      minHeight: '100vh',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      background: '#0f0f23',
      color: 'white',
      fontFamily: 'sans-serif',
      padding: '20px',
      textAlign: 'center'
    }}>
      <h1 style={{ fontSize: '56px', margin: 0 }}>
        ChatoGo
      </h1>

      <p style={{ fontSize: '18px', opacity: 0.85 }}>
        دستیار هوش مصنوعی رایگان
      </p>

      <a
        href="https://t.me/poyan_oGo"
        target="_blank"
        rel="noreferrer"
        style={{
          marginTop: '32px',
          background: '#6B3FE7',
          color: 'white',
          padding: '14px 28px',
          borderRadius: '12px',
          textDecoration: 'none',
          fontWeight: 'bold'
        }}
      >
        اشتراک ویژه
      </a>

      <p style={{ fontSize: '13px', marginTop: '40px', opacity: 0.5 }}>
        به‌زودی: چت، تصویرسازی و مدل‌های متنوع
      </p>
    </main>
  );
}
