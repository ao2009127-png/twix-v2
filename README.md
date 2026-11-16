# TWIX Gaming Lounge V2 — المرجع الموحد والشامل (Blueprint)

## 1. الأدوات والحسابات المربوطة
- GitHub Repo: ao2009127-png/twix-v2 (Private).
- Hosting: Cloudflare Pages (مرتبط بـ twix-v2).
- Database & Realtime: Supabase (Project: twix-gaming-lounge)
  - URL: https://hqdsukcdzrbcdqztwehr.supabase.co
  - Client Key: Publishable key في الواجهة.
- Storage Buckets: twix-public (2MB) & twix-private (5MB).
- Backend & AI Worker: https://twixair.ao5533441100.workers.dev
  - تم ربط Workers AI بنجاح لحل خطأ 429.
  - المتغيرات السرية المربوطة: ADMIN_AI_SECRET, ONESIGNAL_API_KEY, ONESIGNAL_APP_ID, SUPABASE_URL, SUPABASE_SECRET_KEY, TURN_USERNAME, TURN_PASSWORD.
  - Cron Trigger: يعمل كل 12 ساعة لصيانة قاعدة البيانات وتنظيف الستوري والمكالمات.
- WebRTC Calls: STUN + ExpressTURN (free.expressturn.com:3478).
- Push Notifications: OneSignal (AppId: 275c2534-4e51-4ff3-9977-07004ddbba92).

## 2. ما تم إنجازه بنجاح حتى الآن (ممنوع إعادة تنفيذه):
✅ الخطوة 1: بناء قاعدة البيانات في Supabase كاملة (الجداول الـ 25 + دوال الأمان والحسابات الذرية RPC + Realtime + RLS).
✅ الخطوة 2: إنشاء حاويات التخزين twix-public و twix-private.
✅ الخطوة 3: تحديث ونشر كود Cloudflare Worker (twixair) بنجاح 100% بدون أخطاء.
✅ الخطوة 4: إنشاء مستودع twix-v2 على GitHub، وإنشاء ملفي OneSignalSDKWorker.js و manifest.json داخله.

## 3. الخطوة الحالية والمطلوبة الآن:
- كتابة وتجهيز كود الملف الرئيسي index.html لرفعه في مستودع twix-v2.
- القواعد الإلزامية للكود:
  1. تقسيم الكود لأجزاء (~65 سطر لكل جزء)، وإرسال 4 أجزاء في كل رد.
  2. إزالة أي مسافات بادئة زائدة من أول السطور (Flat Clean Indent) لمنع حدوث "سلالم" على متصفح التابلت.
  3. دعم اللغة الإنجليزية بنسبة 100% لكامل التطبيق (العملاء + لوحة الإدارة + التنبيهات + الحالات + الأزرار) والتحويل الكامل LTR/RTL.
  4. حل كافة مشاكل الصور الـ 17: منع تداخل بانر النظام مع الهيدر (Safe Area)، تفعيل الحجز بكود نصي تحت الـ QR، إصلاح شات المدير ومنع الصفوف الفارغة، قفل الرسائل المؤقتة بعد 5ث فورياً، وإنهاء المكالمات الفارغة تلقائياً مع حجب مشاركة الشاشة على الموبايل.
