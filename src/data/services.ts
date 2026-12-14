import type { Locale } from '@/types'

export interface ServiceLandingItem {
  slug: string
  requestServiceKey: 'website' | 'ecommerce' | 'system' | 'saas'
  titleAr: string
  titleEn: string
  eyebrowAr: string
  eyebrowEn: string
  heroSummaryAr: string
  heroSummaryEn: string
  seoTitleAr: string
  seoTitleEn: string
  seoDescAr: string
  seoDescEn: string
  idealForAr: string[]
  idealForEn: string[]
  deliverablesAr: Array<{ title: string; detail: string }>
  deliverablesEn: Array<{ title: string; detail: string }>
  relatedToolSlugs: string[]
  faqs: Array<{ qAr: string; aAr: string; qEn: string; aEn: string }>
}

export const SERVICE_PAGES: ServiceLandingItem[] = [
  {
    slug: 'websites',
    requestServiceKey: 'website',
    titleAr: 'تصميم وبرمجة المواقع الإلكترونية للشركات في مصر',
    titleEn: 'Business Website Design & Development in Egypt',
    eyebrowAr: 'مواقع سريعة · متوافقة مع جوجل · عربي وإنجليزي',
    eyebrowEn: 'Fast · SEO-Ready · Arabic & English',
    heroSummaryAr:
      'نصمم ونبرمج مواقع شركات وصفحات خدمات سريعة التحميل ومهيأة للظهور في جوجل (SEO تقني كامل) لتحويل زوار البحث إلى طلبات عملاء حقيقية.',
    heroSummaryEn:
      'We design and engineer fast, mobile-first bilingual company websites built with clean technical SEO to turn search traffic into qualified leads.',
    seoTitleAr: 'تصميم وبرمجة مواقع إلكترونية احترافية للشركات في مصر',
    seoTitleEn: 'Professional Business Website Development in Egypt',
    seoDescAr:
      'خدمة تصميم وبرمجة مواقع شركات سريعة ومتوافقة مع الموبايل ومحركات البحث (SEO) عربي وإنجليزي من دعيدر للحلول البرمجية في مصر.',
    seoDescEn:
      'Fast, mobile-responsive, bilingual company website design and development with technical SEO by Daidar Solutions in Egypt.',
    idealForAr: [
      'الشركات والمكاتب التي تحتاج واجهة رقمية موثوقة تظهر في نتائج بحث جوجل في مصر.',
      'الأنشطة التي تستهدف عملاء باللغتين العربية والإنجليزية.',
      'أصحاب الأعمال الذين يريدون لوحة تحكم سهلة لتحديث المقالات والأعمال دون الاعتماد على مبرمج يوميًا.',
    ],
    idealForEn: [
      'Companies and agencies needing a trustworthy web presence that ranks on Google in Egypt.',
      'Businesses serving both Arabic and English clients.',
      'Teams wanting a clean admin panel to publish articles and portfolio updates.',
    ],
    deliverablesAr: [
      { title: 'تصميم متجاوب بالكامل', detail: 'تجربة واضحة وسريعة على الهاتف والتابلت والكمبيوتر مع دعم RTL/LTR.' },
      { title: 'أساس SEO تقني جاهز', detail: 'عناوين منظمة، Canonical، Sitemap، Hreflang، وبيانات مهيكلة JSON-LD.' },
      { title: 'سرعة تحميل عالية', detail: 'أداء محسن لـ Core Web Vitals لتقليل ارتداد الزوار ورفع التحويل.' },
      { title: 'نماذج تواصل وتحويل مباشرة', detail: 'ربط مباشر بواتساب ونموذج طلب الخدمة لتسهيل تواصل العميل.' },
    ],
    deliverablesEn: [
      { title: 'Fully Responsive UI', detail: 'Clean experience across mobile, tablet, and desktop with native RTL/LTR.' },
      { title: 'Technical SEO Foundation', detail: 'Structured headings, canonicals, sitemap, hreflang, and JSON-LD.' },
      { title: 'High Performance', detail: 'Optimized Core Web Vitals for lower bounce rates and better conversion.' },
      { title: 'Direct Lead Capture', detail: 'WhatsApp CTAs and structured service inquiry forms.' },
    ],
    relatedToolSlugs: ['website-cost-calculator', 'software-needs-assessment-tool', 'whatsapp-link-generator'],
    faqs: [
      {
        qAr: 'كم يستغرق تنفيذ موقع شركة احترافي؟',
        aAr: 'عادةً من أسبوعين إلى 3 أسابيع حسب عدد الصفحات واللغات وجاهزية المحتوى والصور.',
        qEn: 'How long does a company website take?',
        aEn: 'Typically 2–3 weeks depending on pages, languages, and content readiness.',
      },
      {
        qAr: 'هل يكون الموقع مهيأ للظهور في جوجل (SEO)؟',
        aAr: 'نعم، نبني كل موقع بأساس تقني سليم يشمل خريطة الموقع والروابط القياسية والبيانات المهيكلة وسرعة الموبايل.',
        qEn: 'Will the website be SEO-ready?',
        aEn: 'Yes, every site ships with clean semantic HTML, sitemaps, canonicals, structured data, and mobile optimization.',
      },
    ],
  },
  {
    slug: 'ecommerce-stores',
    requestServiceKey: 'ecommerce',
    titleAr: 'إنشاء وتطوير المتاجر الإلكترونية في مصر',
    titleEn: 'E-Commerce & Online Store Development in Egypt',
    eyebrowAr: 'متجري الجاهز (من 200 ج.م/شهر) أو متجر مخصص بالكامل',
    eyebrowEn: 'Ready-Made Matjari (from 200 EGP/mo) or Custom Store',
    heroSummaryAr:
      'سواء كنت تريد إطلاق متجرك اليوم عبر منصة متجري بدون عمولة على الطلبات، أو تحتاج متجرًا مخصصًا مربوطًا بمخزونك وشركتك — نجهز لك الحل الأنسب بوضوح تام.',
    heroSummaryEn:
      'Launch today on Matjari with zero sales commission or commission a custom online store integrated with your ERP and shipping workflow.',
    seoTitleAr: 'إنشاء متجر إلكتروني احترافي في مصر — متجري أو برمجة مخصصة',
    seoTitleEn: 'Create an Online Store in Egypt — Matjari or Custom Build',
    seoDescAr:
      'أنشئ متجرك الإلكتروني في مصر بتجربة مجانية 14 يومًا على متجري (من 200 ج.م/شهر و0% عمولة) أو اطلب برمجة متجر إلكتروني مخصص لشركتك.',
    seoDescEn:
      'Launch your online store in Egypt on Matjari (14-day free trial, from 200 EGP/mo, 0% commission) or request a custom e-commerce build.',
    idealForAr: [
      'أصحاب المحلات والبراندات الذين يريدون استقبال طلبات 24/7 بدل الرد اليدوي المتكرر على الرسائل.',
      'التجار الباحثون عن متجر سريع على الموبايل بدون عمولة على كل طلب.',
      'الشركات التي تحتاج متجرًا مخصصًا بربط خاص مع المخزون أو بوابات الدفع والشحن.',
    ],
    idealForEn: [
      'Retailers and local brands wanting 24/7 online ordering instead of manual DM replies.',
      'Merchants seeking a fast mobile storefront with 0% sales commission.',
      'Businesses needing custom ERP, inventory, or shipping integrations.',
    ],
    deliverablesAr: [
      { title: '5 ثيمات احترافية متجاوبة (متجري)', detail: 'واجهة تسوق مريحة على الموبايل والكمبيوتر بعرض منتجات وسلة سريعة.' },
      { title: 'إدارة كاملة للطلبات والمنتجات', detail: 'متابعة حالات الطلب، الأقسام، الصور، ورابط متجر خاص بك.' },
      { title: '0% عمولة على مبيعاتك', detail: 'اشتراك واضح يبدأ من 200 ج.م شهريًا مع تجربة مجانية 14 يومًا.' },
      { title: 'خيار التطوير المخصص', detail: 'للمتاجر ذات متطلبات التسعير أو الربط البرمجي الخاص.' },
    ],
    deliverablesEn: [
      { title: '5 Responsive Storefront Themes', detail: 'Fast mobile-first shopping, categories, search, and smooth cart.' },
      { title: 'Full Order & Catalog Control', detail: 'Manage products, order statuses, and your branded store link.' },
      { title: '0% Commission on Sales', detail: 'Clear monthly plans starting at 200 EGP with a 14-day free trial.' },
      { title: 'Custom E-Commerce Option', detail: 'Bespoke development when custom ERP or pricing workflows are needed.' },
    ],
    relatedToolSlugs: ['online-store-cost-calculator', 'ready-vs-custom-cost-comparison-tool', 'profit-margin-calculator'],
    faqs: [
      {
        qAr: 'ما الفرق بين منصة متجري والمتجر المخصص؟',
        aAr: 'متجري جاهز للانطلاق فورًا بتكلفة شهرية بسيطة (200 / 350 / 550 ج.م) وتجربة مجانية 14 يومًا، بينما المتجر المخصص يُبنى خصيصًا إذا كان لديك تكاملات أو قواعد تشغيل غير تقليدية.',
        qEn: 'What is the difference between Matjari and a custom store?',
        aEn: 'Matjari launches immediately from 200 EGP/month with a 14-day trial; custom builds are for bespoke ERP or workflow needs.',
      },
    ],
  },
  {
    slug: 'erp-crm-systems',
    requestServiceKey: 'system',
    titleAr: 'تطوير أنظمة ERP و CRM مخصصة للشركات في مصر',
    titleEn: 'Custom ERP & CRM Software Development in Egypt',
    eyebrowAr: 'تحكم كامل في المبيعات · العملاء · المخزون · الحسابات',
    eyebrowEn: 'Full Control Over Sales, CRM, Inventory & Finance',
    heroSummaryAr:
      'نحول دورة عمل شركتك من ملفات إكسيل متفرقة ورسائل واتساب إلى نظام إداري موحد بصلاحيات دقيقة للموظفين وتقارير لحظية.',
    heroSummaryEn:
      'Replace scattered spreadsheets and manual chats with a unified ERP/CRM web system featuring granular staff permissions and real-time reporting.',
    seoTitleAr: 'برمجة أنظمة ERP و CRM مخصصة لإدارة الشركات في مصر',
    seoTitleEn: 'Custom ERP & CRM System Development in Egypt',
    seoDescAr:
      'تطوير أنظمة إدارة أعمال مخصصة (ERP / CRM) للمبيعات والمخزون والفواتير والعملاء بصلاحيات موظفين وتقارير دقيقة من دعيدر.',
    seoDescEn:
      'Bespoke ERP & CRM systems for sales, inventory, invoicing, and team permissions built by Daidar Solutions.',
    idealForAr: [
      'شركات الشحن، المقاولات، التجارة، والمكاتب التي لديها فريق عمل وتحتاج صلاحيات واضحة لكل موظف.',
      'الشركات التي تعاني من ضياع متابعة العملاء أو أخطاء الفواتير والمخزون في الجداول اليدوية.',
      'الإدارات التي تريد تقارير مالية وتشغيلية دقيقة في أي وقت ومن أي جهاز.',
    ],
    idealForEn: [
      'Logistics, contracting, trading, and service companies needing role-based staff permissions.',
      'Teams losing leads or facing billing/stock mistakes in manual spreadsheets.',
      'Managers who need real-time financial and operational visibility from any device.',
    ],
    deliverablesAr: [
      { title: 'صلاحيات موظفين دقيقة (RBAC)', detail: 'تحديد ما يراه ويعدّله كل موظف لحماية بيانات العملاء والماليات.' },
      { title: 'وحدات تشغيل متكاملة', detail: 'عملاء CRM، طلبات، فواتير PDF، كشوف حسابات، ومخزون حسب احتياجك.' },
      { title: 'تنفيذ على مراحل (MVP)', detail: 'تسليم النواة الأساسية سريعًا لتبدأ العمل الفعلي ثم إضافة الوحدات تدريجيًا.' },
      { title: 'نسخ احتياطي وأمان للبيانات', detail: 'حماية جلسات الدخول وعزل الصلاحيات وسجل نشاط واضح للتعديلات.' },
    ],
    deliverablesEn: [
      { title: 'Granular Role Permissions (RBAC)', detail: 'Control view, create, edit, and financial visibility per employee.' },
      { title: 'Integrated Business Modules', detail: 'CRM, orders, printable PDF invoices, statements, and inventory.' },
      { title: 'Phased MVP Delivery', detail: 'Launch core operations quickly and expand modules step by step.' },
      { title: 'Security & Audit Logs', detail: 'Protected sessions, strict authorization, and change tracking.' },
    ],
    relatedToolSlugs: ['custom-system-cost-calculator', 'software-needs-assessment-tool', 'break-even-calculator'],
    faqs: [
      {
        qAr: 'هل النظام يعمل أونلاين من أي جهاز؟',
        aAr: 'نعم، الأنظمة الإدارية التي نطورها تعمل عبر المتصفح بأمان على الكمبيوتر والموبايل مع صلاحيات لكل مستخدم.',
        qEn: 'Does the system work online from any device?',
        aEn: 'Yes, our web-based ERP/CRM systems work securely across desktop and mobile browsers.',
      },
    ],
  },
  {
    slug: 'booking-systems',
    requestServiceKey: 'system',
    titleAr: 'تطوير أنظمة الحجوزات والمواعيد والرحلات في مصر',
    titleEn: 'Booking, Appointments & Travel Systems in Egypt',
    eyebrowAr: 'للعيادات · شركات السياحة · الأكاديميات · المراكز الخدمية',
    eyebrowEn: 'For Clinics, Travel Agencies, Academies & Service Centers',
    heroSummaryAr:
      'نظّم حجوزات عملائك، المواعيد المتاحة، حالات التأكيد، الدفعات، وإشعارات المتابعة في نظام واحد يمنع التضارب ويوفر وقت فريقك.',
    heroSummaryEn:
      'Organize client bookings, schedules, confirmations, payment records, and follow-ups in one conflict-free system.',
    seoTitleAr: 'تطوير أنظمة حجوزات ومواعيد وشركات سياحة في مصر',
    seoTitleEn: 'Booking & Appointment Management Systems in Egypt',
    seoDescAr:
      'برمجة أنظمة حجوزات ومواعيد متكاملة للعيادات وشركات السياحة والخدمات في مصر مع متابعة العميل وسجل الدفعات.',
    seoDescEn:
      'Custom booking, travel, and appointment management systems in Egypt with client tracking and payment logs.',
    idealForAr: [
      'شركات السياحة والرحلات التي تدير حجوزات ودفعات وبيانات مسافرين.',
      'العيادات والمراكز الطبية ومراكز التدريب التي تحتاج جدول مواعيد منظم.',
      'مقدمي الخدمات الذين يريدون تقليل الحجوزات الملغاة وتسهيل متابعة العميل.',
    ],
    idealForEn: [
      'Travel agencies managing trips, bookings, and installment payments.',
      'Clinics and training centers needing organized appointment calendars.',
      'Service providers reducing scheduling conflicts and manual follow-up.',
    ],
    deliverablesAr: [
      { title: 'إدارة الحجوزات والمواعيد', detail: 'تسجيل الحجز، الحالة، الموعد، ومنع التضارب بواجهة سهلة للموظف.' },
      { title: 'سجل العملاء والدفعات', detail: 'متابعة المدفوع والمتبقي لكل عميل أو رحلة مع إمكانية الطباعة.' },
      { title: 'واجهة سريعة للموبايل والكمبيوتر', detail: 'تعمل بكفاءة في المكتب أو أثناء الحركة مع دعم كامل للعربية.' },
      { title: 'تقارير تشغيلية واضحة', detail: 'ملخص يومي وشهري للحجوزات والإيرادات والمؤكد والملغي.' },
    ],
    deliverablesEn: [
      { title: 'Reservation & Calendar Control', detail: 'Track bookings, statuses, and schedules without double-booking.' },
      { title: 'Client & Payment History', detail: 'Monitor paid and remaining balances with printable receipts.' },
      { title: 'Arabic-First Responsive UI', detail: 'Fast interface for office desks and mobile staff.' },
      { title: 'Operational Reports', detail: 'Daily and monthly visibility into confirmed, pending, and cancelled bookings.' },
    ],
    relatedToolSlugs: ['custom-system-cost-calculator', 'interest-free-installments-calculator', 'quotation-generator'],
    faqs: [
      {
        qAr: 'هل يمكن ربط نظام الحجوزات بسجل دفعات أو أقساط؟',
        aAr: 'نعم، يمكن تضمين جدول دفعات لكل حجز مع حساب المدفوع والمتبقي وإصدار إيصال قابل للطباعة.',
        qEn: 'Can the booking system track installments and payments?',
        aEn: 'Yes, each booking can include payment schedules, remaining balances, and printable receipts.',
      },
    ],
  },
]

export function getServiceBySlug(slug: string): ServiceLandingItem | undefined {
  return SERVICE_PAGES.find((s) => s.slug === slug)
}

export function getServiceTitle(service: ServiceLandingItem, locale: Locale): string {
  return locale === 'ar' ? service.titleAr : service.titleEn
}
