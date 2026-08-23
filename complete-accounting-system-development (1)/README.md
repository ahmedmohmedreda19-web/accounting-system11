# نظام الحسابات والمالية المتكامل

تطبيق Next.js + PostgreSQL/Supabase + Drizzle ORM لإدارة العملاء والموردين والخزينة والفواتير والموظفين والحضور والمخزون والقيود والتقارير.

## التبعيات

جميع التبعيات المطلوبة مسجلة في `package.json`، ومنها:

- Next.js / React / TypeScript
- PostgreSQL (`pg`)
- Drizzle ORM وDrizzle Kit
- Tailwind CSS
- Lucide React
- Recharts
- `server-only`

التثبيت:

```bash
npm install
```

## إعداد Supabase

1. افتح Supabase ثم **SQL Editor → New query**.
2. انسخ ونفّذ الملف الشامل:

```text
smart-accountant-schema.sql
```

ينشئ الملف **28 جدولاً** (كل أقسام النظام) + الفهارس + البيانات الابتدائية، ويشمل حساب الدخول الأول `admin / admin123`. الملف آمن لإعادة التنفيذ أكثر من مرة.

ملفات بديلة:

```text
drizzle/0000_initial_accounting_schema.sql   ← نفس الجداول بدون بيانات ابتدائية
supabase-core-schema.sql                      ← الجداول الأساسية فقط (نواة مستقلة)
```

## متغير البيئة الوحيد

انسخ **Supabase pooled connection string** من:

```text
Supabase → Project Settings → Database → Connection string → Transaction pooler
```

ثم أضفه في `.env` محلياً أو Vercel باسم:

```text
DATABASE_URL=postgresql://USER:PASSWORD@HOST:6543/postgres?sslmode=require
```

لا يحتاج المشروع إلى `DIRECT_URL` أو `DATABASE_URL_UNPOOLED` أو إعدادات Pool إضافية.

## التشغيل محلياً

```bash
npm install
npm run dev
```

## النشر على Vercel

1. ارفع المشروع إلى GitHub.
2. استورده من [Vercel New Project](https://vercel.com/new).
3. أضف `DATABASE_URL` إلى:

```text
Project Settings → Environment Variables
```

4. فعّل المتغير لـ Production وPreview.
5. اضغط Deploy.

`vercel.json` يشغّل `npm run build` فقط، ولذلك البناء لا يحاول تعديل قاعدة البيانات ولا يفشل بسبب migrations.

## تسجيل الدخول الأول

عند فتح قاعدة جديدة، النظام ينشئ المستخدم الإداري تلقائياً:

```text
Username: admin
Password: admin123
```

غيّر كلمة المرور بعد أول دخول من الإعدادات.
