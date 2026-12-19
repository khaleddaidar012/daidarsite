import type { Locale } from '@/types'

export const FREE_TOOLS_HUB_SLUG = 'tools-hub'

export type ToolCategoryId = 'cost' | 'commerce' | 'practical' | 'excel'

export interface ToolFaq {
  qAr: string
  aAr: string
  qEn: string
  aEn: string
}

export interface FreeToolItem {
  slug: string
  categoryId: ToolCategoryId
  categoryAr: string
  categoryEn: string
  titleAr: string
  titleEn: string
  shortDescAr: string
  shortDescEn: string
  seoTitleAr: string
  seoTitleEn: string
  seoDescAr: string
  seoDescEn: string
  badgeAr: string
  badgeEn: string
  faqs: ToolFaq[]
}

export const TOOL_CATEGORIES: Array<{ id: ToolCategoryId; labelAr: string; labelEn: string }> = [
  { id: 'cost', labelAr: 'حاسبات التكلفة', labelEn: 'Cost Estimators' },
  { id: 'commerce', labelAr: 'حاسبات تجارية للمحلات', labelEn: 'Commerce Calculators' },
  { id: 'practical', labelAr: 'أدوات عملية', labelEn: 'Practical Generators' },
  { id: 'excel', labelAr: 'نماذج Excel جاهزة', labelEn: 'Excel Templates' },
]

export const FREE_TOOLS: FreeToolItem[] = [
  // 1) Cost Estimators (3)
  {
    slug: 'website-cost-calculator',
    categoryId: 'cost',
    categoryAr: 'حاسبات التكلفة',
    categoryEn: 'Cost Estimators',
    titleAr: 'حاسبة تكلفة إنشاء موقع إلكتروني',
    titleEn: 'Website Cost Estimator',
    shortDescAr: 'احسب التكلفة التقديرية لإنشاء موقع تعريفي أو موقع شركة في مصر حسب عدد الصفحات واللغات والمزايا المطلوبة.',
    shortDescEn: 'Estimate the cost of building a business website in Egypt based on pages, languages, and features.',
    seoTitleAr: 'حاسبة تكلفة إنشاء موقع إلكتروني في مصر 2026',
    seoTitleEn: 'Website Cost Calculator in Egypt 2026',
    seoDescAr: 'أداة مجانية لتقدير تكلفة تصميم وبرمجة موقع إلكتروني احترافي في مصر بالجنيه المصري حسب متطلبات مشروعك.',
    seoDescEn: 'Free tool to estimate professional website design and development costs in Egypt.',
    badgeAr: 'حاسبة تكلفة',
    badgeEn: 'Estimator',
    faqs: [
      {
        qAr: 'هل الأرقام في الحاسبة سعر نهائي؟',
        aAr: 'هي نطاق تقديري يساعدك على التخطيط المالي؛ السعر النهائي يتحدد بعد مراجعة تفاصيل مشروعك بدقة.',
        qEn: 'Are these numbers a final quote?',
        aEn: 'They are a planning range; final pricing is confirmed after reviewing your exact scope.',
      },
    ],
  },
  {
    slug: 'online-store-cost-calculator',
    categoryId: 'cost',
    categoryAr: 'حاسبات التكلفة',
    categoryEn: 'Cost Estimators',
    titleAr: 'حاسبة تكلفة إنشاء متجر إلكتروني',
    titleEn: 'Online Store Cost Estimator',
    shortDescAr: 'قارن بوضوح بين باقات منصة متجري الجاهزة (من 200 ج.م/شهر) وتكلفة المتجر المخصص حسب احتياج نشاطك.',
    shortDescEn: 'Compare ready-made Matjari plans (from 200 EGP/mo) vs. custom store development.',
    seoTitleAr: 'حاسبة تكلفة إنشاء متجر إلكتروني في مصر 2026',
    seoTitleEn: 'Online Store Cost Calculator in Egypt 2026',
    seoDescAr: 'احسب تكلفة إنشاء متجر إلكتروني في مصر وقارن بين الباقات الجاهزة (متجري) والتطوير المخصص بشفافية.',
    seoDescEn: 'Estimate online store costs in Egypt and compare ready-made Matjari plans vs. custom builds.',
    badgeAr: 'الأكثر طلبًا',
    badgeEn: 'Most Requested',
    faqs: [
      {
        qAr: 'هل توجد عمولة على المبيعات في متجري؟',
        aAr: 'لا، متجري يعمل باشتراك شهري واضح يبدأ من 200 ج.م شهريًا بدون أي عمولة على الطلبات مع تجربة 14 يومًا.',
        qEn: 'Does Matjari charge sales commission?',
        aEn: 'No. Plans start at 200 EGP/month with 0% commission and a 14-day free trial.',
      },
    ],
  },
  {
    slug: 'custom-system-cost-calculator',
    categoryId: 'cost',
    categoryAr: 'حاسبات التكلفة',
    categoryEn: 'Cost Estimators',
    titleAr: 'حاسبة تكلفة تطوير نظام إداري (ERP / CRM)',
    titleEn: 'Custom System Cost Estimator (ERP / CRM)',
    shortDescAr: 'قدّر نطاق تكلفة ومدّة تنفيذ نظام إدارة أعمال مخصص لشركتك حسب الوحدات (مبيعات، مخزون، حسابات، صلاحيات).',
    shortDescEn: 'Estimate the budget and timeline for a custom ERP/CRM system based on required modules and users.',
    seoTitleAr: 'حاسبة تكلفة تطوير نظام إداري وبرمجة ERP وCRM في مصر',
    seoTitleEn: 'Custom ERP & CRM Development Cost Estimator',
    seoDescAr: 'احسب الميزانية التقديرية لتطوير نظام إداري مخصص لشركتك في مصر حسب عدد الوحدات والمستخدمين.',
    seoDescEn: 'Estimate custom ERP and CRM software development budgets based on modules and team size.',
    badgeAr: 'للشركات',
    badgeEn: 'For Businesses',
    faqs: [
      {
        qAr: 'هل يمكن بناء النظام على مراحل لتقليل التكلفة الأولية؟',
        aAr: 'نعم، نبدأ عادةً بنواة التشغيل الأساسية (MVP) ثم نضيف الوحدات الإضافية تدريجيًا حسب أولويات شركتك.',
        qEn: 'Can the system be built in phases?',
        aEn: 'Yes, starting with a core MVP and adding modules iteratively reduces upfront cost and risk.',
      },
    ],
  },
  {
    slug: 'software-needs-assessment-tool',
    categoryId: 'cost',
    categoryAr: 'حاسبات التكلفة',
    categoryEn: 'Cost Estimators',
    titleAr: 'أداة تحديد الاحتياجات البرمجية لمشروعك',
    titleEn: 'Software Needs Assessment Tool',
    shortDescAr: 'أجب على 4 أسئلة سريعة لتحصل على توصية دقيقة: هل تحتاج متجرًا جاهزًا (متجري)، موقع شركة، أم نظام ERP/CRM مخصصًا؟',
    shortDescEn: 'Answer 4 quick questions to get an honest recommendation: Matjari store, company website, or custom ERP/CRM.',
    seoTitleAr: 'أداة تحديد الاحتياجات البرمجية لمشروعك مجانًا',
    seoTitleEn: 'Free Software Needs Assessment & Recommender',
    seoDescAr: 'اكتشف الحل البرمجي الأنسب لحجم نشاطك وميزانيتك في مصر خلال دقيقة بدون تخمين.',
    seoDescEn: 'Find the right software solution for your business stage and budget in one minute.',
    badgeAr: 'توصية ذكية',
    badgeEn: 'Smart Guide',
    faqs: [
      {
        qAr: 'كيف تساعدني الأداة في تجنب إهدار الميزانية؟',
        aAr: 'توضح لك متى يكفيك حل جاهز سريع التكلفة مثل متجري، ومتى تحتاج فعليًا لاستثمار في نظام مخصص.',
        qEn: 'How does this help avoid overspending?',
        aEn: 'It clarifies when a ready-made plan like Matjari is enough versus when a custom build is justified.',
      },
    ],
  },
  {
    slug: 'ready-vs-custom-cost-comparison-tool',
    categoryId: 'cost',
    categoryAr: 'حاسبات التكلفة',
    categoryEn: 'Cost Estimators',
    titleAr: 'مقارنة تكلفة المتجر الجاهز مقابل المخصص',
    titleEn: 'Ready-Made vs. Custom Store Cost Comparison',
    shortDescAr: 'قارن إجمالي التكلفة خلال سنة و3 سنوات بين متجر جاهز على منصة متجري وتطوير متجر مخصص بالكامل.',
    shortDescEn: 'Compare 1-year and 3-year Total Cost of Ownership between Matjari plans and a custom-built store.',
    seoTitleAr: 'مقارنة تكلفة المتجر الجاهز والمخصص في مصر (سنة و3 سنوات)',
    seoTitleEn: 'Ready-Made vs. Custom Store TCO Comparison (Egypt)',
    seoDescAr: 'مقارنة مالية شفافة بين تكلفة الاشتراك الشهري في متجري وتكلفة البرمجة المخصصة والاستضافة والصيانة.',
    seoDescEn: 'Transparent financial comparison between Matjari monthly plans and custom store development.',
    badgeAr: 'مقارنة 3 سنوات',
    badgeEn: '3-Year TCO',
    faqs: [
      {
        qAr: 'لماذا نقارن على مدى 12 و36 شهرًا؟',
        aAr: 'لأن المتجر المخصص له تكلفة تأسيس أولية أعلى + استضافة وصيانة سنوية، بينما الجاهز تكلفته موزعة شهريًا وتبدأ بـ 200 ج.م فقط.',
        qEn: 'Why compare over 12 and 36 months?',
        aEn: 'Custom stores carry upfront build cost plus ongoing hosting/maintenance, while Matjari spreads cost predictably.',
      },
    ],
  },

  // 2) Commerce Calculators (6)
  {
    slug: 'shop-net-profit-calculator',
    categoryId: 'commerce',
    categoryAr: 'حاسبات تجارية للمحلات',
    categoryEn: 'Commerce Calculators',
    titleAr: 'حاسبة صافي أرباح المحل',
    titleEn: 'Shop Net Profit Calculator',
    shortDescAr: 'احسب صافي الربح الشهري لمحلك أو متجرك بعد خصم تكلفة البضاعة والإيجار والرواتب والكهرباء والإعلانات.',
    shortDescEn: 'Calculate your shop monthly net profit after COGS, rent, salaries, utilities, and ads.',
    seoTitleAr: 'حاسبة صافي أرباح المحل والمتجر الشهري مجانًا',
    seoTitleEn: 'Free Shop Monthly Net Profit Calculator',
    seoDescAr: 'احسب أرباح محلك الصافية شهريًا بخصم جميع المصروفات التشغيلية وتكلفة البضاعة بالجنيه المصري.',
    seoDescEn: 'Calculate your monthly shop net profit and operating margin after all expenses.',
    badgeAr: 'للمحلات',
    badgeEn: 'For Shops',
    faqs: [
      {
        qAr: 'ما الفرق بين مجمل الربح وصافي الربح؟',
        aAr: 'مجمل الربح = المبيعات ناقص تكلفة البضاعة فقط، أما صافي الربح فيخصم منه الإيجار والرواتب والإعلانات وكل المصروفات.',
        qEn: 'What is the difference between gross and net profit?',
        aEn: 'Gross profit subtracts only cost of goods; net profit subtracts all operating expenses.',
      },
    ],
  },
  {
    slug: 'profit-margin-calculator',
    categoryId: 'commerce',
    categoryAr: 'حاسبات تجارية للمحلات',
    categoryEn: 'Commerce Calculators',
    titleAr: 'حاسبة هامش الربح ونسبة الإضافة',
    titleEn: 'Profit Margin & Markup Calculator',
    shortDescAr: 'احسب صافي الربح وهامش الربح (Margin) ونسبة الإضافة (Markup) لكل منتج بالجنيه المصري فورًا.',
    shortDescEn: 'Instantly calculate net profit, profit margin, and markup percentage per item in EGP.',
    seoTitleAr: 'حاسبة هامش الربح ونسبة الإضافة مجانًا (بالجنيه المصري)',
    seoTitleEn: 'Free Profit Margin & Markup Calculator (EGP)',
    seoDescAr: 'أداة مجانية للتجار لحساب هامش الربح ونسبة الإضافة وصافي الربح لكل منتج بدقة.',
    seoDescEn: 'Free calculator for merchants to compute profit margin, markup, and unit profit.',
    badgeAr: 'الأكثر استخدامًا',
    badgeEn: 'Most Popular',
    faqs: [
      {
        qAr: 'ما الفرق بين هامش الربح ونسبة الإضافة؟',
        aAr: 'هامش الربح يُقسم على سعر البيع، بينما نسبة الإضافة تُقسم على التكلفة الإجمالية للمنتج.',
        qEn: 'What is the difference between Margin and Markup?',
        aEn: 'Margin divides profit by selling price; markup divides profit by total cost.',
      },
    ],
  },
  {
    slug: 'selling-price-calculator',
    categoryId: 'commerce',
    categoryAr: 'حاسبات تجارية للمحلات',
    categoryEn: 'Commerce Calculators',
    titleAr: 'حاسبة سعر البيع المناسب للمنتج',
    titleEn: 'Product Selling Price Calculator',
    shortDescAr: 'أدخل تكلفة المنتج وهامش الربح المطلوب (أو نسبة الإضافة) لتحصل على سعر البيع الدقيق فورًا.',
    shortDescEn: 'Enter unit cost and target margin or markup to get the exact recommended selling price.',
    seoTitleAr: 'حاسبة سعر البيع المناسب للمنتج حسب هامش الربح',
    seoTitleEn: 'Product Selling Price Calculator by Target Margin',
    seoDescAr: 'حدد سعر بيع منتجاتك بدقة بناءً على التكلفة والمصروفات وهامش الربح المستهدف.',
    seoDescEn: 'Determine optimal product selling prices from cost and target profit margin.',
    badgeAr: 'تسعير ذكي',
    badgeEn: 'Smart Pricing',
    faqs: [
      {
        qAr: 'كيف أحسب سعر البيع لتحقيق هامش ربح 30%؟',
        aAr: 'بقسمة التكلفة الإجمالية على (1 − 0.30) أي القسمة على 0.70؛ الحاسبة تنفذ ذلك تلقائيًا بدقة.',
        qEn: 'How do I price for a 30% profit margin?',
        aEn: 'Divide total unit cost by (1 - 0.30) = 0.70. This calculator computes it automatically.',
      },
    ],
  },
  {
    slug: 'discount-calculator',
    categoryId: 'commerce',
    categoryAr: 'حاسبات تجارية للمحلات',
    categoryEn: 'Commerce Calculators',
    titleAr: 'حاسبة الخصومات والعروض',
    titleEn: 'Discount & Sale Price Calculator',
    shortDescAr: 'احسب السعر بعد الخصم ومبلغ التوفير وتأثير الخصم على ربحك قبل إطلاق أي عرض أو تخفيض.',
    shortDescEn: 'Calculate sale price, customer savings, and remaining profit before launching a discount.',
    seoTitleAr: 'حاسبة الخصومات والنسبة المئوية للتخفيض مجانًا',
    seoTitleEn: 'Free Discount & Percentage Off Calculator',
    seoDescAr: 'احسب السعر بعد الخصم ومقدار التوفير وصافي الربح المتبقي بعد العرض التجاري.',
    seoDescEn: 'Compute final sale prices, savings amounts, and post-discount profit margins.',
    badgeAr: 'للعروض',
    badgeEn: 'Promotions',
    faqs: [
      {
        qAr: 'هل الخصم 20% يقلل ربحي بـ 20% فقط؟',
        aAr: 'لا، الخصم يُخصم بالكامل من هامش ربحك؛ لذلك أضفنا خانة التكلفة الاختيارية لتعرف ربحك المتبقي بعد الخصم.',
        qEn: 'Does a 20% discount only cut profit by 20%?',
        aEn: 'No, discounts come directly out of your margin. Enter unit cost to verify you stay profitable.',
      },
    ],
  },
  {
    slug: 'interest-free-installments-calculator',
    categoryId: 'commerce',
    categoryAr: 'حاسبات تجارية للمحلات',
    categoryEn: 'Commerce Calculators',
    titleAr: 'حاسبة أقساط بدون فوائد أو غرامات',
    titleEn: 'Interest-Free Installments Calculator',
    shortDescAr: 'قسّم قيمة المشتريات أو العقد على دفعة مقدمة وأقساط شهرية متساوية بدون أي فوائد أو غرامات تأخير.',
    shortDescEn: 'Split a purchase or invoice into a down payment and equal monthly installments with 0% interest.',
    seoTitleAr: 'حاسبة تقسيط بدون فوائد أو غرامات مجانًا',
    seoTitleEn: 'Free 0% Interest Installments Calculator',
    seoDescAr: 'احسب قيمة القسط الشهري والرصيد المتبقي وجدول الدفعات بدون فوائد أو غرامات.',
    seoDescEn: 'Calculate equal monthly installments and remaining balance with zero interest or penalties.',
    badgeAr: '0% فوائد',
    badgeEn: '0% Interest',
    faqs: [
      {
        qAr: 'هل تحسب الأداة أي فوائد مركبة؟',
        aAr: 'لا، الأداة مخصصة بالكامل للتقسيط المباشر بدون أي فوائد أو غرامات (0% فوائد).',
        qEn: 'Does this tool add any interest?',
        aEn: 'No. It strictly calculates 0% interest direct installment schedules.',
      },
    ],
  },
  {
    slug: 'break-even-calculator',
    categoryId: 'commerce',
    categoryAr: 'حاسبات تجارية للمحلات',
    categoryEn: 'Commerce Calculators',
    titleAr: 'حاسبة نقطة التعادل للمشروع',
    titleEn: 'Break-Even Point Calculator',
    shortDescAr: 'اعرف بالظبط كم قطعة أو كم جنيه مبيعات تحتاجها شهريًا لتغطية مصاريفك الثابتة والبدء في تحقيق ربح.',
    shortDescEn: 'Find out how many units and how much monthly revenue you need to cover fixed costs and start profiting.',
    seoTitleAr: 'حاسبة نقطة التعادل (Break-Even) للمشاريع والمحلات',
    seoTitleEn: 'Free Break-Even Point Calculator (Units & Revenue)',
    seoDescAr: 'احسب عدد المبيعات المطلوب لتغطية المصروفات الثابتة والوصول لنقطة التعادل في مشروعك.',
    seoDescEn: 'Calculate exact break-even unit volume and sales revenue for your business.',
    badgeAr: 'تخطيط مالي',
    badgeEn: 'Financial Planning',
    faqs: [
      {
        qAr: 'ما هي نقطة التعادل؟',
        aAr: 'هي حجم المبيعات الذي تتساوى عنده إيراداتك مع إجمالي مصروفاتك (لا ربح ولا خسارة)، وأي مبيعة بعدها تكون ربحًا صافيًا.',
        qEn: 'What is the break-even point?',
        aEn: 'The sales volume where total revenue equals total costs—every sale beyond it generates net profit.',
      },
    ],
  },

  // 3) Practical Generators (5)
  {
    slug: 'qr-code-generator',
    categoryId: 'practical',
    categoryAr: 'أدوات عملية',
    categoryEn: 'Practical Generators',
    titleAr: 'مولد رمز QR Code مجانًا',
    titleEn: 'Free QR Code Generator',
    shortDescAr: 'حوّل رابط متجرك أو موقعك أو رقم واتساب أو أي نص إلى رمز QR Code واضح جاهز للتحميل بصيغة PNG/SVG للطباعة.',
    shortDescEn: 'Turn your store URL, WhatsApp link, or text into a crisp downloadable QR code for print and sharing.',
    seoTitleAr: 'مولد QR Code مجانًا مع تحميل PNG وSVG بدون علامة مائية',
    seoTitleEn: 'Free QR Code Generator (PNG & SVG Download)',
    seoDescAr: 'أنشئ رمز QR Code مجاني لمتجرك أو قائمتك أو رابط واتساب وحمله فورًا بجودة عالية بدون تسجيل.',
    seoDescEn: 'Generate high-resolution QR codes for URLs, stores, or WhatsApp and download instantly.',
    badgeAr: 'تحميل فوري',
    badgeEn: 'Instant Download',
    faqs: [
      {
        qAr: 'هل ينتهي صلاحية رمز QR Code بعد فترة؟',
        aAr: 'لا، الرمز ثابت (Static QR) ويعمل مدى الحياة طالما الرابط الذي يشير إليه يعمل.',
        qEn: 'Do generated QR codes expire?',
        aEn: 'No. These are static QR codes and remain valid forever as long as the destination URL works.',
      },
    ],
  },
  {
    slug: 'whatsapp-link-generator',
    categoryId: 'practical',
    categoryAr: 'أدوات عملية',
    categoryEn: 'Practical Generators',
    titleAr: 'مولد روابط واتساب المباشرة',
    titleEn: 'WhatsApp Direct Link Generator',
    shortDescAr: 'أنشئ رابط واتساب مباشر (wa.me) مع رسالة ترحيب جاهزة للعملاء لإضافته في البايو والإعلانات والمتجر.',
    shortDescEn: 'Create a direct wa.me link with a prefilled customer message for bios, ads, and storefronts.',
    seoTitleAr: 'مولد رابط واتساب مباشر مجانًا مع رسالة جاهزة (wa.me)',
    seoTitleEn: 'Free WhatsApp Link Generator with Prefilled Message',
    seoDescAr: 'أنشئ رابط واتساب مباشر لرقمك المصري أو الدولي مع رسالة ترحيب جاهزة للنسخ في ثوانٍ.',
    seoDescEn: 'Generate clean wa.me WhatsApp links with automatic prefilled messages in seconds.',
    badgeAr: 'مجانية 100%',
    badgeEn: '100% Free',
    faqs: [
      {
        qAr: 'هل يتم حفظ رقمي على الخادم؟',
        aAr: 'لا، يتم توليد الرابط محليًا بالكامل داخل متصفحك دون إرسال رقمك أو رسالتك لأي خادم.',
        qEn: 'Is my phone number saved?',
        aEn: 'No. Links are generated 100% locally in your browser.',
      },
    ],
  },
  {
    slug: 'printable-invoice-generator',
    categoryId: 'practical',
    categoryAr: 'أدوات عملية',
    categoryEn: 'Practical Generators',
    titleAr: 'مولد فواتير قابلة للطباعة (A4 / PDF)',
    titleEn: 'Printable Invoice Generator (A4 / PDF)',
    shortDescAr: 'أنشئ فاتورة بيع منظمة باسم محلك أو شركتك مع بنود وكميات وضريبة وخصم واطبعها أو احفظها PDF فورًا.',
    shortDescEn: 'Create a clean invoice with your business name, line items, discounts, and tax—print or save as PDF.',
    seoTitleAr: 'مولد فواتير مجاني بالعربي قابل للطباعة وحفظ PDF',
    seoTitleEn: 'Free Printable Arabic & English Invoice Generator',
    seoDescAr: 'صمّم واطبع فاتورة مبيعات احترافية مجانًا بالعربية أو الإنجليزية مع حساب الإجمالي تلقائيًا.',
    seoDescEn: 'Create and print professional Arabic or English invoices with automatic totals.',
    badgeAr: 'طباعة PDF',
    badgeEn: 'Print / PDF',
    faqs: [
      {
        qAr: 'كيف أحفظ الفاتورة بصيغة PDF؟',
        aAr: 'اضغط زر "طباعة / حفظ PDF" ثم اختر Save as PDF من نافذة الطباعة في متصفحك.',
        qEn: 'How do I save the invoice as PDF?',
        aEn: 'Click Print / Save PDF and choose "Save as PDF" as the destination in your browser.',
      },
    ],
  },
  {
    slug: 'quotation-generator',
    categoryId: 'practical',
    categoryAr: 'أدوات عملية',
    categoryEn: 'Practical Generators',
    titleAr: 'مولد عروض أسعار جاهزة للطباعة',
    titleEn: 'Printable Quotation Generator',
    shortDescAr: 'جهّز عرض سعر رسمي للعملاء بمدة صلاحية وشروط وبنود مسعّرة بدقة، جاهز للطباعة أو الإرسال كـ PDF.',
    shortDescEn: 'Build formal client price quotations with validity period, terms, and itemized totals.',
    seoTitleAr: 'مولد عروض أسعار مجاني بالعربي جاهز للطباعة PDF',
    seoTitleEn: 'Free Printable Quotation & Proposal Generator',
    seoDescAr: 'أنشئ عرض سعر احترافي للعملاء والشركات مع مدة الصلاحية والشروط وحفظ PDF فورًا.',
    seoDescEn: 'Generate professional client quotations with validity dates, terms, and instant PDF export.',
    badgeAr: 'للشركات والمبيعات',
    badgeEn: 'Sales Ready',
    faqs: [
      {
        qAr: 'هل يمكن تعديل مدة صلاحية عرض السعر والشروط؟',
        aAr: 'نعم، يمكنك كتابة مدة الصلاحية وشروط الدفع والتسليم الخاصة بشركتك قبل الطباعة.',
        qEn: 'Can I customize validity and payment terms?',
        aEn: 'Yes, you can edit validity days, notes, and delivery terms before printing.',
      },
    ],
  },
  {
    slug: 'product-catalog-builder',
    categoryId: 'practical',
    categoryAr: 'أدوات عملية',
    categoryEn: 'Practical Generators',
    titleAr: 'أداة إنشاء كتالوج منتجات بسيط',
    titleEn: 'Simple Product Catalog Builder',
    shortDescAr: 'أضف منتجاتك وأسعارها واطبع كتالوج منتجات منسق كـ PDF أو انسخه كقائمة منظمة لإرساله لعملائك على واتساب.',
    shortDescEn: 'Add your products and prices to print a neat PDF catalog or copy a formatted WhatsApp list.',
    seoTitleAr: 'أداة إنشاء كتالوج منتجات بسيط مجانًا للطباعة وواتساب',
    seoTitleEn: 'Free Simple Product Catalog Builder (PDF & WhatsApp)',
    seoDescAr: 'أنشئ كتالوج منتجات احترافي لمتجرك في دقائق واطبعه PDF أو انسخه لإرساله عبر واتساب.',
    seoDescEn: 'Build a clean product catalog in minutes—print to PDF or copy for WhatsApp sharing.',
    badgeAr: 'كتالوج سريع',
    badgeEn: 'Quick Catalog',
    faqs: [
      {
        qAr: 'هل أحتاج لرفع صور أو تسجيل حساب؟',
        aAr: 'لا، تعمل الأداة فورًا بدون تسجيل، وإذا أردت كتالوجًا أونلاين برابط دائم وسلة طلبات يمكنك تجربة منصة متجري مجانًا.',
        qEn: 'Do I need an account?',
        aEn: 'No signup needed. For a permanent live storefront with a cart, try Matjari free for 14 days.',
      },
    ],
  },

  // 4) Excel Templates (4)
  {
    slug: 'inventory-excel-template',
    categoryId: 'excel',
    categoryAr: 'نماذج Excel جاهزة',
    categoryEn: 'Excel Templates',
    titleAr: 'نموذج Excel لإدارة المخزون',
    titleEn: 'Inventory Management Excel Template',
    shortDescAr: 'عاين وعدّل جدول المخزون (الصنف، الكود، الكمية، حد إعادة الطلب، التكلفة، القيمة) وحمّله كملف جاهز لـ Excel فورًا.',
    shortDescEn: 'Preview, customize, and download an Excel-ready inventory tracking sheet with reorder thresholds.',
    seoTitleAr: 'تحميل نموذج Excel لإدارة المخزون والمخازن مجانًا بالعربي',
    seoTitleEn: 'Free Arabic & English Inventory Excel Template Download',
    seoDescAr: 'نموذج إكسيل جاهز لإدارة المخزون وحساب قيمة البضاعة وتنبيهات النواقص، قابل للتعديل والتحميل الفوري.',
    seoDescEn: 'Download a ready-to-use Excel inventory tracking template with stock value and reorder alerts.',
    badgeAr: 'تحميل Excel',
    badgeEn: 'Excel Download',
    faqs: [
      {
        qAr: 'هل يفتح الملف بالعربي بشكل صحيح في Microsoft Excel؟',
        aAr: 'نعم، يتم تصديره بترميز UTF-8 BOM المعتمد ليعرض الحروف العربية بشكل سليم تمامًا داخل Excel وGoogle Sheets.',
        qEn: 'Does it display Arabic properly in Microsoft Excel?',
        aEn: 'Yes, it exports with UTF-8 BOM encoding so Arabic text opens cleanly in Excel and Google Sheets.',
      },
    ],
  },
  {
    slug: 'sales-excel-template',
    categoryId: 'excel',
    categoryAr: 'نماذج Excel جاهزة',
    categoryEn: 'Excel Templates',
    titleAr: 'نموذج Excel لتسجيل المبيعات اليومية',
    titleEn: 'Daily Sales Tracking Excel Template',
    shortDescAr: 'جدول منظم لتسجيل المبيعات اليومية والعميل وطريقة الدفع وصافي الفاتورة مع تحميل فوري لبرنامج Excel.',
    shortDescEn: 'Organized daily sales log with customer, payment method, and totals—ready to download for Excel.',
    seoTitleAr: 'تحميل نموذج Excel لتسجيل المبيعات اليومية مجانًا بالعربي',
    seoTitleEn: 'Free Daily Sales Tracking Excel Template',
    seoDescAr: 'نموذج إكسيل عملي لتسجيل ومتابعة مبيعات محلك اليومية والشهرية جاهز للتعديل والتحميل.',
    seoDescEn: 'Download a practical Excel template to log and track daily and monthly sales.',
    badgeAr: 'تحميل Excel',
    badgeEn: 'Excel Download',
    faqs: [
      {
        qAr: 'هل يمكن فتحه على Google Sheets أيضًا؟',
        aAr: 'نعم، يعمل مباشرة على Microsoft Excel وGoogle Sheets وLibreOffice Calc.',
        qEn: 'Does it work in Google Sheets?',
        aEn: 'Yes, it opens cleanly in Microsoft Excel, Google Sheets, and LibreOffice.',
      },
    ],
  },
  {
    slug: 'expenses-excel-template',
    categoryId: 'excel',
    categoryAr: 'نماذج Excel جاهزة',
    categoryEn: 'Excel Templates',
    titleAr: 'نموذج Excel لإدارة المصروفات',
    titleEn: 'Business Expenses Excel Template',
    shortDescAr: 'تابع مصروفاتك الثابتة والمتغيرة (إيجار، رواتب، إعلانات، شحن، خامات) وحمّل الجدول جاهزًا لـ Excel.',
    shortDescEn: 'Track fixed and variable expenses (rent, salaries, ads, shipping) and download directly for Excel.',
    seoTitleAr: 'تحميل نموذج Excel لإدارة مصروفات المحل والشركة مجانًا',
    seoTitleEn: 'Free Business Expenses Excel Template Download',
    seoDescAr: 'نموذج إكسيل مجاني لتنظيم ومتابعة مصروفات مشروعك الشهرية بدقة ووضوح.',
    seoDescEn: 'Free downloadable Excel template for tracking monthly business expenses cleanly.',
    badgeAr: 'تحميل Excel',
    badgeEn: 'Excel Download',
    faqs: [
      {
        qAr: 'هل يمكنني تعديل بنود المصروفات قبل التحميل؟',
        aAr: 'نعم، يمكنك إضافة أو تعديل الصفوف داخل الصفحة ثم تحميل الملف الجاهز مباشرة.',
        qEn: 'Can I edit rows before downloading?',
        aEn: 'Yes, customize the rows right in the browser and download your ready sheet.',
      },
    ],
  },
  {
    slug: 'feasibility-study-template',
    categoryId: 'excel',
    categoryAr: 'نماذج Excel جاهزة',
    categoryEn: 'Excel Templates',
    titleAr: 'نموذج دراسة جدوى مبسط (Excel)',
    titleEn: 'Simple Feasibility Study Template (Excel)',
    shortDescAr: 'نموذج عملي لحساب رأس المال التأسيسي والمصروفات الشهرية والإيراد المتوقع وفترة استرداد رأس المال.',
    shortDescEn: 'Practical template for startup capital, monthly expenses, projected revenue, and payback period.',
    seoTitleAr: 'نموذج دراسة جدوى مبسط Excel جاهز للتحميل مجانًا',
    seoTitleEn: 'Free Simple Feasibility Study Excel Template',
    seoDescAr: 'خطط لمشروعك قبل البدء باستخدام نموذج دراسة جدوى مبسط قابل للتعديل والتحميل المباشر لـ Excel.',
    seoDescEn: 'Plan your business with a customizable, downloadable feasibility study Excel sheet.',
    badgeAr: 'دراسة جدوى',
    badgeEn: 'Feasibility',
    faqs: [
      {
        qAr: 'هل يصلح النموذج للمحلات والمتاجر الإلكترونية؟',
        aAr: 'نعم، يشمل بنود التأسيس والمخزون والتسويق والمصروفات التشغيلية المتكررة ليناسب المشاريع التجارية والرقمية.',
        qEn: 'Does this work for both retail shops and online stores?',
        aEn: 'Yes, it covers setup capital, inventory, marketing, and recurring monthly costs.',
      },
    ],
  },
  {
    slug: 'expense-budget-tracker',
    categoryId: 'commerce',
    categoryAr: 'حاسبات تجارية للمحلات',
    categoryEn: 'Commerce Calculators',
    titleAr: 'حاسبة المصروفات والميزانية والأهداف المالية',
    titleEn: 'Expense, Budget & Financial Goals Tracker',
    shortDescAr:
      'احسب مصروفاتك اليومية والأسبوعية والشهرية والسنوية تلقائيًا، وتابع سقف الميزانية وأهداف الادخار برسومات بيانية تفاعلية وتصدير CSV.',
    shortDescEn:
      'Track daily, weekly, monthly, and yearly expenses with interactive charts, monthly budget cap alerts, savings goals, and CSV export.',
    seoTitleAr: 'حاسبة المصروفات اليومية والشهرية والسنوية والأهداف المالية مجانًا',
    seoTitleEn: 'Free Daily, Weekly, Monthly & Yearly Expense & Goals Calculator',
    seoDescAr:
      'أداة مجانية لحساب المصروفات اليومية والأسبوعية والشهرية والسنوية مع رسومات بيانية (Donut & Bar Charts) وأهداف ادخار وحفظ محلي آمن.',
    seoDescEn:
      'Free expense and budget calculator converting daily, weekly, monthly, and yearly spend with interactive charts and savings goals.',
    badgeAr: 'جديد · رسومات بيانية',
    badgeEn: 'New · Charts & Goals',
    faqs: [
      {
        qAr: 'كيف تحوّل الأداة المصروف بين اليومي والأسبوعي والشهري والسنوي؟',
        aAr: 'تُحوّل كل بند إلى معدل يومي موحد ثم تعرض إجمالي إنفاقك تلقائيًا لكل فترة (يومي × 7 أسبوعيًا × 30 شهريًا × 365 سنويًا).',
        qEn: 'How does the tool convert between daily, weekly, monthly, and yearly?',
        aEn: 'Every item is normalized to a daily rate and projected across weekly (×7), monthly (×30), and yearly (×365) views automatically.',
      },
      {
        qAr: 'هل تُحفظ بيانات مصروفاتي بأمان؟',
        aAr: 'نعم، تُحفظ محليًا داخل متصفحك فقط ولا تُرسل إلى أي خادم خارجي، مع إمكانية تصديرها إلى ملف Excel (CSV) في أي وقت.',
        qEn: 'Is my expense data stored privately?',
        aEn: 'Yes, all data stays locally in your browser storage and is never sent to a server, with one-click CSV export.',
      },
    ],
  },
]

export const LISTED_FREE_TOOLS = FREE_TOOLS.filter((tool) => tool.slug !== 'interest-free-installments-calculator')

export function getFreeToolBySlug(slug: string): FreeToolItem | undefined {
  return FREE_TOOLS.find((t) => t.slug === slug)
}
