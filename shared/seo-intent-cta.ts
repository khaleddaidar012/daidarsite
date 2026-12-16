export type SeoIntentPageType =
  | 'pricing'
  | 'store_product'
  | 'flow_product'
  | 'hub_product'
  | 'service'
  | 'industry'
  | 'local'
  | 'article'
  | 'comparison'
  | 'tool'

export type SeoIntentCtaLink = {
  href: string
  label: string
  eventName: 'view_pricing' | 'view_case_study' | 'use_free_tool' | 'whatsapp_click' | 'none'
}

export type SeoIntentCtaConfig = {
  pageType: SeoIntentPageType
  intent: 'informational' | 'commercial' | 'transactional' | 'local'
  badge: string
  heading: string
  summary: string
  primary: SeoIntentCtaLink
  secondary: SeoIntentCtaLink
  note: string
}

const WHATSAPP_PREFILL_AR = 'https://wa.me/201061532875?text=' + encodeURIComponent('مرحبًا، أحتاج استشارة سريعة حول خدمات ومنتجات دعيدر.')
const WHATSAPP_PREFILL_EN = 'https://wa.me/201061532875?text=' + encodeURIComponent('Hello, I would like a quick consultation about Daidar services and products.')

export function resolveIntentCta(pageType: SeoIntentPageType, locale: 'ar' | 'en'): SeoIntentCtaConfig {
  const isAr = locale === 'ar'
  const prefix = `/${locale}`

  switch (pageType) {
    case 'pricing':
      return {
        pageType,
        intent: 'transactional',
        badge: isAr ? 'مسار واضح حسب احتياجك' : 'Clear next step',
        heading: isAr ? 'احسب التكلفة الأنسب لنشاطك أو ابدأ تجربتك الفعلية' : 'Estimate your cost or start your real trial',
        summary: isAr
          ? 'استخدم حاسبة تكلفة المتجر لتقدير الباقة المناسبة بالجنيه المصري، أو ابدأ تجربة متجري المجانية لمدة 14 يومًا بدون تعقيد.'
          : 'Use the store cost calculator in EGP or start your 14-day Matjari trial with transparent plans.',
        primary: { href: `${prefix}/hub/stores?view=landing`, label: isAr ? 'ابدأ تجربة متجري (14 يومًا)' : 'Start 14-day Matjari trial', eventName: 'none' },
        secondary: { href: `${prefix}/tools/online-store-cost-calculator`, label: isAr ? 'افتح حاسبة تكلفة المتجر' : 'Open Store Cost Calculator', eventName: 'use_free_tool' },
        note: isAr ? 'النقر على الروابط لا يُسجّل طلبًا تلقائيًا ولا يغيّر شروط التجربة.' : 'Clicking a CTA never creates an automatic order or alters trial terms.',
      }
    case 'store_product':
      return {
        pageType,
        intent: 'transactional',
        badge: isAr ? 'جاهز للتجربة الفعلية' : 'Ready for real trial',
        heading: isAr ? 'جرّب متجري لمدة 14 يومًا أو راجع الباقات المعتمدة' : 'Try Matjari for 14 days or inspect official plans',
        summary: isAr
          ? 'أنشئ متجرك الإلكتروني واختر من 5 تصميمات جاهزة مع رابط مباشر وتطبيق PWA.'
          : 'Launch your online store with 5 ready themes, direct store links, and installable PWA.',
        primary: { href: `${prefix}/hub/stores?view=landing`, label: isAr ? 'أنشئ متجرك الآن' : 'Create your store', eventName: 'none' },
        secondary: { href: `${prefix}/pricing`, label: isAr ? 'مقارنة باقات الجنيه المصري' : 'Compare EGP plans', eventName: 'view_pricing' },
        note: isAr ? 'التجربة 14 يومًا مجانية وتظهر بوضوح في لوحة صاحب المتجر.' : 'The 14-day trial is transparent and visible inside the store owner dashboard.',
      }
    case 'flow_product':
      return {
        pageType,
        intent: 'commercial',
        badge: isAr ? 'إدارة المبيعات والمخزون' : 'Sales & Inventory',
        heading: isAr ? 'هل يناسب Daidar Flow طبيعة مبيعاتك ومخزونك؟' : 'See if Daidar Flow fits your sales & inventory workflow',
        summary: isAr
          ? 'اطّلع على الباقة الشهرية المعتمدة لتنظيم الفواتير والمخزون، أو تواصل معنا لمناقشة احتياجات شركتك.'
          : 'Review the verified EGP subscription for invoices and inventory or contact us to validate your workflow.',
        primary: { href: `${prefix}/request?service=system`, label: isAr ? 'اطلب استشارة لنظام Flow' : 'Request Flow consultation', eventName: 'none' },
        secondary: { href: `${prefix}/pricing`, label: isAr ? 'راجع تفاصيل الباقة' : 'Review pricing details', eventName: 'view_pricing' },
        note: isAr ? 'نعرض فقط الوظائف المنفذة فعليًا دون وعود غير موثقة.' : 'We only present verified live capabilities without unverified promises.',
      }
    case 'hub_product':
      return {
        pageType,
        intent: 'commercial',
        badge: isAr ? 'حساب موحّد لخدمات دعيدر' : 'Unified Daidar Account',
        heading: isAr ? 'ابدأ من Daidar Hub لإدارة متاجرك واشتراكاتك' : 'Start from Daidar Hub to manage stores & subscriptions',
        summary: isAr
          ? 'تسجيل دخول موحّد للوصول إلى متجري ومتابعة حالة اشتراكاتك من مكان واحد.'
          : 'One unified account to access Matjari stores and manage your subscriptions cleanly.',
        primary: { href: `${prefix}/hub`, label: isAr ? 'الدخول إلى Daidar Hub' : 'Open Daidar Hub', eventName: 'none' },
        secondary: { href: `${prefix}/pricing`, label: isAr ? 'عرض الأسعار بالجنيه المصري' : 'View EGP pricing', eventName: 'view_pricing' },
        note: isAr ? 'إدارة الحسابات محمية بنظام الدخول الموحّد SSO الحالي.' : 'Accounts remain protected by the existing unified SSO system.',
      }
    case 'industry':
    case 'local':
    case 'service':
      return {
        pageType,
        intent: pageType === 'local' ? 'local' : 'commercial',
        badge: isAr ? 'حل برمجي مناسب لنشاطك في مصر' : 'Tailored for Egyptian businesses',
        heading: isAr ? 'عندك مشروع أو نظام تريد تنفيذه بخطوات واضحة؟' : 'Planning a website, store, or custom system in Egypt?',
        summary: isAr
          ? 'شاركنا متطلبات نشاطك لنوضح لك الخيار الأنسب: متجر جاهز عبر متجري أو نظام مخصص مبني على مقاس شركتك.'
          : 'Share your workflow so we can recommend the right fit: a ready Matjari store or a tailored custom system.',
        primary: { href: `${prefix}/request?service=system`, label: isAr ? 'اطلب عرض سعر / استشارة' : 'Request quote / consultation', eventName: 'none' },
        secondary: { href: `${prefix}/portfolio`, label: isAr ? 'شاهد أعمالنا الحقيقية' : 'Browse real case studies', eventName: 'view_case_study' },
        note: isAr ? 'تواصل مباشر بدون نماذج طويلة أو مكالمات غير مطلوبة.' : 'Direct consultation with a concise form and zero intrusive popups.',
      }
    case 'comparison':
      return {
        pageType,
        intent: 'commercial',
        badge: isAr ? 'انتقل من المقارنة إلى القرار العملي' : 'Move from comparison to action',
        heading: isAr ? 'اختر بين متجر جاهز بالتجربة المجانية أو نظام مخصص' : 'Choose between a ready trial store or a custom build',
        summary: isAr
          ? 'قارن باقات متجري الرسمية بالجنيه المصري أو احسب تكلفة متجرك المتوقعة قبل الالتزام بأي اشتراك.'
          : 'Inspect official Matjari EGP plans or estimate your expected store cost before committing.',
        primary: { href: `${prefix}/pricing`, label: isAr ? 'راجع الأسعار الرسمية (EGP)' : 'Check official EGP pricing', eventName: 'view_pricing' },
        secondary: { href: `${prefix}/tools/online-store-cost-calculator`, label: isAr ? 'احسب تكلفة متجرك' : 'Calculate store cost', eventName: 'use_free_tool' },
        note: isAr ? 'المقارنة مبنية على المعايير الموثقة فقط بدون أسعار منافسين مفترضة.' : 'Comparison is criteria-based without fabricated competitor prices.',
      }
    case 'tool':
      return {
        pageType,
        intent: 'informational',
        badge: isAr ? 'الخطوة التالية بعد الأداة' : 'Next step after this tool',
        heading: isAr ? 'هل تحتاج تنفيذ الحل عمليًا لنشاطك؟' : 'Ready to turn this estimate into a live solution?',
        summary: isAr
          ? 'يمكنك البدء مباشرة بتجربة متجري المجانية أو طلب استشارة سريعة عبر واتساب أو نموذج التواصل.'
          : 'Start with Matjari’s 14-day free trial or reach out via WhatsApp or our short contact form.',
        primary: { href: `${prefix}/request`, label: isAr ? 'تواصل معنا لتنفيذ المشروع' : 'Contact us to build it', eventName: 'none' },
        secondary: { href: isAr ? WHATSAPP_PREFILL_AR : WHATSAPP_PREFILL_EN, label: isAr ? 'استشارة سريعة عبر واتساب' : 'Quick WhatsApp chat', eventName: 'whatsapp_click' },
        note: isAr ? 'بياناتك داخل الأدوات المجانية لا تُجمع كبيانات شخصية.' : 'Free tool inputs are never collected as personal data.',
      }
    case 'article':
    default:
      return {
        pageType: 'article',
        intent: 'informational',
        badge: isAr ? 'طبّق ما قرأته عمليًا' : 'Put this guide into practice',
        heading: isAr ? 'استكشف الحلول والباقات المرتبطة بهذا الدليل' : 'Explore verified services and plans for this topic',
        summary: isAr
          ? 'سواء كنت تخطط لإطلاق متجر إلكتروني في مصر أو بناء نظام إدارة مخصص، ابدأ من الباقات الرسمية أو استشارة واضحة.'
          : 'Whether launching an Egyptian online store or a custom management system, start with transparent EGP plans or a clear consultation.',
        primary: { href: `${prefix}/pricing`, label: isAr ? 'اطّلع على الأسعار والباقات' : 'View plans & pricing', eventName: 'view_pricing' },
        secondary: { href: `${prefix}/request`, label: isAr ? 'اطلب استشارة لمشروعك' : 'Request project consultation', eventName: 'none' },
        note: isAr ? 'بدون نوافذ منبثقة مزعجة أو عروض ندرة وهمية.' : 'Zero intrusive popups or fake scarcity timers.',
      }
  }
}

export const SEO_INTENT_CTA_MATRIX: Array<{
  pageType: SeoIntentPageType
  searcherIntentAr: string
  searcherIntentEn: string
  primaryTarget: string
  secondaryTarget: string
}> = [
  { pageType: 'pricing', searcherIntentAr: 'الباحث عن سعر وباقات في مصر', searcherIntentEn: 'EGP price & plans searcher', primaryTarget: '/{locale}/hub/stores?view=landing', secondaryTarget: '/{locale}/tools/online-store-cost-calculator' },
  { pageType: 'store_product', searcherIntentAr: 'الباحث عن إنشاء متجر إلكتروني جاهز', searcherIntentEn: 'Ready e-commerce store searcher', primaryTarget: '/{locale}/hub/stores?view=landing', secondaryTarget: '/{locale}/pricing' },
  { pageType: 'flow_product', searcherIntentAr: 'الباحث عن نظام مبيعات ومخزون وحسابات', searcherIntentEn: 'Sales & inventory system searcher', primaryTarget: '/{locale}/request?service=system', secondaryTarget: '/{locale}/pricing' },
  { pageType: 'hub_product', searcherIntentAr: 'الباحث عن منظومة دعيدر هب وإدارة الاشتراكات', searcherIntentEn: 'Daidar Hub unified account searcher', primaryTarget: '/{locale}/hub', secondaryTarget: '/{locale}/pricing' },
  { pageType: 'service', searcherIntentAr: 'الباحث عن تطوير موقع أو نظام مخصص', searcherIntentEn: 'Custom website / system searcher', primaryTarget: '/{locale}/request?service=system', secondaryTarget: '/{locale}/portfolio' },
  { pageType: 'industry', searcherIntentAr: 'صاحب نشاط قطاعي (أثاث، شحن، عيادات، مقاولات...)', searcherIntentEn: 'Egypt vertical industry owner', primaryTarget: '/{locale}/request?service=system', secondaryTarget: '/{locale}/portfolio' },
  { pageType: 'local', searcherIntentAr: 'الباحث محليًا عن شركة برمجة في دمياط ومصر', searcherIntentEn: 'Local Damietta & Egypt software searcher', primaryTarget: '/{locale}/request?service=system', secondaryTarget: '/{locale}/portfolio' },
  { pageType: 'comparison', searcherIntentAr: 'المقارن بين منصات المتاجر والتطوير المخصص', searcherIntentEn: 'Platform vs custom comparison searcher', primaryTarget: '/{locale}/pricing', secondaryTarget: '/{locale}/tools/online-store-cost-calculator' },
  { pageType: 'tool', searcherIntentAr: 'مستخدم أداة مجانية (حاسبة/فاتورة/عرض سعر)', searcherIntentEn: 'Free business tool user', primaryTarget: '/{locale}/request', secondaryTarget: 'WhatsApp official link' },
  { pageType: 'article', searcherIntentAr: 'قارئ دليل تعليمي في مركز المعرفة', searcherIntentEn: 'Content hub educational guide reader', primaryTarget: '/{locale}/pricing', secondaryTarget: '/{locale}/request' },
]
