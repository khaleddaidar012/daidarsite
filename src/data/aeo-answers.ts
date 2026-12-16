export type AeoAnswerGroup = 'pricing' | 'operations'

export type AeoDirectAnswer = {
  id: string
  group: AeoAnswerGroup
  questionAr: string
  questionEn: string
  directAnswerAr: string
  directAnswerEn: string
  keyFactsAr: string[]
  keyFactsEn: string[]
  sourceHref: (locale: 'ar' | 'en') => string
  sourceLabelAr: string
  sourceLabelEn: string
}

export const AEO_DIRECT_ANSWERS: readonly AeoDirectAnswer[] = [
  {
    id: 'website-and-store-cost-egp',
    group: 'pricing',
    questionAr: 'كم تكلفة إنشاء متجر إلكتروني أو موقع في مصر بالجنيه المصري؟',
    questionEn: 'How much does an online store or website cost in Egypt (EGP)?',
    directAnswerAr:
      'يمكنك البدء بمتجر جاهز عبر منصة متجري باشتراك شهري ثابت يبدأ من 200 ج.م (الأساسية 100 منتج)، 350 ج.م (النمو 300 منتج)، أو 550 ج.م (المتقدمة 500 منتج) مع تجربة مجانية 14 يومًا بدون عمولة على المبيعات. أما المواقع والأنظمة المخصصة فتُقيّم بعرض سعر مكتوب حسب عدد الصفحات والربط البرمجي.',
    directAnswerEn:
      'You can start with a ready Matjari store on fixed EGP monthly plans of 200 EGP (100 products), 350 EGP (300 products), or 550 EGP (500 products) with a 14-day free trial and 0% sales commission. Custom websites and ERP systems are quoted in writing based on pages and integrations.',
    keyFactsAr: [
      'متجري: 200 / 350 / 550 ج.م شهريًا + 5 تصميمات جاهزة وتطبيق PWA.',
      'إدارة السيستم اليومية عبر دعيدر هب: 800 / 1200 / 1600 ج.م شهريًا.',
      'حاسبة تكلفة المتجر المجانية تقدّر التكلفة قبل أي التزام.',
    ],
    keyFactsEn: [
      'Matjari: 200 / 350 / 550 EGP/month with 5 themes and installable PWA.',
      'Daily System Management via Daidar Hub: 800 / 1,200 / 1,600 EGP/month.',
      'Use our free cost calculators before committing to any plan.',
    ],
    sourceHref: (locale) => `/${locale}/tools/online-store-cost-calculator`,
    sourceLabelAr: 'افتح حاسبة تكلفة المتجر',
    sourceLabelEn: 'Open Store Cost Calculator',
  },
  {
    id: 'mobile-store-and-whatsapp',
    group: 'pricing',
    questionAr: 'هل أحتاج متجرًا إلكترونيًا أم يكفي البيع عبر واتساب والهاتف فقط؟',
    questionEn: 'Do I need an online store or is WhatsApp alone enough?',
    directAnswerAr:
      'واتساب مناسب في البداية لعدد محدود من المنتجات، لكن عند تعدد الأسعار والمقاسات وتكرار نفس الأسئلة، يوفّر المتجر الإلكتروني كتالوجًا منظمًا وسلة طلبات ورابطًا مباشرًا ورمز QR يعمل من الهاتف كتطبيق PWA مع تحويل الطلب بوضوح.',
    directAnswerEn:
      'WhatsApp works for a small catalog early on, but once SKUs and daily inquiries grow, an online store organizes products, prices, and orders under one shareable link and mobile PWA.',
    keyFactsAr: [
      'متجري يجمع بين سهولة إدارة المحل من الموبايل وتنظيم الطلبات.',
      'لا يتطلب التزامًا سنويًا إجباريًا ويمكن تجربته 14 يومًا مجانًا.',
    ],
    keyFactsEn: [
      'Matjari supports managing products and orders directly from mobile.',
      'Includes a transparent 14-day trial with zero forced annual lock-in.',
    ],
    sourceHref: (locale) => `/${locale}/compare/ecommerce-platforms-egypt`,
    sourceLabelAr: 'قارن الخيارات في مصر',
    sourceLabelEn: 'Compare Egypt E-Commerce Options',
  },
  {
    id: 'erp-vs-pos-and-offline',
    group: 'operations',
    questionAr: 'ما الفرق بين برنامج الكاشير (POS) ونظام ERP ومتى أحتاج عملًا Offline؟',
    questionEn: 'What is the difference between POS and ERP, and when is Offline-first needed?',
    directAnswerAr:
      'نظام POS يركّز على نقطة البيع والفاتورة السريعة داخل الفرع، بينما نظام ERP يربط المشاريع والمقاولين والموردين والمستخلصات والحسابات والمخزون في لوحة موحدة. العمل Offline-first ضروري للمواقع والفروع التي ينقطع فيها الإنترنت لضمان استمرار تسجيل الفواتير والمزامنة عند عودة الاتصال.',
    directAnswerEn:
      'POS focuses on point-of-sale checkout, while ERP unifies projects, contractors, suppliers, invoices, inventory, and accounting. Offline-first architecture is essential when branch or jobsite internet drops.',
    keyFactsAr: [
      'للمحلات التجارية البسيطة: Daidar Flow لتنظيم المبيعات والمخزون والفواتير.',
      'لشركات المقاولات والعمليات المتشعبة: نظام ERP مخصص مثل نموذج Spark Engineering ERP.',
    ],
    keyFactsEn: [
      'For straightforward retail operations: Daidar Flow for sales, stock, and invoices.',
      'For contracting and multi-department firms: tailored ERP such as our Spark Engineering ERP build.',
    ],
    sourceHref: (locale) => `/${locale}/portfolio/spark-engineering-erp`,
    sourceLabelAr: 'شاهد دراسة حالة Spark ERP',
    sourceLabelEn: 'View Spark ERP Case Study',
  },
]

export function getAeoAnswersByGroup(group: AeoAnswerGroup): AeoDirectAnswer[] {
  return AEO_DIRECT_ANSWERS.filter((item) => item.group === group)
}
