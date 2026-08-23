# نشر نظام الحسابات على Vercel باستخدام Supabase

## 1. إنشاء الجداول في Supabase

من لوحة Supabase افتح:

```text
SQL Editor → New query
```

لتشغيل **جميع أقسام البرنامج**، افتح الملف التالي من المشروع وانسخ محتواه إلى SQL Editor ثم اضغط Run:

```text
smart-accountant-schema.sql
```

ينشئ 28 جدولاً + الفهارس + البيانات الابتدائية + حساب الدخول `admin / admin123`، وهو آمن لإعادة التنفيذ.

بدائل:

```text
drizzle/0000_initial_accounting_schema.sql   ← نفس الجداول بدون بيانات ابتدائية
supabase-core-schema.sql                     ← الجداول الأساسية فقط
```

## 2. الحصول على رابط الاتصال

من Supabase:

```text
Project Settings → Database → Connection string → Transaction pooler
```

انسخ URI. يكون قريباً من:

```text
postgresql://postgres.PROJECT_REF:PASSWORD@REGION.pooler.supabase.com:6543/postgres?sslmode=require
```

إذا احتوت كلمة المرور على رموز خاصة مثل `@` أو `#` يجب أن تكون URL-encoded. رابط Supabase المنسوخ يكون جاهزاً عادةً.

## 3. إعداد Vercel

من مشروع Vercel:

```text
Settings → Environment Variables
```

أضف متغيراً واحداً فقط:

```text
Name: DATABASE_URL
Value: رابط Supabase Transaction pooler
```

فعّله لـ:

- Production
- Preview
- Development (اختياري)

لا تضف الرابط داخل الكود ولا ترفع `.env` إلى GitHub.

## 4. النشر

ارفع الكود إلى GitHub واربطه بـ Vercel، ثم أنشئ Deployment جديداً من فرع `main`.

إعداد البناء هو:

```bash
npm run build
```

ولا يتم تشغيل migrations أثناء Vercel Build، لذلك لن يفشل البناء بسبب صلاحيات قاعدة البيانات.

## 5. الرابط الثابت

بعد نجاح Production Deployment استخدم:

```text
https://PROJECT_NAME.vercel.app
```

هذا هو الرابط الثابت للمستخدمين. أي تحديث لفرع `main` ينشر على نفس الرابط.

## 6. بيانات الدخول الأولى

```text
Username: admin
Password: admin123
```

النظام يجهّز جدول المستخدمين وحساب المدير تلقائياً إذا كانت القاعدة جديدة.

## حل المشاكل

### DATABASE_URL is missing
تأكد من إضافة المتغير لـ Production وليس Preview فقط، ثم أنشئ Deployment جديداً.

### relation does not exist
نفّذ ملف `drizzle/0000_initial_accounting_schema.sql` الكامل في Supabase SQL Editor.

### password authentication failed
أعد نسخ Transaction pooler URI وتأكد من كلمة المرور وعدم وجود مسافات.

### Failed query: users
أعد نشر آخر كود؛ النظام يحتوي إصلاحاً آمناً ينشئ/يحدّث جدول المستخدمين تلقائياً.
