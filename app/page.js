const TELEGRAM = 'https://t.me/poyan_oGo';

const css = `
*{box-sizing:border-box}
body{margin:0}
.wrap{max-width:1000px;margin:0 auto;padding:0 20px}
.nav{display:flex;align-items:center;justify-content:space-between;padding:16px 0;border-bottom:1px solid #22224a}
.logo{color:#fff;text-decoration:none;font-size:24px;font-weight:bold}
.navbtn{background:#6B3FE7;color:#fff;text-decoration:none;padding:9px 16px;border-radius:10px;font-size:14px;font-weight:bold}
.hero{text-align:center;padding:56px 0 40px}
.hero h1{font-size:44px;margin:0 0 14px;line-height:1.3}
.hero p{font-size:17px;color:#b4b4d2;margin:0 auto 28px;max-width:560px;line-height:2}
.btns{display:flex;gap:12px;justify-content:center;flex-wrap:wrap}
.btn{text-decoration:none;padding:15px 30px;border-radius:13px;font-size:16px;font-weight:bold;display:inline-block}
.primary{background:#6B3FE7;color:#fff}
.ghost{background:#17173a;color:#fff;border:1px solid #32325e}
.grid{display:grid;grid-template-columns:repeat(3,1fr);gap:14px;padding:30px 0 10px}
.card{background:#151533;border:1px solid #26264e;border-radius:16px;padding:20px}
.card h3{margin:0 0 8px;font-size:17px}
.card p{margin:0;font-size:14px;color:#a8a8c8;line-height:1.9}
.plans{display:grid;grid-template-columns:1fr 1fr;gap:14px;padding:16px 0 40px}
.plan{background:#151533;border:1px solid #26264e;border-radius:16px;padding:22px}
.plan.pro{border-color:#6B3FE7}
.plan h3{margin:0 0 4px;font-size:19px}
.big{font-size:30px;font-weight:bold;margin:6px 0 12px}
.plan ul{margin:0 0 16px;padding:0 18px 0 0;color:#a8a8c8;font-size:14px;line-height:2.1}
.sec-title{text-align:center;font-size:26px;margin:36px 0 4px}
.sec-sub{text-align:center;color:#8f8fb0;font-size:14px;margin:0 0 10px}
.foot{border-top:1px solid #22224a;padding:22px 0 30px;text-align:center;color:#7d7da0;font-size:13px;line-height:2}
.foot a{color:#b9b9d6}
@media(max-width:700px){
.hero{padding:40px 0 30px}
.hero h1{font-size:33px}
.grid{grid-template-columns:1fr}
.plans{grid-template-columns:1fr}
.btn{width:100%;text-align:center}
}
`;

export default function Home() {
  return (
    <main dir="rtl" style={{ minHeight: '100dvh', background: '#0f0f23', color: '#fff', fontFamily: 'sans-serif' }}>
      <style dangerouslySetInnerHTML={{ __html: css }} />

      <div className="wrap">
        <div className="nav">
          <span className="logo">ChatoGo</span>
          <a className="navbtn" href="/login">ورود / ثبت‌نام</a>
        </div>

        <section className="hero">
          <h1>هوش مصنوعی فارسی،<br />رایگان و بدون دردسر</h1>
          <p>با ChatoGo می‌تونی با چند مدل هوش مصنوعی به فارسی حرف بزنی و تصویر بسازی. ثبت‌نام یک دقیقه طول می‌کشه و هر روز ۱۵ کردیت رایگان می‌گیری.</p>
          <div className="btns">
            <a className="btn primary" href="/chat">شروع چت</a>
            <a className="btn ghost" href="/image">ساخت تصویر</a>
          </div>
        </section>

        <h2 className="sec-title">چی داری؟</h2>
        <p className="sec-sub">همه چیز به فارسی، روی گوشی و کامپیوتر</p>

        <div className="grid">
          <div className="card">
            <h3>چت فارسی با حافظه</h3>
            <p>سوال بپرس، متن بنویس، ترجمه کن. گفتگو رو یادش می‌مونه و دنباله‌ش رو می‌گیره.</p>
          </div>
          <div className="card">
            <h3>چهار مدل هوش مصنوعی</h3>
            <p>از مدل سریع تا مدل باهوش. هر کدوم رو خواستی از منوی بالای چت انتخاب کن.</p>
          </div>
          <div className="card">
            <h3>تصویرسازی</h3>
            <p>توضیحت رو فارسی بنویس، خودش به انگلیسی تبدیل می‌کنه و تصویر با کیفیت می‌سازه.</p>
          </div>
        </div>

        <h2 className="sec-title">کردیت چطور کار می‌کنه؟</h2>
        <p className="sec-sub">هر روز کردیتت دوباره پر می‌شه</p>

        <div className="plans">
          <div className="plan">
            <h3>رایگان</h3>
            <div className="big">۱۵ کردیت در روز</div>
            <ul>
              <li>چت سریع: ۱ کردیت</li>
              <li>مدل قوی‌تر: ۲ تا ۳ کردیت</li>
              <li>هر تصویر: ۳ کردیت</li>
              <li>دسترسی به همه‌ی مدل‌ها</li>
            </ul>
            <a className="btn primary" href="/login">ثبت‌نام رایگان</a>
          </div>

          <div className="plan pro">
            <h3>ویژه</h3>
            <div className="big">۱۵۰ کردیت در روز</div>
            <ul>
              <li>ده برابر کردیت بیشتر</li>
              <li>نشان ویژه کنار حسابت</li>
              <li>مناسب استفاده‌ی روزانه و کاری</li>
              <li>فعال‌سازی از طریق تلگرام</li>
            </ul>
            <a className="btn primary" href={TELEGRAM} target="_blank" rel="noreferrer">تهیه اشتراک ویژه</a>
          </div>
        </div>

        <div className="foot">
          <div>ChatoGo · دستیار هوش مصنوعی فارسی</div>
          <div>
            <a href="/chat">چت</a> · <a href="/image">تصویرسازی</a> · <a href={TELEGRAM} target="_blank" rel="noreferrer">پشتیبانی تلگرام</a>
          </div>
        </div>
      </div>
    </main>
  );
}
