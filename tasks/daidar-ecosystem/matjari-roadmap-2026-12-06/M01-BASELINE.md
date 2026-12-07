# M01 — تدقيق خط الأساس لرحلة متجري (Baseline Audit)

- تاريخ الفحص: 2026-12-07
- الفرع الحالي وقت الفحص: `codex/inv-007-product-settings` (مبني فوق `origin/main` `00fb007` — فحص قراءة فقط دون تعديل كود التطبيق أو نشر Production أو المساس بتعديلات المخزون المحلية).
- نطاق الفحص: الكود الفعلي للواجهة (`src/`, `matjari/src/`), وظائف Cloudflare Pages (`functions/`, `matjari/functions/`), المنظومة المشتركة (`shared/`), مخططات D1 (`migrations/`, `matjari/migrations/`), وService Worker (`public/matjari-sw.js`).

---

## 1. خريطة المسارات وملكية البيانات والتحويلات

### مسارات الواجهة (Frontend Routes)
| المسار | المصدر | الغرض الحالي | ملاحظات التحويل |
|---|---|---|---|
| `/{ar\|en}` | `src/app/[locale]/page.tsx` | الصفحة الرئيسية | `ServicesSection.tsx:454` يوجّه زر «ابدأ متجرك» إلى `/{locale}/request?service=ecommerce`؛ بينما `HubBannerSection.tsx:71` و`SolutionFinderSection.tsx:95` و`Navbar.tsx:102` توجّه إلى `/{locale}/hub/stores`. |
| `/{ar\|en}/request?service=ecommerce` | `src/app/[locale]/request/page.tsx` | نموذج طلب تطوير مشروع مخصص | يختلط حاليًا مع مسار الاشتراك في متجري عبر كارت الخدمات وقائمة الخدمات في الـ Navbar (`Navbar.tsx:84`). |
| `/{ar\|en}/hub` و`/{ar\|en}/hub/{section}` | `src/app/[locale]/hub/page.tsx`, `HubWorkspace.tsx` | بوابة دعيدر هب الموحدة (تسجيل الدخول، خدماتي، اشتراكاتي، الإدارة) | `storeAccess` في `HubWorkspace.tsx:39` يوجّه المسجل إلى `/api/store/ecosystem/login?via=hub`. |
| `/store-login` | `src/app/store-login/page.tsx` | تحويل مباشر لدخول أصحاب المتاجر | يحوّل إلى `/{lang}/hub/login?return_to=/{lang}/hub/stores?view=store_owner` (`shared/hub-navigation.ts:20`). |
| `/{ar\|en}/hub/stores` | `src/app/[locale]/hub/stores/page.tsx` + `matjari/src/App.tsx` | تطبيق متجري SPA (`landing`, `store_owner`, `storefront`, `super_admin`, `merchant_login`, `explore_stores`) | أي زر بدء في `HeroLandingView.tsx` يستدعي `openMerchantAccess()` → `/api/store/ecosystem/login?via=hub` (`matjari/src/App.tsx:118`). |
| `/s/{slug}` | `functions/_middleware.ts:12–19` | رابط المتجر القصير العام | يتحقق من `store_short_links` في `ECOSYSTEM_STORE_DB` ويعيد التوجيه داخليًا إلى `/ar/hub/stores`. |
| دومين عميل مخصص (`https://{domain}/`) | `functions/_middleware.ts:20–55` | واجهة المتجر العامة على دومين العميل | يقيّد API المسموحة إلى `GET (store, products, manifest, icon)` و`POST (orders, visit)` ويزيل `Cookie` و`Authorization`. |

### ملكية البيانات وقواعد D1
| قاعدة البيانات / Binding | الجداول الأساسية | المالك الوظيفي |
|---|---|---|
| `ECOSYSTEM_DB` | `ec_users`, `ec_links`, `ec_families`, `ec_sessions`, `ec_codes`, `ec_oauth`, `ec_google`, `ec_roles`, `ec_entitlements`, `ec_operations`, `ec_audit` | الهوية الموحدة (SSO)، ربط الأنظمة، الصلاحيات (`platform_admin`)، سجل الاستحقاقات المركزي (`shared/ecosystem.ts`). |
| `DB` / `ECOSYSTEM_HUB_DB` | `hub_users`, `hub_orders`, `hub_subscriptions`, `system_management_subscriptions`, `visits`, `articles`, `crm_*` | بوابة دعيدر هب، طلبات الأنظمة والخدمات، المقالات، والـ CRM. |
| `ECOSYSTEM_STORE_DB` (داخل `matjari/functions/api/[[route]].ts` كـ `env.DB`) | `stores`, `users`, `subscriptions`, `products`, `orders`, `traffic_stats`, `store_themes`, `store_short_links`, `store_domain_links`, `domain_requests`, `domain_settings`, `subscription_payment_requests`, `inventory_*` | بيانات المتاجر، حسابات التجار، الاشتراكات، المنتجات، الطلبات، الدومينات، والمخزون. |

---

## 2. مصفوفة الأدوار (Roles Matrix)

| الدور | التمثيل في الكود | السلوك الحالي عند زيارة `/ar/hub/stores` أو التسجيل | الفجوة مقارنة بالمتطلبات |
|---|---|---|---|
| **زائر غير مسجل** | `currentUser === null` | يرى `HeroLandingView`؛ لا يوجد متجر تجريبي ولا مسودة متجر؛ الضغط على البدء يحوّله فورًا لـ SSO (`/ar/hub/login`)؛ القائمة الجانبية تعرض زر `admin_portal` (`HeroLandingView.tsx:427–442`). | يحتاج مسار ديمو آمن (M04)، مسودة قصيرة (M05)، وإزالة زر الأدمن من واجهة الزائر (M03). |
| **مستخدم مسجل دون متجر** | `users.role = 'merchant'` و`users.store_id IS NULL` (يُنشأ تلقائيًا في `matjari/lib/ecosystem.ts:9`) | يدخل `StoreOwnerDashboard` ويرى نموذج إنشاء المتجر (`StoreOwnerDashboard.tsx:402–430`)؛ عند الإنشاء يُحفظ `stores.is_active = 0` واشتراك `awaiting_activation` (`[[route]].ts:228–230`). | لا يستطيع النشر الذاتي أو تفعيل تجربة 14 يومًا (`auth/activate-free` يرجع `403` دائمًا). |
| **مالك متجر واحد** | `users.role = 'merchant'` و`users.store_id = 'store-...'` | يرى لوحة التحكم؛ لكن يمكنه نسخ/مشاركة الرابط قبل النشر، وواجهة متجره تعرض `UpgradeBanner` للجميع إذا لم يكن مدفوعًا (`PublicStorefront.tsx:392`). | يحتاج فصل المعاينة عن النشر (M12)، وحجب حالة الاشتراك عن المشتري (M11)، وتجربة 14 يومًا (M09). |
| **مالك عدة متاجر** | **غير مدعوم حاليًا في المخطط** | `users.store_id` عمود مفرد (`0001_initial_schema.sql:24`)، و`POST /auth/create-store` يرفض بـ `409` إذا كان `actor.store_id` موجودًا (`[[route]].ts:220`)، و`ec_links` يربط `local_id` واحدًا لنظام `store`. | قيد معماري موثق: حاليًا متجر واحد لكل حساب تاجر؛ يجب حسم أهلية التجربة والحذف وإعادة الإنشاء عبر الهوية (`ec_users.id`) قبل M09/M13. |
| **أدمن المنصة (`super_admin` / `platform_admin`)** | `ec_roles.role = 'platform_admin'` أو `users.role = 'super_admin'` | عند فتح `/ar/hub/stores` (حتى `?view=landing`) يُحوَّل تلقائيًا إلى `super_admin` (`matjari/src/App.tsx:190, 268`). إنشاء متجر من الأدمن (`POST /admin/merchants`) ينشئه `is_active = 0` بدون خيار تجربة 14 يومًا؛ الحذف في `[[route]].ts:634–640` حذف نهائي، بينما في `ecosystem-admin.ts:84` ممنوع (`405`). | يحتاج فصل حساب اختبار عميل مستقل، وإضافة خيار تجربة الأدمن (M10)، وحذف قابل للاستعادة (M13). |
| **حساب قديم يحتاج للربط** | بريد موجود في `hub_users` أو `users` دون ربط في `ec_links` | `ensureLocal` يرمي `409` ويوجه لـ `?ecosystem_link=1` لإثبات الملكية بكلمة المرور (`shared/ecosystem.ts:146`, `HubWorkspace.tsx:57`). | مسار سليم أمنيًا (لا دمج بالبريد تلقائيًا)، ويجب الحفاظ عليه عند تحسين SSO في M06. |

---

## 3. فحص الباقة المنشورة والأسعار والسياسات

تم التحقق مباشرة من `matjari/functions/api/[[route]].ts:21–28, 244–265, 896–922` و`matjari/lib/domains.ts` و`matjari/lib/store-status.ts`:

| البند | النتيجة من الكود الفعلي | الدليل |
|---|---|---|
| **سعر الباقة الأساسية (`main_store`)** | **200 جنيه شهريًا** (`monthly: 200, annual: 0`) | `matjari/functions/api/[[route]].ts:22` |
| **الإضافة المتاحة حاليًا (`protection_bundle`)** | **100 جنيه شهريًا** (الحماية والمتابعة: نسخ احتياطي وإشعارات). باقي الإضافات القديمة (`backups`, `whatsapp_management`, `phone_notifications`) مرفوضة للطلبات الجديدة. | `matjari/functions/api/[[route]].ts:23, 250` |
| **العمولة على الطلبات** | **0% (بدون عمولة)** — `POST /api/store/orders` يحسب `calculatedTotal` مباشرة من أسعار المنتجات دون خصم أو رسوم منصة. | `matjari/functions/api/[[route]].ts:906–919` |
| **الدومين المخصص** | تسعير منفصل ديناميكي عبر Cloudflare Registrar (`registration_usd * usd_egp + margin_egp` من جدول `domain_settings`)؛ غير مشمول في الـ 200 جنيه. | `matjari/lib/domains.ts:16–36`, `[[route]].ts:251` |
| **حدود المنتجات والطلبات** | لا يوجد حد عددي على المنتجات أو الطلبات في الكود؛ توجد حدود تقنية لحجم الطلب (`2MB` للطلب، `1MB` لصورة المنتج أو إيصال الدفع، `700KB` للشعار، `50` صنفًا في الطلب الواحد). | `matjari/functions/api/[[route]].ts:32, 49, 94, 832, 905` |
| **الدعم والتدريب** | يوجد رابط واتساب دعم دعيدر (`+20 10 61532875` في `shared/whatsapp.ts`)؛ **لا يوجد** نص تعاقدي أو التزام تقني بدعم 24/7 أو باقة تدريب محددة. | `shared/whatsapp.ts` |
| **سياسة التجربة 14 يومًا والأهلية** | **غير منفذة بعد.** `store-status.ts` يميّز `status === 'trial'` في `effectiveStoreStatus`، لكن `isPaidStoreSubscription` يعيد `false` عندما `price === 0` مما يخفي `start_date`/`end_date` ويحوّل الحالة الظاهرة إلى `free` (`الباقة المجانية`) في `serializeStoreSubscription` و`matjari/lib/ecosystem.ts:18` و`shared/ecosystem-customer.ts:28`. | `matjari/lib/store-status.ts:8–13, 67–78` |
| **صورة المنتج** | مطلوبة إجباريًا في قاعدة البيانات (`image_data TEXT NOT NULL`) والخادم (`[[route]].ts:832`). | `0001_initial_schema.sql:52`, `[[route]].ts:832` |

---

## 4. جدول العقبات (متوقع / فعلي / سبب / دليل / غير مختبر)

| # | العقبة | المتوقع | الفعلي | السبب في الكود | الدليل | المهام المرتبطة |
|---|---|---|---|---|---|---|
| 1 | زر «ابدأ متجرك» يفتح نموذج طلب مخصص | يفتح `/ar/hub/stores` (أو `/en/hub/stores`) مع بقاء زر منفصل للمتجر المخصص | يفتح `/{locale}/request?service=ecommerce` | `href` ثابت في كارت المتاجر وقائمة الخدمات | `src/components/sections/ServicesSection.tsx:454`, `src/components/layout/Navbar.tsx:84, 92` | M02 |
| 2 | لا يوجد متجر تجريبي عام آمن ولا لقطات حقيقية | زر «شوف متجر تجريبي» يفتح ديمو معزول دون طلبات حقيقية + لقطات حقيقية في الـ Hero | لا يوجد زر ديمو؛ السلايدر يعرض صورًا عامة دون زر إيقاف/تشغيل؛ القائمة الجانبية تعرض `admin_portal` للزائر | غياب وضع الديمو ووضع صور افتراضية في `HeroLandingView` | `matjari/src/components/HeroLandingView.tsx:82–134, 427–442, 520–548` | M03, M04 |
| 3 | بوابة الدخول المباشرة دون مسودة وفقدان اللغة/UTM | مسودة قصيرة قبل التسجيل + عودة دقيقة لنفس اللغة والوجهة بعد SSO | النقر على البدء يحوّل فورًا لـ `/api/store/ecosystem/login?via=hub` دون `return_to`؛ `storeLocation` و`homepage` يثبتان `/ar/`؛ `safeHubReturn` يرفض بارامترات UTM/المسودة | تثبيت `/ar/` وغياب تمرير `return_to` واللغة | `matjari/src/App.tsx:116–122`, `shared/ecosystem.ts:33, 35, 131, 146`, `shared/hub-navigation.ts:5–18` | M05, M06 |
| 4 | استحالة تشغيل المتجر ذاتيًا بعد الإنشاء | تفعيل تجربة 14 يومًا ذاتيًا عند النشر المؤهل، أو عبر خيار الأدمن | الإنشاء يضع `is_active = 0` و`awaiting_activation`؛ `auth/activate-free` يرجع `403` دائمًا؛ `POST /admin/merchants` بلا خيار تجربة | سياسة التفعيل اليدوي القديمة فقط | `matjari/functions/api/[[route]].ts:218–243, 602–615` | M07, M09, M10 |
| 5 | **تسريب حالة الاشتراك والترقية للمشتري العام** | إخفاء أي شريط ترقية أو حالة اشتراك/تجربة عن الزوار والمشترين وإظهاره للمالك فقط | `PublicStorefront` يعرض `UpgradeBanner` لجميع الزوار عندما `needsUpgrade` صحيح، و`GET /api/store/store` يرسل حقول الاشتراك للعامة | عدم تقييد `UpgradeBanner` بـ `isStoreOwner` وإرسال حقول الترقية في الرد العام | `matjari/src/components/PublicStorefront.tsx:138–161, 392–400`, `matjari/functions/api/[[route]].ts:767, 954–963` | M11 |
| 6 | اختفاء تواريخ التجربة وتصنيفها كـ `free` | عرض واضح لعدّاد وتاريخ بداية/نهاية التجربة 14 يومًا في لوحة المالك وهب | `price = 0` يجعل `isPaidStoreSubscription` يعيد `false`، فيُصفّر `start_date`/`end_date` ويُسمّيها `الباقة المجانية` | ربط `isPaidStoreSubscription` بـ `price > 0` دون استثناء `trial` | `matjari/lib/store-status.ts:8–13, 67–78`, `matjari/lib/ecosystem.ts:15–19`, `shared/ecosystem-customer.ts:23–28` | M09, M11 |
| 7 | تعارض حساب يوم الانتهاء بين SQL وJS | سياسة انتهاء واحدة في كل المسارات | SQL يستخدم `b.end_date >= date('now')` (شامل لليوم)، بينما `store-status.ts:32` يستخدم `end <= now` (منتهي ببداية اليوم UTC) | اختلاف منطق المقارنة بين الاستعلامات ودالة الحالة | `matjari/functions/api/[[route]].ts:752, 824`, `functions/lib/ecosystem-admin.ts:69`, `matjari/lib/store-status.ts:19–32` | M09, M11 |
| 8 | نسخ/مشاركة الرابط قبل النشر | المعاينة للمالك آمنة؛ النسخ والمشاركة العامة بعد النشر فقط | `copy()` و`shareStore()` ينسخان الرابط العام حتى والمتجر `awaiting_activation` | غياب فحص حالة النشر قبل النسخ/المشاركة | `matjari/src/components/StoreOwnerDashboard.tsx:367–396` | M12 |
| 9 | غياب الحذف القابل للاستعادة | حذف آمن (`soft delete`) مع استعادة لمدير المنصة فقط دون كسر أهلية التجربة | الحذف في `[[route]].ts:634–640` نهائي (`DELETE FROM stores/users`)، وممنوع (`405`) في `ecosystem-admin.ts:84` | عدم وجود `deleted_at` أو مسار أرشفة/استعادة | `matjari/functions/api/[[route]].ts:634–640`, `functions/lib/ecosystem-admin.ts:84` | M13 |
| 10 | غياب تتبع التحويل وUTM | قياس كل خطوة في القمع (زيارة → ديمو → بدء → تسجيل → إنشاء → أول منتج → نشر → ترقية) | لا يوجد أي التقاط لـ UTM أو أحداث تحويل؛ فقط زيارات عامة (`visits` و`traffic_stats`) | لم يُبنَ عقد قياس بعد | بحث كامل في `src/` و`matjari/src/` و`functions/api/visit.ts` | M15 |

---

## 5. فحص Cache / Service Worker وPWA

- `public/matjari-sw.js` (`CACHE_VERSION = 'matjari-shell-v1'`):
  - **العزل الأمني سليم:** لا يُخزّن `/api/*` أو صفحات HTML الخاصة/الإدارية (`navigate` يعمل Network-First مع fallback إلى `/offline-matjari.html`).
  - يخزّن فقط الأصول الثابتة العامة تحت `/matjari/assets/`, `/matjari/icons/`, `/matjari/landing/`.
- `src/app/[locale]/hub/stores/page.tsx`: يلتقط `beforeinstallprompt` ويحدّث `manifest` ديناميكيًا لـ `view=storefront`.

---

## 6. ما تم التحقق منه وما لم يُختبر بعد

- **تم التحقق منه (دليل كودي ومخططات):** خريطة المسارات، قواعد D1، صلاحيات الأدوار، الأسعار والعمولة، ثغرة خصوصية المشتري، منطق `trial` وتعارض `end_date`، الحذف، الـ SW، وغياب التحليلات.
- **غير مختبر بعد (يحتاج بيئة Preview / متصفح وحساب اختبار معزول):**
  - التقاط صور «قبل» من حساب عميل تجريبي مستقل عن الأدمن على مقاسات `360px` و`390px` و`768px` والديسكتوب.
  - اختبار رحلة Google OAuth الحقيقية على بيئة Preview (لا توجد مفاتيح Google حقيقية محليًا).
  - التحقق من ملاحظات المالك المُبلّغ عنها مباشرة داخل المتصفح الحي (نموذج إضافة أول منتج، تجربة PWA على أندرويد/واتساب).
