const css = `
*{box-sizing:border-box}
body{margin:0}
.page{min-height:100dvh;font-family:sans-serif;color:#18181f;
  background:linear-gradient(180deg,#fff 0%,#fff7ee 100%);padding:24px 16px}
.box{max-width:760px;margin:0 auto;background:#fff;border:1px solid #f0e8df;
  border-radius:26px;padding:22px;box-shadow:0 18px 50px rgba(60,35,20,.08)}
h1{font-size:24px;margin:0 0 6px}
h2{font-size:18px;margin:26px 0 8px;color:#6B3FE7}
p,li{font-size:14px;line-height:2.1;color:#4a4458}
ul{padding-right:18px;margin:0}
.date{color:#9a95a6;font-size:12px}
a{color:#6B3FE7;font-weight:800;text-decoration:none}
`;

export const metadata = { title: 'حریم خصوصی و قوانین | ChatoGo' };

export default function Privacy() {
  return (
    <main dir="rtl" className="page">
      <style dangerouslySetInnerHTML={{ __html: css }} />
      <div className="box">
        <h1>حریم خصوصی و قوانین استفاده چت‌اُگو</h1>
        <p className="date">آخرین به‌روزرسانی: دسامبر ۲۰۲۶</p>

        <h2>چه اطلاعاتی جمع می‌کنیم</h2>
        <ul>
          <li>ایمیل و نام شما، وقتی با ایمیل یا حساب گوگل وارد می‌شوید.</li>
          <li>تعداد کردیت و نوع اشتراک شما.</li>
          <li>متن پیام‌ها و توضیح تصویرها فقط برای ساختن پاسخ به سرویس‌های هوش مصنوعی (Google Gemini و Cloudflare) فرستاده می‌شود.</li>
          <li>تاریخچه‌ی چت‌ها روی دستگاه خود شما ذخیره می‌شود، نه روی سرور ما.</li>
        </ul>

        <h2>از اطلاعات چطور استفاده می‌کنیم</h2>
        <ul>
          <li>فقط برای ورود شما، مدیریت کردیت و ارائه‌ی خدمات سایت.</li>
          <li>اطلاعات شما را به هیچ‌کس نمی‌فروشیم و برای تبلیغات استفاده نمی‌کنیم.</li>
        </ul>

        <h2>حذف حساب</h2>
        <p>برای حذف حساب و اطلاعاتتان از طریق <a href="https://t.me/poyan_oGo" target="_blank" rel="noreferrer">تلگرام</a> پیام بدهید.</p>

        <h2 id="terms">قوانین استفاده</h2>
        <ul>
          <li>استفاده از سایت برای کارهای غیرقانونی، آزار دیگران یا ساخت محتوای غیراخلاقی ممنوع است.</li>
          <li>ساختن چند حساب برای گرفتن کردیت رایگان بیشتر مجاز نیست و ممکن است حساب‌ها مسدود شوند.</li>
          <li>پاسخ‌های هوش مصنوعی ممکن است اشتباه داشته باشند. برای تصمیم‌های مهم، آن‌ها را بررسی کنید.</li>
          <li>اشتراک ویژه برای مدت مشخص‌شده فعال است و بعد از آن به حساب رایگان برمی‌گردد.</li>
        </ul>

        <h2>تماس</h2>
        <p>تلگرام: <a href="https://t.me/poyan_oGo" target="_blank" rel="noreferrer">@poyan_oGo</a></p>

        <p><a href="/">بازگشت به صفحه اصلی</a></p>
      </div>
    </main>
  );
}
