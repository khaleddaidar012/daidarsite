import type { Locale } from '@/types'

export type ProductStatus = 'live' | 'in_development'

export interface ProductFactsheet {
  slug: 'daidar-hub' | 'matjari' | 'daidar-flow'
  status: ProductStatus
  statusLabelAr: string
  statusLabelEn: string
  nameAr: string
  nameEn: string
  taglineAr: string
  taglineEn: string
  seoTitleAr: string
  seoTitleEn: string
  seoDescAr: string
  seoDescEn: string
  platformAr: string
  platformEn: string
  pricingNoteAr: string
  pricingNoteEn: string
  summaryAr: string
  summaryEn: string
  readyFeaturesAr: string[]
  readyFeaturesEn: string[]
  honestScopeNoteAr: string
  honestScopeNoteEn: string
  primaryCtaAr: string
  primaryCtaEn: string
  primaryHref: (locale: Locale) => string
  secondaryCtaAr: string
  secondaryCtaEn: string
  secondaryHref: (locale: Locale) => string
  faqs: Array<{
    qAr: string
    aAr: string
    qEn: string
    aEn: string
  }>
}

export const PRODUCT_PAGES: ProductFactsheet[] = [
  {
    slug: 'daidar-hub',
    status: 'live',
    statusLabelAr: 'متاح ويعمل فعليًا',
    statusLabelEn: 'Live & Operational',
    nameAr: 'دعيدر هب — Daidar Hub',
    nameEn: 'Daidar Hub',
    taglineAr: 'البوابة الموحدة لإدارة حسابك ومتاجرك واشتراكاتك من مكان واحد',
    taglineEn: 'Unified portal to manage your account, stores, and subscriptions in one place',
    seoTitleAr: 'دعيدر هب (Daidar Hub) — بوابة الحسابات والاشتراكات الموحدة',
    seoTitleEn: 'Daidar Hub — Unified Cloud Portal for Accounts & Subscriptions',
    seoDescAr:
      'تعرّف على منظومة دعيدر هب (Daidar Hub): حساب موحد لإدارة متجرك على متجري، متابعة الاشتراكات والفواتير، والتواصل مع دعم دعيدر.',
    seoDescEn:
      'Explore Daidar Hub: one unified account to manage your Matjari stores, subscriptions, invoices, and direct technical support.',
    platformAr: 'ويب سحابي (متوافق مع الموبايل والكمبيوتر)',
    platformEn: 'Cloud Web App (Mobile & Desktop Responsive)',
    pricingNoteAr: 'التسجيل في دعيدر هب مجاني؛ وتُحتسب التكلفة فقط حسب باقة المنتج الذي تشترك فيه.',
    pricingNoteEn: 'Creating a Daidar Hub account is free; billing applies only to active product subscriptions.',
    summaryAr:
      'دعيدر هب هو المركز الموحد لعملاء دعيدر للحلول البرمجية: يجمع تسجيل الدخول، إدارة متاجر «متجري»، متابعة الاشتراكات وتجديدها، وطلبات الدعم الفني في واجهة واحدة واضحة.',
    summaryEn:
      'Daidar Hub is the unified client workspace for Daidar Solutions—bringing login, Matjari store management, subscription status, and support together in one clean dashboard.',
    readyFeaturesAr: [
      'حساب موحد (SSO) للوصول إلى خدماتك دون تكرار التسجيل',
      'إدارة اشتراكات منصة متجري ومتابعة حالة الباقة وتاريخ التجديد',
      'إدارة صلاحيات الموظفين في المتجر من نفس بوابة الدخول',
      'الوصول السريع إلى دعم دعيدر الفني وإعدادات الحساب',
    ],
    readyFeaturesEn: [
      'Unified account access across Daidar services without duplicate signups',
      'Manage Matjari store subscriptions, active plan status, and renewals',
      'Staff access and store permissions handled from one login entry',
      'Direct access to Daidar technical support and account settings',
    ],
    honestScopeNoteAr:
      'دعيدر هب متاح ويعمل فعليًا لإدارة حسابات ومتاجر «متجري» واشتراكاتها. المنتجات الإضافية ضمن المنظومة (مثل دعيدر فلو) تُضاف تدريجيًا عند اكتمال جاهزيتها.',
    honestScopeNoteEn:
      'Daidar Hub is live today for client accounts, Matjari storefronts, and subscriptions. Additional ecosystem modules such as Daidar Flow will roll out as they reach production readiness.',
    primaryCtaAr: 'الدخول إلى دعيدر هب',
    primaryCtaEn: 'Open Daidar Hub',
    primaryHref: (locale) => `/${locale}/hub`,
    secondaryCtaAr: 'استكشف منصة متجري',
    secondaryCtaEn: 'Explore Matjari',
    secondaryHref: (locale) => `/${locale}/products/matjari`,
    faqs: [
      {
        qAr: 'هل التسجيل في دعيدر هب مجاني؟',
        aAr: 'نعم، إنشاء الحساب مجاني بالكامل، وتدفع فقط عند اختيار باقة مدفوعة لأحد المنتجات مثل منصة متجري.',
        qEn: 'Is registering on Daidar Hub free?',
        aEn: 'Yes, creating an account is free. Paid billing applies only when you subscribe to a paid plan such as Matjari.',
      },
      {
        qAr: 'هل زيارة هذه الصفحة تبدأ اشتراكًا أو تجربة تلقائيًا؟',
        aAr: 'لا، تصفح صفحة المنتج للتعريف فقط؛ ولا يبدأ أي حساب أو اشتراك إلا بعد تسجيلك واختيارك الصريح داخل دعيدر هب.',
        qEn: 'Does viewing this page start a trial automatically?',
        aEn: 'No. This page is informational only; no account or trial starts until you explicitly register inside Daidar Hub.',
      },
    ],
  },
  {
    slug: 'matjari',
    status: 'live',
    statusLabelAr: 'متاح ويعمل فعليًا',
    statusLabelEn: 'Live & Operational',
    nameAr: 'منصة متجري — Matjari',
    nameEn: 'Matjari Cloud Stores',
    taglineAr: 'أنشئ متجرك الإلكتروني بخطوات بسيطة وابدأ استقبال الطلبات في مصر',
    taglineEn: 'Launch your online store in minutes and receive orders across Egypt',
    seoTitleAr: 'منصة متجري (Matjari) — إنشاء متجر إلكتروني جاهز في مصر من 200 ج/شهر',
    seoTitleEn: 'Matjari — Ready Online Store Platform in Egypt from 200 EGP/mo',
    seoDescAr:
      'أطلق متجرك الإلكتروني عبر منصة متجري من دعيدر: 5 تصميمات احترافية، إدارة المنتجات والطلبات، رابط وQR، تثبيت PWA، وباقات تبدأ من 200 جنيه شهريًا.',
    seoDescEn:
      'Launch your store with Matjari by Daidar: 5 curated themes, product & order management, QR link sharing, PWA installability, and plans starting at 200 EGP/month.',
    platformAr: 'ويب سحابي + قابل للتثبيت كـ PWA على الموبايل والكمبيوتر',
    platformEn: 'Cloud Web + Installable PWA (Mobile & Desktop)',
    pricingNoteAr: 'تبدأ الباقة الأساسية في متجري من 200 جنيه مصري شهريًا (وفق التسعير المعتمد الحالي داخل دعيدر هب).',
    pricingNoteEn: 'Matjari plans currently start at 200 EGP/month per the live pricing inside Daidar Hub.',
    summaryAr:
      'متجري هو حل التجارة الإلكترونية الجاهز داخل دعيدر هب، مصمم لأصحاب المحلات والبراندات المحلية لعرض منتجاتهم بشكل احترافي واستقبال الطلبات وتنظيمها بدل تشتت الرسائل.',
    summaryEn:
      'Matjari is Daidar Hub’s ready-to-launch cloud storefront built for local shops and brands to showcase products cleanly and organize customer orders.',
    readyFeaturesAr: [
      '5 تصميمات (ثيمات) احترافية جاهزة قابلة للتبديل في أي وقت',
      'إدارة المنتجات، التصنيفات، الأسعار، والطلبات من لوحة تحكم سهلة من الهاتف والكمبيوتر',
      'تخصيص شعار وألوان وهوية المتجر وربط واتساب المباشر لاستقبال الطلبات والاستفسارات',
      'رابط متجر خاص ورمز QR قابل للطباعة + دعم ربط الدومين الخاص',
      'تثبيت المتجر كتطبيق ويب تقدمي (PWA) على الهاتف والكمبيوتر',
    ],
    readyFeaturesEn: [
      '5 curated storefront themes you can switch anytime',
      'Manage products, categories, pricing, and orders from mobile or desktop',
      'Custom logo, colors, branding, and direct WhatsApp order/inquiry flow',
      'Dedicated store URL, printable QR code, and custom domain support',
      'Installable Progressive Web App (PWA) experience on mobile and desktop',
    ],
    honestScopeNoteAr:
      'متجري متاح للتشغيل الفوري كتطبيق ويب سحابي (PWA) وليس تطبيقًا منشورًا على Google Play. وإذا احتاج نشاطك تصميمًا فريدًا أو تكاملات خاصة خارج نطاق الباقات الجاهزة، نوفر خدمة تطوير متجر مخصص بالكامل.',
    honestScopeNoteEn:
      'Matjari runs live as a cloud web storefront & installable PWA (not a Google Play Store app). For bespoke designs or custom integrations beyond ready plans, we offer custom e-commerce development.',
    primaryCtaAr: 'استكشف متجري وابدأ الآن',
    primaryCtaEn: 'Explore Matjari',
    primaryHref: (locale) => `/${locale}/hub/stores`,
    secondaryCtaAr: 'مقارنة الجاهز والمخصص',
    secondaryCtaEn: 'Compare Ready vs Custom',
    secondaryHref: (locale) => `/${locale}/tools/ready-vs-custom-cost-comparison-tool`,
    faqs: [
      {
        qAr: 'ما الفرق بين متجري الجاهز والمتجر المخصص؟',
        aAr: 'متجري جاهز للإطلاق السريع باشتراك شهري يبدأ من 200 ج/شهر و5 تصميمات جاهزة، بينما المتجر المخصص يُبنى بالكامل حسب تصميم وتكاملات شركتك الخاصة.',
        qEn: 'What is the difference between Matjari and a custom store?',
        aEn: 'Matjari launches quickly on a monthly plan starting at 200 EGP/month with 5 ready themes, while a custom store is built from scratch around bespoke UX and integrations.',
      },
      {
        qAr: 'هل أمتلك بيانات منتجاتي وعملائي في متجري؟',
        aAr: 'نعم، بيانات منتجاتك وعملائك وطلباتك مملوكة لك بالكامل بخصوصية تامة.',
        qEn: 'Do I own my product and customer data on Matjari?',
        aEn: 'Yes. Your catalog, customer records, and orders belong strictly to your business.',
      },
    ],
  },
  {
    slug: 'daidar-flow',
    status: 'in_development',
    statusLabelAr: 'قيد التطوير — متاح كتنفيذ مخصص عند الطلب',
    statusLabelEn: 'In Development — Available via Custom Deployment',
    nameAr: 'دعيدر فلو — Daidar Flow',
    nameEn: 'Daidar Flow',
    taglineAr: 'نظام إدارة المبيعات والمخزون والتشغيل اليومي للأنشطة التجارية',
    taglineEn: 'Sales, inventory, and daily operations management for growing businesses',
    seoTitleAr: 'دعيدر فلو (Daidar Flow) — نظام إدارة المبيعات والمخزون من دعيدر',
    seoTitleEn: 'Daidar Flow — Sales & Inventory Operations System by Daidar',
    seoDescAr:
      'تعرّف على دعيدر فلو (Daidar Flow) لإدارة المبيعات والمخزون والفواتير، مع توضيح الحالة الفعلية الحالية وخيارات التنفيذ المخصص للشركات في مصر.',
    seoDescEn:
      'Learn about Daidar Flow for sales, inventory, and operations management, including its current release status and custom deployment options in Egypt.',
    platformAr: 'ويب / سطح مكتب Windows (حسب نطاق التشغيل)',
    platformEn: 'Web / Windows Desktop (per deployment scope)',
    pricingNoteAr: 'لا يوجد اشتراك ذاتي مفتوح حاليًا؛ يُحدّد السعر بشفافية بعد دراسة نطاق التشغيل الفعلي لنشاطك.',
    pricingNoteEn: 'Not yet open for self-serve subscription; pricing is quoted transparently based on your operational scope.',
    summaryAr:
      'دعيدر فلو هو اتجاه دعيدر لأنظمة إدارة المبيعات والمخزون والفواتير وصلاحيات الموظفين. حاليًا يجري استكمال تطويره كمنتج قياسي، مع إتاحة تنفيذ أنظمة مبيعات ومخزون مخصصة بالكامل للشركات التي تحتاج التشغيل الآن.',
    summaryEn:
      'Daidar Flow is Daidar’s product line for sales, inventory, invoicing, and team permissions. While the standardized release is in development, we deliver tailored ERP/inventory deployments today for businesses needing immediate rollout.',
    readyFeaturesAr: [
      'هندسة مخصصة لإدارة المبيعات والفواتير والمخزون وحركات الصرف والإضافة',
      'صلاحيات دقيقة للموظفين والفروع وتقارير تشغيلية واضحة',
      'إمكانية الربط مع متجرك الإلكتروني أو نظامك المحاسبي حسب المتطلبات',
      'تطوير وتجربة ميدانية على معمارية دعيدر السحابية أو تطبيقات Windows',
    ],
    readyFeaturesEn: [
      'Tailored workflows for sales, invoicing, stock movements, and suppliers',
      'Granular staff and branch permissions with clear operational reporting',
      'Optional integration with your online store or internal workflows',
      'Cloud web or Windows desktop delivery depending on operational needs',
    ],
    honestScopeNoteAr:
      'نلتزم بالشفافية الكاملة: دعيدر فلو ليس متاحًا بعد كاشتراك فوري ذاتي داخل دعيدر هب. إذا كنت تحتاج نظام مبيعات ومخزون الآن، ننفّذه لك كنظام مخصص بنطاق واضح عبر طلب استشارة.',
    honestScopeNoteEn:
      'Full transparency: Daidar Flow is not yet an instant self-serve subscription inside Daidar Hub. If you need a sales/inventory system now, we deliver it as a clearly scoped custom build.',
    primaryCtaAr: 'اطلب تنفيذًا مخصصًا أو وصولًا مبكرًا',
    primaryCtaEn: 'Request Custom Build / Early Access',
    primaryHref: (locale) => `/${locale}/request?service=erp`,
    secondaryCtaAr: 'استعرض خدمة أنظمة ERP و CRM',
    secondaryCtaEn: 'View ERP & CRM Service',
    secondaryHref: (locale) => `/${locale}/services/erp-crm-systems`,
    faqs: [
      {
        qAr: 'هل يمكنني الاشتراك في دعيدر فلو تلقائيًا اليوم؟',
        aAr: 'ليس بعد؛ النسخة القياسية قيد التطوير، ويمكنك حاليًا طلب نظام مبيعات ومخزون مخصص أو تسجيل اهتمامك للوصول المبكر عبر صفحة اطلب خدمة.',
        qEn: 'Can I self-subscribe to Daidar Flow today?',
        aEn: 'Not yet—the standardized edition is in development. Today you can request a custom sales/inventory system or register for early access.',
      },
      {
        qAr: 'هل يعمل النظام بدون إنترنت (Offline)؟',
        aAr: 'تطبيقات Windows المخصصة تدعم التشغيل المحلي عند طلب ذلك ضمن نطاق المشروع، بينما الأنظمة السحابية تعمل عبر الإنترنت وتُحدَّد المتطلبات بوضوح قبل التعاقد.',
        qEn: 'Does it support offline operation?',
        aEn: 'Offline/local operation is supported when commissioned as a Windows desktop build; cloud deployments require internet access. Exact architecture is agreed upfront.',
      },
    ],
  },
]

export function getProductBySlug(slug: string): ProductFactsheet | undefined {
  return PRODUCT_PAGES.find((p) => p.slug === slug)
}
