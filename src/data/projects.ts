import type { Project } from '@/types'

/**
 * المشاريع الفعلية للعملاء — مصدر افتراضي قابل للتعديل والترتيب والإضافة من لوحة الأدمن (/admin)
 * Real client portfolio projects — editable, reorderable, and extensible live from /admin without code edits.
 */
export const projects: Project[] = [
  {
    id: 'al-saha-travel-web',
    slug: 'al-saha-travel-web',
    category: 'booking',
    showcaseType: 'web_mock',
    deliveryStatus: 'completed',
    status: 'published',
    featured: true,
    isOwnProduct: false,
    order: 1,
    titleAr: 'الساحة ترافل — الموقع ونظام الحجوزات الإلكتروني',
    titleEn: 'Al-Saha Travel — Online Booking Platform',
    clientNameAr: 'شركة الساحة ترافل للحج والعمرة',
    clientNameEn: 'Al-Saha Travel',
    logo: null,
    descriptionAr:
      'منصة إلكترونية لشركة الساحة ترافل للحج والعمرة لتصفح البرامج والرحلات والحجز الإلكتروني ومتابعة الطلبات والمدفوعات من لوحة تحكم مركزية.',
    descriptionEn:
      'An online Hajj & Umrah booking platform for Al-Saha Travel enabling travelers to browse programs, reserve seats, track orders and receipts, and manage operations centrally.',
    longDescriptionAr:
      'منصة إلكترونية متكاملة طوّرتها دعيدر لشركة الساحة ترافل للحج والعمرة، تجمع بين واجهة احترافية للعملاء باللغتين العربية والإنجليزية ونظام حجوزات مركزي لإدارة البرامج والمقاعد والطلبات والمدفوعات بوضوح وانضباط.',
    longDescriptionEn:
      'A complete bilingual booking platform built by Daidar for Al-Saha Travel, uniting a calm customer-facing Hajj & Umrah storefront with a central reservation engine for programs, seats, payment receipts, and operational status tracking.',
    challengeAr:
      'تعدد برامج الحج والعمرة واختلاف الفنادق والمواعيد، مع حاجة الشركة إلى منع تعارض حجز المقاعد وتنظيم متابعة طلبات العملاء وإيصالات الدفع بدلًا من الاعتماد على الرسائل المتفرقة.',
    challengeEn:
      'Managing multiple Hajj and Umrah programs, hotels, and departure dates while preventing concurrent seat conflicts and centralizing customer requests and payment receipts.',
    solutionAr:
      'تطوير موقع ثنائي اللغة (عربي/إنجليزي) مربوط بنظام حجز إلكتروني يدعم حسابات العملاء، الحجز المؤقت للمقاعد ومنع الحجز المتزامن، رفع إيصالات الدفع، ولوحة تحكم إدارية لمتابعة الطلبات والمجموعات.',
    solutionEn:
      'Built a responsive AR/EN web platform powered by a central booking engine with customer accounts, temporary seat holds with concurrency protection, payment receipt uploads, and an administrative operations dashboard.',
    businessValueAr:
      'يمنح العملاء تجربة واضحة لاستعراض البرامج والحجز ومتابعة طلباتهم ومبالغهم المتبقية، ويوفّر لفريق الشركة رؤية موحدة لكل الحجوزات والمقاعد المتاحة وحالات الدفع.',
    businessValueEn:
      'Gives travelers clear visibility over programs, bookings, and remaining balances while giving the operations team a single control center for seat availability and payment reviews.',
    technologiesAr: ['Next.js', 'TypeScript', 'Tailwind CSS', 'دعم عربي وإنجليزي RTL/LTR', 'نظام حجز مقاعد متزامن'],
    technologiesEn: ['Next.js', 'TypeScript', 'Tailwind CSS', 'Bilingual RTL/LTR', 'Concurrent Seat Locking'],
    featuresAr: [
      'عرض برامج الحج والعمرة وتفاصيل الفنادق والخدمات والمواعيد',
      'تسجيل حسابات العملاء والحجز الإلكتروني ومتابعة حالة الطلب',
      'إدارة المقاعد المتاحة والحجز المؤقت ومنع الحجز المتزامن وتحرير المقاعد تلقائيًا',
      'متابعة المدفوعات والمبالغ المتبقية ورفع إيصالات الدفع ومراجعتها إداريًا',
      'دعم اللغتين العربية والإنجليزية وتوافق كامل مع الموبايل والكمبيوتر',
      'لوحة تحكم وإحصائيات إدارية لإدارة البرامج والطلبات والإلغاءات',
    ],
    featuresEn: [
      'Hajj & Umrah program catalog with hotels, dates, services, and pricing policy',
      'Customer accounts, online booking flow, and real-time order status tracking',
      'Seat availability management with temporary holds, concurrency guard, and expiry release',
      'Payment balance tracking, receipt uploads, and admin payment confirmation',
      'Full Arabic & English (RTL/LTR) support across mobile and desktop',
      'Admin operations dashboard for programs, bookings, cancellations, and stats',
    ],
    image: '/portfolio/alsaha-web-desktop.webp',
    gallery: [
      {
        id: 'alsaha-web-1',
        url: '/portfolio/alsaha-web-desktop.webp',
        captionAr: 'الصفحة الرئيسية وعرض برامج الحج والعمرة على سطح المكتب',
        captionEn: 'Homepage & Hajj/Umrah programs catalog on desktop',
        kind: 'desktop',
      },
      {
        id: 'alsaha-web-2',
        url: '/portfolio/alsaha-web-mobile.webp',
        captionAr: 'تجربة تصفح العميل والحجز على الموبايل',
        captionEn: 'Mobile customer browsing & booking experience',
        kind: 'mobile',
      },
      {
        id: 'alsaha-web-3',
        url: '/portfolio/alsaha-uploaded.webp',
        captionAr: 'واجهة منصة الساحة ترافل الموثّقة',
        captionEn: 'Verified Al-Saha Travel platform showcase view',
        kind: 'screen',
      },
    ],
    link: 'https://www.alsahatravel.com/ar',
    demoLink: null,
    extraLinks: [],
    relatedIds: ['al-saha-travel-desktop'],
    relatedServiceSlug: 'booking-systems',
    hasRealScreenshots: true,
    seoTitleAr: 'الساحة ترافل — موقع ونظام حجوزات الحج والعمرة | أعمال دعيدر',
    seoTitleEn: 'Al-Saha Travel — Online Hajj & Umrah Booking Platform | Daidar',
    seoDescriptionAr:
      'دراسة عمل لموقع ونظام الحجوزات الإلكتروني لشركة الساحة ترافل للحج والعمرة مع إدارة المقاعد والطلبات وإيصالات الدفع.',
    seoDescriptionEn:
      'Case study of Al-Saha Travel bilingual online booking platform with seat holds, order tracking, and payment review.',
  },
  {
    id: 'al-saha-travel-desktop',
    slug: 'al-saha-travel-desktop',
    category: 'desktop',
    showcaseType: 'desktop_mock',
    deliveryStatus: 'completed',
    status: 'published',
    featured: true,
    isOwnProduct: false,
    order: 2,
    titleAr: 'الساحة ترافل — تطبيق سطح المكتب لإدارة العمليات',
    titleEn: 'Al-Saha Travel — Desktop Management System',
    clientNameAr: 'شركة الساحة ترافل للحج والعمرة',
    clientNameEn: 'Al-Saha Travel',
    logo: null,
    descriptionAr:
      'تطبيق Windows مستقل لإدارة العمليات اليومية لشركات الحج والعمرة: العملاء، الرحلات، تسكين الفنادق والغرف، الأقساط، والمستندات من مكان واحد.',
    descriptionEn:
      'A standalone Windows desktop application for daily Hajj & Umrah agency operations covering clients, trips, room allocation, installments, documents, and accounting.',
    longDescriptionAr:
      'تطبيق سطح مكتب مخصص يعمل على نظام Windows لإدارة التشغيل اليومي لشركة الساحة ترافل بشكل مستقل عن الموقع الإلكتروني، حيث ينظم ملفات المعتمرين، الرحلات، تسكين الغرف والفنادق، المدفوعات والأقساط، وحفظ صور ومستندات العملاء بدقة.',
    longDescriptionEn:
      'A dedicated Windows desktop management application built independently from the public website to organize pilgrim records, trips, hotel room assignments, payment installments, client documents, and operational accounts in one place.',
    challengeAr:
      'الاعتماد على الملفات الورقية وجداول متفرقة في متابعة بيانات المعتمرين وتسكين الغرف والأقساط يستهلك وقتًا طويلًا ويزيد احتمالية أخطاء التسجيل.',
    challengeEn:
      'Relying on paper files and disconnected spreadsheets for pilgrim records, room allocation, and payment installments slows down operations and increases data errors.',
    solutionAr:
      'بناء تطبيق Windows منظم يجمع ملفات العملاء والمستندات، إدارة الرحلات والبرامج، شاشة تسكين الغرف والفنادق، متابعة الأقساط والمبالغ المتبقية، والبحث الفوري والتقارير التشغيلية.',
    solutionEn:
      'Engineered a structured Windows desktop application unifying client profiles, document storage, trip management, rooming allocation, installment tracking, fast search, and operational summaries.',
    businessValueAr:
      'يقلّل الاعتماد على الملفات الورقية والجداول المتفرقة، ويوحّد بيانات المعتمرين والحجوزات وتسكين الغرف والحسابات في تطبيق سريع وسهل لفريق المكتب.',
    businessValueEn:
      'Reduces dependence on paper files and scattered spreadsheets by centralizing pilgrim data, room assignments, installments, and accounts inside a fast office desktop app.',
    technologiesAr: ['Windows Desktop App', 'Electron / TypeScript', 'SQLite محلي', 'إدارة ملفات ومستندات'],
    technologiesEn: ['Windows Desktop App', 'Electron / TypeScript', 'Local SQLite', 'Document Management'],
    featuresAr: [
      'إدارة بيانات العملاء وحفظ صور ومستندات المعتمرين',
      'إدارة الرحلات والبرامج والحجوزات مع بحث سريع',
      'إدارة الفنادق والغرف وشاشة تسكين العملاء داخل الغرف',
      'متابعة المدفوعات والمبالغ المتبقية وإدارة الأقساط',
      'متابعة الحسابات والتقارير والإحصائيات التشغيلية',
    ],
    featuresEn: [
      'Client profile management with photos and travel documents archive',
      'Trip, program, and reservation management with instant search',
      'Hotel and room inventory with dedicated client rooming screen',
      'Payment balance tracking and installment management',
      'Accounts overview and operational reporting',
    ],
    image: null,
    gallery: [],
    link: null,
    demoLink: null,
    extraLinks: [],
    relatedIds: ['al-saha-travel-web'],
    relatedServiceSlug: 'erp-crm-systems',
    hasRealScreenshots: false,
    seoTitleAr: 'تطبيق الساحة ترافل لسطح المكتب (Windows) | أعمال دعيدر',
    seoTitleEn: 'Al-Saha Travel — Windows Desktop Management System | Daidar',
    seoDescriptionAr:
      'تطبيق Windows مستقل لإدارة عمليات شركات الحج والعمرة: العملاء، الرحلات، تسكين الغرف، الأقساط، والمستندات.',
    seoDescriptionEn:
      'Standalone Windows desktop software for Hajj & Umrah agencies managing clients, room allocation, installments, and accounts.',
  },
  {
    id: 'nilelink-logistics',
    slug: 'nilelink-logistics',
    category: 'website',
    showcaseType: 'web_mock',
    deliveryStatus: 'completed',
    status: 'published',
    featured: true,
    isOwnProduct: false,
    order: 3,
    titleAr: 'NileLink Logistics — الموقع وبوابة العملاء',
    titleEn: 'NileLink Logistics — Corporate Website & Customer Portal',
    clientNameAr: 'NileLink Logistics',
    clientNameEn: 'NileLink Logistics',
    logo: null,
    descriptionAr:
      'موقع إلكتروني متعدد اللغات وبوابة خدمات متكاملة لشركة شحن ولوجستيات دولية: شحن بحري وجوي وبري، طلب عروض الأسعار، تتبع الشحنات، وبوابة عملاء.',
    descriptionEn:
      'Multilingual corporate website and customer portal for an international freight forwarding & logistics company featuring sea/air/land services, quote requests, and shipment tracking.',
    longDescriptionAr:
      'واجهة رقمية وبوابة خدمات احترافية لشركة NileLink Logistics المتخصصة في الشحن البحري والجوي والبري والتخليص الجمركي، تجمع بين العرض التسويقي ثنائي اللغة (عربي/إنجليزي) ونماذج طلب عروض الأسعار وتتبع الشحنات وإدارة المستندات.',
    longDescriptionEn:
      'A corporate web platform and service portal for NileLink Logistics covering sea, air, and land freight forwarding, bilingual AR/EN presentation, quotation workflows, shipment tracking, document management, and administrative oversight.',
    challengeAr:
      'تقديم خدمات شحن دولية متعددة التفاصيل لجمهور عربي وإنجليزي بصورة واضحة، مع تسهيل طلب عروض الأسعار ومتابعة الشحنات والمستندات في مكان موحد.',
    challengeEn:
      'Presenting complex international freight services clearly in both Arabic and English while streamlining quotation requests, shipment tracking, and client document access.',
    solutionAr:
      'تصميم وتطوير موقع متجاوب بالكامل (RTL/LTR) يضم صفحات الخدمات، نموذج طلب عرض سعر منظم، شريط تتبع الحاويات وبوالص الشحن، وبوابة عملاء ولوحة تحكم إدارية.',
    solutionEn:
      'Built a fully responsive RTL/LTR website with structured service pages, instant quote request flow, container/B/L tracking bar, customer portal sign-in, and an administrative management dashboard.',
    businessValueAr:
      'يعكس هوية احترافية موثوقة أمام العملاء والشركاء الدوليين ويسرّع استقبال طلبات عروض الأسعار وتنظيم تواصل العملاء مع فريق التشغيل.',
    businessValueEn:
      'Establishes a credible international logistics presence while simplifying quote intake and organizing customer communication and documents.',
    technologiesAr: ['Next.js', 'TypeScript', 'Tailwind CSS', 'دعم متعدد اللغات RTL/LTR', 'بوابة عملاء ولوحة تحكم'],
    technologiesEn: ['Next.js', 'TypeScript', 'Tailwind CSS', 'Multilingual RTL/LTR', 'Customer Portal & Admin'],
    featuresAr: [
      'عرض تفصيلي لخدمات الشحن البحري والجوي والبري والتخليص الجمركي',
      'دعم كامل للغتين العربية والإنجليزية مع توافق تام للموبايل والكمبيوتر',
      'استقبال طلبات عروض الأسعار وإدارة طلبات ومستندات العملاء',
      'بوابة إلكترونية للعملاء ولوحة تحكم وتقارير وإحصائيات إدارية',
    ],
    featuresEn: [
      'Structured presentation of sea, air, land freight, and customs clearance',
      'Full Arabic & English RTL/LTR experience across mobile and desktop',
      'Streamlined quotation intake, client request tracking, and document management',
      'Customer portal access with administrative dashboard and site statistics',
    ],
    image: '/portfolio/nilelink-web-desktop.webp',
    gallery: [
      {
        id: 'nilelink-1',
        url: '/portfolio/nilelink-web-desktop.webp',
        captionAr: 'الصفحة الرئيسية وشريط تتبع الشحنات وطلب عرض السعر على سطح المكتب',
        captionEn: 'Desktop homepage with shipment tracking bar and quote CTA',
        kind: 'desktop',
      },
      {
        id: 'nilelink-2',
        url: '/portfolio/nilelink-web-mobile.webp',
        captionAr: 'تجربة تصفح الموقع على الموبايل',
        captionEn: 'Responsive mobile experience',
        kind: 'mobile',
      },
    ],
    link: 'https://nilelinklogistics.com',
    demoLink: null,
    extraLinks: [],
    relatedIds: [],
    relatedServiceSlug: 'websites',
    hasRealScreenshots: true,
    seoTitleAr: 'NileLink Logistics — موقع وبوابة شركة شحن دولي | أعمال دعيدر',
    seoTitleEn: 'NileLink Logistics — Freight Website & Customer Portal | Daidar',
    seoDescriptionAr:
      'موقع إلكتروني ثنائي اللغة وبوابة عملاء لشركة NileLink Logistics للشحن البحري والجوي والبري وطلب عروض الأسعار.',
    seoDescriptionEn:
      'Bilingual website and customer portal for NileLink Logistics supporting sea/air/land freight quotes and tracking.',
  },
  {
    id: 'etqan-website',
    slug: 'etqan-website',
    category: 'education',
    showcaseType: 'web_mock',
    deliveryStatus: 'completed',
    status: 'published',
    featured: true,
    isOwnProduct: false,
    order: 4,
    titleAr: 'أكاديمية إتقان — الموقع الإلكتروني التعليمي',
    titleEn: 'Etqan Quran Academy — Educational Website',
    clientNameAr: 'أكاديمية إتقان للقرآن الكريم',
    clientNameEn: 'Itqaan Quran Academy',
    logo: null,
    descriptionAr:
      'موقع إلكتروني لأكاديمية إتقان لتعليم القرآن الكريم والتجويد، يعرض البرامج والباقات بالجنيه والدولار ويسهّل اختيار الباقة وإرسال طلب الاشتراك.',
    descriptionEn:
      'Bilingual educational website for Etqan Quran Academy showcasing Quran & Tajweed programs, EGP/USD pricing tiers, package selection, and enrollment requests.',
    longDescriptionAr:
      'موقع تعليمي هادئ ومتقن الهوية لأكاديمية إتقان للقرآن الكريم وعلوم التجويد، يتيح للطلاب وأولياء الأمور في مصر والخارج تصفح البرامج والباقات باللغتين العربية والإنجليزية، التبديل بين الجنيه المصري والدولار، وحساب قيمة الاشتراك والتواصل المباشر مع الأكاديمية.',
    longDescriptionEn:
      'A calm, identity-faithful educational website for Etqan Quran Academy allowing students and parents to browse Quran memorization and Tajweed programs in Arabic and English, switch between EGP and USD pricing, estimate subscriptions, and submit enrollment requests.',
    challengeAr:
      'تقديم برامج التحفيظ والتجويد وتوضيح الباقات للطلاب داخل مصر وخارجها بعملتين مختلفتين (الجنيه والدولار) ضمن تجربة سهلة لولي الأمر على الموبايل.',
    challengeEn:
      'Presenting Quran & Tajweed curricula and dual-currency (EGP/USD) subscription plans clearly to local and international families with a frictionless mobile enrollment flow.',
    solutionAr:
      'بناء موقع متجاوب يحافظ على الهوية البصرية الوقورة للأكاديمية بدون صور أشخاص، مع عرض البرامج والباقات، تبديل العملة واللغة، حساب الاشتراك، وإرسال طلب التسجيل.',
    solutionEn:
      'Designed and built a responsive bilingual website preserving the academy visual identity without human portraits, featuring curriculum pages, EGP/USD toggle, subscription calculation, and direct enrollment requests.',
    businessValueAr:
      'يساعد أولياء الأمور والطلاب على فهم البرامج والأسعار بوضوح من أول زيارة، ويحوّل الاستفسارات إلى طلبات اشتراك منظمة.',
    businessValueEn:
      'Helps parents and students compare programs and plans effortlessly on first visit and turns inquiries into structured enrollment requests.',
    technologiesAr: ['Next.js', 'TypeScript', 'Tailwind CSS', 'دعم عربي وإنجليزي', 'تبديل عملة EGP/USD'],
    technologiesEn: ['Next.js', 'TypeScript', 'Tailwind CSS', 'AR/EN Bilingual', 'EGP / USD Currency Switcher'],
    featuresAr: [
      'عرض برامج حفظ القرآن الكريم ودورات التجويد والباقات التعليمية',
      'دعم العربية والإنجليزية وعرض الأسعار بالجنيه المصري والدولار',
      'اختيار الباقة وعدد الطلاب وحساب قيمة الاشتراك وإرسال طلب التسجيل',
      'توافق كامل مع الموبايل والكمبيوتر مع الحفاظ على هوية الأكاديمية',
    ],
    featuresEn: [
      'Quran memorization programs, Tajweed courses, and structured learning packages',
      'Arabic & English support with EGP and USD currency pricing',
      'Package and student count selection with subscription calculator and enrollment request',
      'Responsive mobile and desktop design faithful to the academy brand',
    ],
    image: '/portfolio/etqan-web-desktop.webp',
    gallery: [
      {
        id: 'etqan-web-1',
        url: '/portfolio/etqan-web-desktop.webp',
        captionAr: 'الصفحة الرئيسية لأكاديمية إتقان مع مبدّل اللغة والعملة على سطح المكتب',
        captionEn: 'Etqan Academy desktop homepage with AR/EN and EGP/USD toggles',
        kind: 'desktop',
      },
      {
        id: 'etqan-web-2',
        url: '/portfolio/etqan-web-mobile.webp',
        captionAr: 'عرض الموقع وتجربة التصفح على الهاتف المحمول',
        captionEn: 'Mobile browsing experience',
        kind: 'mobile',
      },
      {
        id: 'etqan-web-3',
        url: '/portfolio/etqan-uploaded.webp',
        captionAr: 'واجهة عرض أكاديمية إتقان الموثّقة',
        captionEn: 'Verified Etqan Academy showcase view',
        kind: 'screen',
      },
    ],
    link: 'https://itqanquranacademy.com/',
    demoLink: null,
    extraLinks: [],
    relatedIds: ['etqan-management-system'],
    relatedServiceSlug: 'websites',
    hasRealScreenshots: true,
    seoTitleAr: 'أكاديمية إتقان للقرآن الكريم — الموقع التعليمي | أعمال دعيدر',
    seoTitleEn: 'Etqan Quran Academy — Educational Website | Daidar Solutions',
    seoDescriptionAr:
      'موقع إلكتروني ثنائي اللغة لأكاديمية إتقان لتعليم القرآن الكريم والتجويد مع عرض الباقات بالجنيه والدولار وطلب الاشتراك.',
    seoDescriptionEn:
      'Bilingual educational website for Etqan Quran Academy featuring programs, EGP/USD packages, and enrollment requests.',
  },
  {
    id: 'spark-engineering-erp',
    slug: 'spark-engineering-erp',
    category: 'system',
    showcaseType: 'dashboard_mock',
    deliveryStatus: 'completed',
    status: 'published',
    featured: true,
    isOwnProduct: false,
    order: 5,
    titleAr: 'Spark Engineering ERP — نظام إدارة المقاولات والمشاريع',
    titleEn: 'Spark Engineering ERP — Construction Management System',
    clientNameAr: 'Spark Engineering',
    clientNameEn: 'Spark Engineering',
    logo: null,
    descriptionAr:
      'نظام ERP متكامل لإدارة شركات المقاولات والتشطيبات: المشاريع ومراحلها، العملاء والموردون والمقاولون، المعاملات المالية، الفواتير، والتقارير.',
    descriptionEn:
      'Enterprise ERP system tailored for construction & finishing companies managing projects, phases, clients, suppliers, subcontractors, financials, invoices, and reports.',
    longDescriptionAr:
      'نظام ERP مخصص لشركة Spark Engineering لتوحيد دورة عمل المقاولات والتشطيبات في لوحة إدارة واحدة، يغطي إدارة المشاريع ومراحل التنفيذ، حسابات الموردين والمقاولين والعملاء، الإيرادات والمصروفات، الفواتير، والتقارير المالية مع صلاحيات دقيقة.',
    longDescriptionEn:
      'A bespoke ERP platform built for Spark Engineering to unify construction and finishing operations in one management suite covering projects, execution phases, suppliers, subcontractors, invoices, financial ledger, and role-based reporting.',
    challengeAr:
      'تشتت بيانات مشاريع المقاولات وتكاليف المواد والموردين والمقاولين بين ملفات وجداول متعددة يصعّب معرفة تكلفة كل مشروع بدقة في الوقت المناسب.',
    challengeEn:
      'Fragmented spreadsheets across construction sites, materials, suppliers, and subcontractors make real-time project costing and financial visibility difficult.',
    solutionAr:
      'تطوير نظام ERP مخصص يربط كل مشروع بمراحله ومورديه ومقاوليه ومعاملاته المالية وفواتيره مع صلاحيات للمستخدمين وتقارير واضحة تساعد الإدارة على اتخاذ القرار.',
    solutionEn:
      'Engineered a custom ERP connecting each project to its execution phases, suppliers, subcontractors, invoices, and cash ledger with role-based permissions and clear executive reports.',
    businessValueAr:
      'ينظّم العمليات اليومية، ويقلّل تشتت البيانات، ويتيح متابعة تكلفة كل مشروع وحساباته بوضوح لدعم قرارات الإدارة بدون تخمين.',
    businessValueEn:
      'Organizes daily construction workflows, reduces fragmented data, and clarifies per-project costs and financial accounts for informed management decisions.',
    technologiesAr: ['React', 'Node.js', 'Express', 'إدارة الصلاحيات RBAC', 'تقارير مالية وتشغيلية'],
    technologiesEn: ['React', 'Node.js', 'Express', 'Role-Based Access Control', 'Financial & Ops Reporting'],
    featuresAr: [
      'إدارة المشاريع ومراحل التنفيذ وحسابات كل مشروع بشكل مستقل',
      'إدارة العملاء والموردين والمقاولين الفرعيين',
      'إدارة المعاملات المالية ومتابعة الإيرادات والمصروفات والفواتير',
      'تقارير وإحصائيات تشغيلية ومالية مع إدارة صلاحيات المستخدمين',
    ],
    featuresEn: [
      'Project and execution-phase management with per-project financial tracking',
      'Client, supplier, and subcontractor management',
      'Financial transactions, revenue/expense ledger, and invoicing',
      'Operational & financial reporting with role-based access control',
    ],
    image: null,
    gallery: [],
    link: null,
    demoLink: null,
    extraLinks: [],
    relatedIds: ['spark-engineering-website'],
    relatedServiceSlug: 'erp-crm-systems',
    hasRealScreenshots: false,
    seoTitleAr: 'Spark Engineering ERP — نظام إدارة شركات المقاولات | أعمال دعيدر',
    seoTitleEn: 'Spark Engineering ERP — Construction ERP Case Study | Daidar',
    seoDescriptionAr:
      'نظام ERP مخصص لشركة Spark Engineering لإدارة مشاريع المقاولات والموردين والمقاولين والفواتير والحسابات.',
    seoDescriptionEn:
      'Custom construction ERP system for Spark Engineering covering projects, suppliers, subcontractors, invoices, and accounting.',
  },
  {
    id: 'spark-engineering-website',
    slug: 'spark-engineering-website',
    category: 'website',
    showcaseType: 'web_mock',
    deliveryStatus: 'draft_content',
    status: 'published',
    featured: false,
    isOwnProduct: false,
    order: 6,
    titleAr: 'Spark Engineering — الموقع الإلكتروني للشركة',
    titleEn: 'Spark Engineering — Corporate Website',
    clientNameAr: 'Spark Engineering',
    clientNameEn: 'Spark Engineering',
    logo: null,
    descriptionAr:
      'موقع تعريفي احترافي لشركة مقاولات وتشطيبات لعرض خدمات الشركة وسابقة أعمالها وتسهيل تواصل العملاء على الموبايل والكمبيوتر.',
    descriptionEn:
      'Corporate website for a construction and finishing company presenting services, portfolio projects, company profile, and client contact channels.',
    longDescriptionAr:
      'موقع إلكتروني مستقل عن نظام Spark ERP، مصمم لتقديم الهوية الاحترافية لشركة Spark Engineering في مجال المقاولات والتشطيبات، وعرض خدماتها وأعمالها ووسائل التواصل بصورة واضحة ومتجاوبة مع جميع الشاشات.',
    longDescriptionEn:
      'A standalone corporate website separate from Spark ERP, presenting Spark Engineering contracting and finishing services, project gallery, company overview, and responsive contact channels across mobile and desktop.',
    challengeAr:
      'الحاجة إلى واجهة رسمية منظمة تعكس جودة تنفيذ الشركة في المقاولات والتشطيبات وتسهّل وصول العملاء الجدد إلى الخدمات ومعلومات التواصل.',
    challengeEn:
      'Creating a structured digital presence reflecting construction quality while making services and inquiries easy to reach on mobile and desktop.',
    solutionAr:
      'بناء موقع تعريفي سريع ومتجاوب يضم الصفحة الرئيسية، خدمات الشركة، معرض الأعمال، التعريف بالشركة، وقنوات التواصل المباشر.',
    solutionEn:
      'Built a fast, responsive corporate website featuring homepage overview, service breakdowns, completed works showcase, company profile, and direct inquiry paths.',
    businessValueAr:
      'يعزّز الثقة الرقمية للشركة أمام العملاء والمطورين ويوفر نقطة وصول منظمة لطلبات المعاينة والتشطيبات.',
    businessValueEn:
      'Strengthens corporate credibility and provides a clean inquiry channel for prospective contracting and finishing clients.',
    technologiesAr: ['تصميم متجاوب للموبايل والكمبيوتر', 'واجهة شركات احترافية', 'تهيئة محركات البحث'],
    technologiesEn: ['Responsive Mobile & Desktop UI', 'Corporate Web Design', 'SEO Ready'],
    featuresAr: [
      'الصفحة الرئيسية والتعريف بهوية وخدمات الشركة',
      'عرض أعمال ومشاريع الشركة بصورة منظمة',
      'قنوات ومعلومات تواصل مباشرة وسريعة',
      'توافق كامل مع الموبايل والتابلت والكمبيوتر',
    ],
    featuresEn: [
      'Homepage and clear company profile & services presentation',
      'Organized contracting & finishing project showcase',
      'Direct contact information and inquiry flow',
      'Responsive layout across mobile, tablet, and desktop',
    ],
    image: null,
    gallery: [],
    link: null,
    demoLink: null,
    extraLinks: [],
    relatedIds: ['spark-engineering-erp'],
    relatedServiceSlug: 'websites',
    hasRealScreenshots: false,
    seoTitleAr: 'موقع شركة Spark Engineering للمقاولات والتشطيبات | أعمال دعيدر',
    seoTitleEn: 'Spark Engineering — Corporate Website | Daidar Solutions',
    seoDescriptionAr:
      'الموقع التعريفي لشركة Spark Engineering للمقاولات والتشطيبات لعرض الخدمات والأعمال وتسهيل تواصل العملاء.',
    seoDescriptionEn:
      'Corporate website for Spark Engineering showcasing contracting services, projects, and client inquiries.',
  },
  {
    id: 'etqan-management-system',
    slug: 'etqan-management-system',
    category: 'education',
    showcaseType: 'dashboard_mock',
    deliveryStatus: 'in_progress',
    status: 'published',
    featured: false,
    isOwnProduct: false,
    order: 7,
    titleAr: 'أكاديمية إتقان — نظام إدارة الأكاديمية',
    titleEn: 'Etqan Academy — Academy Management System',
    clientNameAr: 'أكاديمية إتقان للقرآن الكريم',
    clientNameEn: 'Itqaan Quran Academy',
    logo: null,
    descriptionAr:
      'نظام إداري وتعليمي مستقل عن الموقع لتنظيم بيانات الطلاب والاشتراكات ومتابعة الحضور والحسابات والتقارير داخل الأكاديمية (قابل للاستكمال والتحديث من لوحة الأدمن).',
    descriptionEn:
      'An independent educational and operational management system for organizing students, subscriptions, attendance, and financial administration (configurable and updatable from Admin).',
    longDescriptionAr:
      'مشروع مستقل عن الموقع العام لأكاديمية إتقان، يهدف إلى توحيد العمليات التعليمية والإدارية والمالية داخل الأكاديمية في لوحة واحدة تشمل ملفات الطلاب، الحضور، الاشتراكات، والمتابعة المالية — مع قابلية تحديث الشاشات والمزايا المؤكدة مباشرة من لوحة الأدمن.',
    longDescriptionEn:
      'An independent system separate from the public academy website, designed to organize educational, administrative, and financial workflows including students, attendance, subscriptions, and operational reporting — fully editable from the Admin dashboard as screenshots and verified modules are attached.',
    challengeAr:
      'توزيع متابعة الطلاب والحضور والاشتراكات والمصروفات بين جداول منفصلة يصعّب متابعة الأداء الإداري والمالي للأكاديمية.',
    challengeEn:
      'Tracking students, attendance, subscriptions, and operating finances across disconnected sheets slows down daily academy management.',
    solutionAr:
      'تصميم نظام إدارة مركزي منفصل عن الموقع العام يجمع المتابعة التعليمية والإدارية والمالية، مع إبقاء تفاصيل الشاشات قابلة للتحديث المستمر من لوحة الأدمن عند استكمال اللقطات الموثّقة.',
    solutionEn:
      'Designed a dedicated internal academy management workspace uniting educational and administrative tracking, kept easily updatable via Admin once approved live screenshots are uploaded.',
    businessValueAr:
      'يوفّر للأكاديمية مساحة مركزية لتنظيم بيانات الطلاب والاشتراكات والتقارير الإدارية وتقليل العمل اليدوي المتكرر.',
    businessValueEn:
      'Gives academy administrators a central workspace to organize student records, subscriptions, and administrative oversight.',
    technologiesAr: ['تطبيق ويب إداري', 'لوحة تحكم بصلاحيات', 'تقارير ومتابعة'],
    technologiesEn: ['Web Admin System', 'Role-Based Dashboard', 'Reporting & Tracking'],
    featuresAr: [
      'إدارة ملفات الطلاب ومتابعة الحضور والاشتراكات',
      'تنظيم المتابعة الإدارية والمالية داخل لوحة واحدة',
      'تقارير وإحصائيات مساعدة لإدارة الأكاديمية وفق النطاق المعتمد',
    ],
    featuresEn: [
      'Student records, attendance tracking, and subscription management',
      'Centralized administrative and financial tracking workspace',
      'Administrative summaries and reports within confirmed project scope',
    ],
    image: null,
    gallery: [],
    link: null,
    demoLink: null,
    extraLinks: [],
    relatedIds: ['etqan-website'],
    relatedServiceSlug: 'erp-crm-systems',
    hasRealScreenshots: false,
    seoTitleAr: 'نظام إدارة أكاديمية إتقان | أعمال دعيدر للحلول البرمجية',
    seoTitleEn: 'Etqan Academy Management System | Daidar Solutions',
    seoDescriptionAr:
      'نظام إدارة مستقل لأكاديمية إتقان لتنظيم الطلاب والحضور والاشتراكات والمتابعة الإدارية والمالية.',
    seoDescriptionEn:
      'Dedicated academy management system for Etqan Academy covering students, attendance, subscriptions, and administration.',
  },
  {
    id: 'el-kayan-crm',
    slug: 'el-kayan-crm',
    category: 'system',
    showcaseType: 'dashboard_mock',
    deliveryStatus: 'completed',
    status: 'published',
    featured: false,
    isOwnProduct: false,
    order: 8,
    titleAr: 'El Kayan CRM — نظام إدارة العملاء والحملات',
    titleEn: 'El Kayan CRM — Client & Campaign Management',
    clientNameAr: 'El Kayan',
    clientNameEn: 'El Kayan',
    logo: null,
    descriptionAr:
      'نظام CRM لإدارة البرامج والحملات والعملاء والمدفوعات والمهام لشركة متخصصة في خدمات التدريب.',
    descriptionEn:
      'A CRM system for managing programs, campaigns, clients, payments, and team tasks for a training services company.',
    longDescriptionAr:
      'تم تطوير هذا النظام لشركة El Kayan لتنظيم وإدارة عملياتها التدريبية بشكل شامل. يتيح النظام تتبع الحملات التسويقية والعملاء المحتملين وإدارة الاشتراكات والمدفوعات، إضافة إلى نظام مهام لمتابعة العمل اليومي للفريق.',
    longDescriptionEn:
      'Developed for El Kayan to organize and manage training operations comprehensively, tracking marketing campaigns, leads, subscriptions, payments, and daily team tasks with notifications.',
    challengeAr:
      'تنظيم متابعة العملاء المحتملين من الحملات التدريبية وربطهم بالاشتراكات والمدفوعات ومهام فريق المبيعات اليومية.',
    challengeEn:
      'Coordinating leads across training campaigns while connecting them to subscriptions, payments, and daily sales team tasks.',
    solutionAr:
      'تطوير نظام CRM متكامل يجمع الحملات والعملاء والمدفوعات ونظام المهام ولوحة التحليلات والإشعارات الفورية.',
    solutionEn:
      'Built an integrated CRM uniting campaigns, client records, payment tracking, task queues, analytics, and real-time notifications.',
    businessValueAr:
      'يرفع انضباط متابعة العملاء المحتملين ويوحّد سجل المدفوعات ومهام الفريق في لوحة واضحة.',
    businessValueEn:
      'Improves lead follow-up consistency and centralizes payment records and team task tracking.',
    technologiesAr: ['React', 'Node.js', 'MongoDB', 'Express', 'نظام إشعارات'],
    technologiesEn: ['React', 'Node.js', 'MongoDB', 'Express', 'Notification System'],
    featuresAr: [
      'إدارة الحملات والعملاء المحتملين',
      'تتبع الاشتراكات والمدفوعات',
      'نظام مهام وإشعارات فورية للفريق',
      'لوحة تحليلات لمتابعة الأداء',
    ],
    featuresEn: [
      'Campaign and lead management',
      'Subscription and payment tracking',
      'Team task workflows with real-time notifications',
      'Operational analytics dashboard',
    ],
    image: null,
    gallery: [],
    link: null,
    demoLink: null,
    extraLinks: [],
    relatedIds: [],
    relatedServiceSlug: 'erp-crm-systems',
    hasRealScreenshots: false,
    seoTitleAr: 'El Kayan CRM — نظام إدارة العملاء والحملات | أعمال دعيدر',
    seoTitleEn: 'El Kayan CRM — Campaign & Client System | Daidar Solutions',
    seoDescriptionAr:
      'نظام CRM لشركة El Kayan لإدارة البرامج والحملات والعملاء والمدفوعات ومهام الفريق.',
    seoDescriptionEn:
      'Custom CRM developed for El Kayan managing training campaigns, clients, payments, and team tasks.',
  },
]

/**
 * منتجات دعيدر الخاصة — تُعرض في مجموعة مستقلة تمامًا عن مشاريع العملاء
 * Daidar Own Products — displayed in an independent section separate from client projects.
 */
export const daidarProducts: Project[] = [
  {
    id: 'daidar-store',
    slug: 'daidar-store',
    category: 'saas',
    showcaseType: 'saas_mock',
    deliveryStatus: 'completed',
    status: 'published',
    featured: true,
    isOwnProduct: true,
    order: 1,
    titleAr: 'متجري — Daidar Store',
    titleEn: 'Matjari — Daidar Store',
    clientNameAr: 'منتج دعيدر للحلول البرمجية',
    clientNameEn: 'Daidar Solutions Product',
    logo: '/logo.png',
    descriptionAr:
      'منصة SaaS لإنشاء وإدارة المتاجر الإلكترونية في دقائق بـ 5 تصميمات احترافية وتجربة مجانية 14 يومًا بدون عمولة على المبيعات.',
    descriptionEn:
      'A SaaS platform to launch and manage online stores in minutes with 5 storefront themes, a 14-day free trial, PWA installability, and zero sales commission.',
    longDescriptionAr:
      'منصة متجري من دعيدر تُمكّن التجار وأصحاب المحلات من إطلاق متجر إلكتروني كامل بهويتهم الخاصة في دقائق، مع 5 تصميمات جاهزة، إدارة المنتجات والأقسام والطلبات، تخصيص اللوجو والألوان، روابط مختصرة وQR Code، وتطبيق PWA قابل للتثبيت على الموبايل.',
    longDescriptionEn:
      'Matjari by Daidar empowers merchants to launch branded online stores in minutes with 5 storefront themes, product & category management, order workflows, custom logo & colors, short links, QR codes, installable PWA experience, and flexible EGP subscriptions.',
    technologiesAr: ['React', 'Vite', 'Cloudflare Pages & D1', 'PWA', 'نظام اشتراكات'],
    technologiesEn: ['React', 'Vite', 'Cloudflare Pages & D1', 'Installable PWA', 'Subscriptions'],
    featuresAr: [
      'خمسة تصميمات احترافية مختلفة ومتجاوبة للمتجر',
      'إدارة المنتجات والأقسام والطلبات وتخصيص اللوجو والألوان',
      'روابط مختصرة خاصة بالمتاجر وكود QR وتطبيق PWA قابل للتثبيت',
      'نظام اشتراكات مرن بالجنيه (وإدارة المخزون عند اكتمال تنفيذها)',
    ],
    featuresEn: [
      'Five distinct responsive storefront themes',
      'Product, category, order management & custom logo/colors',
      'Custom short store links, QR code, and installable PWA',
      'Flexible EGP subscriptions (inventory management arriving upon completion)',
    ],
    image: '/portfolio/matjari-desktop.webp',
    gallery: [
      {
        id: 'matjari-1',
        url: '/portfolio/matjari-desktop.webp',
        captionAr: 'واجهة منصة متجري ومعاينة المتجر الإلكتروني على اللابتوب والموبايل',
        captionEn: 'Matjari platform landing with laptop & mobile store preview',
        kind: 'desktop',
      },
    ],
    link: 'https://daidarsoluations.com/ar/hub/stores?view=landing',
    demoLink: 'https://daidarsoluations.com/ar/hub/stores?view=landing',
    extraLinks: [],
    relatedIds: ['daidar-hub', 'daidar-flow'],
    relatedServiceSlug: 'ecommerce-stores',
    hasRealScreenshots: true,
  },
  {
    id: 'daidar-hub',
    slug: 'daidar-hub',
    category: 'product',
    showcaseType: 'saas_mock',
    deliveryStatus: 'completed',
    status: 'published',
    featured: true,
    isOwnProduct: true,
    order: 2,
    titleAr: 'Daidar Hub — المنظومة الموحدة',
    titleEn: 'Daidar Hub — Unified Ecosystem',
    clientNameAr: 'منتج دعيدر للحلول البرمجية',
    clientNameEn: 'Daidar Solutions Product',
    logo: '/logo.png',
    descriptionAr:
      'منظومة موحدة لإدارة حسابات المستخدمين وخدمات دعيدر والاشتراكات والوصول السلس إلى جميع المنتجات من بوابة واحدة.',
    descriptionEn:
      'A unified ecosystem managing user accounts (SSO), Daidar services, subscriptions, and single-entry access to all products.',
    longDescriptionAr:
      'دعيدر هب هو البوابة الموحدة لعملاء دعيدر للحلول البرمجية؛ يوفر دخولًا موحدًا (SSO) وإدارة الاشتراكات والخدمات والوصول السريع إلى متجري وبقية أنظمة دعيدر من حساب واحد.',
    longDescriptionEn:
      'Daidar Hub is the unified portal for Daidar Solutions customers, providing SSO authentication, centralized service & subscription management, and seamless access to Matjari and Daidar products.',
    technologiesAr: ['Next.js', 'Cloudflare Workers', 'D1', 'Unified SSO'],
    technologiesEn: ['Next.js', 'Cloudflare Workers', 'D1', 'Unified SSO'],
    featuresAr: [
      'حساب موحد (SSO) للوصول إلى جميع منتجات وخدمات دعيدر',
      'إدارة الاشتراكات ومتابعة حالة الخدمات وطلبات التجديد',
      'بوابة موحدة تربط المتجر الإلكتروني وبقية خدمات الشركة',
    ],
    featuresEn: [
      'Single Sign-On (SSO) across Daidar products and services',
      'Centralized subscription management and service tracking',
      'Unified hub connecting online stores and business services',
    ],
    image: '/portfolio/daidar-hub-desktop.webp',
    gallery: [
      {
        id: 'hub-1',
        url: '/portfolio/daidar-hub-desktop.webp',
        captionAr: 'واجهة دعيدر هب الموحدة للأنظمة والخدمات',
        captionEn: 'Daidar Hub unified systems and services portal',
        kind: 'desktop',
      },
    ],
    link: 'https://daidarsoluations.com/ar/hub',
    demoLink: null,
    extraLinks: [],
    relatedIds: ['daidar-store', 'daidar-flow'],
    relatedServiceSlug: 'erp-crm-systems',
    hasRealScreenshots: true,
  },
  {
    id: 'daidar-flow',
    slug: 'daidar-flow',
    category: 'desktop',
    showcaseType: 'desktop_mock',
    deliveryStatus: 'in_progress',
    status: 'published',
    featured: true,
    isOwnProduct: true,
    order: 3,
    titleAr: 'Daidar Flow — نظام تشغيل الأعمال والمخزون (قيد التطوير المرحلي)',
    titleEn: 'Daidar Flow — Operations & Inventory Desktop App (Staged Rollout)',
    clientNameAr: 'منتج دعيدر للحلول البرمجية',
    clientNameEn: 'Daidar Solutions Product',
    logo: '/logo.png',
    descriptionAr:
      'تطبيق سطح مكتب لإدارة المخزون والمنتجات والعمليات التجارية؛ نُفّذ منه حتى الآن الواجهة الأساسية، نظام التراخيص الآمن، والمخزون الأساسي بـ SQLite، فيما تتواصل مراحل المبيعات والفواتير والمثبّت.',
    descriptionEn:
      'A desktop system for inventory and retail operations; currently ships its core desktop UI, Ed25519 device licensing, and local SQLite inventory with barcode search — while POS sales, invoicing, and Windows installer remain in upcoming stages.',
    longDescriptionAr:
      'Daidar Flow هو منتج دعيدر لسطح المكتب المصمم للعمل محليًا بسرعة عالية؛ يعرض هنا بحالته الفعلية بشفافية كاملة: اكتملت فيه واجهة سطح المكتب، ونظام التراخيص المشفّر بربط الجهاز، ووحدة المخزون الأساسي بقاعدة SQLite ودعم الباركود والبحث، بينما وحدات المبيعات والكاشير والفواتير ومثبت Windows قيد الاستكمال في المراحل التالية.',
    longDescriptionEn:
      'Daidar Flow is Daidar’s offline-first desktop product built on Electron, React, TypeScript, and local SQLite. Presented transparently in its real current state: desktop shell, Ed25519 device-bound licensing, and local inventory/barcode CRUD are implemented, while POS sales, invoicing, and Windows installer are upcoming.',
    technologiesAr: ['Electron', 'React & TypeScript', 'SQLite محلي', 'تراخيص Ed25519'],
    technologiesEn: ['Electron', 'React & TypeScript', 'Local SQLite', 'Ed25519 Licensing'],
    featuresAr: [
      'منفّذ حاليًا: واجهة سطح مكتب متكاملة تعمل أوفلاين بدون إنترنت',
      'منفّذ حاليًا: نظام تراخيص آمن مرتبط بالجهاز (Ed25519 / DPAPI)',
      'منفّذ حاليًا: إدارة المخزون الأساسي، الباركود، والبحث السريع على SQLite',
      'قيد الاستكمال لاحقًا: شاشات المبيعات والكاشير والفواتير ومثبت Windows',
    ],
    featuresEn: [
      'Shipped: Offline-first desktop workspace',
      'Shipped: Device-bound Ed25519 / DPAPI license protection',
      'Shipped: Local SQLite inventory CRUD, barcode support & fast search',
      'Upcoming stages: POS sales, invoicing, and Windows installer',
    ],
    image: null,
    gallery: [],
    link: null,
    demoLink: null,
    extraLinks: [],
    relatedIds: ['daidar-hub', 'daidar-store'],
    relatedServiceSlug: 'erp-crm-systems',
    hasRealScreenshots: false,
  },
]

const LEGACY_SLUG_ALIASES: Record<string, string> = {
  'nile-link-logistics': 'nilelink-logistics',
}

export function resolveProjectSlug(slug: string): string {
  return LEGACY_SLUG_ALIASES[slug] || slug
}

/**
 * للحصول على مشروع بالـ slug (يدعم الـ slugs القديمة تلقائيًا)
 */
export function getProjectBySlug(slug: string): Project | undefined {
  const canonical = resolveProjectSlug(slug)
  return projects.find((p) => p.slug === canonical && p.status === 'published')
}

/**
 * للحصول على المشاريع المنشورة فقط
 */
export function getPublishedProjects(): Project[] {
  return projects.filter((p) => p.status === 'published').sort((a, b) => a.order - b.order)
}

export function getFeaturedProjects(): Project[] {
  const published = getPublishedProjects()
  const featured = published.filter((p) => p.featured)
  return featured.length > 0 ? featured : published.slice(0, 4)
}
