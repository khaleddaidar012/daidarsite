# SEO-026 (Task 114) — Content Hub & CMS Foundation Contract

تاريخ الاعتماد: `2026-12-15`

## 1) إعادة استخدام نظام المقالات القائم (بدون تكرار)
- **التخزين والـ API القائم:** `migrations/0024_articles_and_permissions.sql` + `functions/lib/articles.ts` + `src/lib/article-content.ts` + `src/components/shared/ArticleEditorManager.tsx`.
- **الحماية والصلاحيات:** لا تُمنح صلاحية المقالات للموظفين تلقائيًا؛ المسودات مخفية من النقاط العامة ولا تُفهرس (`noindex` في `/articles/read` عندما يكون المقال غير منشور)، ولا تُنشر بيانات شخصية للموظفين، ومحتوى المقالات محمي ضد XSS.
- **مجموعات Content Hub الجديدة (Static SEO Pillars):**
  - `/ar/articles/ecommerce-guides` و`/en/articles/ecommerce-guides` (`CL-CONTENT-ECOMM-GUIDES`)
  - `/ar/articles/software-guides` و`/en/articles/software-guides` (`CL-CONTENT-SOFTWARE-GUIDES`)
  - `/ar/articles/store-growth-retention` و`/en/articles/store-growth-retention` (`CL-CONTENT-RETENTION`)
  - محمية داخل `functions/_middleware.ts` من إعادة التوجيه إلى `/articles/read` مع بقاء المقالات الديناميكية في D1 تعمل بسلاسة على `/ar/articles/<slug>`.

## 2) التصنيفات التحريرية المعتمدة لمركز المحتوى
1. التجارة الإلكترونية والمتاجر (`ecommerce-guides`)
2. المواقع الإلكترونية والأداء (`software-guides`)
3. أنظمة ERP وCRM والمخزون والحسابات (`software-guides`)
4. الأسعار والمقارنات واتخاذ القرار (`ecommerce-guides` / `/compare/ecommerce-platforms-egypt`)
5. نمو المتاجر وتكرار الطلب والتحول الرقمي (`store-growth-retention`)
6. حلول القطاعات والمشروعات الصغيرة والمتوسطة (مربوطة بـ `/industries/*`)

## 3) معايير النشر والجودة (Editorial Gate)
- لا صور أشخاص أو نساء في أي مقال أو غلاف.
- لا تواريخ نشر/تحديث مزيفة ولا أرقام أرباح أو عملاء مختلقة.
- كل مقال منشور يربط طبيعيًا بصفحة خدمة أو منتج أو أداة مجانية مناسبة دون تنافس مع كلمتها الشرائية (قاعدة `CAN-06`).
- جدولة النشر الموسعة وإدارة سير العمل الكامل مجدولة في `SEO-064` (تاسك 152).
