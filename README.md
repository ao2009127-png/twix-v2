# TWIX Gaming Lounge V2 — المرجع الشامل النهائي (Blueprint V2.2)

## 1. البنية الأساسية والروابط والمفاتيح
- **GitHub Repo:** `ao2009127-png/twix-v2` (Private) — مرتبط بـ Cloudflare Pages.
- **Files on Repo:** `index.html`, `manifest.json`, `OneSignalSDKWorker.js`.
- **Supabase Project:** `twix-gaming-lounge`
  - `SUPABASE_URL`: `https://hqdsukcdzrbcdqztwehr.supabase.co`
  - `SUPABASE_ANON_KEY`: `sb_publishable_DDX3YwNvve7XY3krCMwLCg_D1lvRfQq`
  - Storage Buckets: `twix-public` (`public: true`) و `twix-private` (`public: false`).
- **Cloudflare Worker (`twixair`):** `https://twixair.ao5533441100.workers.dev`
  - Models: `@cf/meta/llama-3.3-70b-instruct-fp8-fast`, `@cf/meta/llama-3.1-8b-instruct-fp8-fast`, `@cf/meta/llama-3.2-11b-vision-instruct`, `@cf/openai/whisper-large-v3-turbo`.
  - Secrets: `ADMIN_AI_SECRET`, `ONESIGNAL_API_KEY`, `ONESIGNAL_APP_ID`, `SUPABASE_URL`, `SUPABASE_SECRET_KEY`, `TURN_USERNAME`, `TURN_PASSWORD`.
  - OneSignal App ID: `275c2534-4e51-4ff3-9977-07004ddbba92`.

## 2. قواعد مهمة مكتشفة من الـ Worker وقاعدة البيانات (لا تتجاهلها أبداً!)
1. **قواعد مسارات `twix-private` في `twixair` (`/signed-url`):**
   - أي صورة في `receipts/` أو `id_cards/` يجب أن يكون رقم العميل داخل المسار: `receipts/{phone}/file.jpg` و `id_cards/{phone}/file.jpg`، وإلا يرفض `twixair` عرضها للعميل بـ 403.
   - معاينة بطاقة العميل للمدير تستخدم `{ idCardPhone, adminSecret }` عبر `/signed-url`.
   - صور الشات والستوري في `twix-private` (`chat/{phone}/`, `squad_stories/{code}/`, `squad_chat/{code}/`)، والـ Cron في `twixair` يحذف ميديا `squad_stories` المنتهية من `twix-private` كل 12 ساعة.
2. **شات الـ AI (`/` و `/admin-chat`) و `/moderate`:**
   - يقرأ `imageBase64` و `audioBase64` فقط (وليس روابط Storage) -> لذلك نستخدم `asBase64={true}` في `FilePickerButton` و `VoiceMicButton` داخل شات الـ AI فقط، بينما شات المدير والشلة والستوري يرفعون لـ Storage.
   - سجل AI المدير يُحفظ ويُجلب عبر `POST /admin-history` (`adminSecret`, `action: 'save' | load`).
3. **الأسرار والخصوصية في Supabase:**
   - جدول `customers` **لا يحتوي** على `password` أو `id_card_path` أو `admin_notes` (هي في `customer_secrets` بدون RLS عام، ولا تُلمس إلا عبر دوال RPC أو `twixair`).
   - جدول `customers` يحتوي على `trust_note` لحفظ ملاحظات الإدارة السرية الظاهرة للمدير.
   - `site_settings` أعمدتها `(key, data, updated_at)`؛ المفتاح الأساسي `key` وليس `id`.
   - `snacks` جدول مستقل (وليس `inventory`).
   - `public_ranks` مفتاحها `phone` (وليس `id`).
   - `squads` مفتاحها `code` (Capital)، ولا تحتوي على `last_msg_at` أو `last_msg_sender`.
   - `squad_calls` مفتاحها `squad_code` وتستخدم `call_session_id`؛ و`squad_call_signals` عمودها `id` تلقائي (`bigint`) وتحتاج `call_session_id` بدون `ts`.

## 3. الدوال الذرية في Supabase (الـ 19 RPC المؤكدين)
- **الإدارة:** `has_admin_pins()`, `init_admin_pins(p_master, p_s1, p_s2)`, `verify_admin_pin(p_hash)` -> `'master'|'shift_1'|'shift_2'|null`, `update_admin_pin(p_old_hash, p_target, p_new_hash)`.
- **العملاء:** `customer_signup(...)` -> `{ok, error}`, `customer_login(p_phone, p_pass_hash)` -> `{ok, customer, error, reason}`, `customer_update_secret(p_phone, p_pass_hash, p_pv, p_id_card_path)`, `migrate_customer_phone(p_old, p_new)`.
- **المحفظة والمخزون والجوائز:** `push_customer_meta(...)`, `adjust_customer_booking_resources(...)`, `adjust_snack_stock(p_deltas)`, `update_public_rank_xp(p_phone, p_name, p_xp, p_mkey)`, `claim_achievement_atomic(p_phone, p_key, p_xp, p_reward, p_title, p_date, p_time, p_mkey)`, `approve_gift_atomic(p_gift_id, p_admin, p_sdate, p_stime, p_exp, p_date, p_time)`, `approve_wallet_request_atomic(p_req_id, p_admin, p_date, p_time)`.
- **الشلة والمكالمات:** `mark_secret_msg_opened(p_msg_id, p_reader)`, `mark_squad_seen(p_msg_id, p_reader)`, `mark_story_seen(p_story_id, p_reader)`, `sync_squad_call_participant(p_code, p_action, p_key, p_name, p_mode, p_sid)` -> `{active, call_session_id}`.

## 4. حالة ملف `index.html` الجديد حتى الآن
- ✅ **تم بناؤه ولصقه بالكامل (الأجزاء 1 إلى 19):**
  - 1–4: Head, Meta, Safe Area, Print CSS, Supabase client, Helpers, `checkDuplicateReceiptHash`, Audio, Compression, Storage, `PrivateImg`, `FilePickerButton`.
  - 5–9: Fingerprint, `submitGiftRequest`, `pushCustomerMeta`, `atomicAdjustSnackStock`, `updatePublicRankXP`, All `DEFAULT_*` configs, Pricing/Level/Trust/Timer/NoShow/SlotFinder, `getWhatsAppUrl`, QR helpers, `TwixUIProvider`, `AppErrorBoundary`.
  - 10–14: `VoiceMicButton`, `AudioPlayerBubble`, `DirectChatBox`, `CustomerAIDraftForm`, `GamingAIAssistant`, `HomePage` (مع الأسعار الخاصة، الألعاب المتاحة، كارت الأمان).
  - 15–19: `TVDisplayPage`, `HallOfFamePage`, `MemoriesPage`, `GuidePage`, `fetchBookingDaySchedule`, `BookingSnacksAndPromo`, `BookingPage`, `PaymentSuccessView`, `PaymentPage` (مع `receipt_hash`، كشف التكرار، قفل الكوبون، الاسترجاع التلقائي)، `BundlesPage`.
- ⏳ **المتبقي من الجزء 20 حتى نهاية الملف:**
  - الدفعة 5 (الأجزاء 20–24): `PartiesPage`, `PredictionsPage`, `ChallengesPage`, `LuckyWheelPage`, تشفير الشلة + `SquadStoriesSection`.
  - الدفعة 6 (الأجزاء 25–29): `SquadBillAndRaffle`, `SquadMembersModal`, `SquadCallRoom`, `SquadChatBox`, `SquadHubPage`.
  - الدفعة 7 (الأجزاء 30–34): `InLoungePage`, `ReviewsPage`, `SettingsPage`, `AccountAuthView`, `AccountAchievementsBox` + `executeCustomerCancellation`, `AccountPage`.
  - الدفعة 8+9 (من الجزء 35 للنهاية): `createAdminHandlers`, `AdminQRScannerModal`, `AdminQRPrintModal`, `AdminDossierModal`, باقي تبويبات `AdminPage` الكاملة + `AdminAIChatModal` + `AppInner` + `App` + إغلاق الملف.

## 5. قواعد تسليم الأكواد (ممنوع كسرها)
- **5 أجزاء في كل رسالة**، وكل جزء **لا يتعدى 65 سطر**.
- الكود **مسطح من أول السطر** بدون مسافات بادئة وبدون تعليقات عربية داخل السطور، ودعم كامل للعربي والإنجليزي (`L(ar, en, lang)`), وبدون حذف أي ميزة.
