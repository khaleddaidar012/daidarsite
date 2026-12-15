# SEO-031 (Task 119) — Internal Linking Rules & Orphan Page Audit

تاريخ التحقق: `2026-12-15`  
أداة التدقيق الآلي: `node scripts/audit-internal-links.mjs` (تفحص `out/` المبني فعليًا مقابل `out/sitemap.xml`).

## 1) قواعد الربط الداخلي الموضوعي بين المحاور
- **الرئيسية والـ Navbar والـ Footer:** تربط بالمحاور الأساسية (`/services`، `/products`، `/pricing`، `/industries`، `/local/damietta`، `/portfolio`، `/articles`، `/tools`، `/hub`، `/hub/stores`) دون حشو مئات الروابط في الفوتر.
- **صفحات القطاعات (`/industries/*`):** كل قطاع يربط بـ الخدمة المناسبة (`/services/*`)، وصفحة الأسعار (`/pricing`)، وسابقة الأعمال الحقيقية المرتبطة (`/portfolio/*`)، و2–3 أدوات مجانية مناسبة (`/tools/*`).
- **مركز المحتوى (`/articles` و`/articles/<cluster>`):** يربط المجموعات الثلاث بصفحة المقارنات (`/compare/ecommerce-platforms-egypt`) وبصفحات الخدمات والمنتجات والأدوات.
- **صفحة الأسعار (`/pricing`) والمقارنات (`/compare/ecommerce-platforms-egypt`):** يرتبطان تبادليًا ومع حاسبات التكلفة (`/tools/*-cost-calculator`) ومع `/hub/stores` و`/services/*`.
- **صفحة دمياط المحلية (`/local/damietta`):** تربط بالخدمات وبقطاع الأثاث (`/industries/furniture-damietta`) وبالأسعار وبسابقة الأعمال.

## 2) حماية الخصوصية واكتشاف الصفحات اليتيمة
- يتحقق `scripts/audit-internal-links.mjs` آليًا بعد كل بناء من:
  1. وجود رابط داخلي وارد واحد على الأقل (`in-links >= 1`) لكل صفحة عامة مدرجة في `sitemap.xml` (**`0` صفحات يتيمة**).
  2. عدم وجود أي رابط من الصفحات العامة إلى أي مسار خاص (`/admin`، `/employee`، `/task_tracker`، `/share-review-dr9x4k`).
