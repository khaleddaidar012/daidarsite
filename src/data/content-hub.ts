import type { Locale } from '@/types'

export interface ContentClusterHub {
  slug: 'ecommerce-guides' | 'software-guides' | 'store-growth-retention'
  clusterId: string
  nameAr: string
  nameEn: string
  seoTitleAr: string
  seoTitleEn: string
  seoDescAr: string
  seoDescEn: string
  introAr: string
  introEn: string
  pillarsAr: Array<{ title: string; summary: string; targetAudience: string }>
  pillarsEn: Array<{ title: string; summary: string; targetAudience: string }>
  relatedLinks: Array<{
    labelAr: string
    labelEn: string
    href: (locale: Locale) => string
  }>
  faqs: Array<{ qAr: string; aAr: string; qEn: string; aEn: string }>
}

export const CONTENT_HUB_CLUSTERS: ContentClusterHub[] = [
  {
    slug: 'ecommerce-guides',
    clusterId: 'CL-CONTENT-ECOMM-GUIDES',
    nameAr: 'أدلة التجارة الإلكترونية في مصر',
    nameEn: 'Egypt E-Commerce Practical Guides',
    seoTitleAr: 'أدلة إنشاء وإدارة المتاجر الإلكترونية في مصر',
    seoTitleEn: 'E-Commerce Store Guides for Egypt Merchants',
    seoDescAr:
      'مركز أدلة عملية للتاجر المصري: تجهيز الكتالوج، التسعير وهامش الربح، اختيار بين المتجر الجاهز والمخصص، وتقليل أخطاء الطلبات والشحن.',
    seoDescEn:
      'Practical guides for Egyptian merchants: product catalog setup, margin pricing, ready vs custom platform choices, and smoother order fulfillment.',
    introAr:
      'مجموعة أدلة عملية مكتوبة لواقع التجارة الإلكترونية في مصر — تركّز على القرارات اليومية التي يواجهها صاحب المحل أو البراند قبل وأثناء إطلاق متجره دون تعقيد نظري.',
    introEn:
      'Actionable guides written for Egyptian retail realities—focused on the practical decisions shop owners and brands make before and during store launch.',
    pillarsAr: [
      {
        title: 'تجهيز كتالوج المنتجات وتصويرها بدون تعقيد',
        summary: 'كيف ترتّب التصنيفات والمقاسات والأوصاف الواضحة بحيث يفهم العميل المنتج ويطلب من أول زيارة.',
        targetAudience: 'أصحاب المحلات والبراندات الجديدة',
      },
      {
        title: 'تسعير المنتجات وحساب صافي الربح مع الإعلانات والشحن',
        summary: 'ضبط هامش الربح ونسبة الإضافة وتكلفة المرتجعات والخصومات قبل إطلاق الحملات الممولة.',
        targetAudience: 'تجار الأونلاين والمعلنين على السوشيال ميديا',
      },
      {
        title: 'متى تختار متجري الجاهز ومتى تبني متجرًا مخصصًا؟',
        summary: 'مقارنة عملية لحدود الباقات والتكلفة على مدى 1 إلى 3 سنوات بالجنيه المصري.',
        targetAudience: 'المتاجر النامية وشركات الجملة',
      },
    ],
    pillarsEn: [
      {
        title: 'Structuring a Clear Product Catalog',
        summary: 'Organizing categories, specs, and pricing so mobile buyers convert without inbox delays.',
        targetAudience: 'New shop owners & local brands',
      },
      {
        title: 'Margin Pricing with Ads & Shipping in Mind',
        summary: 'Calculating net profit, markup, and discounts accurately before scaling paid campaigns.',
        targetAudience: 'Online sellers running social ads',
      },
      {
        title: 'Ready SaaS (Matjari) vs. Custom E-Commerce',
        summary: 'Comparing 1–3 year EGP total cost of ownership and customization boundaries.',
        targetAudience: 'Growing brands & wholesale teams',
      },
    ],
    relatedLinks: [
      { labelAr: 'منصة متجري (من 200 ج.م/شهر)', labelEn: 'Matjari Platform (from 200 EGP/mo)', href: (l) => `/${l}/hub/stores` },
      { labelAr: 'مقارنة منصات المتاجر في مصر', labelEn: 'Compare E-Commerce Platforms in Egypt', href: (l) => `/${l}/compare/ecommerce-platforms-egypt` },
      { labelAr: 'حاسبة هامش الربح وسعر البيع', labelEn: 'Profit Margin & Selling Price Calculators', href: (l) => `/${l}/tools/profit-margin-calculator` },
      { labelAr: 'تطوير المتاجر المخصصة', labelEn: 'Custom E-Commerce Service', href: (l) => `/${l}/services/ecommerce-stores` },
    ],
    faqs: [
      {
        qAr: 'هل المقالات والأدلة هنا مرتبطة بباقات وأسعار حقيقية؟',
        aAr: 'نعم، كل إشارة لأسعار متجري أو خدمات دعيدر تطابق المصدر الرسمي في صفحة /pricing بدون أرقام قديمة أو تخمينية.',
        qEn: 'Do these guides match official Daidar pricing?',
        aEn: 'Yes. All references to Matjari plans and services match our live catalog at /pricing.',
      },
    ],
  },
  {
    slug: 'software-guides',
    clusterId: 'CL-CONTENT-SOFTWARE-GUIDES',
    nameAr: 'أدلة المواقع والأنظمة والعقود وحماية البيانات',
    nameEn: 'Websites, ERP/CRM & Software Buying Guides',
    seoTitleAr: 'أدلة اختيار شركة برمجة وتصميم مواقع وأنظمة ERP',
    seoTitleEn: 'Guides to Buying Websites & Custom ERP/CRM in Egypt',
    seoDescAr:
      'كيف تختار شركة برمجة في مصر؟ أدلة عملية لتحديد متطلبات الموقع أو نظام ERP/CRM، فهم العقود ومراحل التسليم، وحماية بيانات شركتك.',
    seoDescEn:
      'How to scope a website or custom ERP/CRM in Egypt: requirement checklists, milestone contracts, security hygiene, and avoiding costly rework.',
    introAr:
      'أدلة إرشادية تساعد أصحاب الشركات والمديرين على كتابة متطلبات واضحة قبل التعاقد على موقع أو نظام إدارة أعمال، وفهم الفروق العملية بين الحلول السحابية وتطبيقات سطح المكتب.',
    introEn:
      'Decision guides helping founders and managers define clear requirements before commissioning a website, web ERP/CRM, or Windows desktop application.',
    pillarsAr: [
      {
        title: 'كيف تجهّز وثيقة متطلبات مشروعك قبل طلب عرض السعر؟',
        summary: 'الأسئلة الأساسية عن المستخدمين والصلاحيات والتقارير التي تمنع تأخير المشروع أو تضخم التكلفة.',
        targetAudience: 'أصحاب الشركات ومديرو التشغيل',
      },
      {
        title: 'الويب السحابي مقابل تطبيقات Windows المحلية (Offline)',
        summary: 'متى يكون النظام السحابي هو الأنسب، ومتى يحتاج نشاطك تطبيق سطح مكتب يعمل محليًا بدون انقطاع.',
        targetAudience: 'شركات المقاولات والسياحة والمخازن',
      },
      {
        title: 'أساسيات الأمان والصلاحيات والنسخ الاحتياطي للأنظمة الداخلية',
        summary: 'لماذا يجب فصل الموقع العام عن لوحة ERP وتحديد صلاحيات دقيقة لكل موظف.',
        targetAudience: 'الشركات الصغيرة والمتوسطة في مصر',
      },
    ],
    pillarsEn: [
      {
        title: 'Preparing a Clear Software Scope Before Quoting',
        summary: 'Key questions on roles, permissions, and reports that prevent delays and scope creep.',
        targetAudience: 'Founders & operations managers',
      },
      {
        title: 'Cloud Web Apps vs. Offline-Capable Windows Software',
        summary: 'Understanding when browser-based systems fit best versus local desktop apps.',
        targetAudience: 'Contracting, travel & warehouse teams',
      },
      {
        title: 'Permissions, Data Privacy & Backup Fundamentals',
        summary: 'Why public marketing sites should stay separate from internal ERP data.',
        targetAudience: 'Egyptian SMEs',
      },
    ],
    relatedLinks: [
      { labelAr: 'خدمة تصميم وتطوير المواقع', labelEn: 'Website Development Service', href: (l) => `/${l}/services/websites` },
      { labelAr: 'خدمة أنظمة ERP و CRM المخصصة', labelEn: 'Custom ERP & CRM Systems', href: (l) => `/${l}/services/erp-crm-systems` },
      { labelAr: 'أداة تحديد الاحتياج البرمجي', labelEn: 'Software Needs Assessment Tool', href: (l) => `/${l}/tools/software-needs-assessment-tool` },
      { labelAr: 'الأسعار الرسمية في مصر', labelEn: 'Official Egypt Pricing (EGP)', href: (l) => `/${l}/pricing` },
    ],
    faqs: [
      {
        qAr: 'كيف أعرف هل أحتاج موقعًا فقط أم نظام إدارة كامل؟',
        aAr: 'يمكنك استخدام أداة تحديد الاحتياج البرمجي المجانية أو حاسبات التكلفة لدينا للحصول على توصية مبدئية واضحة قبل طلب عرض سعر.',
        qEn: 'How do I know if I need just a website or a full management system?',
        aEn: 'Use our free Software Needs Assessment tool to clarify your starting scope before requesting a written quote.',
      },
    ],
  },
  {
    slug: 'store-growth-retention',
    clusterId: 'CL-CONTENT-RETENTION',
    nameAr: 'أدلة نمو المتجر وتكرار الطلب بعد الإطلاق',
    nameEn: 'Store Growth & Customer Retention Guides',
    seoTitleAr: 'أدلة زيادة مبيعات المتجر وتكرار الشراء في مصر',
    seoTitleEn: 'Online Store Growth & Repeat-Order Guides in Egypt',
    seoDescAr:
      'خطوات عملية لمرحلة ما بعد إطلاق متجرك الإلكتروني: استغلال روابط واتساب وQR Code، تثبيت تطبيق PWA، وتحليل الزيارات لرفع تكرار الطلبات.',
    seoDescEn:
      'Post-launch growth playbooks for store owners: leveraging QR codes, WhatsApp links, PWA installation, and analytics to grow repeat orders.',
    introAr:
      'إطلاق المتجر هو البداية فقط؛ تركز هذه المجموعة على أساليب عملية منخفضة التكلفة لتحويل المشتري الأول إلى عميل دائم عبر تجربة موبايل سريعة وتواصل منظم.',
    introEn:
      'Launching your storefront is only day one. This hub focuses on practical, low-cost habits that turn first-time shoppers into repeat customers.',
    pillarsAr: [
      {
        title: 'استخدام QR Code داخل المحل وعلى الطرود لجلب طلبات متكررة',
        summary: 'كيف تحوّل عملاء الفرع الفعلي أو شحنات التوصيل إلى زوار دائمين لمتجرك الإلكتروني.',
        targetAudience: 'أصحاب المحلات والبراندات القائمة',
      },
      {
        title: 'تثبيت متجرك كـ PWA على هاتف العميل لتحسين العودة السريعة',
        summary: 'الفرق العملي في سرعة الفتح وإعادة الطلب عندما يظهر متجرك كأيقونة مباشرة على شاشة العميل.',
        targetAudience: 'تجار منصة متجري والمتاجر السحابية',
      },
      {
        title: 'قراءة أرقام الزيارات ونقطة التعادل لتوجيه ميزانية الإعلانات',
        summary: 'استخدام حاسبة نقطة التعادل وإحصائيات الزيارات لمعرفة المنتجات الأعلى طلبًا وربحية.',
        targetAudience: 'أصحاب المتاجر النشطة في مصر',
      },
    ],
    pillarsEn: [
      {
        title: 'Using In-Store & Packaging QR Codes for Repeat Orders',
        summary: 'Turning walk-in shoppers and delivered parcels into direct returning storefront visits.',
        targetAudience: 'Omnichannel shops & active brands',
      },
      {
        title: 'PWA Home-Screen Installation for Faster Reordering',
        summary: 'How one-tap home screen access lowers friction for loyal customers.',
        targetAudience: 'Matjari & cloud store owners',
      },
      {
        title: 'Reading Traffic & Break-Even Numbers Before Scaling Ads',
        summary: 'Pairing break-even math with visit analytics to focus budget on winning products.',
        targetAudience: 'Active Egyptian e-commerce stores',
      },
    ],
    relatedLinks: [
      { labelAr: 'ورقة حقائق منصة متجري', labelEn: 'Matjari Product Factsheet', href: (l) => `/${l}/products/matjari` },
      { labelAr: 'مولد QR Code مجانًا', labelEn: 'Free QR Code Generator', href: (l) => `/${l}/tools/qr-code-generator` },
      { labelAr: 'مولد روابط واتساب المباشرة', labelEn: 'Free WhatsApp Link Generator', href: (l) => `/${l}/tools/whatsapp-link-generator` },
      { labelAr: 'حاسبة نقطة التعادل', labelEn: 'Break-Even Calculator', href: (l) => `/${l}/tools/break-even-calculator` },
    ],
    faqs: [
      {
        qAr: 'ما أسرع خطوة مجانية أبدأ بها بعد إطلاق متجري؟',
        aAr: 'اطبع رمز QR الخاص بمتجرك على الكروت وأكياس الشحن، وضع رابط المتجر القصير في البايو ورسائل واتساب الجاهزة لتسهيل إعادة الطلب.',
        qEn: 'What is the fastest free growth habit right after launch?',
        aEn: 'Print your store QR code on packaging/receipts and place your short store link across social bios and WhatsApp auto-replies.',
      },
    ],
  },
]

export function getContentClusterBySlug(slug: string): ContentClusterHub | undefined {
  return CONTENT_HUB_CLUSTERS.find((c) => c.slug === slug)
}
