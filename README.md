# Sawad Online

متجر شحن الألعاب: واجهة (public/) + API وقاعدة بيانات SQLite (server/ و database/).

## التشغيل على سيرفر (VPS / Render / Railway ...)
```bash
cp .env.example .env        # وعدّل JWT_SECRET و ADMIN_PASSWORD
npm install
npm run seed                # ينشئ حساب الأدمن (الإيميل والباسورد من .env)
npm start                   # http://localhost:3000
```
أو بالدوكر: `docker compose up -d --build`

## الهيكل
- `public/index.html` الواجهة كاملة (بتتخدم من السيرفر نفسه)
- `server/` الـ API: `routes/` `controllers/` `middlewares/` (auth, rateLimiter) `utils/` `config/`
- `database/migrations/` هيكل الجداول، `database/seeders/` إنشاء الأدمن
- `tests/api.test.js` اختبارات الـ API: `npm test`

## اللي شغال فعلاً على السيرفر
- تسجيل عميل جديد (إيميل + كلمة سر + دولة) وتسجيل الدخول. كلمات السر مشفّرة (bcrypt).
- **أي عميل يسجّل يظهر في «قائمة العملاء» عند الأدمن من أي جهاز.**
- الأدمن يتحدد من القاعدة فقط (seed)، ومحدش يقدر يسجّل نفسه أدمن.
- API للطلبات (خصم الرصيد واسترجاعه عند الرفض)، وإيقاف العميل وتعديل رصيده (للأدمن).
- حد لمحاولات الدخول (rate limit).

## لسه محلي (لازم تكمّله لاحقاً)
- الطلبات والأرصدة والمنتجات جوه الواجهة لسه بتتخزن في المتصفح. الـ API جاهز ليها (`/api/orders` و`/api/store`) لكن الواجهة مش متوصّلة بيها بعد.
- الدخول بجوجل غير متاح في وضع السيرفر. «نسيت كلمة السر» بالإيميل محتاج SMTP.

## ملاحظة
GitHub Pages **لا يشغّل** السيرفر ده. لازم استضافة Node (Render / Railway / VPS).
