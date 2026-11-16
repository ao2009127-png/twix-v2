# TWIX Gaming Lounge V2 — المرجع الموحد للمشروع (Blueprint)

## 1. الأدوات والحسابات المربوطة (مجانية 100%)
- **GitHub Repo:** `ao2009127-png/twix-v2` (Private — مبني بـ Vite + React + Tailwind، بدون Babel/Tailwind CDN).
- **Hosting:** Cloudflare Pages (مرتبط أوتوماتيك بـ `twix-v2`، شهادة HTTPS).
- **Database & Realtime:** Supabase Project `twix-gaming-lounge`
  - URL: `https://hqdsukcdzrbcdqztwehr.supabase.co`
  - Client Key: `Publishable key` فقط في المتصفح (ممنوع وضع Secret Key في الواجهة).
- **Storage Buckets (تم إلغاء Base64 و media_docs نهائياً):**
  - `twix-public` (Public, حد أقصى 2MB): لوجو الصالة، صور البروفايل، صور الشلة، صور نادي الذكريات.
  - `twix-private` (Private, حد أقصى 5MB): إيصالات التحويل، صور البطاقات، صور وتسجيلات الشات والستوري (تُفتح بروابط مؤقتة Signed URLs عبر Worker).
- **AI & Backend Worker:** `https://twixair.ao5533441100.workers.dev`
  - Binding: `AI` (Cloudflare Workers AI — تم إلغاء Gemini نهائياً لحل خطأ 429).
  - Secrets/Vars الموجودة بالـ Worker: `ADMIN_AI_SECRET`, `ONESIGNAL_API_KEY`, `ONESIGNAL_APP_ID`, `SUPABASE_URL`, `SUPABASE_SECRET_KEY` (ويُضاف لاحقاً `TURN_USERNAME`, `TURN_PASSWORD`).
  - Cron Trigger: كل 12 ساعة (لمنع توقف Supabase بعد 7 أيام خمول + حذف الستوري المنتهية بعد 24 ساعة + تنظيف إشارات المكالمات القديمة).
- **Notifications:** OneSignal (`appId: 275c2534-4e51-4ff3-9977-07004ddbba92`, Typical site + Slide Prompt + `OneSignalSDKWorker.js` في الجذر، وتحديث `Site URL` لرابط Cloudflare Pages بعد النشر).
- **WebRTC Calls:** Google/Cloudflare STUN + ExpressTURN (`free.expressturn.com:3478`).
- **App Packaging:** PWABuilder (ملف `manifest.json` حقيقي + أيقونات PNG 192/512 + `sw.js` متوافق مع OneSignal، وإلغاء AppsGeyser).
- **البيئة المحذوفة:** إلغاء Firebase (App/Auth/Firestore) بالكامل.

## 2. هيكل قاعدة البيانات (Supabase PostgreSQL + Realtime + RLS)
- **الجداول:** `site_settings`, `snacks`, `devices`, `customers`, `public_ranks`, `bookings`, `sessions`, `sales`, `expenses`, `debts`, `external_incomes`, `wallet_requests`, `gifts`, `matches`, `challenges`, `tournaments`, `hall_of_fame`, `memories`, `reviews`, `suggestions`, `waitlist`, `offers`, `coupons`, `in_lounge_requests`, `direct_chats`, `direct_messages`, `squads`, `squad_messages`, `squad_stories`, `squad_calls`, `squad_call_signals`, `ai_memory`, `admin_logs`, `shift_handovers`.
- **حماية ودوال ذرية (RPC Functions - SECURITY DEFINER):**
  - `verify_admin_pin`, `update_admin_pin` (تخفي `admin_security` عن المتصفح).
  - `adjust_snack_stock`, `create_booking_atomic`, `confirm_booking_atomic`, `reject_or_cancel_booking_atomic`, `approve_wallet_request_atomic`, `approve_gift_atomic`, `claim_achievement_atomic`, `mark_secret_msg_opened`, `sync_squad_call_participant`.
- **توفير Egress الباقة المجانية:** تحميل الحجوزات والمبيعات بفلتر ذكي (اليوم + المعلقين فقط افتراضياً، والأرشيف عند البحث).

## 3. قائمة الإصلاحات والميزات المطلوبة (من الصور الـ 17 + طلبات المدير)
1. **إلغاء خطأ `Quota exceeded`:** بالنقل لـ Supabase + Storage + تحميل ذكي.
2. **إصلاح الـ AI (`429 Gemini`) وبطء حجز AI:** تحويل `twixair` لـ Cloudflare Workers AI (`env.AI.run`) وإلغاء Gemini.
3. **إصلاح شات المدير والوارد:** فصل `direct_chats` عن `direct_messages`، منع إنشاء صفوف فاضية أثناء حالة `يكتب الآن`، وضمان عدم اختفاء الشاتات.
4. **إصلاح كود الشلة الطويل + إشعارات الجروبات:** عدم استخدام `.toUpperCase()` داخل `onChange` (استخدام CSS `uppercase` + `dir="ltr"`) لعدم إرجاع مؤشر كيبورد أندرويد؛ وإضافة إشعار/تنبيه من بره الجروب: "جروب X فيه رسالة Y".
5. **إصلاح الرسائل المؤقتة (5ث/مرة واحدة) وقائمة القراءة:** قفل فوري نهائي في الداتا بيز والمحلي بمجرد الفتح أو انتهاء المؤقت؛ وعرض قائمة القراء بالاسم والوقت (مع احترام خصوصية Seen وإعدادات المدير زي واتساب).
6. **إصلاح الفيديو كول ومشاركة الشاشة:** إزالة العضو تلقائياً عند الخروج وإغلاق المكالمة لو أصبحت فارغة؛ إظهار إشعار لايف بوجود مكالمة جارية لأعضاء الشلة؛ ربط إشارات WebRTC بـ `call_session_id` + ExpressTURN؛ وإخفاء زر مشاركة الشاشة تلقائياً على الهواتف غير الداعمة لـ `getDisplayMedia` مع إبقائه للكمبيوتر.
7. **إصلاح التسجيل الصوتي (`🎤`):** تسجيل chunks مستقرة (`timeslice`) ورفع الملف الصوتي لـ `twix-private` في Supabase Storage.
8. **تفعيل الحجز بالكود تحت الـ QR:** إظهار كود الحجز بوضوح تحت الـ QR (+ زر نسخ) بدون تداخل؛ وفي لوحة المدير تكون خانة إدخال الكود (أي طول 5–10+ حروف أو أرقام، غير حساسة لحالة الحروف) + زر "تفعيل الحجز" هي الواجهة الأساسية، والكاميرا خيار إضافي.
9. **إصلاح التصميم والهيدر على التابلت والموبايل:** دعم `viewport-fit=cover` و `safe-area` حتى لا يغطي بانر النظام على اسم `TWIX Gaming Lounge`؛ منع انضغاط لوجو `TX`؛ إصلاح خروج الأزرار والحقول في الإيرادات الخارجية وتسليم الشفت والهيدر؛ منع تداخل أزرار الـ AI مع الفوتر؛ إلغاء إعلانات AppsGeyser.
10. **ترجمة إنجليزية شاملة 100%:** قاموس ترجمة كامل يغطي الواجهة، التنبيهات، الحالات، الإنجازات، الشلة، المكالمات، وكل لوحة تحكم المدير (عربي RTL / إنجليزي LTR).

## 4. قواعد العمل والتنفيذ
- إرسال أي كود كبير مقسماً لـ **أجزاء (~65 سطر للجزء)**، بمعدل **4 أجزاء في الدفعة الواحدة** ثم انتظار تأكيد المستخدم للمتابعة.
- الترتيب: (1) SQL في Supabase ← (2) Worker `twixair` ← (3) ملفات `twix-v2` على GitHub ← (4) Cloudflare Pages ← (5) OneSignal Site URL ← (6) PWABuilder APK.
