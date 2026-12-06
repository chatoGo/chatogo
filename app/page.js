const TELEGRAM = 'https://t.me/poyan_oGo';

const css = `
*{box-sizing:border-box}
body{margin:0}
.page{
  min-height:100dvh;
  font-family:sans-serif;
  color:#18181f;
  background:
    radial-gradient(circle at 20% 15%, rgba(107,63,231,.13), transparent 26%),
    radial-gradient(circle at 80% 70%, rgba(255,185,122,.23), transparent 28%),
    linear-gradient(180deg,#fff 0%,#fff7ee 100%);
}
.wrap{max-width:980px;margin:0 auto;padding:0 18px}
.nav{
  height:76px;
  display:flex;
  align-items:center;
  justify-content:space-between;
  gap:12px;
}
.brand{display:flex;align-items:center;gap:10px;text-decoration:none;color:#111}
.mark{
  width:42px;height:42px;border-radius:14px;
  background:linear-gradient(135deg,#6B3FE7,#ff8a3d);
  display:grid;place-items:center;
  box-shadow:0 10px 25px rgba(107,63,231,.24);
}
.mark svg{width:24px;height:24px}
.logo-text{font-size:28px;font-weight:900;letter-spacing:-.5px}
.menu{width:42px;height:42px;border:0;background:#fff;border-radius:14px;box-shadow:0 8px 24px rgba(20,20,40,.08);display:grid;place-items:center}
.menu span{display:block;width:20px;height:2px;background:#111;margin:3px 0;border-radius:4px}
.alert{
  background:#080808;
  color:#fff;
  border-radius:0;
  margin:0 -18px;
  padding:12px 18px;
  display:flex;
  align-items:center;
  justify-content:center;
  gap:10px;
  font-size:14px;
  line-height:1.8;
  text-align:center;
}
.alert b{color:#ffc36b}
.hero{
  padding:86px 0 24px;
  text-align:center;
}
.hero h1{
  font-size:36px;
  line-height:1.35;
  margin:0 0 12px;
  font-weight:900;
  letter-spacing:-.8px;
}
.hero p{
  margin:0 auto;
  max-width:560px;
  color:#666273;
  font-size:15px;
  line-height:2;
}
.tools{
  margin:28px auto 18px;
  display:flex;
  justify-content:center;
  gap:12px;
  flex-wrap:wrap;
  max-width:760px;
}
.tool{
  display:flex;
  align-items:center;
  gap:9px;
  min-height:54px;
  padding:0 20px;
  border:1px solid #eee6df;
  border-radius:999px;
  color:#373241;
  background:rgba(255,255,255,.78);
  text-decoration:none;
  box-shadow:0 10px 30px rgba(35,25,20,.05);
  backdrop-filter:blur(10px);
  font-size:15px;
  font-weight:700;
}
.tool.active{border-color:#d9c9ff;background:#fff}
.ico{
  width:31px;height:31px;border-radius:10px;
  display:grid;place-items:center;
  color:#fff;
  flex:0 0 auto;
}
.purple{background:#6B3FE7}
.orange{background:#ff8a3d}
.blue{background:#2377ff}
.green{background:#23b26d}
.red{background:#f04444}
.input-card{
  margin:74px auto 0;
  max-width:900px;
  background:#fff;
  border:1px solid #f0e8df;
  border-radius:32px;
  box-shadow:0 28px 70px rgba(60,35,20,.13);
  padding:20px;
}
.input-card p{
  margin:0 0 34px;
  color:#8a8793;
  font-size:20px;
  text-align:right;
}
.actions{
  display:flex;
  align-items:center;
  justify-content:space-between;
  gap:10px;
}
.left-actions{display:flex;gap:12px;align-items:center}
.round{
  width:48px;height:48px;border-radius:16px;
  display:grid;place-items:center;
  border:0;
  background:#fff0df;
  color:#fff;
}
.round.send{background:#ffd6b1;color:#fff}
.round.dark{background:#fff;color:#111;border:1px solid #eee}
.start{
  display:flex;
  gap:12px;
  justify-content:center;
  flex-wrap:wrap;
  margin:20px 0 0;
}
.btn{
  text-decoration:none;
  border-radius:16px;
  padding:14px 24px;
  font-weight:900;
  font-size:15px;
}
.primary{background:#6B3FE7;color:#fff}
.ghost{background:#fff;color:#201c2c;border:1px solid #eee2d8}
.models{
  margin:38px auto 20px;
  max-width:840px;
  background:rgba(255,255,255,.66);
  border:1px solid #f0e4d9;
  border-radius:26px;
  padding:18px;
  box-shadow:0 18px 50px rgba(40,25,15,.07);
}
.models h2{font-size:20px;margin:0 0 14px;text-align:center}
.model-list{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.model{
  display:flex;
  align-items:center;
  justify-content:space-between;
  gap:10px;
  background:#fff;
  border:1px solid #f0e9e2;
  border-radius:18px;
  padding:14px;
}
.model strong{font-size:14px}
.model span{display:block;color:#777282;font-size:12px;margin-top:5px;line-height:1.6}
.badge{
  background:#e9fff2;
  color:#129653;
  border-radius:999px;
  padding:5px 9px;
  font-size:11px;
  font-weight:900;
  white-space:nowrap;
}
.badge.pro{background:#fff0df;color:#e36a16}
.footer{
  padding:30px 0 24px;
  color:#8b8794;
  text-align:center;
  font-size:13px;
}
.footer a{color:#6B3FE7;text-decoration:none;font-weight:800}
@media(min-width:900px){
  .hero h1{font-size:48px}
  .input-card{margin-top:92px}
}
@media(max-width:680px){
  .nav{height:68px}
  .logo-text{font-size:25px}
  .hero{padding:74px 0 18px}
  .hero h1{font-size:31px}
  .tools{gap:9px}
  .tool{min-height:50px;padding:0 14px;font-size:14px}
  .input-card{margin-top:58px;border-radius:28px}
  .input-card p{font-size:18px}
  .model-list{grid-template-columns:1fr}
}
`;

export default function Home() {
  return (
    <main dir="rtl" className="page">
      <style dangerouslySetInnerHTML={{ __html: css }} />

      <div className="wrap">
        <nav className="nav">
          <a href="/" className="brand">
            <span className="mark">
              <svg viewBox="0 0 24 24" fill="none">
                <path d="M12 3l2.2 4.5L19 9.1l-4.3 2.6L13.5 17 12 13.2 10.5 17l-1.2-5.3L5 9.1l4.8-1.6L12 3z" fill="white"/>
              </svg>
            </span>
            <span className="logo-text">چت‌اُگو</span>
          </a>

          <a className="btn primary" href="/login">ورود</a>
        </nav>

        <div className="alert">
          <span>⚠</span>
          <span>برای تجربه بهتر، اگر سایت باز نشد یا کند بود، فیلترشکن را روشن کنید.</span>
        </div>

        <section className="hero">
          <h1>چی می‌خوای برات انجام بدم؟</h1>
          <p>
            با چت‌اُگو می‌تونی فارسی چت کنی، تصویر بسازی، متن بنویسی، ایده بگیری و از چند مدل هوش مصنوعی استفاده کنی.
          </p>

          <div className="tools">
            <a className="tool active" href="/chat">
              <span className="ico purple">✦</span>
              چت هوش مصنوعی
            </a>

            <a className="tool" href="/image">
              <span className="ico blue">▣</span>
              ساخت عکس
            </a>

            <a className="tool" href="/chat">
              <span className="ico green">⌘</span>
              دستیارها
            </a>

            <a className="tool" href={TELEGRAM} target="_blank" rel="noreferrer">
              <span className="ico orange">★</span>
              اشتراک ویژه
            </a>
          </div>

          <div className="input-card">
            <p>هرچی می‌خوای بپرس!</p>

            <div className="actions">
              <div className="left-actions">
                <a className="round send" href="/chat" aria-label="شروع چت">
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
                    <path d="M12 19V5M12 5l-6 6M12 5l6 6" stroke="white" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                </a>
                <a className="round dark" href="/image" aria-label="ساخت تصویر">
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
                    <path d="M5 17l4-4 3 3 5-6 2 3v5H5z" stroke="#111" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                    <path d="M8 8h.01" stroke="#111" strokeWidth="3" strokeLinecap="round"/>
                  </svg>
                </a>
              </div>

              <a className="btn ghost" href="/login">۱۵ کردیت رایگان روزانه</a>
            </div>
          </div>

          <div className="start">
            <a className="btn primary" href="/chat">شروع چت</a>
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
            <a href="/chat">چت</a> · <a href="/image">تصویرسازی</a> · <a href={TELEGRAM} target="_blank" rel="noreferrer">پشتیبانی تلگرام</a>
          </div>
        </footer>
      </div>
    </main>
  );
}
