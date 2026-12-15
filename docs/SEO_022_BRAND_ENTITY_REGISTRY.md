# SEO-022 (Task 110) — Daidar Brand Entity & Authoritative Facts Registry

تاريخ الاعتماد: `2026-12-15`  
المصدر البرمجي الموحد: `src/data/brand-entity.ts` (مربوط مع `buildOrganizationJsonLd` في `src/lib/seo.ts`).

## 1) الهوية الرسمية الموحّدة (Single Brand Family)
- **الاسم الرسمي العربي:** دعيدر للحلول البرمجية (`دعيدر`)
- **الاسم الرسمي الإنجليزي:** Daidar Solutions (`DAIDAR`)
- **النطاق الرسمي المعتمد:** `https://daidarsoluations.com` *(لا تغيير تلقائي للدومين بسبب هجائه)*
- **معرّف الكيان (`@id`):** `https://daidarsoluations.com/#organization`
- **الشعار الرسمي:** `https://daidarsoluations.com/logo.png`

## 2) عائلة المنتجات ضمن الكيان الواحد
| المنتج | الاسم الموحّد | الحالة الفعلية | المسار الرسمي |
|---|---|---|---|
| البوابة الموحدة | دعيدر هب (`Daidar Hub`) | يعمل فعليًا | `/ar/products/daidar-hub` · `/ar/hub` |
| منصة المتاجر السحابية | متجري (`Matjari` / `Daidar Store`) | يعمل فعليًا (من 200 ج.م/شهر) | `/ar/products/matjari` · `/ar/hub/stores` |
| نظام سطح المكتب | دعيدر فلو (`Daidar Flow`) | قيد التطوير | `/ar/products/daidar-flow` |

## 3) قنوات التواصل والمنصات الموثّقة (`sameAs`)
- **الهاتف / واتساب:** `+20 106 153 2875` (`https://wa.me/201061532875`) — المصدر: `src/components/layout/Footer.tsx`
- **البريد الإلكتروني:** `khaledhesham012@gmail.com` — المصدر: `src/components/layout/Footer.tsx`
- **فيسبوك:** `https://www.facebook.com/daidarsoluations/`
- **إنستجرام:** `https://www.instagram.com/daidarsolutions`

## 4) خطة المواءمة الخارجية (Requires Manual Action / Access)
- **مطلوب يدويًا من المالك عند تعديل الحسابات الخارجية:**
  - توحيد الوصف والرابط `https://daidarsoluations.com` ورقم `+20 106 153 2875` على صفحة Facebook وحساب Instagram.
  - عدم إضافة أي فروع أو أرقام خبرة أو جوائز غير مثبتة في الملفات الخارجية.
