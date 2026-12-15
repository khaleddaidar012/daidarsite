# SEO-025 (Task 113) — Google Business Profile & Bing Places Readiness Pack

تاريخ التجهيز: `2026-12-15`  
**الحالة:** حزمة جاهزية مكتملة داخل المستودع؛ **الإنشاء والتوثيق الفعلي `Requires Manual Action / Requires Access`** من حسابات المالك الرسمية (لم يُنشأ أو يُوثّق أي ملف خارجي تلقائيًا).

## 1) مراجعة الأهلية (Eligibility Check)
- **نوع النشاط الأنسب حسب سياسات Google Business Profile الحالية:**
  - إذا لم يكن هناك مكتب مفتوح لاستقبال العملاء بلافتة خارجية دائمة، يُنشأ الملف كـ **Service-Area Business (نشاط يخدم منطقة محددة)** بإخفاء عنوان الشارع وتحديد منطقة الخدمة: `دمياط` و`دمياط الجديدة` و`مصر`، بشرط توفر تواصل مباشر مع العملاء في منطقة الخدمة وفق شروط Google.
  - إذا توفّر مكتب دائم بلافتة رسمية ومستندات نشاط تجاري، يُضاف العنوان الفعلي الموثّق فقط (ويُمنع تمامًا استخدام عنوان عميل أو عنوان افتراضي).

## 2) البيانات الجاهزة للنسخ (مطابقة 100% لسجل الكيان `DAIDAR_BRAND_ENTITY`)
- **اسم النشاط (AR):** `دعيدر للحلول البرمجية`
- **اسم النشاط (EN):** `Daidar Solutions`
- **التصنيف الأساسي المقترح:** `Software company` (شركة برمجيات)
- **تصنيفات ثانوية مقترحة:** `Website designer` · `E-commerce service`
- **الموقع الرسمي:** `https://daidarsoluations.com`
- **الهاتف الرسمي:** `+20 106 153 2875`
- **الوصف الرسمي (AR — جاهز للنسخ):**
  > دعيدر للحلول البرمجية شركة تطوير برمجيات مصرية تقدم تصميم وبرمجة المواقع الإلكترونية، ومنصة متجري للمتاجر السحابية (تبدأ من 200 ج.م/شهر بتجربة 14 يومًا)، وأنظمة ERP وCRM وتطبيقات Windows المخصصة للشركات والأنشطة في دمياط ودمياط الجديدة وجميع محافظات مصر أونلاين.
- **الوصف الرسمي (EN — جاهز للنسخ):**
  > Daidar Solutions is an Egyptian software company delivering corporate websites, Matjari cloud online stores (starting at 200 EGP/month with a 14-day trial), and custom ERP/CRM & Windows systems for businesses in Damietta, New Damietta, and online across Egypt.

## 3) الأصول البصرية المعتمدة (بدون صور أشخاص)
- الشعار: `public/logo.png` (و`public/logo-light.png` للخلفيات الداكنة).
- لقطات أعمال حقيقية من `public/portfolio/` (`alsaha-web-desktop.webp`, `etqan-web-desktop.webp`, `nilelink-web-desktop.webp`, `matjari-desktop.webp`, `daidar-hub-desktop.webp`).

## 4) خطوات مطلوبة يدويًا من المالك (`Requires Manual Action`)
1. تأكيد نوع التواجد (Service-Area Business أم مكتب دائم بلافتة ومستندات).
2. إنشاء وتوثيق الملف على `business.google.com` باستخدام حساب Google الرسمي الخاص بدعيدر.
3. بعد التوثيق في Google، استيراد نفس البيانات المتطابقة في `bingplaces.com`.
4. إضافة رابط الملف الموثّق لاحقًا إلى `sameAs` في `src/data/brand-entity.ts`.
