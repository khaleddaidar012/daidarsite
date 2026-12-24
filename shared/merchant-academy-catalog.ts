// Task 298: D Academy — Merchant & Business Owner Learning Paths
// Strictly separated from Partner Commissions & Affiliate Academy (partners-academy-seed.ts).
// Completing lessons saves cross-device progress ONLY and NEVER grants financial tiers or service entitlements.

export interface MerchantAcademyLesson {
  id: string;
  trackId: string;
  order: number;
  titleAr: string;
  titleEn: string;
  summaryAr: string;
  summaryEn: string;
  stepsAr: string[];
  stepsEn: string[];
  durationMinutes: number;
  actionLabelAr: string;
  actionLabelEn: string;
  actionRoute: (locale: 'ar' | 'en') => string;
}

export interface MerchantAcademyTrack {
  id: string;
  order: number;
  titleAr: string;
  titleEn: string;
  descAr: string;
  descEn: string;
  levelAr: string;
  levelEn: string;
  lessons: MerchantAcademyLesson[];
}

export const MERCHANT_ACADEMY_TRACKS: MerchantAcademyTrack[] = [
  {
    id: 'launch-store',
    order: 1,
    titleAr: 'مسار إطلاق متجرك الأول على متجري',
    titleEn: 'Launch Your First Matjari Store',
    descAr: 'خطوات عملية واضحة من إنشاء المتجر واختيار الثيم حتى مشاركة الرابط وQR Code.',
    descEn: 'Practical steps from creating your store and choosing a theme to sharing your link & QR code.',
    levelAr: 'مبتدئ',
    levelEn: 'Beginner',
    lessons: [
      {
        id: 'store-01-create',
        trackId: 'launch-store',
        order: 1,
        titleAr: 'إنشاء المتجر وضبط بيانات النشاط والتواصل',
        titleEn: 'Create Your Store & Configure Contact Details',
        summaryAr: 'سجّل اسم متجرك، نوع النشاط، رقم واتساب لاستقبال الطلبات، واختر العملة المناسبة للسوق.',
        summaryEn: 'Set your store name, business category, WhatsApp number for orders, and local currency.',
        stepsAr: [
          'افتح منصة متجري واضغط على «ابدأ تجربتك المجانية 14 يومًا».',
          'اختر اسم المتجر والعملة (ج.م / ر.س / د.أ) ورقم الواتساب الصحيح.',
          'أضف نبذة واضحة عن متجرك وسياسة الاستبدال والشحن.',
        ],
        stepsEn: [
          'Open Matjari and start your 14-day free trial.',
          'Set your store name, currency (EGP/SAR/JOD), and active WhatsApp number.',
          'Write a concise store bio and clear return/shipping policy.',
        ],
        durationMinutes: 5,
        actionLabelAr: 'افتح منصة متجري',
        actionLabelEn: 'Open Matjari',
        actionRoute: (loc) => `/${loc}/hub/stores?view=store_owner`,
      },
      {
        id: 'store-02-theme-share',
        trackId: 'launch-store',
        order: 2,
        titleAr: 'اختيار الثيم ومشاركة رابط المتجر وQR Code',
        titleEn: 'Choose a Theme & Share Your Store Link / QR Code',
        summaryAr: 'قارن بين التصاميم الخمسة المتجاوبة مع الموبايل، واطبع QR Code لوضعه داخل المحل وعلى الشنط.',
        summaryEn: 'Pick from 5 mobile-first themes and download your store QR code for packaging & in-shop display.',
        stepsAr: [
          'من لوحة التاجر افتح «الإعدادات وتصميم المتجر» وجرّب المعاينة الحية.',
          'انسخ الرابط المختصر لمتجرك وضعه في بايو إنستجرام وفيسبوك وواتساب.',
          'حمّل كود QR لطباعته على الكروت والفواتير.',
        ],
        stepsEn: [
          'Open Store Settings & Theme Picker inside your merchant dashboard.',
          'Copy your short link to your Instagram, Facebook & WhatsApp Business bio.',
          'Download your store QR code for receipts and packaging.',
        ],
        durationMinutes: 6,
        actionLabelAr: 'إعدادات التصميم والرابط',
        actionLabelEn: 'Theme & Link Settings',
        actionRoute: (loc) => `/${loc}/hub/stores?view=store_owner&tab=settings`,
      },
      {
        id: 'store-03-seo-pwa',
        trackId: 'launch-store',
        order: 3,
        titleAr: 'تهيئة الظهور في جوجل وتثبيت المتجر كتطبيق (PWA)',
        titleEn: 'Configure Store SEO & Installable PWA',
        summaryAr: 'اضبط عنوان ووصف متجرك في جوجل وفعّل تثبيت المتجر على شاشة هاتف العميل.',
        summaryEn: 'Optimize your search title & description and let shoppers install your store like an app.',
        stepsAr: [
          'افتح قسم Custom SEO وأدخل عنوانًا يحتوي على نوع نشاطك ومدينتك.',
          'راجع معاينة جوجل وتأكد من وضوح وصف كل منتج.',
          'اختبر فتح المتجر من الهاتف وتجربة زر «تثبيت التطبيق».',
        ],
        stepsEn: [
          'Open Custom SEO settings and craft a clear title including your category and city.',
          'Check Google preview snippet and make product descriptions clear.',
          'Test opening your store on mobile and installing it via PWA prompt.',
        ],
        durationMinutes: 7,
        actionLabelAr: 'إعدادات SEO والهوية',
        actionLabelEn: 'SEO & Branding Settings',
        actionRoute: (loc) => `/${loc}/hub/stores?view=store_owner&tab=settings`,
      },
    ],
  },
  {
    id: 'catalog-orders',
    order: 2,
    titleAr: 'إدارة المنتجات والطلبات باحترافية',
    titleEn: 'Products, Pricing & Order Operations',
    descAr: 'تنظيم الأقسام والصور الواضحة، متابعة حالات الطلبات، والتعامل الصحيح مع التقييمات.',
    descEn: 'Organize clean categories & images, manage order lifecycles, and leverage verified customer reviews.',
    levelAr: 'أساسي',
    levelEn: 'Core',
    lessons: [
      {
        id: 'ops-01-products',
        trackId: 'catalog-orders',
        order: 1,
        titleAr: 'إضافة أول منتج بكتالوج واضح وصور متوافقة',
        titleEn: 'Add Your First Product with Clear Specs & Images',
        summaryAr: 'كيف تكتب اسمًا وسعرًا ووصفًا واضحًا يقلل الأسئلة المتكررة ويزيد إتمام الطلبات.',
        summaryEn: 'Write clear titles, accurate prices, and helpful specs that reduce repetitive inquiries.',
        stepsAr: [
          'أضف صورًا واضحة للمنتج بخلفية نظيفة وتجنب الصور غير الواضحة.',
          'اكتب المقاس أو الخامة أو الموديل في سطور منظمة.',
          'أضف شارة مناسبة مثل «الأكثر مبيعًا» أو «عرض خاص» عند الحاجة.',
        ],
        stepsEn: [
          'Upload crisp product images with clean lighting and multiple angles.',
          'List dimensions, material, or model specs in scannable lines.',
          'Use product badges sparingly for genuine bestsellers or offers.',
        ],
        durationMinutes: 6,
        actionLabelAr: 'إدارة المنتجات',
        actionLabelEn: 'Manage Products',
        actionRoute: (loc) => `/${loc}/hub/stores?view=store_owner&tab=products`,
      },
      {
        id: 'ops-02-orders',
        trackId: 'catalog-orders',
        order: 2,
        titleAr: 'مراجعة الطلبات وتحديث الحالات بدقة',
        titleEn: 'Reviewing Orders & Updating Delivery Statuses',
        summaryAr: 'تتبع الطلب من «جديد» إلى «قيد التجهيز» ثم «تم التسليم» لتظهر أرقام التحصيل بدقة.',
        summaryEn: 'Move orders accurately from New to Preparing and Delivered so your revenue ledger stays exact.',
        stepsAr: [
          'راجع بيانات العميل والعنوان ورقم الهاتف قبل التجهيز.',
          'حدّث حالة الطلب إلى «مسلّم» فقط بعد تأكيد التحصيل الفعلي.',
          'سجّل أي طلب ملغى أو مرتجع فورًا لفصله عن صافي التحصيل.',
        ],
        stepsEn: [
          'Confirm customer phone, address, and item quantities before packing.',
          'Mark an order as Delivered only after actual delivery/collection.',
          'Update cancelled or returned orders promptly to keep analytics accurate.',
        ],
        durationMinutes: 5,
        actionLabelAr: 'إدارة الطلبات',
        actionLabelEn: 'Manage Orders',
        actionRoute: (loc) => `/${loc}/hub/stores?view=store_owner&tab=orders`,
      },
      {
        id: 'ops-03-reviews',
        trackId: 'catalog-orders',
        order: 3,
        titleAr: 'بناء الثقة عبر تقييمات المشترين الحقيقيين',
        titleEn: 'Building Trust with Verified Customer Reviews',
        summaryAr: 'مراجعة ونشر تقييمات العملاء الفعليين لرفع معدل الشراء بدون تقييمات وهمية.',
        summaryEn: 'Moderate and publish real buyer reviews to improve conversion transparently.',
        stepsAr: [
          'افتح تبويب التقييمات وراجع التقييمات الجديدة من المشترين المؤكدين.',
          'وافق على نشر التقييمات الصادقة ورد باحترافية على الملاحظات.',
        ],
        stepsEn: [
          'Open the Reviews tab and review incoming verified customer feedback.',
          'Publish authentic reviews and respond constructively to feedback.',
        ],
        durationMinutes: 4,
        actionLabelAr: 'تقييمات المنتجات',
        actionLabelEn: 'Product Reviews',
        actionRoute: (loc) => `/${loc}/hub/stores?view=store_owner&tab=reviews`,
      },
    ],
  },
  {
    id: 'growth-marketing',
    order: 3,
    titleAr: 'التسويق، الخصومات، وقراءة أرقام النشاط',
    titleEn: 'Marketing, Promotions & Reading Your Numbers',
    descAr: 'تشغيل الكوبونات، استرجاع السلات المتروكة، تنظيم المحتوى في D Social، وقراءة D Analytics.',
    descEn: 'Run coupons, recover abandoned carts, plan content in D Social, and read D Analytics accurately.',
    levelAr: 'متوسط',
    levelEn: 'Intermediate',
    lessons: [
      {
        id: 'mkt-01-coupons',
        trackId: 'growth-marketing',
        order: 1,
        titleAr: 'إنشاء كوبونات الخصم بحد أدنى وسقف واضح',
        titleEn: 'Creating Safe Discount Coupons & Spend Minimums',
        summaryAr: 'كيف تقدم خصمًا يجذب الطلبات دون أن يضر هامش ربحك باستخدام سقف الخصم وعدد مرات الاستخدام.',
        summaryEn: 'Design profitable coupons with minimum cart totals, discount caps, and usage limits.',
        stepsAr: [
          'حدد هدف الكوبون (أول طلب / تصفية موسم / عميل متكرر).',
          'ضع حدًا أدنى للطلب وسقفًا للخصم وتاريخ انتهاء محددًا.',
        ],
        stepsEn: [
          'Pick a clear goal (first order, seasonal clearance, or VIP customer).',
          'Configure minimum order amount, max discount cap, and expiry date.',
        ],
        durationMinutes: 5,
        actionLabelAr: 'العروض والكوبونات',
        actionLabelEn: 'Promotions & Coupons',
        actionRoute: (loc) => `/${loc}/hub/stores?view=store_owner&tab=promotions`,
      },
      {
        id: 'mkt-02-analytics',
        trackId: 'growth-marketing',
        order: 2,
        titleAr: 'الفرق بين إجمالي الطلبات وصافي التحصيل في D Analytics',
        titleEn: 'Understanding Gross Orders vs Net Collected Revenue',
        summaryAr: 'تعلّم كيف تقرأ مصادر الزيارات ومسار التحويل دون الخلط بين قيمة الطلبات وصافي الربح.',
        summaryEn: 'Read traffic attribution and funnel drop-offs without confusing gross orders with net profit.',
        stepsAr: [
          'افتح D Analytics وراقب مقارنة آخر 30 يومًا بالفترة السابقة.',
          'تعرّف على القناة التي تحقق أعلى تحصيل فعلي وليس الزيارات فقط.',
        ],
        stepsEn: [
          'Open D Analytics and compare the last 30 days against the prior period.',
          'Focus on channels driving actual delivered collections, not raw clicks alone.',
        ],
        durationMinutes: 6,
        actionLabelAr: 'افتح D Analytics',
        actionLabelEn: 'Open D Analytics',
        actionRoute: (loc) => `/${loc}/hub/analytics`,
      },
      {
        id: 'mkt-03-social-ads',
        trackId: 'growth-marketing',
        order: 3,
        titleAr: 'تجهيز تقويم المحتوى ومسودات الإعلانات قبل الصرف',
        titleEn: 'Planning Content Calendar & Ad Drafts Before Spending',
        summaryAr: 'استخدم D Social وD Ads لتجهيز منشوراتك ومراجعة الميزانية وسقف الإنفاق بأمان.',
        summaryEn: 'Prepare channel previews in D Social and verify budgets & spend caps in D Ads.',
        stepsAr: [
          'جهّز 3 مسودات منشورات أسبوعية داخل D Social بمنتجاتك الفعلية.',
          'قبل أي حملة إعلانية، راجع العملة والرابط وسقف الإنفاق داخل D Ads.',
        ],
        stepsEn: [
          'Draft 3 weekly posts in D Social importing your live store products.',
          'Before any paid campaign, validate currency, URL & spend cap in D Ads.',
        ],
        durationMinutes: 6,
        actionLabelAr: 'افتح D Social',
        actionLabelEn: 'Open D Social',
        actionRoute: (loc) => `/${loc}/hub/social`,
      },
    ],
  },
  {
    id: 'flow-operations',
    order: 4,
    titleAr: 'إدارة المحل اليومية عبر دعيدر فلو (D Flow)',
    titleEn: 'Daily Shop Operations with Daidar Flow',
    descAr: 'الربط بين نشاط المحل اليومي ونقطة البيع POS والمخزون والفواتير بوضوح.',
    descEn: 'Manage POS invoicing, suppliers, and daily cash drawer operations cleanly.',
    levelAr: 'تشغيلي',
    levelEn: 'Operations',
    lessons: [
      {
        id: 'flow-01-pos',
        trackId: 'flow-operations',
        order: 1,
        titleAr: 'تجهيز نقطة البيع POS والأصناف في دعيدر فلو',
        titleEn: 'Setting Up POS & Product Inventory in D Flow',
        summaryAr: 'الخطوات الأساسية لتشغيل الكاشير والفواتير الحرارية ومراقبة نواقص المخزون.',
        summaryEn: 'Configure fast POS checkout, thermal receipts, and low-stock alerts.',
        stepsAr: [
          'راجع متطلبات تشغيل دعيدر فلو على جهاز Windows.',
          'أدخل الأصناف بأسعار الشراء والبيع وتنبيهات الحد الأدنى للمخزون.',
        ],
        stepsEn: [
          'Review D Flow setup requirements on your Windows POS terminal.',
          'Enter items with purchase/sale prices and minimum stock alerts.',
        ],
        durationMinutes: 6,
        actionLabelAr: 'استكشف دعيدر فلو',
        actionLabelEn: 'Explore D Flow',
        actionRoute: (loc) => `/${loc}/hub/systems`,
      },
    ],
  },
];

export const ALL_MERCHANT_ACADEMY_LESSONS: MerchantAcademyLesson[] =
  MERCHANT_ACADEMY_TRACKS.flatMap((t) => t.lessons);

export const MERCHANT_LESSON_IDS = new Set(ALL_MERCHANT_ACADEMY_LESSONS.map((l) => l.id));
