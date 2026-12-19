import type { Locale } from '@/types'

export type IndustryDeliveryPath = 'ready_and_custom' | 'custom_only'

export interface IndustrySolution {
  slug:
    | 'furniture-damietta'
    | 'fashion-retail'
    | 'electronics-retail'
    | 'logistics-shipping'
    | 'clinics-centers'
    | 'engineering-contracting'
    | 'wholesale-distribution'
    | 'perfumes-cosmetics'
    | 'shoes-bags'
    | 'home-appliances'
    | 'electrical-supplies'
    | 'home-business'
    | 'groceries-food'
    | 'accessories-gifts'
  clusterId: string
  batch: 'batch_1' | 'batch_2'
  deliveryPath: IndustryDeliveryPath
  deliveryBadgeAr: string
  deliveryBadgeEn: string
  nameAr: string
  nameEn: string
  seoTitleAr: string
  seoTitleEn: string
  seoDescAr: string
  seoDescEn: string
  heroLeadAr: string
  heroLeadEn: string
  painPointsAr: Array<{ title: string; detail: string }>
  painPointsEn: Array<{ title: string; detail: string }>
  readyVsCustomAr: {
    readyOption: string
    customOption: string
  }
  readyVsCustomEn: {
    readyOption: string
    customOption: string
  }
  workflowStepsAr: string[]
  workflowStepsEn: string[]
  capabilitiesAr: string[]
  capabilitiesEn: string[]
  relatedServiceSlug: 'websites' | 'ecommerce-stores' | 'erp-crm-systems' | 'booking-systems'
  relatedPortfolioSlugs: string[]
  relatedToolSlugs: string[]
  primaryCtaAr: string
  primaryCtaEn: string
  primaryHref: (locale: Locale) => string
  secondaryCtaAr: string
  secondaryCtaEn: string
  secondaryHref: (locale: Locale) => string
  faqs: Array<{ qAr: string; aAr: string; qEn: string; aEn: string }>
}

export const INDUSTRY_SOLUTIONS: IndustrySolution[] = [
  {
    slug: 'furniture-damietta',
    clusterId: 'CL-IND-FURNITURE',
    batch: 'batch_1',
    deliveryPath: 'ready_and_custom',
    deliveryBadgeAr: 'متجري الجاهز للكتالوج + تطوير مخصص لأوامر التصنيع',
    deliveryBadgeEn: 'Matjari Catalog + Custom Build for Made-to-Order',
    nameAr: 'حلول معارض ومصانع الأثاث والموبليا',
    nameEn: 'Furniture Showrooms & Workshops Solutions',
    seoTitleAr: 'متجر وموقع لمعارض الأثاث والموبليا في مصر',
    seoTitleEn: 'Furniture Showroom Websites & Catalogs in Egypt',
    seoDescAr:
      'حلول برمجية لمعارض ومصانع الأثاث والموبليا في دمياط ومصر: كتالوج غرف ومقاسات واضح، استقبال طلبات التفصيل عبر واتساب، أو موقع ونظام متابعة عملاء مخصص.',
    seoDescEn:
      'Digital solutions for Egyptian & Damietta furniture showrooms: organized room catalogs, WhatsApp quote intake, and custom order tracking systems.',
    heroLeadAr:
      'معارض الأثاث في دمياط والمحافظات تفقد عملاء جادين كل يوم بسبب تشتت صور الغرف على فيسبوك وعدم وضوح المقاسات والأخشاب وطلبات التفصيل. نرتّب عرض معرضك أونلاين بطريقة ترفع الثقة وتنظّم الاستفسارات.',
    heroLeadEn:
      'Furniture showrooms lose serious buyers when room photos are buried in social feeds without clear dimensions, wood specs, or custom order workflows. We turn your showroom into a structured digital catalog.',
    painPointsAr: [
      {
        title: 'تشتت صور الغرف والأسعار بين الرسائل',
        detail: 'تكرار إرسال صور غرف النوم والصالونات والسفرة يدويًا لكل عميل على ماسنجر وواتساب يستهلك وقت البائع دون توثيق واضح للطلب.',
      },
      {
        title: 'صعوبة توضيح المقاسات والتنفيذ حسب الطلب',
        detail: 'كثير من طلبات الموبليا تتضمن تغيير ألوان القماش أو الدهان أو مقاس الدولاب، وهو ما يحتاج بنية مواصفات واضحة قبل الاتفاق.',
      },
      {
        title: 'متابعة العربون ومواعيد التسليم للورش',
        detail: 'الربط بين طلب العميل في المعرض وتنفيذه في الورشة ومواعيد التنجيد والدهان والتوصيل يضيع بسهولة داخل الدفاتر الورقية.',
      },
    ],
    painPointsEn: [
      {
        title: 'Scattered room photos across chats',
        detail: 'Resending bedroom, dining, and living set photos manually on Messenger and WhatsApp wastes sales time and drops serious leads.',
      },
      {
        title: 'Custom dimensions & upholstery specs',
        detail: 'Made-to-order furniture requires clear wood, paint, and fabric options upfront before confirming deposits.',
      },
      {
        title: 'Workshop & delivery follow-up gaps',
        detail: 'Tracking deposits, carpentry milestones, upholstery, and inter-governorate delivery on paper leads to delays.',
      },
    ],
    readyVsCustomAr: {
      readyOption:
        'منصة متجري (من 200 ج.م/شهر وتجربة 14 يومًا) مناسبة فورًا لمعرض أثاث يريد كتالوجًا منظمًا بالأقسام (نوم، سفرة، صالون، أنتريه) ورابطًا وQR داخل المعرض مع استقبال الطلبات والاستفسارات على واتساب.',
      customOption:
        'التطوير المخصص يُنصح به للمصانع والمعارض الكبرى التي تحتاج موقعًا متعدد اللغات للتصدير، أو نظامًا مخصصًا لمتابعة أوامر التصنيع والعربون ومواعيد التسليم بين المعرض والورشة.',
    },
    readyVsCustomEn: {
      readyOption:
        'Matjari (from 200 EGP/mo with a 14-day trial) works immediately for showrooms needing an organized room catalog, printable showroom QR code, and direct WhatsApp inquiries.',
      customOption:
        'A custom website or operations system fits larger factories and export showrooms needing multilingual catalogs, deposit tracking, and workshop milestone management.',
    },
    workflowStepsAr: [
      'العميل يتصفح أقسام الغرف (مودرن/كلاسيك) من الهاتف بمواصفات الخشب والمقاسات الواضحة',
      'يرسل طلب معاينة أو حجز غرفة مباشرة عبر المتجر أو واتساب باسم الموديل الصحيح',
      'فريق المعرض يراجع الطلب ويثبّت الاتفاق أو يتابع مراحل التجهيز والتسليم بنظام منظم',
    ],
    workflowStepsEn: [
      'Buyers browse categorized room sets with clear wood specs and dimensions on mobile',
      'Customers submit a quote or order linked directly to the exact model code',
      'Showroom staff confirm specifications, deposits, and delivery schedules smoothly',
    ],
    capabilitiesAr: [
      'تصنيف واضح حسب الغرفة والطراز (نوم، أطفال، سفرة، صالون، ركنة)',
      'بطاقات موديلات منظمة للمقاسات والمواد بدل التصفح العشوائي في المنشورات',
      'رمز QR قابل للطباعة على بطاقات القطع داخل المعرض لفتح تفاصيل الموديل',
      'قابلية التوسع لموقع تصدير عربي/إنجليزي أو نظام متابعة تصنيع ومستحقات مخصص',
    ],
    capabilitiesEn: [
      'Clean categorization by room type and style (bedroom, dining, living, modern/classic)',
      'Structured model pages with wood & dimension details instead of messy social albums',
      'Printable QR codes placed on showroom tags for instant mobile viewing',
      'Upgrade path to bilingual export websites or custom deposit/workshop tracking',
    ],
    relatedServiceSlug: 'ecommerce-stores',
    relatedPortfolioSlugs: ['el-kayan-crm'],
    relatedToolSlugs: ['product-catalog-builder', 'qr-code-generator', 'online-store-cost-calculator'],
    primaryCtaAr: 'ابدأ كتالوج معرضك على متجري',
    primaryCtaEn: 'Launch Showroom Catalog on Matjari',
    primaryHref: (locale) => `/${locale}/hub/stores`,
    secondaryCtaAr: 'اطلب موقعًا أو نظامًا مخصصًا لمعرضك',
    secondaryCtaEn: 'Request Custom Furniture Build',
    secondaryHref: (locale) => `/${locale}/request?service=ecommerce`,
    faqs: [
      {
        qAr: 'هل يصلح متجري لعرض غرف الأثاث إذا كانت الأسعار تتغير حسب الخشب والمقاس؟',
        aAr: 'نعم، يمكنك عرض الغرف بأسعار استرشادية أو ثابتة داخل كتالوج متجري، واستقبال طلبات التخصيص والمقاسات الخاصة مباشرة عبر واتساب المرتبط بكل موديل.',
        qEn: 'Does Matjari work if furniture pricing varies by wood and size?',
        aEn: 'Yes. You can list base prices inside Matjari and receive custom sizing or upholstery requests directly via the linked WhatsApp flow.',
      },
      {
        qAr: 'هل توفرون نظامًا خاصًا لمتابعة العربون والورش ومواعيد التسليم؟',
        aAr: 'نعم، ننفّذ ذلك كنظام إدارة مخصص حسب دورة عمل معرضك وورشك، وليس ضمن باقات متجري الجاهزة.',
        qEn: 'Do you build custom deposit and workshop delivery trackers?',
        aEn: 'Yes, we build those as a tailored management system matching your showroom-to-workshop workflow rather than forcing a generic template.',
      },
    ],
  },
  {
    slug: 'fashion-retail',
    clusterId: 'CL-IND-FASHION',
    batch: 'batch_1',
    deliveryPath: 'ready_and_custom',
    deliveryBadgeAr: 'متجري الجاهز للإطلاق الفوري + مخصص للبراندات الكبرى',
    deliveryBadgeEn: 'Instant Launch on Matjari + Custom for Scaling Brands',
    nameAr: 'حلول براندات ومحلات الملابس والعطور والإكسسوارات',
    nameEn: 'Fashion, Apparel & Perfume Brand Solutions',
    seoTitleAr: 'متجر إلكتروني لبراندات الملابس والعطور في مصر',
    seoTitleEn: 'Online Store for Fashion & Perfume Brands in Egypt',
    seoDescAr:
      'أطلق متجر ملابسك أو براند العطور والإكسسوارات في مصر بدون عمولة على المبيعات: 5 ثيمات جذابة، روابط إعلانات سريعة، طلبات منظمة، وتطبيق PWA لعملائك.',
    seoDescEn:
      'Launch your apparel, perfume, or accessories brand store in Egypt with zero sales commission: 5 curated themes, fast ad-ready links, and clean order management.',
    heroLeadAr:
      'في بيع الملابس والعطور والإكسسوارات عبر إعلانات إنستجرام وتيك توك، كل ثانية تأخير في الرد على «بكام؟» و«متاح مقاس إيه؟» تعني ضياع عميل دفعت ثمن وصوله. متجر مرتب وسريع يحوّل زائر الإعلان إلى طلب مؤكد.',
    heroLeadEn:
      'For fashion and perfume brands running Instagram and TikTok ads, every delay answering price and size messages costs paid conversions. A fast storefront converts ad clicks into confirmed orders.',
    painPointsAr: [
      {
        title: 'انخفاض التحويل من إعلانات فيسبوك وإنستجرام',
        detail: 'إرسال الزبون للرسائل الخاصة في كل إعلان يرهق فريق الموديريشن ويفقد نسبة كبيرة من المشترين الجاهزين للطلب فورًا.',
      },
      {
        title: 'أخطاء عناوين الشحن والملاحظات في الطلبات',
        detail: 'نقل العنوان والرقم والمقاس يدويًا من الشات يسبب أخطاء مرتجعات وتأخيرًا في تسليم الشحنات.',
      },
      {
        title: 'حاجة البراند لمظهر بصري يليق بالمنتجات',
        detail: 'العميل يحكم على جودة الملابس أو العطور من نظافة واجهة المتجر وتناسق الألوان وسرعة التصفح على الموبايل.',
      },
    ],
    painPointsEn: [
      {
        title: 'Lost paid-ad buyers in DM queues',
        detail: 'Routing ad traffic solely into inbox DMs overwhelms moderators and drops ready-to-buy shoppers.',
      },
      {
        title: 'Shipping address & note mistakes',
        detail: 'Manually copying addresses, phone numbers, and size notes from chats causes costly delivery returns.',
      },
      {
        title: 'Mobile-first brand perception',
        detail: 'Shoppers judge apparel and fragrance quality by storefront speed, typography, and mobile polish.',
      },
    ],
    readyVsCustomAr: {
      readyOption:
        'منصة متجري هي الأسرع لبراندات الملابس والعطور الناشئة والمتوسطة: 5 ثيمات احترافية، تخصيص كامل للوجو والألوان، حفظ ملاحظات الطلب والعنوان، بدون عمولة على مبيعاتك (تبدأ من 200 ج.م/شهر وتجربة 14 يومًا).',
      customOption:
        'التطوير المخصص يناسب البراندات التي تحتاج بوابة دفع متقدمة مخصصة، ربطًا آليًا مباشرًا مع شركات شحن متعددة، أو متغيرات مخزون معقدة بمصفوفة مقاسات وألوان مخصصة.',
    },
    readyVsCustomEn: {
      readyOption:
        'Matjari is the fastest launch path for growing fashion and perfume brands: 5 polished themes, full branding, structured address & order notes, and 0% commission from 200 EGP/mo.',
      customOption:
        'Custom e-commerce development fits established labels needing direct multi-courier APIs, bespoke checkout UX, or custom ERP/size-matrix automation.',
    },
    workflowStepsAr: [
      'العميل يضغط على رابط المتجر في إعلان إنستجرام أو تيك توك ويفتح الكولكشن مباشرة على هاتفه',
      'يختار القطع ويضيف ملاحظة المقاس أو اللون وعنوان الشحن في خطوة واحدة',
      'يصل الطلب منظمًا في لوحة التاجر مع السعر والكمية والملحوظات جاهزًا للتأكيد والتجهيز',
    ],
    workflowStepsEn: [
      'Shoppers click your bio or ad link and land directly on mobile-optimized collections',
      'Customers add items with clear delivery address and size/variant notes in one flow',
      'Orders arrive structured in your dashboard ready for confirmation and fulfillment',
    ],
    capabilitiesAr: [
      '5 تصميمات احترافية تبرز صور الكولكشن وتناسب الموبايل أولًا',
      'روابط قصيرة نظيفة لكل متجر أو ربط دومين البراند الخاص (.com)',
      'تثبيت المتجر كتطبيق PWA على هاتف العميل لتسهيل إعادة الشراء',
      'تسجيل دقيق لملاحظات الطلب والعنوان ورقم الهاتف لتقليل المرتجعات',
    ],
    capabilitiesEn: [
      '5 curated mobile-first themes designed to elevate visual collections',
      'Clean branded short links or custom .com domain connection',
      'Installable PWA experience encouraging repeat purchases',
      'Structured customer notes, addresses, and phone numbers to reduce returns',
    ],
    relatedServiceSlug: 'ecommerce-stores',
    relatedPortfolioSlugs: [],
    relatedToolSlugs: ['selling-price-calculator', 'discount-calculator', 'whatsapp-link-generator'],
    primaryCtaAr: 'ابدأ متجر براندك على متجري (14 يومًا مجانًا)',
    primaryCtaEn: 'Launch Your Brand Store (14 Days Free)',
    primaryHref: (locale) => `/${locale}/hub/stores`,
    secondaryCtaAr: 'اطلب متجرًا مخصصًا لبراندك',
    secondaryCtaEn: 'Request Bespoke Brand Store',
    secondaryHref: (locale) => `/${locale}/request?service=ecommerce`,
    faqs: [
      {
        qAr: 'هل تأخذ منصة متجري نسبة أو عمولة على كل أوردر ملابس أو عطور؟',
        aAr: 'لا، اشتراك متجري شهري ثابت يبدأ من 200 ج.م/شهر بدون أي عمولة على مبيعاتك.',
        qEn: 'Does Matjari charge a percentage commission per fashion order?',
        aEn: 'No. Matjari uses flat monthly pricing starting at 200 EGP/month with 0% commission on your sales.',
      },
      {
        qAr: 'هل يمكنني ربط إعلانات فيسبوك وميتا بمتجري؟',
        aAr: 'نعم، يدعم متجري ربط الروابط الإعلانية ومتابعة الزيارات اليومية لمساعدتك على قياس أداء حملاتك.',
        qEn: 'Can I link social media ad campaigns to my Matjari store?',
        aEn: 'Yes. Matjari supports clean campaign links and daily visit tracking in the merchant dashboard.',
      },
    ],
  },
  {
    slug: 'electronics-retail',
    clusterId: 'CL-IND-ELECTRONICS',
    batch: 'batch_1',
    deliveryPath: 'ready_and_custom',
    deliveryBadgeAr: 'متجري الجاهز للعرض والطلبات + نظام مخصص للضمان والسيريال',
    deliveryBadgeEn: 'Matjari Storefront + Custom Build for Serial/Warranty',
    nameAr: 'حلول محلات الموبايلات والإلكترونيات والأجهزة',
    nameEn: 'Mobile, Electronics & Gadget Store Solutions',
    seoTitleAr: 'متجر ونظام لمحلات الموبايلات والإلكترونيات في مصر',
    seoTitleEn: 'Electronics & Mobile Store Solutions in Egypt',
    seoDescAr:
      'اعرض الموبايلات والإكسسوارات واللابتوب بمواصفات وأسعار محدّثة بسرعة عبر متجري، أو اطلب نظامًا مخصصًا لمتابعة السيريال والضمان والفواتير في مصر.',
    seoDescEn:
      'Showcase phones, laptops, and accessories with fast price updates on Matjari, or commission a custom serial/warranty management system in Egypt.',
    heroLeadAr:
      'سوق الموبايلات والإلكترونيات في مصر يتغير سعره وتوفر موديلاته باستمرار، والعميل يبحث عن مقارنة واضحة بين المواصفات والسعر والضمان. نجهّز لك واجهة عرض سريعة التحديث أو نظام تشغيل مخصص لمتجرك.',
    heroLeadEn:
      'Egypt’s mobile and electronics market moves rapidly in pricing and stock availability. Buyers expect crisp specs and current prices before ordering—we deliver fast-updating storefronts and tailored operational systems.',
    painPointsAr: [
      {
        title: 'تحديث الأسعار وتوفر الموديلات بشكل يومي',
        detail: 'كتابة قوائم الأسعار في بوستات ثابتة أو ملفات PDF يجعلها قديمة خلال أيام ويسبب إحراجًا مع العملاء.',
      },
      {
        title: 'أسئلة متكررة عن المواصفات والضمان والإكسسوارات المتوافقة',
        detail: 'تقسيم الأجهزة والإكسسوارات بشكل غير منظم يطيل وقت البيع لكل عميل ويزيد الأسئلة المتكررة.',
      },
      {
        title: 'الحاجة لمتابعة السيريال (IMEI) والضمان في المحلات الكبرى',
        detail: 'المحلات ومراكز الصيانة التي تبيع أجهزة بضمان محلي أو دولي تحتاج توثيقًا دقيقًا للفواتير وأرقام السيريال.',
      },
    ],
    painPointsEn: [
      {
        title: 'Frequent price & stock updates',
        detail: 'Static social posts or PDF price lists go stale within days and create customer friction.',
      },
      {
        title: 'Repeated spec & compatibility questions',
        detail: 'Unorganized device and accessory listings force sales staff to answer the same spec queries repeatedly.',
      },
      {
        title: 'Serial/IMEI & warranty tracking needs',
        detail: 'Larger shops and service centers need structured invoice history and warranty tracking per unit.',
      },
    ],
    readyVsCustomAr: {
      readyOption:
        'منصة متجري (من 200 ج.م/شهر وتجربة 14 يومًا) تتيح لك تعديل أسعار وتوفر الموبايلات والإكسسوارات في ثوانٍ من الهاتف، مع عرض منظم بالأقسام (موبايلات، سماعات، شواحن، لابتوب).',
      customOption:
        'التطوير المخصص مخصص لمحلات الأجهزة الكبرى ومراكز الصيانة التي تحتاج تتبع أرقام السيريال/IMEI، شهادات الضمان، أو متابعة تذاكر الصيانة (لأنها ليست ضمن باقة متجري الجاهزة).',
    },
    readyVsCustomEn: {
      readyOption:
        'Matjari (from 200 EGP/mo with a 14-day trial) lets you update device and accessory prices in seconds from your phone with clean category browsing.',
      customOption:
        'Custom software is built for multi-branch electronics retailers and repair centers needing IMEI/serial tracking, warranty certificates, or repair ticketing.',
    },
    workflowStepsAr: [
      'تحدّث أسعار وتوفر الموديلات في لوحة التحكم وتنعكس فورًا في المتجر للعملاء',
      'العميل يقارن الموديلات والإكسسوارات ويطلب مباشرة أو يستفسر بوضوح عن القطعة المحددة',
      'فريقك يصدر فاتورة واضحة ويؤكد التسليم أو الشحن بدون أخطاء في الموديل',
    ],
    workflowStepsEn: [
      'Update prices and availability once in the dashboard—reflected immediately online',
      'Shoppers browse structured devices and accessories and order exact models',
      'Your team confirms stock, issues clear invoices, and dispatches accurately',
    ],
    capabilitiesAr: [
      'تحديث لحظي للأسعار وحالة التوفر من الموبايل أو الكمبيوتر',
      'تصنيف دقيق بين الأجهزة الجديدة والمستعملة والإكسسوارات',
      'مولد فواتير وعروض أسعار مجاني من دعيدر لمبيعات الشركات والمحلات',
      'خيار تطوير نظام مخصص لمتابعة السيريال والضمان والصيانة عند التوسع',
    ],
    capabilitiesEn: [
      'Instant price and stock status updates from mobile or desktop',
      'Clean separation of new devices, accessories, and bundles',
      'Companion free invoice & quotation tools for retail and B2B quotes',
      'Custom system option for IMEI, warranty, and service center workflows',
    ],
    relatedServiceSlug: 'ecommerce-stores',
    relatedPortfolioSlugs: [],
    relatedToolSlugs: ['profit-margin-calculator', 'printable-invoice-generator', 'online-store-cost-calculator'],
    primaryCtaAr: 'أنشئ متجر إلكترونياتك على متجري',
    primaryCtaEn: 'Launch Your Electronics Store',
    primaryHref: (locale) => `/${locale}/hub/stores`,
    secondaryCtaAr: 'اطلب نظامًا مخصصًا للضمان والصيانة',
    secondaryCtaEn: 'Request Custom Warranty/POS System',
    secondaryHref: (locale) => `/${locale}/request?service=system`,
    faqs: [
      {
        qAr: 'هل يدعم متجري الجاهز تتبع أرقام السيريال (IMEI) وتذاكر الصيانة؟',
        aAr: 'بصراحة تامة: لا. متجري مخصص لعرض المنتجات وإدارة الطلبات الإلكترونية. أما تتبع IMEI والصيانة فننفذه لك كنظام مخصص وفق طبيعة عمل مركزك.',
        qEn: 'Does ready-made Matjari include IMEI tracking and repair tickets?',
        aEn: 'Honestly, no. Matjari focuses on storefront catalog and online orders. IMEI tracking and repair management are delivered as a custom system.',
      },
      {
        qAr: 'كم منتجًا يمكنني إضافته في متجر الإكسسوارات والموبايلات؟',
        aAr: 'باقات متجري المعتمدة تدعم حتى 100 منتج نشط في الباقة الأساسية، و300 في الفضية، و500 في الذهبية.',
        qEn: 'How many active SKUs can I list on Matjari?',
        aEn: 'Official Matjari tiers support up to 100 active products on Basic, 300 on Silver, and 500 on Gold.',
      },
    ],
  },
  {
    slug: 'logistics-shipping',
    clusterId: 'CL-IND-LOGISTICS',
    batch: 'batch_1',
    deliveryPath: 'custom_only',
    deliveryBadgeAr: 'تطوير مخصص (مواقع وبوابات عملاء للشحن واللوجستيات)',
    deliveryBadgeEn: 'Custom Build (Freight Websites & Customer Portals)',
    nameAr: 'حلول شركات الشحن واللوجستيات والتخليص الجمركي',
    nameEn: 'Logistics, Freight & Customs Clearance Solutions',
    seoTitleAr: 'تصميم مواقع وبوابات شركات الشحن واللوجستيات في مصر',
    seoTitleEn: 'Logistics & Freight Websites & Portals in Egypt',
    seoDescAr:
      'تطوير مواقع وبوابات عملاء لشركات الشحن البحري والجوي والبري والتخليص الجمركي في مصر (عربي/إنجليزي) مع نماذج طلب عرض سعر وإدارة مستندات الشحن.',
    seoDescEn:
      'Bilingual websites and customer portals for sea, air, and land freight forwarders in Egypt—built with structured quote intake and shipment document workflows.',
    heroLeadAr:
      'عملاء الاستيراد والتصدير والمصانع يقيّمون شركة الشحن من احترافية موقعها وسهولة طلب عرض السعر ومتابعة مستندات الشحنات. بنينا فعليًا منصة NileLink Logistics ونطوّر حلولًا مخصصة بنفس الجودة.',
    heroLeadEn:
      'Importers, exporters, and manufacturers judge freight forwarders by their digital credibility, quote clarity, and document handling. Backed by our live NileLink Logistics build, we engineer custom logistics platforms.',
    painPointsAr: [
      {
        title: 'نماذج طلبات أسعار ناقصة البيانات (ميناء/وزن/نوع الشحنة)',
        detail: 'استقبال طلبات غير منظمة عبر الهاتف يضطر فريق التسعير لإعادة السؤال عن ميناء الشحن والوجهة ونوع الحاوية والوزن.',
      },
      {
        title: 'حاجة العملاء الدوليين لموقع عربي وإنجليزي متقن',
        detail: 'التعامل مع وكلاء وموردين خارج مصر يتطلب واجهة إنجليزية محترفة موازية للعربية تعكس الموثوقية.',
      },
      {
        title: 'تشتت بوالص الشحن والمستندات ومتابعة حالة الطلب',
        detail: 'إدارة طلبات العملاء والمستندات الجمركية عبر إيميلات متفرقة ترفع احتمالية التأخير والأخطاء.',
      },
    ],
    painPointsEn: [
      {
        title: 'Incomplete freight quote inquiries',
        detail: 'Unstructured phone inquiries force pricing desks to chase origin, destination, container type, and weight details.',
      },
      {
        title: 'International AR/EN credibility',
        detail: 'Overseas suppliers and agents expect a crisp English interface alongside Arabic.',
      },
      {
        title: 'Scattered bills of lading & documents',
        detail: 'Managing customs files and shipment requests across fragmented email threads causes avoidable delays.',
      },
    ],
    readyVsCustomAr: {
      readyOption:
        'قطاع الشحن والتخليص الجمركي لا يعتمد على متجر منتجات تقليدي؛ لذلك لا نعرض له «متجري» الجاهز كبديل.',
      customOption:
        'نطوّر لشركتك موقعًا احترافيًا بالعربية والإنجليزية + نموذج طلب عرض سعر مخصص للشحن البحري/الجوي/البري + بوابة عملاء وإدارة مستندات ولوحة تحكم حسب نطاقك الفعلي.',
    },
    readyVsCustomEn: {
      readyOption:
        'Freight forwarding and customs clearance do not fit a generic retail template—we do not push Matjari here.',
      customOption:
        'We build a dedicated bilingual corporate website, structured freight quote forms, document management, and customer/admin portals tailored to your operations.',
    },
    workflowStepsAr: [
      'العميل أو المستورد يختار نوع الشحن (بحري/جوي/بري/تخليص) ويملأ بيانات الشحنة في نموذج منظم',
      'يصل الطلب لفريق التسعير بكامل التفاصيل داخل لوحة التحكم الإدارية',
      'تُرفع المستندات وتُتابع حالة الطلب بوضوح عبر بوابة العملاء عند تفعيلها ضمن النطاق',
    ],
    workflowStepsEn: [
      'Shippers select sea, air, land, or customs clearance and submit structured cargo details',
      'Pricing teams receive complete quote requests inside the admin dashboard',
      'Shipment documents and statuses are tracked cleanly via the customer portal',
    ],
    capabilitiesAr: [
      'صفحات متخصصة للشحن البحري والجوي والبري والتخليص الجمركي (AR / EN)',
      'نموذج طلب عرض سعر لوجستي يلتقط التفاصيل التشغيلية بدقة',
      'إدارة طلبات العملاء والمستندات وبوابة إلكترونية للعملاء حسب النطاق',
      'تجربة فعلية مُنفّذة ومنشورة في مشروع NileLink Logistics',
    ],
    capabilitiesEn: [
      'Dedicated AR/EN service pages for sea, air, land freight, and customs clearance',
      'Structured RFQ forms capturing origin, destination, and cargo parameters',
      'Customer portal, document management, and admin reporting per scope',
      'Proven delivery demonstrated in our live NileLink Logistics case study',
    ],
    relatedServiceSlug: 'websites',
    relatedPortfolioSlugs: ['nilelink-logistics'],
    relatedToolSlugs: ['quotation-generator', 'website-cost-calculator'],
    primaryCtaAr: 'اطلب عرض سعر لموقع وبوابة شحن',
    primaryCtaEn: 'Request Logistics Website Quote',
    primaryHref: (locale) => `/${locale}/request?service=website`,
    secondaryCtaAr: 'شاهد مشروع NileLink Logistics',
    secondaryCtaEn: 'View NileLink Logistics Case Study',
    secondaryHref: (locale) => `/${locale}/portfolio/nilelink-logistics`,
    faqs: [
      {
        qAr: 'هل سبق لكم تنفيذ موقع وبوابة لشركة شحن فعليًا؟',
        aAr: 'نعم، طوّرنا موقع وبوابة خدمات NileLink Logistics بالعربية والإنجليزية مع طلبات عروض الأسعار وإدارة الطلبات والمستندات، ويمكنك استعراض تفاصيله في قسم أعمالنا.',
        qEn: 'Have you built a real logistics website and portal before?',
        aEn: 'Yes. We engineered the bilingual website and portal for NileLink Logistics, documented in our portfolio.',
      },
      {
        qAr: 'هل يمكن إضافة بوابة تتبع مستندات وحالة الشحنات لاحقًا؟',
        aAr: 'نعم، يمكننا البدء بموقع احترافي ونموذج طلب عرض سعر في المرحلة الأولى، ثم توسيعه ببوابة عملاء وإدارة مستندات على مراحل متفق عليها.',
        qEn: 'Can we start with the website and add a client portal later?',
        aEn: 'Yes. We can deliver the bilingual site and RFQ flow first, then add client portal and document modules in phase two.',
      },
    ],
  },
  {
    slug: 'clinics-centers',
    clusterId: 'CL-IND-CLINICS',
    batch: 'batch_2',
    deliveryPath: 'custom_only',
    deliveryBadgeAr: 'تطوير مخصص (مواقع عيادات وأنظمة حجز مواعيد)',
    deliveryBadgeEn: 'Custom Build (Clinic Websites & Appointment Booking)',
    nameAr: 'حلول العيادات والمراكز الطبية ومعامل التحاليل',
    nameEn: 'Clinics, Medical Centers & Lab Solutions',
    seoTitleAr: 'موقع ونظام حجز مواعيد للعيادات والمراكز الطبية',
    seoTitleEn: 'Clinic Websites & Booking Systems in Egypt',
    seoDescAr:
      'تطوير مواقع تعريفية وأنظمة حجز مواعيد إلكترونية مخصصة للعيادات والمراكز الطبية ومعامل التحاليل في مصر لتنظيم الكشوفات وتقليل تضارب المواعيد.',
    seoDescEn:
      'Custom websites and online appointment booking systems for clinics, medical centers, and diagnostic labs in Egypt to eliminate double-bookings.',
    heroLeadAr:
      'انشغال خط الهاتف وتعارض مواعيد الكشف والاستشارات يسببان ضغطًا يوميًا على الاستقبال وتجربة مزعجة للمريض. نطوّر موقعًا واضحًا للعيادة أو المركز مع نظام حجز مواعيد مخصص يناسب جدول أطبائك.',
    heroLeadEn:
      'Busy phone lines and conflicting appointment slots strain reception teams and frustrate patients. We build clean medical websites paired with tailored appointment scheduling around your doctors’ rosters.',
    painPointsAr: [
      {
        title: 'ضغط المكالمات المتكررة على الاستقبال',
        detail: 'أغلب المكالمات تدور حول مواعيد العمل، العنوان، التخصصات، وحجز أو تعديل موعد الكشف.',
      },
      {
        title: 'تضارب المواعيد بين الأطباء أو الفروع',
        detail: 'تسجيل المواعيد يدويًا في أكثر من دفتر أو عبر واتساب يؤدي إلى ازدحام أوقات الذروة وتداخل الكشوفات.',
      },
      {
        title: 'صعوبة وصول المريض لمعلومات الأطباء والخدمات',
        detail: 'وجود موقع رسمي سريع يعرض التخصصات والأطباء والعنوان بوضوح يرفع ثقة المريض قبل الزيارة الأولى.',
      },
    ],
    painPointsEn: [
      {
        title: 'Reception overload from repetitive calls',
        detail: 'Most phone inquiries ask for hours, directions, specialties, and booking or rescheduling slots.',
      },
      {
        title: 'Double-booked doctors and wait-room congestion',
        detail: 'Manual notebooks and chat-based booking lead to overlapping appointments during peak hours.',
      },
      {
        title: 'Clear online medical profile',
        detail: 'Patients expect verified specialty pages, clinic hours, and easy booking directly from mobile search.',
      },
    ],
    readyVsCustomAr: {
      readyOption:
        'لا نعرض منتج حجز طبي جاهز للاشتراك الفوري اليوم (اتجاه Daidar Book ما زال تصوّرًا مستقبليًا وليس منتجًا منشورًا).',
      customOption:
        'نطوّر لك موقعًا طبيًا احترافيًا ونظام حجز مواعيد مخصصًا حسب عدد الأطباء والتخصصات والفروع وجداول المواعيد، مع لوحة إدارة للاستقبال.',
    },
    readyVsCustomEn: {
      readyOption:
        'We do not claim an off-the-shelf self-serve medical booking SaaS today (Daidar Book remains a future concept, not a live product).',
      customOption:
        'We deliver a tailored clinic website and custom appointment booking system configured around your specialties, doctors, branches, and reception desk.',
    },
    workflowStepsAr: [
      'المريض يختار التخصص والطبيب واليوم والوقت المتاح من هاتفه خلال ثوانٍ',
      'يتسجل الحجز في لوحة الاستقبال مع منع حجز نفس الموعد مرتين',
      'فريق الاستقبال يراجع جدول اليوم ويؤكد أو يعيد جدولة المواعيد بسهولة',
    ],
    workflowStepsEn: [
      'Patients pick a specialty, doctor, date, and open slot directly from mobile',
      'Bookings record cleanly in reception with conflict prevention',
      'Front-desk staff manage daily rosters, confirmations, and rescheduling',
    ],
    capabilitiesAr: [
      'عرض التخصصات والأطباء والفروع ومواعيد العمل بوضوح على الموبايل',
      'جدولة مواعيد إلكترونية مرنة لكل طبيب مع منع التعارض',
      'لوحة إدارة مبسطة لفريق الاستقبال لمتابعة الحجوزات اليومية',
      'التزام صارم بخصوصية بيانات المرضى وعدم تخزين بيانات حساسة دون صلاحيات واضحة',
    ],
    capabilitiesEn: [
      'Clear mobile presentation of specialties, doctors, branches, and hours',
      'Per-doctor slot scheduling with double-booking prevention',
      'Streamlined reception dashboard for daily appointment management',
      'Strict patient privacy and role-based access controls',
    ],
    relatedServiceSlug: 'booking-systems',
    relatedPortfolioSlugs: ['al-saha-travel-web'],
    relatedToolSlugs: ['software-needs-assessment-tool', 'website-cost-calculator'],
    primaryCtaAr: 'اطلب عرض سعر لنظام حجز عيادتك',
    primaryCtaEn: 'Request Clinic Booking System Quote',
    primaryHref: (locale) => `/${locale}/request?service=system`,
    secondaryCtaAr: 'استعرض خدمة أنظمة الحجوزات',
    secondaryCtaEn: 'Explore Booking Systems Service',
    secondaryHref: (locale) => `/${locale}/services/booking-systems`,
    faqs: [
      {
        qAr: 'هل نظام حجز العيادات جاهز للاشتراك الشهري الفوري؟',
        aAr: 'لا، يُنفَّذ كنظام مخصص وفق عدد الأطباء والفروع وسياسة الحجز في عيادتك أو مركزك، بعرض سعر واضح قبل البدء.',
        qEn: 'Is the clinic booking system a ready monthly SaaS?',
        aEn: 'No—it is delivered as a custom build tailored to your doctors, branches, and scheduling rules with a clear upfront quote.',
      },
      {
        qAr: 'هل يمكن ربط الحجز بتأكيد عبر واتساب للعيادة؟',
        aAr: 'نعم، يمكن إعداد تدفق تأكيد وتواصل منظم عبر واتساب ضمن نطاق النظام المتفق عليه.',
        qEn: 'Can appointments integrate with clinic WhatsApp confirmations?',
        aEn: 'Yes, structured WhatsApp confirmation flows can be included in your agreed build scope.',
      },
    ],
  },
  {
    slug: 'engineering-contracting',
    clusterId: 'CL-IND-CONTRACTING',
    batch: 'batch_1',
    deliveryPath: 'custom_only',
    deliveryBadgeAr: 'تطوير مخصص (موقع شركات مقاولات + نظام ERP متكامل)',
    deliveryBadgeEn: 'Custom Build (Corporate Site + Construction ERP)',
    nameAr: 'حلول شركات المقاولات والتشطيبات والمكاتب الهندسية',
    nameEn: 'Contracting, Finishing & Engineering Firm Solutions',
    seoTitleAr: 'نظام ERP ومواقع لشركات المقاولات والتشطيبات في مصر',
    seoTitleEn: 'Construction ERP & Engineering Sites in Egypt',
    seoDescAr:
      'تطوير أنظمة ERP لإدارة مشاريع المقاولات والمقاولين والموردين والفواتير والتكاليف، ومواقع شركات هندسية احترافية في مصر مثل تجربتنا مع Spark Engineering.',
    seoDescEn:
      'Custom construction ERP for projects, subcontractors, suppliers, and cost tracking plus corporate websites—backed by our Spark Engineering delivery.',
    heroLeadAr:
      'في شركات المقاولات والتشطيبات، ضياع فاتورة مورد أو حساب مقاول باطن أو عدم معرفة التكلفة الحقيقية لكل موقع يعني تآكل الربح دون أن تشعر الإدارة. نفّذنا فعليًا نظام Spark Engineering ERP وموقعها التعريفي.',
    heroLeadEn:
      'In contracting and finishing firms, a missed supplier invoice or subcontractor balance silently erodes project margin. Backed by our real Spark Engineering ERP & corporate site work, we build systems for full site cost control.',
    painPointsAr: [
      {
        title: 'تشتت مصروفات المواقع والمستخلصات بين شيتات إكسيل',
        detail: 'صعوبة معرفة صافي ربح أو تكلفة كل مشروع على حدة لحظيًا بسبب تفرق الفواتير بين المهندسين والمحاسبة.',
      },
      {
        title: 'متابعة حسابات المقاولين والموردين المتشابكة',
        detail: 'نفس المورد أو مقاول الباطن قد يعمل في أكثر من موقع في وقت واحد، مما يصعّب كشف الحساب الدقيق.',
      },
      {
        title: 'حاجة الشركة لموقع يعرض سابقة الأعمال بجودة هندسية',
        detail: 'فصل الموقع التعريفي للعملاء عن نظام الـ ERP الداخلي يمنح الشركة واجهة راقية وأمانًا كاملًا للبيانات المالية.',
      },
    ],
    painPointsEn: [
      {
        title: 'Fragmented site expenses in spreadsheets',
        detail: 'Tracking real per-project profitability becomes difficult when receipts are scattered between site engineers and accounting.',
      },
      {
        title: 'Overlapping supplier & subcontractor ledgers',
        detail: 'Subcontractors and suppliers operating across multiple sites make accurate statements error-prone without a central ERP.',
      },
      {
        title: 'Separating corporate showcase from internal ERP',
        detail: 'Keeping a clean public portfolio site separate from internal financials strengthens brand trust and data security.',
      },
    ],
    readyVsCustomAr: {
      readyOption:
        'شركات المقاولات والتشطيبات تحتاج نظام ERP مخصصًا وموقعًا تعريفيًا منفصلًا؛ لا نعرض لها متجرًا جاهزًا غير مناسب لطبيعة المستخلصات والمشاريع.',
      customOption:
        'نطوّر لشركتك موقعًا هندسيًا مستقلًا لعرض الخدمات وسابقة الأعمال، ونظام ERP مخصصًا لإدارة المشاريع ومراحل التنفيذ والموردين والمقاولين والفواتير والحسابات (مع دعم Offline-first والمزامنة عند الحاجة).',
    },
    readyVsCustomEn: {
      readyOption:
        'Contracting firms require dedicated project/cost accounting rather than a retail store template.',
      customOption:
        'We build an independent corporate website alongside a custom ERP managing projects, phases, suppliers, contractors, invoices, and optional offline-first sync.',
    },
    workflowStepsAr: [
      'تسجيل كل مشروع ومراحله وميزانيته وربطه بالعميل والمهندس المسؤول',
      'توثيق المعاملات المالية وفواتير الموردين ومستخلصات المقاولين على كل مشروع',
      'استخراج تقارير واضحة للإيرادات والمصروفات وتكلفة كل مشروع لاتخاذ قرارات دقيقة',
    ],
    workflowStepsEn: [
      'Create each project, phase, and client profile inside one central ERP',
      'Log supplier invoices, subcontractor payments, and site expenses per project',
      'Review real-time project cost, revenue, and operational reports with clear permissions',
    ],
    capabilitiesAr: [
      'إدارة المشاريع ومراحل التنفيذ وحسابات كل مشروع على حدة',
      'إدارة شاملة للعملاء والموردين ومقاولي الباطن والفواتير',
      'تقارير إيرادات ومصروفات وصلاحيات منفصلة للإدارة والمحاسبة والمهندسين',
      'خبرة عملية مُنفّذة في Spark Engineering ERP والموقع التعريفي',
    ],
    capabilitiesEn: [
      'Project & execution phase tracking with per-project accounting',
      'Centralized client, supplier, subcontractor, and invoice management',
      'Revenue/expense reporting with role-based permissions',
      'Proven engineering delivery in Spark Engineering ERP and corporate site',
    ],
    relatedServiceSlug: 'erp-crm-systems',
    relatedPortfolioSlugs: ['spark-engineering-erp', 'spark-engineering-website'],
    relatedToolSlugs: ['custom-system-cost-calculator', 'quotation-generator'],
    primaryCtaAr: 'اطلب عرض سعر لنظام ERP مقاولات',
    primaryCtaEn: 'Request Construction ERP Quote',
    primaryHref: (locale) => `/${locale}/request?service=system`,
    secondaryCtaAr: 'استعرض دراسة حالة Spark ERP',
    secondaryCtaEn: 'View Spark ERP Case Study',
    secondaryHref: (locale) => `/${locale}/portfolio/spark-engineering-erp`,
    faqs: [
      {
        qAr: 'هل الموقع التعريفي لشركة المقاولات يكون منفصلًا عن نظام الـ ERP؟',
        aAr: 'نعم، نفصل تمامًا بين الموقع التعريفي العام وبين نظام الـ ERP الداخلي لحماية بياناتك المالية وحسابات المشاريع مع تقديم واجهة احترافية للعملاء.',
        qEn: 'Is the public contracting website kept separate from the internal ERP?',
        aEn: 'Yes. We completely separate your public corporate showcase from your internal ERP so sensitive financial records stay protected.',
      },
      {
        qAr: 'هل يمكن دعم العمل عند ضعف الإنترنت في مواقع التنفيذ؟',
        aAr: 'نعم، يمكن تصميم معمارية Offline-first والمزامنة عند الحاجة ضمن نطاق النظام المخصص.',
        qEn: 'Can the system handle weak connectivity at construction sites?',
        aEn: 'Yes. Offline-first capabilities with controlled sync can be engineered into your custom ERP scope.',
      },
    ],
  },
  {
    slug: 'wholesale-distribution',
    clusterId: 'CL-IND-WHOLESALE',
    batch: 'batch_2',
    deliveryPath: 'custom_only',
    deliveryBadgeAr: 'تطوير مخصص (أنظمة B2B ومبيعات جملة وCRM ومناديب)',
    deliveryBadgeEn: 'Custom Build (B2B Wholesale, CRM & Distribution)',
    nameAr: 'حلول شركات الجملة والتوزيع والمصانع والمناديب (B2B)',
    nameEn: 'Wholesale, Distribution & B2B Factory Solutions',
    seoTitleAr: 'أنظمة B2B ومبيعات الجملة والتوزيع والمناديب في مصر',
    seoTitleEn: 'B2B Wholesale & Distribution Systems in Egypt',
    seoDescAr:
      'تطوير بوابات طلبات جملة B2B وأنظمة CRM ومبيعات مخصصة للمصانع وشركات التوزيع في مصر لمتابعة التجار والمناديب والمديونيات وعروض الأسعار.',
    seoDescEn:
      'Custom B2B wholesale ordering portals, sales CRM, and distributor management systems in Egypt for factories and wholesalers.',
    heroLeadAr:
      'شركات الجملة والمصانع تتعامل مع عشرات أو مئات التجار بأسعار شرائح وكميات وآجل ومتابعة مناديب ميدانيين. نطوّر لك بوابة B2B أو نظام CRM ومبيعات مخصصًا يضبط الطلبات والمديونيات وأداء المناديب.',
    heroLeadEn:
      'Wholesalers and factories manage tiered pricing, bulk orders, credit balances, and field sales reps. We build tailored B2B portals and CRM/distribution systems that organize accounts and rep follow-ups.',
    painPointsAr: [
      {
        title: 'تفاوت قوائم الأسعار حسب شرائح التجار والكميات',
        detail: 'تحديث أسعار الكرتونة أو الطن وإرسالها لكل تاجر يدويًا يسبب أخطاء تسعير وتضاربًا بين المناديب.',
      },
      {
        title: 'ضياع متابعة التجار الجدد والصفقات المفتوحة',
        detail: 'غياب سجل CRM مركزي يجعل معرفة آخر زيارة أو عرض سعر لكل تاجر يعتمد على ذاكرة المندوب فقط.',
      },
      {
        title: 'ضبط الفواتير وعروض الأسعار والكميات المطلوبة',
        detail: 'تجميع طلبيات الجملة عبر رسائل صوتية أو صور ورقية يرفع نسبة أخطاء التجهيز في المخزن.',
      },
    ],
    painPointsEn: [
      {
        title: 'Tiered wholesale pricing errors',
        detail: 'Distributing updated bulk price sheets manually across reps and merchants creates quoting inconsistencies.',
      },
      {
        title: 'Untracked rep follow-ups & merchant accounts',
        detail: 'Without a central CRM, client history and open deals disappear whenever a rep changes territory.',
      },
      {
        title: 'Voice-note & paper order errors',
        detail: 'Collecting bulk warehouse orders through voice notes leads to picking and invoicing mistakes.',
      },
    ],
    readyVsCustomAr: {
      readyOption:
        'إذا كان هدفك كتالوجًا عامًا موحد السعر للتجزئة، فـ«متجري» يكفي للبداية؛ أما شرائح أسعار الجملة وحسابات التجار والمناديب فتتطلب تطويرًا مخصصًا.',
      customOption:
        'نطوّر لك نظام CRM ومبيعات مخصصًا (على غرار بنية El Kayan CRM) أو بوابة طلبات B2B بصلاحيات للتجار والمناديب والمخزن والإدارة.',
    },
    readyVsCustomEn: {
      readyOption:
        'Matjari fits flat-price retail catalogs; tiered B2B wholesale pricing, credit terms, and rep territories require custom engineering.',
      customOption:
        'We build custom sales CRM and B2B ordering portals with distinct permissions for merchants, field reps, warehouse teams, and leadership.',
    },
    workflowStepsAr: [
      'تسجيل التجار والعملاء المحتملين وتوزيعهم على المناديب بصلاحيات واضحة',
      'إصدار عروض أسعار وطلبيات جملة موثقة بالكميات والأسعار المتفق عليها',
      'متابعة تنفيذ الطلبات وحالة الحسابات وتقارير أداء فريق المبيعات من لوحة الإدارة',
    ],
    workflowStepsEn: [
      'Onboard merchant accounts and leads assigned to reps under role permissions',
      'Generate structured bulk quotes and confirmed wholesale orders',
      'Track fulfillment status, balances, and rep performance from management reports',
    ],
    capabilitiesAr: [
      'سجل CRM مركزي للتجار والصفقات وتنبيهات المتابعة الدورية',
      'بوابات طلبات B2B مخصصة بشرائح أسعار أو كميات حسب الاتفاق',
      'إدارة صلاحيات المناديب وتقارير الأداء والمبيعات الدورية',
      'إمكانية الربط المستقبلي مع أنظمة المخازن أو تطبيقات سطح المكتب',
    ],
    capabilitiesEn: [
      'Central B2B CRM for merchant history, deals, and scheduled follow-ups',
      'Custom wholesale ordering portals with volume/tier rules per scope',
      'Field rep permissions and management performance reports',
      'Extensible architecture for future warehouse or desktop integrations',
    ],
    relatedServiceSlug: 'erp-crm-systems',
    relatedPortfolioSlugs: ['el-kayan-crm'],
    relatedToolSlugs: ['custom-system-cost-calculator', 'quotation-generator', 'inventory-excel-template'],
    primaryCtaAr: 'اطلب عرض سعر لنظام جملة وCRM',
    primaryCtaEn: 'Request B2B / CRM System Quote',
    primaryHref: (locale) => `/${locale}/request?service=system`,
    secondaryCtaAr: 'استعرض نظام El Kayan CRM',
    secondaryCtaEn: 'View El Kayan CRM Case Study',
    secondaryHref: (locale) => `/${locale}/portfolio/el-kayan-crm`,
    faqs: [
      {
        qAr: 'هل يمكن تخصيص أسعار مختلفة لكل تاجر جملة داخل البوابة؟',
        aAr: 'نعم، عند بناء بوابة B2B مخصصة يمكن ربط كل فئة تجار بقائمة أسعار وشروط طلب خاصة بها.',
        qEn: 'Can custom B2B portals display different price tiers per merchant group?',
        aEn: 'Yes. A custom B2B portal can enforce distinct price lists and minimum order rules per merchant tier.',
      },
      {
        qAr: 'ما الفرق بين استخدام متجري وبناء بوابة B2B مخصصة؟',
        aAr: 'متجري مصمم للبيع السريع المباشر للمستهلك بأسعار موحدة، بينما بوابة B2B المخصصة تُبنى حول حسابات التجار، المناديب، الموافقات، وشرائح الأسعار.',
        qEn: 'How does a custom B2B portal differ from Matjari?',
        aEn: 'Matjari is optimized for fast direct-to-consumer stores with unified pricing, while custom B2B portals handle merchant tiers, reps, and approval workflows.',
      },
    ],
  },
  {
    slug: 'perfumes-cosmetics',
    clusterId: 'ecommerce',
    batch: 'batch_2',
    deliveryPath: 'ready_and_custom',
    deliveryBadgeAr: 'متجري جاهز + تخصيص للبراندات',
    deliveryBadgeEn: 'Matjari Ready + Brand Customization',
    nameAr: 'محلات العطور ومستحضرات التجميل',
    nameEn: 'Perfume & Cosmetics Stores',
    seoTitleAr: 'متجر إلكتروني لمحل عطور ومستحضرات تجميل في مصر | متجري من دعيدر',
    seoTitleEn: 'Online Store for Perfume & Cosmetics Shops in Egypt | Matjari by Daidar',
    seoDescAr: 'أنشئ متجرًا إلكترونيًا أنيقًا لبيع العطور والتركيبات ومستحضرات التجميل في مصر بتجربة مجانية 14 يومًا، 5 ثيمات، 0% عمولة، واشتراك يبدأ من 200 جنيه شهريًا.',
    seoDescEn: 'Launch an elegant perfume and cosmetics online store in Egypt with a 14-day free trial, 5 storefront themes, 0% commission, and plans from 200 EGP/month.',
    heroLeadAr: 'بيع العطور والتركيبات ومستحضرات التجميل عبر الرسائل يضيع تفاصيل النوتات والأحجام (50ml / 100ml) ويبطّئ قرار الشراء. مع متجري تعرض كل عطر بتركيزه ومكوناته وصوره وتستقبل الطلبات مباشرة بدون عمولة.',
    heroLeadEn: 'Selling perfumes and cosmetics over chat scatters fragrance notes and bottle sizes (50ml / 100ml). With Matjari, present every scent cleanly and receive direct orders with zero commission.',
    painPointsAr: [
      { title: 'تكرار السؤال عن الثبات والنوتات والأحجام', detail: 'العميل يسأل في كل رسالة عن الفرق بين 50 مل و100 مل ومكونات العطر — صفحة المنتج المرتبة تجيب قبل ما يسأل.' },
      { title: 'صعوبة عرض مجموعات الهدايا والبوكسات الموسمية', detail: 'تنظيم قسم خاص بالبوكسات والعروض يرفع متوسط قيمة السلة مقارنة بإرسال صور متفرقة على واتساب.' },
      { title: 'عمولات المنصات الأخرى تقتطع من هامش الربح', detail: 'مع باقات متجري الثابتة (تبدأ من 200 ج.م شهريًا) تحتفظ بـ 100% من مبيعاتك بدون عمولة على الطلبات.' },
    ],
    painPointsEn: [
      { title: 'Repeated questions on bottle sizes and scent notes', detail: 'Structured product pages show concentrations, sizes, and notes clearly so shoppers decide faster.' },
      { title: 'Hard to showcase gift sets and bundles in chat', detail: 'Dedicated gift-box categories lift average order value far better than scattered WhatsApp images.' },
      { title: 'Per-order commissions eating into retail margins', detail: 'Matjari flat monthly plans (from 200 EGP/month) charge 0% sales commission.' },
    ],
    readyVsCustomAr: {
      readyOption: 'ابدأ فورًا عبر متجري: تجربة 14 يومًا مجانًا بدون دفع مقدم، 5 ثيمات عصرية تبرز صور العبوات، رابط مختصر وQR Code، واشتراك يبدأ من 200 ج.م/شهر بدون عمولة.',
      customOption: 'للبراندات متعددة الفروع التي تحتاج اختبار اختيار العطر التفاعلي (Scent Finder) أو ربطًا مباشرًا مع مخازن الفروع وشركات الشحن، نبني متجرًا مخصصًا بالكامل.',
    },
    readyVsCustomEn: {
      readyOption: 'Start immediately on Matjari: 14-day free trial with no upfront payment, 5 sleek themes, short link & QR code, starting at 200 EGP/month with 0% commission.',
      customOption: 'For multi-branch fragrance brands needing interactive scent finders or custom ERP/shipping sync, we engineer a dedicated storefront.',
    },
    workflowStepsAr: [
      'إنشاء متجرك خلال دقائق وتقسيم الأقسام (عطور رجالي، حريمي، تركيبات، بوكسات هدايا).',
      'إضافة صور العبوات والأحجام والوصف العطري والأسعار بوضوح.',
      'مشاركة رابط المتجر أو QR Code في بايو إنستغرام وتيك توك وداخل المحل.',
      'استقبال الطلبات مرتبة في لوحة التحكم وتأكيدها للشحن فورًا.',
    ],
    workflowStepsEn: [
      'Create your store in minutes with clean categories (Men, Women, Gift Sets, Cosmetics).',
      'Add product photography, bottle sizes, scent notes, and transparent pricing.',
      'Share your short link or QR code across Instagram, TikTok, and in-store packaging.',
      'Receive organized orders in your dashboard and dispatch smoothly.',
    ],
    capabilitiesAr: [
      '5 ثيمات أنيقة تبرز تفاصيل الزجاجات والعبوات على الموبايل',
      'تقسيم واضح للأقسام والعروض والبوكسات والخصومات',
      'رابط مختصر وQR Code قابل للطباعة على كروت التغليف والشنط',
      'تثبيت المتجر كتطبيق PWA على هاتف العميل لتسهيل إعادة الطلب',
    ],
    capabilitiesEn: [
      '5 refined mobile-first themes highlighting product packaging',
      'Clear collections for categories, offers, and gift bundles',
      'Printable QR codes for packaging cards and shopping bags',
      'PWA installability so repeat fragrance buyers reorder in one tap',
    ],
    relatedServiceSlug: 'ecommerce-stores',
    relatedPortfolioSlugs: [],
    relatedToolSlugs: ['profit-margin-calculator', 'product-catalog-builder', 'qr-code-generator'],
    primaryCtaAr: 'ابدأ متجر العطور مجانًا (14 يومًا)',
    primaryCtaEn: 'Start Perfume Store Free (14 Days)',
    primaryHref: (locale) => `/${locale}/hub/stores?view=landing&utm_source=industry&utm_campaign=perfumes-cosmetics`,
    secondaryCtaAr: 'راجع الباقات والأسعار',
    secondaryCtaEn: 'View Pricing Plans',
    secondaryHref: (locale) => `/${locale}/pricing`,
    faqs: [
      {
        qAr: 'هل أحتاج سجلًا تجاريًا لبدء متجر عطور على متجري؟',
        aAr: 'يمكنك إنشاء متجرك وتجربته مجانًا لمدة 14 يومًا واستقبال الطلبات مباشرة (مثل الدفع عند الاستلام أو التحويل) بدون أي تعقيدات مسبقة.',
        qEn: 'Do I need a commercial register to launch a perfume store on Matjari?',
        aEn: 'You can launch your 14-day free trial immediately and accept direct orders (such as COD or transfers) with zero paperwork friction.',
      },
      {
        qAr: 'كم تكلفة متجر العطور على متجري بعد التجربة؟',
        aAr: 'تبدأ الباقة الأساسية من 200 جنيه مصري شهريًا حتى 100 منتج، مع 0% عمولة على المبيعات، ويمكن الترقية للفضية (350 ج.م) أو الذهبية (550 ج.م).',
        qEn: 'How much does a perfume store on Matjari cost after the trial?',
        aEn: 'Plans start at 200 EGP/month (up to 100 products) with 0% sales commission, with Silver (350 EGP) and Gold (550 EGP) tiers as you grow.',
      },
    ],
  },
  {
    slug: 'shoes-bags',
    clusterId: 'ecommerce',
    batch: 'batch_2',
    deliveryPath: 'ready_and_custom',
    deliveryBadgeAr: 'متجري جاهز + تخصيص',
    deliveryBadgeEn: 'Matjari Ready + Custom',
    nameAr: 'محلات الأحذية والشنط',
    nameEn: 'Shoes & Bags Retailers',
    seoTitleAr: 'متجر إلكتروني لمحل أحذية وشنط في مصر | متجري من دعيدر',
    seoTitleEn: 'Online Store for Shoes & Bags Shops in Egypt | Matjari by Daidar',
    seoDescAr: 'نظّم عرض موديلات الأحذية والشنط بالمقاسات والألوان في متجر إلكتروني سريع بدون عمولة على المبيعات. تجربة مجانية 14 يومًا عبر متجري.',
    seoDescEn: 'Showcase shoe and bag collections with clear sizes and colors on a fast zero-commission store in Egypt. 14-day free trial on Matjari.',
    heroLeadAr: 'أكبر تحدٍ لمحلات الأحذية والشنط أونلاين هو تضارب المقاسات والألوان وتكرار الأسئلة عن المتاح في المخزون. متجري يمنحك واجهة منظمة تعرض الموديلات والأسعار وتجمع الطلبات بوضوح في لوحة واحدة.',
    heroLeadEn: 'Shoe and bag shops struggle most with scattered size/color inquiries in chat. Matjari gives you a clean storefront that organizes models, prices, and incoming orders in one dashboard.',
    painPointsAr: [
      { title: 'مرتجعات بسبب عدم وضوح المقاس أو اللون', detail: 'عرض صور متعددة للموديل وتوضيح تفاصيل المقاسات في وصف المنتج يقلل المرتجعات وسوء الفهم.' },
      { title: 'فقدان الطلبات وسط رسائل إنستغرام وفيسبوك', detail: 'العميل يطلب مباشرة من رابط المتجر فتصلك بياناته وعنوانه وموديله ومقاسه مرتبة بدون أخطاء كتابية.' },
      { title: 'توقف المبيعات خارج مواعيد المحل', detail: 'متجرك يستقبل الطلبات 24 ساعة حتى أثناء إغلاق الفرع أو ضغط المواسم والأعياد.' },
    ],
    painPointsEn: [
      { title: 'Returns caused by unclear sizing or color details', detail: 'Multiple product images and clear sizing descriptions drastically reduce preventable exchanges.' },
      { title: 'Lost orders buried in social media DMs', detail: 'Customers submit complete name, address, phone, and model details directly on your storefront.' },
      { title: 'Zero sales after shop closing hours', detail: 'Your storefront accepts orders 24/7 including weekends and holiday peaks.' },
    ],
    readyVsCustomAr: {
      readyOption: 'متجري الجاهز: انطلق خلال دقائق بتجربة 14 يومًا مجانًا، 5 تصميمات متجاوبة، رابط وQR Code، واشتراك يبدأ من 200 ج.م/شهر بدون عمولة.',
      customOption: 'للبراندات ذات الفروع المتعددة ومخزون المقاسات الضخم، نطوّر متجرًا مخصصًا مربوطًا بنظام الجرد والفروع.',
    },
    readyVsCustomEn: {
      readyOption: 'Matjari Ready: launch in minutes with a 14-day free trial, 5 responsive themes, short link & QR code, from 200 EGP/month with 0% commission.',
      customOption: 'For multi-branch footwear chains requiring real-time warehouse size syncing, we build a custom storefront + inventory system.',
    },
    workflowStepsAr: [
      'تقسيم المتجر حسب الفئة (كاجوال، كلاسيك، رياضي، شنط يد، شنط ظهر).',
      'رفع صور واضحة من أكثر من زاوية مع توضيح المقاسات المتاحة في الوصف.',
      'وضع رابط المتجر في الإعلانات الممولة وعلى لافتة المحل عبر QR Code.',
      'متابعة الطلبات وتحديث حالتها من لوحة التحكم حتى التسليم.',
    ],
    workflowStepsEn: [
      'Organize collections (Casual, Formal, Sneakers, Handbags, Backpacks).',
      'Upload multi-angle product photos with clear sizing notes.',
      'Link your store in paid ads and display a printable QR code in-store.',
      'Track and fulfill orders cleanly from your dashboard.',
    ],
    capabilitiesAr: [
      'عرض سريع لصور الموديلات على الموبايل بدون بطء',
      'إدارة سهلة للأقسام والعروض الموسمية والتصفيات',
      'رابط خاص وQR Code وتجربة PWA قابلة للتثبيت',
      '0% عمولة على المبيعات مع باقات شهرية شفافة بالجنيه المصري',
    ],
    capabilitiesEn: [
      'Fast mobile-friendly product galleries for footwear & bags',
      'Simple seasonal collections and clearance offers',
      'Short link, QR code, and installable PWA experience',
      '0% sales commission with transparent EGP monthly plans',
    ],
    relatedServiceSlug: 'ecommerce-stores',
    relatedPortfolioSlugs: [],
    relatedToolSlugs: ['discount-offer-calculator', 'profit-margin-calculator', 'qr-code-generator'],
    primaryCtaAr: 'جرّب متجري لمحل الأحذية مجانًا',
    primaryCtaEn: 'Try Matjari for Footwear Free',
    primaryHref: (locale) => `/${locale}/hub/stores?view=landing&utm_source=industry&utm_campaign=shoes-bags`,
    secondaryCtaAr: 'احسب هامش الربح والخصم',
    secondaryCtaEn: 'Calculate Margin & Discounts',
    secondaryHref: (locale) => `/${locale}/tools/discount-offer-calculator`,
    faqs: [
      {
        qAr: 'هل يدعم متجري إضافة أكثر من صورة لكل حذاء أو شنطة؟',
        aAr: 'نعم، تدعم كل الباقات حتى 3 صور واضحة لكل منتج لعرض الموديل من عدة زوايا، مع وصف تفصيلي للمقاسات والخامة.',
        qEn: 'Can I add multiple photos per shoe or bag model?',
        aEn: 'Yes, all plans support up to 3 clear photos per product plus detailed size and material descriptions.',
      },
    ],
  },
  {
    slug: 'home-appliances',
    clusterId: 'ecommerce',
    batch: 'batch_2',
    deliveryPath: 'ready_and_custom',
    deliveryBadgeAr: 'متجري جاهز + تخصيص',
    deliveryBadgeEn: 'Matjari Ready + Custom',
    nameAr: 'محلات الأدوات المنزلية والمطبخ',
    nameEn: 'Homeware & Kitchen Supplies Shops',
    seoTitleAr: 'متجر إلكتروني لمحل أدوات منزلية وجهاز العرايس في مصر | متجري',
    seoTitleEn: 'Online Store for Homeware & Kitchen Shops in Egypt | Matjari',
    seoDescAr: 'اعرض أطقم المطبخ والأدوات المنزلية وجهاز العرايس بأسعار منظمة وكتالوج أونلاين احترافي بدون عمولة. تجربة مجانية 14 يومًا على متجري.',
    seoDescEn: 'Showcase cookware, homeware, and bridal home sets online with clean categories and zero commission. Start your 14-day free trial on Matjari.',
    heroLeadAr: 'محلات الأدوات المنزلية وجهاز العرايس تمتلك مئات الأصناف والأطقم، وإرسال عشرات الصور في المحادثات يرهق البائع والعميل. متجري يحول أصنافك إلى كتالوج إلكتروني منظم يستقبل الطلبات فورًا.',
    heroLeadEn: 'Homeware and bridal-prep shops carry hundreds of SKUs that are exhausting to quote over chat. Matjari turns your catalog into a structured online store ready for direct orders.',
    painPointsAr: [
      { title: 'كثرة الأصناف والأطقم وتفاوت الأسعار', detail: 'البحث داخل المحادثات عن سعر طقم جرانيت أو حافظات طعام مستحيل؛ الكتالوج المنظم بالأقسام يحل المشكلة جذريًا.' },
      { title: 'العرايس يفضّلن مقارنة الأصناف ومشاركة الرابط مع الأسرة', detail: 'وجود رابط لكل منتج وقسم يسمح للعميلة بمشاركة اختياراتها بسهولة وإتمام الطلب في أي وقت.' },
      { title: 'الحاجة لتحديث الأسعار والعروض بسرعة', detail: 'تعديل السعر من لوحة التحكم يظهر فورًا لكل العملاء بدل إرسال قوائم أسعار قديمة.' },
    ],
    painPointsEn: [
      { title: 'Hundreds of SKUs and sets with changing prices', detail: 'Categorized catalogs let shoppers browse cookware, storage, and decor without messaging for every price.' },
      { title: 'Shoppers share product links with family before buying', detail: 'Direct product links make family decision-making effortless and boost completed orders.' },
      { title: 'Frequent price updates and seasonal offers', detail: 'Update prices once in your dashboard and every visitor sees the latest offer immediately.' },
    ],
    readyVsCustomAr: {
      readyOption: 'متجري الجاهز: باقات تستوعب حتى 100 أو 300 أو 500 منتج (مع استيراد CSV في الفضية والذهبية)، تجربة 14 يومًا مجانًا، و0% عمولة.',
      customOption: 'لمعارض الأدوات المنزلية الكبرى التي تحتاج ربطًا مع الكاشير والباركود وفروع متعددة، نصمم متجرًا ونظام إدارة مخصصًا.',
    },
    readyVsCustomEn: {
      readyOption: 'Matjari Ready: plans for 100, 300, or 500 products (with CSV import on Silver/Gold), 14-day free trial, and 0% commission.',
      customOption: 'For large homeware showrooms needing POS/barcode sync across branches, we deliver a tailored e-commerce & inventory solution.',
    },
    workflowStepsAr: [
      'إنشاء أقسام واضحة (أطقم طبخ، تقديم وضيافة، تنظيم مطبخ، عروض العرايس).',
      'إضافة الأصناف يدويًا أو عبر ملف CSV في الباقات المتقدمة.',
      'نشر رابط المتجر على صفحة الفيسبوك وواتساب وداخل المعرض بـ QR Code.',
      'استقبال الطلبات وتجهيزها للشحن أو الاستلام من الفرع.',
    ],
    workflowStepsEn: [
      'Create clear categories (Cookware, Serving, Organizers, Bridal Bundles).',
      'Upload products manually or via CSV on Silver/Gold plans.',
      'Share your store link on Facebook, WhatsApp, and in-store QR displays.',
      'Receive and process orders cleanly for delivery or pickup.',
    ],
    capabilitiesAr: [
      'استيعاب حتى 500 منتج نشط مع استيراد CSV سريع',
      'تقسيم مرن للأقسام وأطقم العروض والخصومات',
      'رابط مختصر وQR Code وتجربة موبايل سريعة',
      'تصدير الطلبات وتقارير المبيعات في الباقة الذهبية',
    ],
    capabilitiesEn: [
      'Up to 500 active products with fast CSV import',
      'Flexible collections for bundles and seasonal sales',
      'Short links, QR codes, and fast mobile browsing',
      'Order export and sales reporting on the Gold plan',
    ],
    relatedServiceSlug: 'ecommerce-stores',
    relatedPortfolioSlugs: [],
    relatedToolSlugs: ['product-catalog-builder', 'inventory-excel-template', 'profit-margin-calculator'],
    primaryCtaAr: 'أنشئ متجر الأدوات المنزلية مجانًا',
    primaryCtaEn: 'Create Homeware Store Free',
    primaryHref: (locale) => `/${locale}/hub/stores?view=landing&utm_source=industry&utm_campaign=home-appliances`,
    secondaryCtaAr: 'جرّب منشئ الكتالوج المجاني',
    secondaryCtaEn: 'Try Free Catalog Builder',
    secondaryHref: (locale) => `/${locale}/tools/product-catalog-builder`,
    faqs: [
      {
        qAr: 'لدي أكثر من 200 صنف أدوات منزلية، هل أستطيع رفعها بسرعة؟',
        aAr: 'نعم، الباقة الفضية (350 ج.م) والذهبية (550 ج.م) تدعمان استيراد المنتجات عبر ملف CSV وتستوعبان حتى 300 و500 منتج نشط.',
        qEn: 'I have 200+ homeware SKUs — can I upload them quickly?',
        aEn: 'Yes, Silver (350 EGP) and Gold (550 EGP) plans support CSV product import for up to 300 and 500 active items.',
      },
    ],
  },
  {
    slug: 'electrical-supplies',
    clusterId: 'ecommerce',
    batch: 'batch_2',
    deliveryPath: 'ready_and_custom',
    deliveryBadgeAr: 'متجري جاهز + أنظمة مخصصة',
    deliveryBadgeEn: 'Matjari Ready + Custom Systems',
    nameAr: 'محلات الأدوات الكهربائية والإنارة',
    nameEn: 'Electrical Supplies & Lighting Shops',
    seoTitleAr: 'متجر إلكتروني لمحل أدوات كهربائية وإنارة في مصر | متجري من دعيدر',
    seoTitleEn: 'Online Store for Electrical & Lighting Shops in Egypt | Matjari',
    seoDescAr: 'اعرض النجف والليد والمفاتيح والأسلاك والمستلزمات الكهربائية في متجر إلكتروني منظم للتجزئة والفنيين بدون عمولة. تجربة مجانية 14 يومًا.',
    seoDescEn: 'Sell lighting, LED fixtures, switches, and electrical supplies online with organized categories and 0% commission. 14-day free trial.',
    heroLeadAr: 'العملاء والمهندسون والفنيون يبحثون عن مواصفات دقيقة (الوات، المقاس، لون الإضاءة، الماركة) وأسعار واضحة للإنارة والمستلزمات الكهربائية. متجري يوفر لك كتالوجًا سريعًا يسهل الطلب من الموبايل مباشرة.',
    heroLeadEn: 'Homeowners, engineers, and technicians need exact specs (wattage, color temperature, brand) and clear pricing. Matjari gives your lighting and electrical shop a fast mobile catalog.',
    painPointsAr: [
      { title: 'صعوبة شرح مواصفات اللمبات والنجف والمفاتيح في المكالمات', detail: 'كتابة المواصفات (الوات، لون الإضاءة، الضمان) بجانب الصورة تختصر وقت البيع وتمنع الأخطاء.' },
      { title: 'مقارنة العملاء للأسعار قبل زيارة المعرض', detail: 'وجود متجر منظم يبني ثقة العميل ويحول زوار البحث إلى طلبات مباشرة أو زيارات مؤكدة للفرع.' },
      { title: 'الحاجة لإصدار عروض أسعار للكميات والتشطيبات', detail: 'يمكنك الجمع بين متجري للطلب المباشر ومولد عروض الأسعار المجاني من دعيدر لطلبات التشطيبات.' },
    ],
    painPointsEn: [
      { title: 'Explaining wattage, specs, and warranties over phone calls', detail: 'Listing specs beside clear photos saves staff time and prevents mismatched orders.' },
      { title: 'Shoppers comparing prices before visiting showrooms', detail: 'A structured online catalog captures high-intent searchers and converts them directly.' },
      { title: 'Quoting full apartment/site finishing packages', detail: 'Combine Matjari direct checkout with Daidar free quotation generator for bulk finishing orders.' },
    ],
    readyVsCustomAr: {
      readyOption: 'متجري الجاهز: عرض منظم لأقسام الإنارة والكهرباء حتى 500 منتج، استيراد CSV، تجربة 14 يومًا مجانًا، و0% عمولة على المبيعات.',
      customOption: 'لتجار الجملة ومستوردي الأدوات الكهربائية الذين يحتاجون شرائح أسعار للمقاولين وربط مخازن، نبني بوابة B2B ونظام إدارة مخصصًا.',
    },
    readyVsCustomEn: {
      readyOption: 'Matjari Ready: structured lighting & electrical storefront for up to 500 products with CSV import, 14-day free trial, and 0% commission.',
      customOption: 'For electrical wholesalers needing contractor price tiers and warehouse sync, we engineer a custom B2B portal & ERP.',
    },
    workflowStepsAr: [
      'تقسيم الأقسام (إضاءة ليد، نجف وديكور، مفاتيح وبرايز، كابلات ولوحات).',
      'إضافة المواصفات الفنية والضمان والسعر لكل صنف.',
      'مشاركة رابط المتجر مع المقاولين والفنيين وعملاء التشطيبات.',
      'استقبال الطلبات وتنسيق التوصيل للموقع أو الاستلام من المعرض.',
    ],
    workflowStepsEn: [
      'Organize categories (LED lighting, chandeliers, switches, cables & panels).',
      'Add technical specs, warranty terms, and pricing for each item.',
      'Share your store link with contractors, technicians, and finishing clients.',
      'Fulfill orders for site delivery or showroom pickup.',
    ],
    capabilitiesAr: [
      'تنظيم مئات الأصناف حسب الفئة والماركة',
      'دعم استيراد الأصناف بملف CSV في الباقات الفضية والذهبية',
      'رابط مختصر وQR Code على كروت المحل وفواتير البيع',
      '0% عمولة على المبيعات مع باقات شهرية بالجنيه المصري',
    ],
    capabilitiesEn: [
      'Organize hundreds of SKUs cleanly by category and brand',
      'Fast CSV product import on Silver and Gold plans',
      'Short links and QR codes for business cards and invoices',
      '0% sales commission with EGP monthly plans',
    ],
    relatedServiceSlug: 'ecommerce-stores',
    relatedPortfolioSlugs: [],
    relatedToolSlugs: ['quotation-generator', 'invoice-generator', 'inventory-excel-template'],
    primaryCtaAr: 'ابدأ متجر الأدوات الكهربائية مجانًا',
    primaryCtaEn: 'Start Electrical Store Free',
    primaryHref: (locale) => `/${locale}/hub/stores?view=landing&utm_source=industry&utm_campaign=electrical-supplies`,
    secondaryCtaAr: 'استخدم مولد عروض الأسعار مجانًا',
    secondaryCtaEn: 'Use Free Quotation Generator',
    secondaryHref: (locale) => `/${locale}/tools/quotation-generator`,
    faqs: [
      {
        qAr: 'هل يمكنني عرض منتجات الإنارة والكهرباء بمواصفاتها وصورها وتلقي الطلبات من الهاتف؟',
        aAr: 'نعم، منصة متجري تعمل بالكامل من الهاتف والكمبيوتر وتتيح إضافة المواصفات والصور وتلقي إشعارات الطلبات فورًا.',
        qEn: 'Can I list lighting specs and manage incoming orders from my phone?',
        aEn: 'Yes, Matjari works smoothly on both mobile and desktop with instant order management.',
      },
    ],
  },
  {
    slug: 'home-business',
    clusterId: 'ecommerce',
    batch: 'batch_2',
    deliveryPath: 'ready_and_custom',
    deliveryBadgeAr: 'الأمثل للمشروعات المنزلية',
    deliveryBadgeEn: 'Ideal for Home Businesses',
    nameAr: 'المشروعات المنزلية والهاند ميد',
    nameEn: 'Home Businesses & Handmade Brands',
    seoTitleAr: 'متجر إلكتروني للمشروعات المنزلية والهاند ميد في مصر | متجري 200 ج.م',
    seoTitleEn: 'Online Store for Home Businesses & Handmade Brands in Egypt | Matjari',
    seoDescAr: 'ابدأ متجرك الإلكتروني لمشروعك المنزلي أو الهاند ميد بدون برمجة وبدون دفع مقدم — تجربة مجانية 14 يومًا، رابط وQR، واشتراك 200 ج.م/شهر بدون عمولة.',
    seoDescEn: 'Launch your home business or handmade online store with zero coding and no upfront payment — 14-day free trial, short link & QR, 200 EGP/month with 0% commission.',
    heroLeadAr: 'أصحاب المشروعات المنزلية والهاند ميد يضيعون ساعات يوميًا في الرد على رسائل «بكام؟» وإرسال الصور على واتساب وإنستغرام. متجري يعطيك متجرًا احترافيًا جاهزًا في دقائق لتفرّغ وقتك للإنتاج والبيع.',
    heroLeadEn: 'Home business and handmade creators lose hours every day answering "how much?" DMs. Matjari gives you a polished online store in minutes so you can focus on crafting and growing.',
    painPointsAr: [
      { title: 'إرهاق الرد اليدوي على نفس الأسئلة في واتساب وإنستغرام', detail: 'بدل إرسال 20 صورة لكل عميل، أرسل رابط متجرك مرة واحدة فيتصفح العميل ويطلب بنفسه.' },
      { title: 'الميزانية المحدودة في بداية المشروع', detail: 'تجربة 14 يومًا مجانًا بدون دفع مقدم ولا خصم تلقائي، وبعدها 200 ج.م شهريًا فقط بدون أي عمولة على مبيعاتك.' },
      { title: 'الحاجة لمظهر احترافي يبني ثقة المشتري من أول زيارة', detail: '5 تصميمات احترافية جاهزة تجعل مشروعك المنزلي يظهر كعلامة تجارية موثوقة.' },
    ],
    painPointsEn: [
      { title: 'Exhausting manual DM replies on WhatsApp & Instagram', detail: 'Send one clean store link instead of 20 photos — customers browse and order themselves.' },
      { title: 'Tight early-stage budget', detail: '14-day free trial with no upfront card or auto-charge, then just 200 EGP/month with 0% commission.' },
      { title: 'Looking trustworthy from day one', detail: '5 refined themes make your handmade brand look established and credible immediately.' },
    ],
    readyVsCustomAr: {
      readyOption: 'الباقة الأساسية في متجري (200 ج.م/شهر، 100 منتج، 5 ثيمات، 0% عمولة، 14 يومًا تجربة مجانية) هي أنسب بداية لأي مشروع منزلي في مصر.',
      customOption: 'عندما يكبر مشروعك ويحتاج تخصيصات متقدمة أو ربطًا مع شركات الشحن والمخازن، فريق دعيدر يطور لك المتجر المخصص بسهولة.',
    },
    readyVsCustomEn: {
      readyOption: 'Matjari Basic (200 EGP/month, 100 products, 5 themes, 0% commission, 14-day free trial) is built specifically for growing home businesses.',
      customOption: 'When your brand scales and needs bespoke shipping or inventory workflows, Daidar engineers can upgrade you seamlessly.',
    },
    workflowStepsAr: [
      'سجّل بحساب Google أو بريدك الإلكتروني وأنشئ متجرك مجانًا في دقائق.',
      'اختر التصميم الأنسب من 5 ثيمات وارفع منتجاتك بصورها وأسعارها.',
      'ضع رابط المتجر في بايو إنستغرام وفيسبوك وحالة واتساب.',
      'استقبل الطلبات منظمة بدون عمولة وابدأ البيع بثقة.',
    ],
    workflowStepsEn: [
      'Sign up with Google or email and launch your store free in minutes.',
      'Pick one of 5 themes and upload your products with photos and prices.',
      'Add your store link to Instagram bio, Facebook page, and WhatsApp status.',
      'Receive organized orders with zero commission and grow confidently.',
    ],
    capabilitiesAr: [
      'تجربة مجانية 14 يومًا بدون دفع مقدم أو خصم تلقائي',
      '200 جنيه مصري شهريًا فقط مع 0% عمولة على المبيعات',
      'إدارة كاملة من الموبايل مع رابط مختصر وQR Code',
      'تثبيت المتجر كتطبيق على الهاتف والكمبيوتر (PWA)',
    ],
    capabilitiesEn: [
      '14-day free trial with no upfront payment or auto-renewal',
      'Just 200 EGP/month with 0% sales commission',
      'Full mobile management with short link and QR code',
      'Installable as a PWA app on phones and desktops',
    ],
    relatedServiceSlug: 'ecommerce-stores',
    relatedPortfolioSlugs: [],
    relatedToolSlugs: ['expense-budget-tracker', 'profit-margin-calculator', 'whatsapp-link-generator'],
    primaryCtaAr: 'ابدأ متجر مشروعك المنزلي مجانًا',
    primaryCtaEn: 'Start Your Home Business Store Free',
    primaryHref: (locale) => `/${locale}/hub/stores?view=landing&utm_source=industry&utm_campaign=home-business`,
    secondaryCtaAr: 'احسب مصروفات وأرباح مشروعك',
    secondaryCtaEn: 'Track Project Budget & Profit',
    secondaryHref: (locale) => `/${locale}/tools/expense-budget-tracker`,
    faqs: [
      {
        qAr: 'هل يتم خصم أي مبلغ تلقائيًا بعد انتهاء الـ 14 يومًا المجانية؟',
        aAr: 'لا، التجربة المجانية بدون دفع مقدم وبدون خصم تلقائي؛ تختار الاشتراك بنفسك فقط عندما تتأكد أن متجري مناسب لمشروعك.',
        qEn: 'Will I be charged automatically after the 14-day free trial?',
        aEn: 'No. There is no upfront card and no automatic charge — you only subscribe if you decide Matjari fits your business.',
      },
      {
        qAr: 'هل أحتاج خبرة برمجية لإدارة المتجر؟',
        aAr: 'لا تحتاج أي خبرة برمجية؛ إضافة المنتجات وتعديل الأسعار ومتابعة الطلبات تتم بسهولة من موبايلك بالعربي.',
        qEn: 'Do I need any coding skills to run the store?',
        aEn: 'None at all — adding products, updating prices, and managing orders is completely visual and mobile-friendly.',
      },
    ],
  },
  {
    slug: 'groceries-food',
    clusterId: 'ecommerce',
    batch: 'batch_2',
    deliveryPath: 'ready_and_custom',
    deliveryBadgeAr: 'متجري جاهز + تخصيص للتوصيل',
    deliveryBadgeEn: 'Matjari Ready + Local Delivery',
    nameAr: 'محلات المواد الغذائية والسوبر ماركت',
    nameEn: 'Groceries, Food & Mini-Market Shops',
    seoTitleAr: 'متجر إلكتروني لمحل مواد غذائية وسوبر ماركت في مصر | متجري من دعيدر',
    seoTitleEn: 'Online Store for Grocery & Food Shops in Egypt | Matjari by Daidar',
    seoDescAr: 'استقبل طلبات التوصيل المنزلي لمحل المواد الغذائية أو السوبر ماركت أو العطارة عبر متجر إلكتروني منظم وسريع بدون عمولة على الطلبات.',
    seoDescEn: 'Accept neighborhood delivery orders for groceries, specialty foods, and mini-markets via a fast mobile storefront with 0% commission.',
    heroLeadAr: 'تلقي طلبات السوبر ماركت والعطارة والمخبوزات عبر مكالمات الهاتف ورسائل واتساب الطويلة يؤدي لنسيان أصناف وتكرار مراجعة الأسعار. مع متجري يختار العميل طلباته بنفسه من قائمة منظمة وتصلك الفاتورة واضحة للتجهيز والتوصيل.',
    heroLeadEn: 'Taking grocery, spice, or bakery orders over lengthy phone calls and WhatsApp lists causes missed items and price confusion. With Matjari, shoppers pick items cleanly and send ready-to-pack orders.',
    painPointsAr: [
      { title: 'قوائم طلبات طويلة وغير مرتبة على واتساب', detail: 'العميل يكتب 15 صنفًا في رسالة عشوائية، بينما سلة المتجر ترتب الأصناف بالكمية والسعر الإجمالي تلقائيًا.' },
      { title: 'تغير أسعار السلع الغذائية والعروض الأسبوعية باستمرار', detail: 'تحديث السعر أو إخفاء صنف غير متوفر من لوحة التحكم يظهر فورًا لكل العملاء بدون إعادة شرح.' },
      { title: 'عمولات تطبيقات التوصيل العالية تلتهم هامش ربح التجزئة', detail: 'مع متجري تحفظ علاقتك المباشرة بعملاء المنطقة وتدفع اشتراكًا شهريًا ثابتًا (يبدأ من 200 ج.م) بـ 0% عمولة.' },
    ],
    painPointsEn: [
      { title: 'Messy 15-item WhatsApp grocery lists', detail: 'A structured cart organizes quantities, items, and totals automatically for faster packing.' },
      { title: 'Weekly price changes and out-of-stock items', detail: 'Update prices once in your dashboard so every neighborhood customer sees live pricing.' },
      { title: 'High delivery-app commissions hurting grocery margins', detail: 'Own your neighborhood customer list with 0% sales commission from 200 EGP/month.' },
    ],
    readyVsCustomAr: {
      readyOption: 'متجري الجاهز: أطلق متجر المواد الغذائية أو العطارة أو المنتجات العضوية خلال دقائق (حتى 500 صنف + استيراد CSV في الفضية والذهبية) وتثبيت PWA على هاتف العميل لإعادة الطلب الأسبوعي.',
      customOption: 'لسلاسل السوبر ماركت متعددة الفروع التي تحتاج ربطًا مباشرًا مع الكاشير والباركود ومناطق التوصيل، نبني نظامًا مخصصًا.',
    },
    readyVsCustomEn: {
      readyOption: 'Matjari Ready: launch your grocery, organic, or spice shop in minutes (up to 500 items + CSV import) with PWA install for weekly repeat orders.',
      customOption: 'For multi-branch supermarkets needing live POS/barcode sync and delivery-zone rules, we build custom systems.',
    },
    workflowStepsAr: [
      'تقسيم الأصناف (بقالة أساسية، ألبان وأجبان، عطارة وبهارات، عروض الأسبوع).',
      'رفع الأصناف بسرعة مع تحديد الأسعار والأوزان (ربع/نصف/كيلو) بوضوح.',
      'توزيع كروت QR Code مع طلبات الدليفري ليثبّت العميل المتجر على هاتفه.',
      'استقبال الطلبات مرتبة وتجهيزها للتوصيل السريع داخل منطقتك.',
    ],
    workflowStepsEn: [
      'Organize aisles (Pantry, Dairy, Spices, Weekly Specials).',
      'List clear weights and prices (250g / 500g / 1kg).',
      'Include QR cards inside delivery bags so regulars install your PWA store.',
      'Receive ready-to-pack orders for fast local dispatch.',
    ],
    capabilitiesAr: [
      'تثبيت المتجر كتطبيق PWA على موبايل العميل لسهولة الطلب الأسبوعي',
      'استيعاب حتى 500 صنف مع استيراد CSV في الباقات المتقدمة',
      '0% عمولة على الطلبات مقارنة بتطبيقات التوصيل',
      'رابط مختصر وQR Code لطباعته على الأكياس وواجهة المحل',
    ],
    capabilitiesEn: [
      'Installable PWA on customers’ phones for effortless weekly reorders',
      'Up to 500 SKUs with CSV import on Silver/Gold plans',
      '0% order commission compared to delivery marketplaces',
      'Short link & printable QR codes for bags and storefronts',
    ],
    relatedServiceSlug: 'ecommerce-stores',
    relatedPortfolioSlugs: [],
    relatedToolSlugs: ['profit-margin-calculator', 'inventory-excel-template', 'qr-code-generator'],
    primaryCtaAr: 'أنشئ متجر المواد الغذائية مجانًا',
    primaryCtaEn: 'Create Grocery Store Free',
    primaryHref: (locale) => `/${locale}/hub/stores?view=landing&utm_source=industry&utm_campaign=groceries-food`,
    secondaryCtaAr: 'استخدم نموذج جرد المخزون المجاني',
    secondaryCtaEn: 'Use Free Inventory Template',
    secondaryHref: (locale) => `/${locale}/tools/inventory-excel-template`,
    faqs: [
      {
        qAr: 'هل يناسب متجري محلات العطارة والمنتجات الغذائية البيتية والعضوية؟',
        aAr: 'نعم تمامًا؛ يدعم عرض الأوزان والعبوات والأسعار بوضوح، وتثبيت المتجر على هاتف العميل يسهّل إعادة الطلب أسبوعيًا بدون عمولة.',
        qEn: 'Does Matjari fit spice shops, organic foods, and local mini-markets?',
        aEn: 'Yes — clear packaging/weight listings and PWA phone installation make repeat neighborhood ordering effortless with 0% commission.',
      },
    ],
  },
  {
    slug: 'accessories-gifts',
    clusterId: 'ecommerce',
    batch: 'batch_2',
    deliveryPath: 'ready_and_custom',
    deliveryBadgeAr: 'متجري جاهز للبراندات والهدايا',
    deliveryBadgeEn: 'Matjari Ready for Gifts & Accessories',
    nameAr: 'محلات الإكسسوارات والهدايا والساعات',
    nameEn: 'Accessories, Watches & Gift Shops',
    seoTitleAr: 'متجر إلكتروني لمحل إكسسوارات وهدايا وساعات في مصر | متجري',
    seoTitleEn: 'Online Store for Accessories & Gift Shops in Egypt | Matjari',
    seoDescAr: 'اعرض الإكسسوارات والساعات وبوكسات الهدايا بأناقة في متجر إلكتروني سريع بتجربة مجانية 14 يومًا، 5 ثيمات، و0% عمولة على المبيعات.',
    seoDescEn: 'Showcase jewelry, watches, and gift boxes on an elegant mobile store in Egypt with a 14-day free trial, 5 themes, and 0% commission.',
    heroLeadAr: 'مشتري الهدايا والإكسسوارات يقرر سريعًا بناءً على جمال العرض ووضوح الصور والسعر. متجري يمنحك واجهة أنيقة تعرض قطعك وبوكسات الهدايا بوضوح وتحوّل زوار إنستغرام وتيك توك إلى طلبات فورية.',
    heroLeadEn: 'Gift and accessory shoppers buy visually and fast. Matjari gives your brand an elegant mobile storefront that converts Instagram and TikTok traffic into direct orders.',
    painPointsAr: [
      { title: 'تشابه القطع وصعوبة تتبع الموديل المطلوب في الشات', detail: 'العميل يأخذ لقطة شاشة غير واضحة ويسأل «بكام دي؟» — صفحة المنتج برابطها تحل المشكلة نهائيًا.' },
      { title: 'ذروة المبيعات في المواسم والمناسبات (أعياد، تخرج، فلانتين)', detail: 'تنظيم قسم خاص ببوكسات الهدايا الجاهزة يضاعف الطلبات خلال المواسم بدون ضغط على الرسائل.' },
      { title: 'تآكل الأرباح بسبب العمولات على القطع ذات السعر المتوسط', detail: 'الباقة الأساسية (200 ج.م/شهر بـ 0% عمولة) تحافظ على كامل ربحك من كل قطعة أو بوكس هدايا.' },
    ],
    painPointsEn: [
      { title: 'Blurry chat screenshots asking "how much is this?"', detail: 'Direct product pages with clean photos and pricing eliminate guesswork.' },
      { title: 'Seasonal gifting spikes overwhelming DMs', detail: 'Dedicated gift-box categories absorb holiday demand smoothly.' },
      { title: 'Per-order commissions squeezing mid-ticket item margins', detail: 'Flat 200 EGP/month pricing with 0% commission keeps your margins intact.' },
    ],
    readyVsCustomAr: {
      readyOption: 'متجري الجاهز: 5 ثيمات أنيقة مناسبة للإكسسوارات والهدايا، تجربة 14 يومًا مجانًا بدون دفع مقدم، رابط مختصر وQR، و0% عمولة.',
      customOption: 'للبراندات التي تحتاج أداة تخصيص حفر الأسماء على الهدايا أو تجميع البوكس خطوة بخطوة، نبني متجرًا مخصصًا بالكامل.',
    },
    readyVsCustomEn: {
      readyOption: 'Matjari Ready: 5 sleek themes ideal for jewelry & gifts, 14-day free trial with no upfront payment, short link & QR, 0% commission.',
      customOption: 'For brands needing custom engraving previews or step-by-step gift-box builders, we engineer a bespoke storefront.',
    },
    workflowStepsAr: [
      'تقسيم المتجر (ساعات، إكسسوارات فضة/ستانلس، نظارات، بوكسات هدايا جاهزة).',
      'إضافة صور عالية الوضوح وتوضيح خامة القطعة وتفاصيل التغليف.',
      'ربط المتجر مباشرة بحسابات إنستغرام وتيك توك وحملات الإعلانات.',
      'استقبال الطلبات وتأكيد التغليف والشحن بسهولة من لوحة التحكم.',
    ],
    workflowStepsEn: [
      'Organize collections (Watches, Jewelry, Eyewear, Ready Gift Boxes).',
      'Upload crisp photos with material and gift-wrapping details.',
      'Link your store from Instagram, TikTok, and paid ads.',
      'Process gift orders smoothly from one clean dashboard.',
    ],
    capabilitiesAr: [
      '5 تصميمات جذابة تبرز التفاصيل الدقيقة للإكسسوارات والهدايا',
      'عروض الباقات والبوكسات الجاهزة لرفع متوسط قيمة السلة',
      '0% عمولة على المبيعات مع باقات شهرية تبدأ من 200 ج.م',
      'رابط خاص وQR Code على علب وكروت الهدايا لتكرار الشراء',
    ],
    capabilitiesEn: [
      '5 visual themes highlighting fine accessory and gift details',
      'Bundle and gift-box categorization to lift average order value',
      '0% sales commission starting at 200 EGP/month',
      'Short links and QR codes on gift cards to drive repeat buyers',
    ],
    relatedServiceSlug: 'ecommerce-stores',
    relatedPortfolioSlugs: [],
    relatedToolSlugs: ['discount-offer-calculator', 'whatsapp-link-generator', 'qr-code-generator'],
    primaryCtaAr: 'ابدأ متجر الإكسسوارات والهدايا مجانًا',
    primaryCtaEn: 'Launch Accessories Store Free',
    primaryHref: (locale) => `/${locale}/hub/stores?view=landing&utm_source=industry&utm_campaign=accessories-gifts`,
    secondaryCtaAr: 'احسب عروض البوكسات والخصومات',
    secondaryCtaEn: 'Calculate Bundle Offers',
    secondaryHref: (locale) => `/${locale}/tools/discount-offer-calculator`,
    faqs: [
      {
        qAr: 'هل أستطيع إضافة عروض البوكسات (قطعتين أو 3 معًا) داخل متجري؟',
        aAr: 'نعم، يمكنك إنشاء قسم مخصص لبوكسات الهدايا والعروض وإضافة صور البوكس والسعر المخفض مباشرة.',
        qEn: 'Can I sell curated gift bundles inside Matjari?',
        aEn: 'Yes — create a dedicated Gift Boxes collection with bundle photos and special pricing.',
      },
    ],
  },
]

export function getIndustryBySlug(slug: string): IndustrySolution | undefined {
  return INDUSTRY_SOLUTIONS.find((item) => item.slug === slug)
}
