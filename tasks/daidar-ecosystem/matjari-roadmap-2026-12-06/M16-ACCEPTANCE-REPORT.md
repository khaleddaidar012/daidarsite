# M16 — تقرير قبول رحلة متجري وجاهزية Preview للمراجعة

- الفرع المعزول: `feat/matjari-roadmap-p0` (مبني من `main` `00fb007` داخل worktree منفصل؛ لم يُمس فرع `codex/inv-007-product-settings`).
- النشر على الإنتاج: **لم يتم أي دمج أو push لـ `main` ولم يتم نشر Production** وفق [DECISIONS.md](./DECISIONS.md).
- تاريخ التحقق المحلي: `2026-12-07`.

---

## 1. مصفوفة القبول والنتائج الفعلية (Pass / Fail / غير مختبر)

| البند | النتيجة | الدليل الفعلي |
|---|---|---|
| فصل مسار «ابدأ متجرك» عن «اطلب متجر مخصص» وحفظ UTM المنقّح (`M02`) | **Pass** | `scripts/test-matjari-p0.cjs` + فحص `shared/utm.ts` و`ServicesSection`/`Navbar`/`Footer`/`HubBannerSection`/`SolutionFinderSection` |
| صفحة الهيرو وهوية «متجري من دعيدر» وعرض 14 يومًا بعد `M09` (`M03`) | **Pass** | Chrome E2E (`verify-wave3.mjs` و`verify-wave4-m16.mjs`) على AR (RTL) وEN (LTR) |
| المتجر التجريبي الآمن بدون طلبات/زيارات حقيقية ولقطات حقيقية (`M04`) | **Pass** | `scripts/test-matjari-p0.cjs` (حظر `POST /orders` بـ `403` وتجاهل `POST /visit`) + لقطات `matjari/public/landing/demo-storefront-*.png` |
| المسودة القصيرة قبل التسجيل بدون PII (`M05`) | **Pass** | `scripts/test-matjari-p1-wave2.cjs` (تخزين `name`/`slug`/`updatedAt` فقط لمدة 30 يومًا) |
| SSO للتاجر والعودة الصحيحة وعزل الأدوار وربط القديم (`M06`) | **Pass (محلي) / غير مختبر (Google الحي)** | `scripts/test-ecosystem.cjs` + `test-matjari-p1-wave2.cjs`؛ **ملاحظة:** Google OAuth الحي يتطلب بيئة Preview بمفاتيح Google الفعلية |
| إنشاء متجر متسق والتحقق من slug ومنع التكرار (`M07`) | **Pass** | `scripts/test-matjari-p1-wave2.cjs` (`GET /slug-check` + `409 SLUG_TAKEN` + `client_request_id`) |
| أول منتج ولوحة المتجر الفارغ بدون نصوص D1 (`M08`) | **Pass** | `scripts/test-matjari-p1-wave2.cjs` + `verify-wave2.mjs` |
| التجربة الذاتية 14 يومًا بموافقة صريحة وأهلية مركزية (`M09`) | **Pass** | `scripts/test-matjari-p1-wave3.cjs` + `verify-wave3.mjs` (تجهيز المنتجات في وضع المسودة، رفض بدون منتج/موافقة، تجاهل تواريخ المتصفح، منع إعادة الاستحقاق) |
| تجربة الأدمن عند الإنشاء (off افتراضيًا) أو لاحقًا والتمديد الاستثنائي (`M10`) | **Pass** | `scripts/test-matjari-p1-wave3.cjs` + بناء Admin V2 (`StoresView.tsx`) |
| عداد المالك والترقية المبكرة دون هدر أيام التجربة وخصوصية المشتري (`M11`) | **Pass** | `scripts/test-matjari-p1-wave3.cjs` (`withPublicStorePayload` يخفي كل حقول الاشتراك عن المشتري، الترقية تضيف الشهر بعد نهاية التجربة) + `verify-wave3.mjs` |
| توحيد لوحة المالك والمشاركة وPWA ومنع إعادة التحميل في أول زيارة (`M12`) | **Pass** | إزالة تبويبات «قريبًا»، نافذة «مشاركة المتجر وQR» الموحدة، تسمية «قيمة الطلبات»، تعطيل نافذة PWA التلقائية للتاجر، وإصلاح `controllerchange` في `usePwaInstall.ts` |
| الحذف القابل للاستعادة 30 يومًا والاستعادة حسب الحالة الفعلية (`M13`) | **Pass** | `scripts/test-matjari-p1-wave3.cjs` (حظر `DELETE` بـ `405`، اشتراط اسم المتجر الدقيق، حجز الـ slug، استعادة بدون منح أيام تجريبية جديدة) |
| رحلة المشتري الضيف، حفظ السلة، منع تكرار الطلب، التتبع الحي، والطلب الاختباري المعزول (`M14`) | **Pass** | `scripts/test-matjari-p2-wave4.cjs` + `verify-wave4-m16.mjs` (`order_idempotency`، `test_orders`، `GET /orders/track` بدون PII) |
| عقد أحداث التحويل (15 حدثًا)، تنقيح PII/UTM، منع التزوير والتكرار، ولوحة القمع (`M15`) | **Pass** | `scripts/test-matjari-p2-wave4.cjs` (`paid_activated` يُسجّل مرة واحدة فقط، استبعاد الفريق/الديمو/الاختبار، `GET /admin/funnel`، وبطاقة القمع في `OverviewView.tsx`) |
| مصفوفة المقاسات RTL/LTR (`360`/`390`/`768`/`1280`) + `prefers-reduced-motion` + 0 أخطاء Console | **Pass** | `verify-wave4-m16.mjs` (AR & EN × 4 مقاسات: `0` overflow، ارتفاع زر اللمس الرئيسي `52px`، وإصلاح تعارض Hydration `#418` تحت `prefers-reduced-motion`) |
| اختبار الترحيلات (`0013` و`0014`) وخطة الرجوع | **Pass** | `scripts/test-matjari-p2-wave4.cjs` (تطبيق كامل + تنفيذ أوامر `DROP` للرجوع والتحقق من سلامة `stores`/`products`/`orders` بنسبة 100%) |

---

## 2. ملخص حزم الاختبارات والبناء

- `node scripts/test-matjari.cjs` — **Pass**
- `node scripts/test-ecosystem.cjs` — **Pass**
- `node scripts/test-matjari-p0.cjs` — **Pass**
- `node scripts/test-matjari-p1-wave2.cjs` — **Pass**
- `node scripts/test-matjari-p1-wave3.cjs` — **Pass**
- `node scripts/test-matjari-p2-wave4.cjs` — **Pass**
- `npx tsc --noEmit` — **Pass**
- `npm --prefix matjari run build` (`MATJARI_MOUNTED_IN_HUB=1`, `VITE_MATJARI_HUB_INTEGRATED=1`) — **Pass**
- `next build` (Static Export `78/78` صفحة) — **Pass**
- Headless Chrome E2E (`verify-wave2.mjs`, `verify-wave3.mjs`, `verify-wave4-m16.mjs`) — **Pass (0 console errors)**

---

## 3. ما لم يُختبر محليًا وينتظر بيئة Preview الحية (بصدق كامل)

1. **Google OAuth الحي عبر دعيدر هب:** يتطلب نشر الفرع على Preview مزود بمفاتيح Google OAuth و`redirect_uri` التجريبي (الاختبار المحلي غطّى التوقيع والـ nonce والـ replay بالمحاكاة فقط في `test-ecosystem.cjs` ولا يُعد بديلًا عن اختبار Google الحي).
2. **تطبيق ترحيلَي D1 الجديدين على قاعدة Preview السحابية:**
   - `matjari/migrations/0013_trial_and_soft_delete.sql`
   - `matjari/migrations/0014_orders_idempotency_and_analytics.sql`
   *(كلاهما إضافي 100% ولا يعدّل أو يحذف أي عمود أو صف قائم، ومعهما خطة رجوع `DROP TABLE/INDEX` مختبرة).*
3. **لقطات «قبل» من حساب غير أدمن على Preview/Production** لاستكمال البند المتبقي في `M01`، والمراجعة البصرية الحية لواجهة Admin V2 على Preview المتصلة بقاعدة D1 التجريبية.
