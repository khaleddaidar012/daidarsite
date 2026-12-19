export interface AcademyTrackSeed {
  id: string;
  slug: string;
  track_number: number;
  title_ar: string;
  title_en: string;
  description_ar: string;
  description_en: string;
  icon_key: string;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  estimated_minutes: number;
}

export interface AcademyArticleSeed {
  id: string;
  track_id: string;
  slug: string;
  title_ar: string;
  title_en: string;
  summary_ar: string;
  summary_en: string;
  content_ar: string;
  content_en: string;
  reading_minutes: number;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  dynamic_widgets: string[];
  is_new?: number;
  sort_order: number;
}

export interface AcademyQuizSeed {
  id: string;
  track_id: string;
  title_ar: string;
  title_en: string;
  passing_score: number;
  questions: Array<{
    id: string;
    question_type: 'mcq' | 'true_false' | 'scenario' | 'objection' | 'calculation';
    prompt_ar: string;
    prompt_en: string;
    options: Array<{ id: string; ar: string; en: string }>;
    correct_option_id: string;
    explanation_ar: string;
    explanation_en: string;
    review_article_slug: string;
  }>;
}

export interface AcademyScriptSeed {
  id: string;
  channel: 'whatsapp' | 'facebook' | 'instagram' | 'tiktok' | 'linkedin' | 'objection';
  stage: 'first_contact' | 'follow_up' | 'demo' | 'objection' | 'post_trial';
  industry: string;
  title_ar: string;
  title_en: string;
  body_ar: string;
  body_en: string;
  wrong_example_ar?: string;
  wrong_example_en?: string;
}

export interface ChecklistItemDef {
  key: string;
  week: 1 | 2 | 3 | 4;
  title_ar: string;
  title_en: string;
  default_target: number;
  unit_ar: string;
  unit_en: string;
}

export const ACADEMY_30_DAY_CHECKLIST: ChecklistItemDef[] = [
  { key: 'w1_learn_matjari', week: 1, title_ar: 'إنهاء المسار 1 و2 و3 وفهم تجربة متجري عمليًا', title_en: 'Complete Tracks 1–3 and explore Matjari demo hands-on', default_target: 3, unit_ar: 'مسارات', unit_en: 'tracks' },
  { key: 'w1_setup_link', week: 1, title_ar: 'نسخ رابط الإحالة وتجهيز 3 رسائل تعريفية مخصصة لنشاط واحد', title_en: 'Prepare your referral link and 3 tailored outreach scripts', default_target: 3, unit_ar: 'قوالب', unit_en: 'templates' },
  { key: 'w1_prospect_list', week: 1, title_ar: 'إعداد قائمة أصحاب محلات وصفحات نشطة تحتاج متجرًا منظمًا', title_en: 'Build a clean prospect list of active local shops', default_target: 20, unit_ar: 'نشاط تجاري', unit_en: 'shops' },
  { key: 'w2_first_outreach', week: 2, title_ar: 'التواصل الاستشاري المحترم مع أصحاب الأنشطة (بدون Spam)', title_en: 'Send respectful consultative outreach (zero spam)', default_target: 25, unit_ar: 'تواصل', unit_en: 'contacts' },
  { key: 'w2_demo_shares', week: 2, title_ar: 'مشاركة رابط المتجر التجريبي مع العملاء المهتمين وشرح خطوات البدء', title_en: 'Share interactive demo store and guide interested merchants', default_target: 10, unit_ar: 'عروض توضيحية', unit_en: 'demos' },
  { key: 'w3_trial_onboarding', week: 3, title_ar: 'متابعة أصحاب التجارب المجانية ومساعدتهم على رفع أول 5 منتجات', title_en: 'Follow up with free-trial merchants to add their first 5 products', default_target: 5, unit_ar: 'متابعات', unit_en: 'follow-ups' },
  { key: 'w3_objections_practice', week: 3, title_ar: 'مراجعة ردود الاعتراضات الستة وتحديث ملاحظات CRM بعد كل محادثة', title_en: 'Review the 6 core objections and log notes after each chat', default_target: 6, unit_ar: 'اعتراضات', unit_en: 'objections' },
  { key: 'w4_analytics_review', week: 4, title_ar: 'قراءة أرقام التحويل الشهرية وتحديد أفضل قناة جلبت تسجيلات حقيقية', title_en: 'Review monthly conversion funnel and double down on best channel', default_target: 1, unit_ar: 'مراجعة شهرية', unit_en: 'monthly review' },
  { key: 'w4_renewals_care', week: 4, title_ar: 'الاطمئنان على العملاء قبل نهاية الـ 14 يومًا المجانية والإجابة على أسئلتهم', title_en: 'Check in with merchants before their 14-day trial ends', default_target: 5, unit_ar: 'عملاء', unit_en: 'merchants' },
];

export const ACADEMY_TRACKS_SEED: AcademyTrackSeed[] = [
  { id: 'track-1', slug: 'meet-daidar', track_number: 1, title_ar: 'تعرّف على دعيدر', title_en: 'Meet Daidar Solutions', description_ar: 'من نحن، منظومة Daidar Hub، أعمالنا الحقيقية، وقيمنا المهنية والشرعية.', description_en: 'Who we are, the Daidar Hub ecosystem, real portfolio work, and ethical principles.', icon_key: 'building', difficulty: 'beginner', estimated_minutes: 12 },
  { id: 'track-2', slug: 'partner-program', track_number: 2, title_ar: 'كيف يعمل برنامج شركاء دعيدر؟', title_en: 'How Daidar Partners Works', description_ar: 'آلية الإحالة، الإسناد، العملاء المؤهلون، وشفافية العمولات بدون أي رسوم.', description_en: 'Referral links, attribution, qualified customers, and transparent zero-fee commissions.', icon_key: 'compass', difficulty: 'beginner', estimated_minutes: 18 },
  { id: 'track-3', slug: 'master-matjari', track_number: 3, title_ar: 'احتراف منتج متجري', title_en: 'Mastering Matjari', description_ar: 'كل ما تحتاجه لشرح متجري، التصميمات الخمسة، QR وPWA، وتقديم Demo مقنع.', description_en: 'Everything to pitch Matjari: 5 themes, QR & PWA install, live plans, and demo walkthroughs.', icon_key: 'store', difficulty: 'beginner', estimated_minutes: 28 },
  { id: 'track-4', slug: 'ideal-customer-icp', track_number: 4, title_ar: 'من هو العميل المناسب؟ (ICP)', title_en: 'Ideal Customer Profile (ICP)', description_ar: 'تحديد الشرائح الـ 12 المباحة وعلامات التاجر الجاهز للاشتراك الفعلي.', description_en: 'Targeting the 12 eligible business niches and spotting conversion-ready merchants.', icon_key: 'target', difficulty: 'beginner', estimated_minutes: 15 },
  { id: 'track-5', slug: 'marketing-channels', track_number: 5, title_ar: 'طرق التسويق الاحترافية', title_en: 'Professional Marketing Channels', description_ar: 'استراتيجيات عملية لـ 9 قنوات تسويقية (فيسبوك، واتساب، إنستجرام، تيك توك، مباشر، إعلانات) بدون Spam.', description_en: 'Actionable strategies across 9 ethical marketing channels without spam or mandatory ad spend.', icon_key: 'megaphone', difficulty: 'intermediate', estimated_minutes: 25 },
  { id: 'track-6', slug: 'sales-and-objections', track_number: 6, title_ar: 'احتراف المبيعات والتفاوض', title_en: 'Consultative Sales & Objections', description_ar: 'منهج البيع الاستشاري والرد الاحترافي على أشهر 6 اعتراضات للعملاء.', description_en: 'Consultative selling and professional responses to the 6 most common buyer objections.', icon_key: 'handshake', difficulty: 'intermediate', estimated_minutes: 22 },
  { id: 'track-7', slug: 'crm-followup', track_number: 7, title_ar: 'استخدام CRM والمتابعة المنظمة', title_en: 'CRM & Structured Follow-up', description_ar: 'تنظيم العملاء المحتملين والملاحظات ومتابعات التجارب المجانية والتجديدات.', description_en: 'Managing leads, notes, trial onboarding check-ins, and renewal care systematically.', icon_key: 'kanban', difficulty: 'intermediate', estimated_minutes: 16 },
  { id: 'track-8', slug: 'commissions-and-levels', track_number: 8, title_ar: 'العمولات والمستويات والأرباح', title_en: 'Commissions, Levels & Earnings', description_ar: 'فهم المستويات الخمسة (20% إلى 30%)، الترقية التلقائية، وحاسبة الأرباح التفاعلية.', description_en: 'Understanding the 5 levels (20%–30%), auto-promotions, and interactive earnings calculator.', icon_key: 'layers', difficulty: 'beginner', estimated_minutes: 16 },
  { id: 'track-9', slug: 'withdrawals-guide', track_number: 9, title_ar: 'طرق سحب الأرباح والأمان المالي', title_en: 'Withdrawals & Financial Security', description_ar: 'الوسائل المفعّلة حاليًا، الحدود الدنيا، مواعيد المراجعة، وقواعد حماية حسابك.', description_en: 'Active payout methods, minimum thresholds, review timelines, and account safety rules.', icon_key: 'wallet', difficulty: 'beginner', estimated_minutes: 10 },
  { id: 'track-10', slug: 'analytics-performance', track_number: 10, title_ar: 'فهم الإحصائيات وتحسين الأداء', title_en: 'Reading Analytics & Improving Performance', description_ar: 'تحليل رحلة الزائر (`500 → 50 → 5`) وقراءة الفجوات بدون استنتاجات عشوائية.', description_en: 'Reading funnel metrics (`500 → 50 → 5`) and diagnosing gaps with real data.', icon_key: 'bar-chart', difficulty: 'advanced', estimated_minutes: 14 },
  { id: 'track-11', slug: 'first-30-days-plan', track_number: 11, title_ar: 'خطة أول 30 يومًا للمسوّق', title_en: 'Your First 30 Days Action Plan', description_ar: 'خطة عملية من 4 أسابيع مع قائمة مهام تفاعلية قابلة للتخصيص والحفظ.', description_en: 'A practical 4-week execution roadmap with a saved interactive checklist.', icon_key: 'calendar', difficulty: 'beginner', estimated_minutes: 12 },
  { id: 'track-12', slug: 'common-mistakes', track_number: 12, title_ar: 'أخطاء ومخالفات يجب تجنبها', title_en: '14 Mistakes & Violations to Avoid', description_ar: 'أهم 14 خطأً شائعًا يضعف التحويل أو يعرّض حساب المسوق للمراجعة.', description_en: 'The 14 pitfalls that hurt conversion or trigger compliance review.', icon_key: 'shield-alert', difficulty: 'beginner', estimated_minutes: 14 },
];

export const ACADEMY_ARTICLES_SEED: AcademyArticleSeed[] = [
  // Track 1
  {
    id: 'art-1-1', track_id: 'track-1', slug: 'who-is-daidar-and-hub', sort_order: 1, reading_minutes: 6, difficulty: 'beginner', is_new: 1,
    dynamic_widgets: ['portfolio_links'],
    title_ar: 'من هي دعيدر للحلول البرمجية؟ وكيف تعمل منظومة Daidar Hub؟',
    title_en: 'Who Is Daidar Solutions & How Does Daidar Hub Work?',
    summary_ar: 'تعرف على هوية دعيدر، منتجاتها البرمجية، وقيم العمل المهنية والشرعية التي تميز عرضك أمام العميل.',
    summary_en: 'Learn Daidar’s real identity, core software products, and ethical business values.',
    content_ar: `## هوية دعيدر للحلول البرمجية
**دعيدر للحلول البرمجية (Daidar Solutions)** شركة متخصصة في بناء أنظمة الأعمال والمتاجر الإلكترونية والمواقع والحلول البرمجية العملية للسوق المصري والعربي.

### ماذا تضم منظومة Daidar Hub؟
1. **منصة متجري (Matjari):** متجر إلكتروني جاهز خلال دقائق مع 5 تصميمات مستقلة، رابط قصير وQR، إمكانية التثبيت كتطبيق (PWA)، واستقبال الطلبات مباشرة دون عمولة على المبيعات.
2. **أنظمة إدارة الأعمال (Daidar Systems):** أنظمة محاسبة ومبيعات ومخزون وفواتير للأنشطة التجارية (محلات ملابس، سوبر ماركت، أدوات كهربائية، ومخازن).
3. **المواقع والتطبيقات المخصصة:** مواقع شركات، أنظمة مخصصة، وتطبيقات أندرويد.

### قيمنا وأخلاقيات العمل (الالتزام الأساسي لكل شريك)
- **الصدق الكامل:** نعرض المزايا الفعلية فقط بدون مبالغة أو وعود بأرباح مضمونة.
- **الشفافية المالية:** كل الأسعار ومدة التجربة المجانية معلنة بوضوح للعميل قبل الاشتراك.
- **بيع حقيقي مباح فقط:** نساعد أصحاب الأنشطة التجارية المباحة على تنظيم بيعهم وتكبير شغلهم.`,
    content_en: `## About Daidar Solutions
**Daidar Solutions** builds practical online stores, business management systems, and custom web software for merchants across Egypt and the Arab region.

### Inside the Daidar Hub Ecosystem
1. **Matjari Platform:** Launch a ready online store in minutes with 5 distinct themes, short link & QR code, PWA installability, and direct ordering with 0% sales commission.
2. **Business Management Systems:** Point-of-sale, inventory, and invoicing systems tailored to retail stores.
3. **Custom Websites & Apps:** Tailored company websites, custom portals, and Android applications.

### Our Core Values
- **Radical honesty:** Pitch real, live capabilities — never exaggerated claims or guaranteed revenue promises.
- **Transparent pricing:** All plans and trial terms are clearly stated upfront.
- **Permitted real commerce:** Partner exclusively with legitimate, lawful retail and service businesses.`,
  },
  // Track 2
  {
    id: 'art-2-1', track_id: 'track-2', slug: 'how-daidar-partners-works', sort_order: 1, reading_minutes: 8, difficulty: 'beginner', is_new: 1,
    dynamic_widgets: ['partner_levels'],
    title_ar: 'كيف يعمل برنامج شركاء دعيدر؟ (الإحالة، التأهل، والضوابط الشرعية)',
    title_en: 'How Daidar Partners Works: Attribution, Qualification & Compliance',
    summary_ar: 'فهم دقيق لكيفية احتساب العميل المؤهل عبر Global User ID والضوابط الشرعية للبرنامج.',
    summary_en: 'Exact rules for referral attribution, Global User ID deduplication, and ethical compliance.',
    content_ar: `## كيف تبدأ وتحقق عمولات حقيقية؟
1. **رابط إحالة خاص بك:** تشاركه مع صاحب النشاط المهتم، فيُربط حسابه تلقائيًا بك عند التسجيل.
2. **تجربة العميل المجانية:** يجرّب العميل متجري بحرية، وتساعده أنت على رفع أول منتجاته ومعاينة متجره.
3. **متى يُعدّ العميل مؤهلًا للترقية والعمولة؟**
   - ارتباط مؤكد برابط الإحالة الخاص بك.
   - دفع اشتراك فعلي مؤكد في خدمة مشمولة بالبرنامج.
   - انتهاء فترة المراجعة والاسترداد.
   - ألا يكون حسابًا تجريبيًا أو وهميًا أو إحالة ذاتية.

### قاعدة منع التكرار (Global User ID)
يُحتسب كل عميل فريد **مرة واحدة فقط** في عدّاد الترقية عبر معرّف المستخدم الموحد (\`Global User ID\`)، حتى لو جدّد اشتراكه أو أنشأ أكثر من متجر. أما العمولة المالية فتُحتسب على مدفوعاته المؤهلة وتجديداته داخل مدة الاستحقاق وفق نسبتك الحالية.

### الضوابط الشرعية والمهنية
- الانضمام والترقية **مجانيان 100%** — لا توجد رسوم ولا شراء مستويات.
- **لا يوجد تسويق شبكي (MLM):** لا توجد عمولات على استقطاب مسوّقين آخرين؛ العمولة مقابل بيع خدمة فعلية مباحة فقط.`,
    content_en: `## How You Earn Real Commissions
1. **Your Unique Referral Link:** Share it with prospective merchants so their signup is accurately attributed to you.
2. **Guided Free Trial:** Help the merchant add their first products and preview their live store.
3. **What Makes a Customer Qualified?**
   - Confirmed attribution to your partner account.
   - Verified paid subscription for an eligible service.
   - Completion of the review/refund window.
   - Genuine customer (no test/fake accounts or self-referrals).

### Global User ID Deduplication
Each unique customer counts **once** toward your promotion threshold via \`Global User ID\`, even if they renew or open additional stores. Commissions continue to accrue on their eligible renewals within the entitlement period at your current rate.

### Ethical & Legal Standards
- Joining and leveling up are **100% free** — no paid tiers or fees.
- **Zero MLM:** No commissions for recruiting other marketers; commissions are strictly for real sales of lawful services.`,
  },
  // Track 3 (Core Matjari Mastery)
  {
    id: 'art-3-1', track_id: 'track-3', slug: 'matjari-value-and-live-pricing', sort_order: 1, reading_minutes: 9, difficulty: 'beginner', is_new: 1,
    dynamic_widgets: ['matjari_plans'],
    title_ar: 'شرح منتج متجري: البيع التقليدي مقابل المتجر + الباقات والأسعار الحية',
    title_en: 'Pitching Matjari: Traditional Selling vs Online Store + Live Plans',
    summary_ar: 'كيف تشرح لصاحب المحل الفرق العملي بين إرسال صور متفرقة على واتساب وبين متجر منظم بدون عمولة.',
    summary_en: 'How to explain the real difference between chaotic WhatsApp photo selling and a 0%-commission store.',
    content_ar: `## لماذا يحتاج صاحب المحل إلى «متجري»؟
أغلب أصحاب المحلات يضيّعون ساعات يوميًا في الرد على نفس الأسئلة: *"بكام ده؟ عندك صور تانية؟ إيه المتاح دلوقتي؟"*.

### التحول الذي يقدمه متجري لصاحب المحل
- **كتالوج منظم بأسعار وصور واضحة:** رابط واحد قصير + QR Code يضعه في البايو وعلى الكارت وعلى باب المحل.
- **استقبال الطلبات مرتّبة:** العميل يختار المنتجات والكميات ويكتب اسمه ورقمه وعنوانه، فيصل الطلب جاهزًا ومجمّعًا على لوحة المتجر وواتساب.
- **5 تصميمات مستقلة (Themes):** كلاسيكي، مينيمال، بوتيك، تقني داكن، وكتالوج سريع — كل نشاط يختار الشكل الأنسب له.
- **تطبيق قابل للتثبيت (PWA):** يمكن للزبون أو التاجر إضافة المتجر للشاشة الرئيسية باسم المتجر وشعاره (تثبيت تطبيق ويب عبر المتصفح، وليس تطبيق متجر Google Play تلقائيًا — اشرح ذلك بصدق دائمًا).
- **0% عمولة على المبيعات:** كل أرباح التاجر له بالكامل، واشتراك شهري ثابت وواضح.

### الباقات والأسعار الحية (تُجلب مباشرة من النظام المركزي):`,
    content_en: `## Why Local Merchants Need Matjari
Most shop owners spend hours every day answering the same DMs: *"How much is this? What else is available?"*

### What Matjari Solves Immediately
- **Organized visual catalog:** One clean short link + printable QR code for social bios and shop counters.
- **Structured orders:** Buyers pick products and quantities and submit name, phone, and address directly to the dashboard & WhatsApp.
- **5 Distinct Storefront Themes:** Classic, Minimal, Boutique, Tech Dark, and Catalog.
- **Installable Web App (PWA):** Customers can add the store to their home screen with the store's name and logo (always explain accurately that this is browser PWA installation, not automatic Google Play publishing).
- **0% Sales Commission:** Merchants keep 100% of every sale with transparent fixed monthly plans.

### Live Plans & Pricing (Pulled Automatically from Central Pricing):`,
  },
  {
    id: 'art-3-2', track_id: 'track-3', slug: 'matjari-demo-and-onboarding-playbook', sort_order: 2, reading_minutes: 8, difficulty: 'intermediate',
    dynamic_widgets: [],
    title_ar: 'دليل تقديم العرض التوضيحي (Demo) ومساعدة العميل على إطلاق متجره في 10 دقائق',
    title_en: 'Live Demo Playbook: Helping a Merchant Launch in 10 Minutes',
    summary_ar: 'خطوات عملية لتقديم تجربة مقنعة وإقناع العميل بإضافة أول 3 منتجات خلال أول جلسة.',
    summary_en: 'Step-by-step walkthrough to run an effective demo and get the merchant’s first 3 products live.',
    content_ar: `## قاعدة الـ 10 دقائق في بيع متجري
صاحب المحل لا يشتري كلامًا نظريًا؛ يقتنع فورًا عندما **يرى اسم محله ومنتجاته الفعلية داخل متجر شيك على موبايله**.

### خطوات العرض التوضيحي الناجح
1. **ابدأ بالمشكلة لا بالمزايا:** اسأله: *"بتستقبل كام رسالة يوميًا بتسأل على السعر وتروح من غير طلب؟"*
2. **افتح المتجر التجريبي أمامه على الموبايل:** أره سرعة التصفح، شارات المنتجات (\`عرض\`، \`متوفر اليوم\`، \`حجز مسبق\`)، وسهولة السلة وإتمام الطلب.
3. **اربط الثيم بنشاطه:** لو محل ملابس أو أحذية اعرض له \`Minimal\`؛ لو عطور وهدايا اعرض \`Boutique\`؛ لو موبايلات وإلكترونيات اعرض \`Tech Dark\`؛ لو سوبر ماركت أو أدوات كهربائية اعرض \`Catalog\`.
4. **أطلق معه أول 3 منتجات فورًا:** أثناء الـ 14 يومًا المجانية (بدون دفع مقدم وبدون خصم تلقائي)، ساعده يرفع اللوجو و3 منتجات ويجرّب إرسال الرابط لنفسه على واتساب.`,
    content_en: `## The 10-Minute Demo Rule
Merchants don't buy feature lists — they buy the moment they **see their own shop name and real products live on their phone**.

### 4-Step Demo Walkthrough
1. **Lead with their daily pain:** Ask how many price-inquiry messages go unanswered each day.
2. **Show the storefront on mobile:** Highlight fast browsing, product badges (\`Offer\`, \`Available Today\`, \`Pre-order\`), and frictionless checkout.
3. **Match the theme to their niche:** Minimal for apparel, Boutique for perfumes/gifts, Tech Dark for electronics, Catalog for groceries/hardware.
4. **Launch 3 real products during the 14-day free trial:** No upfront payment, no auto-charge — help them upload their logo and test sharing the link on WhatsApp.`,
  },
  // Track 4
  {
    id: 'art-4-1', track_id: 'track-4', slug: 'icp-12-permitted-niches', sort_order: 1, reading_minutes: 7, difficulty: 'beginner',
    dynamic_widgets: [],
    title_ar: 'من هو العميل المثالي؟ الفئات الـ 12 المباحة وعلامات التاجر الجاهز للاشتراك',
    title_en: 'Ideal Customer Profile (ICP): 12 Permitted Niches & Buying Signals',
    summary_ar: 'كيف تختار الأنشطة الأعلى تحويلًا وتوفّر وقتك بدل ملاحقة عملاء غير مستعدين.',
    summary_en: 'How to prioritize high-converting retail niches and spot ready-to-buy merchants.',
    content_ar: `## مصطلح ICP وSegmentation ببساطة
- **ICP (Ideal Customer Profile):** مواصفات العميل المثالي الذي يحقق أعلى استفادة من متجري ويكمل اشتراكه.
- **Lead (عميل محتمل):** صاحب نشاط أبدى اهتمامًا أو بدأ محادثة معك.

### الفئات الـ 12 المباحة الأعلى احتياجًا لمتجري
1. محلات الملابس الرجالي والأطفالي والمحجبات.
2. محلات الأحذية والشنط.
3. محلات العطور ومستحضرات العناية.
4. محلات الموبايلات والإكسسوارات.
5. محلات الأدوات الكهربائية والإضاءة.
6. محلات ومعارض الأثاث (خاصة دمياط والمدن الصناعية).
7. محلات الأدوات المنزلية والمطبخ.
8. محلات المواد الغذائية والتمور والعطارة والبن.
9. محلات الإكسسوارات والساعات والهدايا.
10. تجار الجملة والموزعون (يحتاجون كتالوج أسعار سريع).
11. المشروعات المنزلية والأسر المنتجة (مخبوزات، هاند ميد).
12. المكتبات والأدوات المكتبية والقرطاسية.

### 4 علامات للعميل الجاهز للشراء
- ينشر منتجاته بانتظام على فيسبوك/إنستجرام/واتساب.
- لديه 15 منتجًا فأكثر ويعاني من تكرار سؤال *"السعر كام؟"*.
- يرد على العملاء بنفسه أو لديه موظف مبيعات يضيع وقته في إرسال الصور.
- يبحث عن مظهر احترافي يزيد ثقة الزبون عند الطلب أونلاين.`,
    content_en: `## Understanding ICP & Leads
- **ICP (Ideal Customer Profile):** The exact merchant profile that gets maximum value from Matjari and stays subscribed.
- **Lead:** A shop owner who shows genuine interest or starts a conversation.

### Top 12 Permitted High-Fit Niches
Clothing, Footwear & Bags, Perfumes & Care, Mobile & Accessories, Electrical Supplies, Furniture Workshops, Kitchenware & Home Goods, Groceries/Coffee/Spices, Watches & Gifts, Wholesalers, Home-based Craft/Bakery Businesses, and Stationery Shops.

### 4 Buying Signals
- Posts products regularly on social media or WhatsApp Status.
- Carries 15+ SKUs and repeatedly answers "How much?" messages.
- Spends too much time sending individual photos manually.
- Wants a trustworthy branded storefront link.`,
  },
  // Track 5
  {
    id: 'art-5-1', track_id: 'track-5', slug: 'nine-ethical-marketing-channels', sort_order: 1, reading_minutes: 10, difficulty: 'intermediate',
    dynamic_widgets: [],
    title_ar: 'خريطة القنوات الـ 9 للتسويق الاحترافي (بدون Spam وبدون إلزام بالإعلانات)',
    title_en: 'The 9 Ethical Marketing Channels Playbook (Zero Spam)',
    summary_ar: 'كيف تجذب تجارًا حقيقيين عبر فيسبوك، واتساب، إنستجرام، تيك توك، يوتيوب، لينكدإن، والتسويق المباشر.',
    summary_en: 'How to acquire real merchants via Facebook, WhatsApp, Instagram, TikTok, YouTube, LinkedIn, and direct outreach.',
    content_ar: `## ليس شرطًا أن تدفع إعلانات لتنجح
يمكنك تحقيق مبيعات ممتازة بالمحتوى والتواصل المباشر الذكي. الإعلانات الممولة خيار متقدم لمن يرغب، مع استخدام روابط UTM وتجربة أكثر من رسالة (A/B Testing).

### القنوات الـ 9 وكيف تستخدم كل قناة باحتراف
1. **Facebook:** محتوى تعليمي قصير في مجموعات التجار (حل مشكلة تنظيم الطلبات) بدل نشر روابط عشوائية تُحظر كـ Spam.
2. **WhatsApp:** رسالة قصيرة مخصصة باسم محل التاجر تسأل عن طريقة استقبال طلباته قبل إرسال أي رابط.
3. **Instagram:** كاروسيل/ستوري يشرح الفرق بين الفوضى في الرسائل وبين كتالوج منظم بـ 5 تصميمات (بدون صور أشخاص أو موسيقى).
4. **TikTok / Reels:** تسجيل شاشة سريع (30 ثانية) يوضح كيف ينشئ التاجر متجره ويرفع منتجًا ويستقبل طلبًا.
5. **YouTube:** شروحات مفصلة (3–5 دقائق) لإنشاء متجر لكل نشاط (ملابس، عطور، موبايلات).
6. **LinkedIn:** محتوى مهني يستهدف أصحاب المصانع وتجار الجملة ومديري المبيعات.
7. **التسويق المباشر الميداني:** زيارة محلات منطقتك بمتجر تجريبي مفتوح على هاتفك.
8. **الشراكات المحلية:** التعاون مع مصوري المنتجات، مصممي اللوجو، وشركات الشحن لإحالة عملائهم.
9. **الإعلانات الممولة (اختياري):** استهداف أصحاب الصفحات التجارية برسالة واضحة تقود للتجربة المجانية 14 يومًا.`,
    content_en: `## Paid Ads Are Optional — Value Comes First
You never need to pay for ads to succeed. Organic content and consultative outreach work strongly when done respectfully.

### The 9 Channels Summarized
1. **Facebook:** Helpful posts in merchant communities solving order-chaos pain — never spam links.
2. **WhatsApp:** Personalized 2-line messages referencing the merchant’s actual shop before sharing any link.
3. **Instagram:** Clean UI showcase slides (no people/music) contrasting manual DM chaos with a branded catalog.
4. **TikTok / Reels:** 30-second screen recordings showing real store creation & mobile checkout.
5. **YouTube:** Niche walkthroughs (apparel, perfumes, electronics).
6. **LinkedIn:** B2B posts targeting wholesalers and manufacturers.
7. **Local Direct Visits:** Showing the live mobile demo in person to neighborhood shops.
8. **Local Partnerships:** Partnering with product photographers, graphic designers, and shipping couriers.
9. **Paid Ads (Optional):** Targeted merchant ads with clean UTM tracking and A/B messaging.`,
  },
  // Track 6
  {
    id: 'art-6-1', track_id: 'track-6', slug: 'consultative-sales-and-6-objections', sort_order: 1, reading_minutes: 9, difficulty: 'intermediate',
    dynamic_widgets: [],
    title_ar: 'البيع الاستشاري والرد الاحترافي على أشهر 6 اعتراضات للعملاء',
    title_en: 'Consultative Selling & Handling the 6 Core Merchant Objections',
    summary_ar: 'مقارنة عملية بين الرد الخاطئ والرد الاستشاري الصادق بدون ضغط أو وعود غير حقيقية.',
    summary_en: 'Practical side-by-side comparison of weak vs consultative answers without pressure or hype.',
    content_ar: `## ما هو البيع الاستشاري؟
بدل أن تضغط على التاجر ليشترك، اجلس في صفه كـ **مستشار يفهم مشكلته**. اسأله عن عدد منتجاته وطريقة استلام الطلبات، ثم اشرح له كيف يحل متجري هذه النقطة تحديدًا.

### أشهر 6 اعتراضات وكيف ترد عليها باحتراف
1. **«أنا ببيع على واتساب وفيسبوك ومكفيني»:**
   - لا تهاجم واتساب؛ قل له: *"ممتاز، متجري لا يلغي واتساب، بل يكمّله: بدل ما تبعث 20 صورة لكل زبون، تبعث رابطًا واحدًا والعميل يختار ويبعث لك الطلب جاهزًا على واتساب."*
2. **«الاشتراك غالي / مش عاوز أدفع قبل ما أجرب»:**
   - وضّح فورًا: *"عندك 14 يومًا تجربة مجانية كاملة بدون دفع مقدم وبدون خصم تلقائي — جرّب بنفسك مع زبائنك الأول، وبعدها قرر بحرية."*
3. **«أنا مش بفهم في التكنولوجيا والبرمجة»:**
   - أره لوحة إضافة المنتج من الموبايل: اسم + سعر + صورة = المنتج نزل في المتجر في 20 ثانية.
4. **«هيجيبلي مبيعات مضمونة؟»:**
   - كن صادقًا 100%: *"المتجر أداة تنظيم واحترافية تسهل على زبائنك الطلب وترفع ثقتهم، لكن المبيعات تعتمد على منتجاتك وتسويقك — ولا نعد بمبيعات مضمونة."*
5. **«عندي منتجات كتير ومش فاضي أرفعها»:**
   - اقترح عليه يبدأ بأكثر 10 منتجات مبيعًا فقط خلال 15 دقيقة ويكمل الباقي تدريجيًا.
6. **«هفكر وأرجعلك»:**
   - احترم قراره وحدد خطوة بسيطة: *"بالتأكيد! هبعتلك رابط المتجر التجريبي تتفرج عليه براحتك، ولو حبيت نجهّز متجرك التجريبي المجاني بكرة في 5 دقايق قولي."*`,
    content_en: `## What Is Consultative Selling?
Instead of pushing for a quick sale, act as a helpful advisor. Understand their catalog size and daily bottlenecks, then map Matjari to that exact pain.

### Handling the 6 Core Objections Honestly
1. **"WhatsApp & Facebook are enough":** Matjari complements WhatsApp — one organized link sends complete structured orders directly to their WhatsApp.
2. **"I don't want to pay before trying":** Highlight the 14-day free trial with zero upfront payment and zero auto-charge.
3. **"I'm not technical":** Show adding a product from a phone (name + price + photo in 20 seconds).
4. **"Will it guarantee sales?":** Be 100% transparent — Matjari organizes ordering and boosts buyer trust, while sales depend on the merchant’s products and marketing.
5. **"Too many products to upload":** Suggest launching with their top 10 bestsellers in 15 minutes first.
6. **"Let me think about it":** Respect their pace, leave the interactive demo link, and agree on a friendly check-in time.`,
  },
  // Track 7
  {
    id: 'art-7-1', track_id: 'track-7', slug: 'crm-10-step-workflow', sort_order: 1, reading_minutes: 7, difficulty: 'intermediate',
    dynamic_widgets: [],
    title_ar: 'كيف تدير عملاءك ومتابعاتك عبر CRM؟ (السيناريو العملي في 10 خطوات)',
    title_en: 'Managing Leads & Follow-Ups in CRM (10-Step Workflow)',
    summary_ar: 'الفرق بين التحديثات التلقائية واليدوية وكيف تحوّل التجارب المجانية إلى اشتراكات مستقرة.',
    summary_en: 'Distinguishing automatic vs manual CRM updates and guiding trials cleanly to renewal.',
    content_ar: `## ما هو الـ CRM ولماذا يضاعف إنتاجيتك؟
**CRM (Customer Relationship Management)** هو نظام تنظيم علاقتك بالعملاء المحتملين حتى لا تنسى عميلًا سألك أمس أو تاجرًا ستنتهي تجربته المجانية بعد 3 أيام.

### السيناريو العملي من 10 خطوات (تلقائي مقابل يدوي)
1. *(يدوي)* سجّل اسم العميل ونشاطه ورقمه ومصدره في قائمة متابعتك.
2. *(يدوي)* دوّن ملاحظة مختصرة عن مشكلته الأساسية (مثل: "عنده 40 منتج ملابس ومشغول بالردود").
3. *(يدوي)* أرسل له رابط الإحالة أو المتجر التجريبي وحدّد موعد متابعة بعد 48 ساعة.
4. *(تلقائي)* عند تسجيل العميل من رابطك يُربط حسابه بك في النظام تلقائيًا.
5. *(يدوي)* تواصل معه في اليوم الأول للتجربة لمساعدته في رفع أول 3 منتجات.
6. *(يدوي)* في اليوم الخامس اسأله هل شارك رابط المتجر في البايو وواتساب.
7. *(يدوي)* في اليوم الحادي عشر ذكّره بموعد انتهاء التجربة المجانية وأجب عن أسئلته حول الباقات.
8. *(تلقائي)* عند دفع العميل وتأكيد الاشتراك وانتهاء فترة المراجعة يُسجَّل كعميل مؤهل وتُضاف عمولتك.
9. *(تلقائي)* عند بلوغ عتبة المستوى التالي تتم ترقيتك تلقائيًا وترتفع نسبتك للمدفوعات القادمة.
10. *(يدوي)* تابع رضا العميل شهريًا لتحافظ على استمراره وتجديده.`,
    content_en: `## Why Structured Follow-Up Wins
A **CRM** keeps every prospect, trial start date, and follow-up reminder organized so no warm lead slips through the cracks.

### The 10-Step Workflow (Manual vs Automatic)
1. *(Manual)* Record shop name, niche, and contact channel.
2. *(Manual)* Log their specific pain point.
3. *(Manual)* Share your referral/demo link and schedule a 48h follow-up.
4. *(Automatic)* System attributes the signup to your partner ID.
5. *(Manual)* Day 1 check-in: help upload their first 3 products.
6. *(Manual)* Day 5 check-in: confirm they shared the store link on bio/WhatsApp.
7. *(Manual)* Day 11 check-in: clarify plan options before trial ends.
8. *(Automatic)* Confirmed paid subscription + review window completes → customer qualifies and commission records.
9. *(Automatic)* Crossing a tier threshold triggers automatic level promotion for future payments.
10. *(Manual)* Periodic check-in to support retention and renewals.`,
  },
  // Track 8
  {
    id: 'art-8-1', track_id: 'track-8', slug: 'commissions-levels-and-calculator', sort_order: 1, reading_minutes: 8, difficulty: 'beginner', is_new: 1,
    dynamic_widgets: ['partner_levels', 'earnings_calculator'],
    title_ar: 'فهم المستويات الخمسة (20%–30%) والترقية التلقائية + حاسبة الأرباح التفاعلية',
    title_en: 'The 5 Partner Levels (20%–30%), Auto-Promotions & Earnings Calculator',
    summary_ar: 'استعرض جدول المستويات الحي من النظام واحسب سيناريوهات دخل تقديرية بوضوح وشفافية.',
    summary_en: 'Explore live database tiers and simulate illustrative earnings scenarios transparently.',
    content_ar: `## كيف تتدرج عمولتك مع نمو مبيعاتك الحقيقية؟
كلما ساعدت عددًا أكبر من العملاء المؤهلين على الاشتراك الفعلي، يرقّيك النظام تلقائيًا من الخادم إلى المستوى الأعلى:
- تُطبّق النسبة الجديدة على **جميع المدفوعات المؤهلة المستقبلية** (بما فيها تجديدات عملائك السابقين داخل مدة الاستحقاق).
- لا تُعاد حسابات العمولات السابقة ولا تتغير مدة استحقاق العميل بسبب الترقية.
- افتراضيًا تحتفظ بمستواك التراكمي ولا تفقده بانتهاء اشتراك عميل عادي.

### جدول المستويات الحي وحاسبة الأرباح التفاعلية:`,
    content_en: `## How Your Commission Grows Through Real Sales
As your unique qualified customers grow, the server automatically promotes you to higher tiers:
- Your new percentage applies to **all future eligible payments** (including renewals of existing customers within their entitlement window).
- Historical commissions are never retroactively rewritten, and customer entitlement windows are never artificially extended.
- By default, levels are cumulative and are not lost when a normal subscription expires.

### Live Levels Table & Interactive Earnings Estimator:`,
  },
  // Track 9
  {
    id: 'art-9-1', track_id: 'track-9', slug: 'withdrawals-and-security-guide', sort_order: 1, reading_minutes: 5, difficulty: 'beginner',
    dynamic_widgets: ['withdrawal_methods'],
    title_ar: 'دليل سحب الأرباح المفعّلة حاليًا وقواعد الأمان المالي',
    title_en: 'Active Withdrawal Methods & Financial Security Guide',
    summary_ar: 'تعرف على وسائل السحب المفعّلة والحدود الدنيا ومواعيد المراجعة الحية من إعدادات النظام.',
    summary_en: 'View currently enabled payout channels, minimum limits, review timelines, and security tips.',
    content_ar: `## قواعد سحب الأرباح في شركاء دعيدر
تُسحب الأرباح المؤكدة (بعد انتهاء فترة مراجعة الدفع والاسترداد) عبر الوسائل المفعّلة فقط في إعدادات المنصة أدناه.

### تنبيه أمان مهم جدًا
- لن يطلب منك فريق دعيدر أبدًا **كلمة مرور حسابك** أو **رمز التحقق (OTP)** أو **بيانات بطاقتك البنكية السرية**.
- تأكد دائمًا من مطابقة رقم المحفظة أو عنوان InstaPay أو بيانات الحساب البنكي قبل تأكيد طلب السحب.

### الوسائل والحدود المفعّلة حاليًا:`,
    content_en: `## Payout Rules at Daidar Partners
Confirmed commissions (past the review/refund hold window) can be withdrawn through the currently enabled channels below.

### Crucial Security Reminder
- Daidar staff will **NEVER** ask for your password, OTP verification codes, or card PIN/CVV.
- Always double-check your wallet number, InstaPay address, or bank details before submitting a payout request.

### Currently Enabled Withdrawal Channels:`,
  },
  // Track 10
  {
    id: 'art-10-1', track_id: 'track-10', slug: 'reading-funnel-analytics', sort_order: 1, reading_minutes: 7, difficulty: 'advanced',
    dynamic_widgets: [],
    title_ar: 'فهم الإحصائيات وقراءة رحلة التحويل (مثال 500 ← 50 ← 5)',
    title_en: 'Understanding Funnel Metrics (The 500 → 50 → 5 Example)',
    summary_ar: 'كيف تقرأ Clicks وLeads وConversion Rate وMRR وتكتشف أين تتحسن جهودك بدقة.',
    summary_en: 'Reading Clicks, Leads, Conversion Rate, and MRR to spot where to optimize your outreach.',
    content_ar: `## أهم 4 مصطلحات تسويقية تحتاجها
- **Clicks (النقرات):** عدد من فتحوا رابط الإحالة.
- **Conversion Rate (معدل التحويل):** نسبة من تحولوا من خطوة إلى الخطوة التالية.
- **CAC (تكلفة الاستحواذ):** لو استخدمت إعلانات ممولة، كم أنفقت مقابل كل عميل مشترك.
- **MRR (الإيراد الشهري المتكرر):** مجموع الاشتراكات الشهرية المستمرة لعملائك.

### مثال عملي لقراءة الأرقام (500 → 50 → 5)
افترض أن رابطك حصل على **500 زيارة** ← سجّل منهم **50 حسابًا (10%)** ← اشترك منهم **5 عملاء مدفوعين (10% من المسجلين)**.
- **لو الزيارات عالية (500) والتسجيلات قليلة جدًا (أقل من 15):** قد يكون السبب عدم تطابق نص الإعلان/الرسالة مع ما يراه العميل في الصفحة، أو استهداف جمهور غير مهتم بامتلاك متجر.
- **لو التسجيلات كثيرة (50) لكن إنشاء المتاجر أو الاشتراك قليل:** قد يحتاج المسجّلون متابعة أفضل خلال أول 48 ساعة لمساعدتهم في رفع أول منتجاتهم.
- **قاعدة ذهبية:** لا تستنتج حكمًا قطعيًا من 10 أو 20 زيارة فقط؛ راقب الاتجاه مع حجم بيانات كافٍ.`,
    content_en: `## 4 Key Metrics Every Partner Should Know
- **Clicks:** Visits to your referral link.
- **Conversion Rate:** Percentage progressing from one stage to the next.
- **CAC:** Customer Acquisition Cost (relevant if you run paid ads).
- **MRR:** Monthly Recurring Revenue generated by active subscriptions.

### Reading a Real Funnel (500 → 50 → 5)
Suppose your link brings **500 visits** → **50 signups (10%)** → **5 paid subscribers (10% of signups)**.
- **High clicks, low signups:** Likely audience mismatch or unclear message alignment with the landing page.
- **Good signups, low paid activation:** Likely an onboarding/follow-up gap during the first 48 hours of the trial.
- **Golden rule:** Never draw hard conclusions from tiny samples (10–20 clicks); wait for meaningful volume.`,
  },
  // Track 11
  {
    id: 'art-11-1', track_id: 'track-11', slug: 'first-30-days-action-plan', sort_order: 1, reading_minutes: 6, difficulty: 'beginner', is_new: 1,
    dynamic_widgets: ['checklist_30d'],
    title_ar: 'خطة أول 30 يومًا للمسوّق (4 أسابيع + Checklist تفاعلية محفوظة)',
    title_en: 'Your First 30 Days Roadmap (4 Weeks + Saved Interactive Checklist)',
    summary_ar: 'خطوات أسبوعية منظمة وقابلة للتعديل تُحفظ في حسابك لتبدأ بثبات دون تشتت.',
    summary_en: 'Structured weekly milestones saved to your account so you execute consistently.',
    content_ar: `## كيف تبني زخمًا حقيقيًا في أول 30 يومًا؟
النجاح في التسويق بالعمولة يعتمد على **الانتظام وجودة المتابعة**، لا على الحماس ليوم واحد. الأهداف بالأسفل استرشادية قابلة للتعديل حسب وقتك، ولا تمثل ضمانًا لرقم مبيعات محدد.

### قائمة مهام أول 30 يومًا التفاعلية:`,
    content_en: `## Building Real Momentum in Your First 30 Days
Consistent outreach and thoughtful follow-up beat one-day bursts every time. The checklist below is customizable to your schedule and does not guarantee specific sales outcomes.

### Your Saved 30-Day Interactive Checklist:`,
  },
  // Track 12
  {
    id: 'art-12-1', track_id: 'track-12', slug: 'fourteen-mistakes-to-avoid', sort_order: 1, reading_minutes: 8, difficulty: 'beginner',
    dynamic_widgets: [],
    title_ar: '14 خطأً ومخالفة يجب تجنبها لحماية سمعتك وحسابك كشريك دعيدر',
    title_en: '14 Mistakes & Policy Violations to Avoid as a Daidar Partner',
    summary_ar: 'تجنب هذه الأخطاء الشائعة لتحافظ على ثقة العملاء وتتفادى إيقاف الترقية أو مراجعة الحساب.',
    summary_en: 'Avoid these common mistakes to maintain customer trust and stay in good standing.',
    content_ar: `## أخطاء تسويقية تقلل تحويلك
1. إرسال رابط الإحالة مباشرة في أول رسالة بدون ترحيب أو فهم لنشاط العميل.
2. نسخ نفس الرسالة عشوائيًا في عشرات المجموعات (Spam).
3. الحديث عن تفاصيل تقنية معقدة بدل التركيز على توفير وقت التاجر وتنظيم طلباته.
4. نسيان متابعة العميل بعد تسجيله في التجربة المجانية 14 يومًا.
5. استهداف أنشطة غير مناسبة أو غير مستعدة للبيع أونلاين.
6. عدم تجربة المتجر التجريبي بنفسك قبل عرضه على العميل.
7. مقارنة دعيدر بالمنافسين بأسلوب هجومي أو بمعلومات غير دقيقة.

## مخالفات مهنية ونظامية مرفوضة تمامًا
8. **الإحالة الذاتية (Self-Referral):** إنشاء حساب لنفسك عبر رابطك للحصول على عمولة.
9. **الحسابات الوهمية أو المتكررة:** محاولة رفع عدّاد العملاء المؤهلين ببيانات غير حقيقية.
10. **الوعود المضللة:** وعد العميل بأرباح أو مبيعات مضمونة أو مزايا غير موجودة.
11. **تغيير الأسعار أو اختلاق عروض وهمية** غير موجودة في التسعير الرسمي.
12. **الترويج لأنشطة محرمة أو مخالفة للقانون.**
13. **انتحال صفة الدعم الرسمي أو طلب كلمات مرور أو رموز OTP من العملاء.**
14. **استخدام صور أشخاص أو محتوى مسروق أو إعلانات مضللة باسم دعيدر.**`,
    content_en: `## Marketing Mistakes That Hurt Conversion
1. Dropping your referral link cold in the very first message.
2. Spamming identical copy across groups.
3. Talking technical jargon instead of merchant time-savings and order clarity.
4. Failing to check in during the 14-day free trial.
5. Pitching poor-fit businesses instead of active product sellers.
6. Pitching without testing the demo storefront yourself first.
7. Attacking competitors unfairly or citing unverified numbers.

## Strict Policy Violations
8. **Self-referral:** Signing up yourself through your own link.
9. **Fake or duplicate accounts** to inflate qualified customer counts.
10. **Misleading promises** of guaranteed sales, profit, or non-existent features.
11. **Fabricating prices or fake discounts** outside official central pricing.
12. **Promoting unlawful or prohibited activities.**
13. **Impersonating official support or asking customers for passwords/OTPs.**
14. **Using unauthorized brand ads, stolen media, or photos of people in system templates.**`,
  },
];

export const ACADEMY_QUIZZES_SEED: AcademyQuizSeed[] = [
  {
    id: 'quiz-track-2',
    track_id: 'track-2',
    title_ar: 'اختبار إتقان قواعد برنامج شركاء دعيدر والمستويات',
    title_en: 'Daidar Partners Program & Levels Quiz',
    passing_score: 70,
    questions: [
      {
        id: 'q-t2-1',
        question_type: 'true_false',
        prompt_ar: 'هل تُحتسب الزيارات المجانية أو تسجيل العميل في التجربة المجانية 14 يومًا ضمن عدد العملاء المؤهلين للترقية؟',
        prompt_en: 'Do free visits or 14-day free trial signups count as qualified customers for level promotions?',
        options: [
          { id: 'a', ar: 'نعم، أي تسجيل مجاني يُحتسب فورًا', en: 'Yes, any free signup counts immediately' },
          { id: 'b', ar: 'لا، يُحتسب العميل فقط بعد دفع اشتراك فعلي مؤكد وانتهاء فترة المراجعة', en: 'No, only after a confirmed paid subscription passes the review window' },
        ],
        correct_option_id: 'b',
        explanation_ar: 'العميل المؤهل هو فقط من يرتبط بك ويدفع اشتراكًا فعليًا مؤكدًا وتنتهي فترة المراجعة والاسترداد دون إلغاء.',
        explanation_en: 'A customer qualifies only after verified attribution, confirmed paid subscription, and completion of the review/refund window.',
        review_article_slug: 'how-daidar-partners-works',
      },
      {
        id: 'q-t2-2',
        question_type: 'mcq',
        prompt_ar: 'إذا أنشأ نفس العميل (بنفس Global User ID) متجرًا ثانيًا أو جدّد اشتراكه 3 مرات، كم عميلًا يُضاف إلى عدّاد الترقية؟',
        prompt_en: 'If the same customer (same Global User ID) opens a second store or renews 3 times, how many customers are added to your promotion counter?',
        options: [
          { id: 'a', ar: 'عميل واحد فريد فقط (يُمنع التكرار عبر Global User ID)', en: '1 unique customer only (deduplicated via Global User ID)' },
          { id: 'b', ar: '4 عملاء في عدّاد الترقية', en: '4 customers in the promotion counter' },
          { id: 'c', ar: 'لا يُحتسب نهائيًا', en: 'Not counted at all' },
        ],
        correct_option_id: 'a',
        explanation_ar: 'يُحتسب كل عميل فريد مرة واحدة فقط للترقية عبر Global User ID، بينما تستمر عمولتك المالية على التجديدات المؤهلة.',
        explanation_en: 'Each unique customer counts once toward promotion via Global User ID, while commissions continue on eligible renewals.',
        review_article_slug: 'how-daidar-partners-works',
      },
      {
        id: 'q-t2-3',
        question_type: 'calculation',
        prompt_ar: 'مسوّق وصل إلى المستوى الثالث (الشريك المحترف — عمولة 25%)، ثم جدّد عميل قديم اشتراكه بمبلغ 200 ج.م داخل مدة الاستحقاق. كم عمولة المسوق على هذا التجديد؟',
        prompt_en: 'A Professional Partner (Level 3 — 25% commission) has an existing customer renew for 200 EGP within the entitlement period. What is the commission on this renewal?',
        options: [
          { id: 'a', ar: '40 ج.م (بنسبة المستوى القديم 20%)', en: '40 EGP (at old 20% rate)' },
          { id: 'b', ar: '50 ج.م (تُطبّق النسبة الجديدة 25% على المدفوعات المستقبلية والتجديدات داخل الاستحقاق)', en: '50 EGP (new 25% rate applies to future eligible payments & renewals)' },
          { id: 'c', ar: '0 ج.م لأن التجديد لا عليه عمولة', en: '0 EGP because renewals earn nothing' },
        ],
        correct_option_id: 'b',
        explanation_ar: 'تُطبّق نسبة المستوى الجديد (25% × 200 = 50 ج.م) على المدفوعات المستقبلية بما فيها التجديدات داخل مدة الاستحقاق، دون تعديل المعاملات القديمة.',
        explanation_en: 'The new rate (25% × 200 = 50 EGP) applies to future eligible payments including renewals within the entitlement window, without altering past records.',
        review_article_slug: 'commissions-levels-and-calculator',
      },
      {
        id: 'q-t2-4',
        question_type: 'true_false',
        prompt_ar: 'هل إكمال مقالات واختبارات أكاديمية شركاء دعيدر يرفع نسبة عمولتك المالية تلقائيًا من 20% إلى 25%؟',
        prompt_en: 'Does completing Partner Academy articles and quizzes automatically raise your financial commission rate from 20% to 25%?',
        options: [
          { id: 'a', ar: 'نعم، الاختبارات تزيد العمولة', en: 'Yes, quizzes increase commission rate' },
          { id: 'b', ar: 'لا، الإنجازات التعليمية منفصلة تمامًا؛ الترقية المالية تتم مقابل العملاء المؤهلين الحقيقيين فقط', en: 'No, learning achievements are completely separate; financial promotions come solely from real qualified sales' },
        ],
        correct_option_id: 'b',
        explanation_ar: 'الأكاديمية والشهادات الداخلية للتأهيل والتدريب فقط، والترقية المالية مرتبطة حصرًا بعدد العملاء المؤهلين الفعليين.',
        explanation_en: 'Academy certificates recognize training only; financial level promotions are strictly tied to verified qualified customers.',
        review_article_slug: 'how-daidar-partners-works',
      },
      {
        id: 'q-t2-5',
        question_type: 'mcq',
        prompt_ar: 'ما هي سياسة برنامج شركاء دعيدر تجاه استقطاب مسوقين آخرين (MLM) أو شراء المستويات؟',
        prompt_en: 'What is Daidar Partners’ policy on recruiting other marketers (MLM) or buying tiers?',
        options: [
          { id: 'a', ar: 'يوجد عمولة على استقطاب المسوقين', en: 'Commissions are paid on recruiting marketers' },
          { id: 'b', ar: 'ممنوع تمامًا: لا رسوم ولا شراء مستويات ولا MLM — العمولة مقابل بيع خدمة فعلية فقط', en: 'Strictly prohibited: zero fees, no paid tiers, zero MLM — commission on real service sales only' },
        ],
        correct_option_id: 'b',
        explanation_ar: 'البرنامج مجاني بالكامل وخالٍ من التسويق الشبكي (MLM) وشراء الرتب التزامًا بالضوابط الشرعية والمهنية.',
        explanation_en: 'The program is completely free with zero MLM and zero tier purchases, upholding ethical and legal standards.',
        review_article_slug: 'how-daidar-partners-works',
      },
    ],
  },
  {
    id: 'quiz-track-3',
    track_id: 'track-3',
    title_ar: 'اختبار احتراف منتج متجري والبيع الاستشاري',
    title_en: 'Matjari Mastery & Consultative Sales Quiz',
    passing_score: 70,
    questions: [
      {
        id: 'q-t3-1',
        question_type: 'objection',
        prompt_ar: 'قال لك صاحب محل ملابس: «هل تضمن لي إن متجري هيجيبلي مبيعات كل يوم؟» ما الرد الاحترافي الصحيح؟',
        prompt_en: 'A clothing shop owner asks: "Do you guarantee Matjari will bring me daily sales?" What is the right response?',
        options: [
          { id: 'a', ar: 'أكيد 100% مبيعاتك هتتضاعف من أول أسبوع!', en: '100% guaranteed your sales will double in week one!' },
          { id: 'b', ar: 'متجري ينظم منتجاتك ويسهّل على زبائنك الطلب ويرفع ثقتهم، والمبيعات تعتمد على منتجاتك وتسويقك؛ ويمكنك التجربة 14 يومًا مجانًا بدون التزام', en: 'Matjari organizes your catalog and makes ordering effortless to boost trust, while sales depend on your products & marketing; you can test it free for 14 days with zero obligation' },
        ],
        correct_option_id: 'b',
        explanation_ar: 'الصدق الاستشاري يبني ثقة طويلة المدى؛ ممنوع تمامًا تقديم وعود بمبيعات أو أرباح مضمونة.',
        explanation_en: 'Honest consultative positioning builds lasting trust; never promise guaranteed sales or profits.',
        review_article_slug: 'consultative-sales-and-6-objections',
      },
      {
        id: 'q-t3-2',
        question_type: 'mcq',
        prompt_ar: 'ما هي نسبة العمولة التي تأخذها منصة متجري على مبيعات التاجر داخل متجره؟',
        prompt_en: 'What sales commission percentage does Matjari charge on a merchant’s store orders?',
        options: [
          { id: 'a', ar: '0% (بدون أي عمولة على المبيعات)', en: '0% (zero sales commission)' },
          { id: 'b', ar: '5% على كل طلب', en: '5% per order' },
          { id: 'c', ar: '2% على طلبات واتساب', en: '2% on WhatsApp orders' },
        ],
        correct_option_id: 'a',
        explanation_ar: 'متجري يعمل باشتراك شهري واضح و0% عمولة على مبيعات التاجر.',
        explanation_en: 'Matjari runs on a clear fixed subscription with 0% commission on sales.',
        review_article_slug: 'matjari-value-and-live-pricing',
      },
      {
        id: 'q-t3-3',
        question_type: 'scenario',
        prompt_ar: 'أنت تشرح ميزة التثبيت كتطبيق (PWA) في متجري لصاحب محل. كيف تشرحها بدقة؟',
        prompt_en: 'How should you accurately explain Matjari’s PWA installability to a merchant?',
        options: [
          { id: 'a', ar: 'أقول له إن متجرك هينزل على Google Play وApp Store تلقائيًا ببلاش', en: 'Tell them it publishes automatically to Google Play and App Store for free' },
          { id: 'b', ar: 'أوضح أن الزبون يقدر يثبّت المتجر على شاشة الموبايل والكمبيوتر مباشرة من المتصفح (PWA) باسم المتجر وشعاره في ثوانٍ', en: 'Explain that buyers can install the store directly from their browser (PWA) onto their home screen with the store’s name and logo in seconds' },
        ],
        correct_option_id: 'b',
        explanation_ar: 'وصف PWA بصدق ودقة يمنع أي سوء فهم مع العميل ويبين ميزته الحقيقية في السرعة والوصول المباشر.',
        explanation_en: 'Explaining PWA accurately prevents misunderstandings while highlighting its real speed and home-screen convenience.',
        review_article_slug: 'matjari-value-and-live-pricing',
      },
      {
        id: 'q-t3-4',
        question_type: 'scenario',
        prompt_ar: 'تاجر موبايلات وإكسسوارات يسألك عن التصميم الأنسب لنشاطه ضمن التصميمات الخمسة في متجري. أي ثيم تقترح عليه أولًا؟',
        prompt_en: 'A mobile & electronics retailer asks which of the 5 Matjari themes fits best. Which should you highlight first?',
        options: [
          { id: 'a', ar: 'الثيم التقني الداكن (Tech Dark) أو الكتالوج السريع (Catalog)', en: 'Tech Dark or Quick Catalog' },
          { id: 'b', ar: 'متجري فيه تصميم واحد ثابت فقط', en: 'Matjari only has one fixed theme' },
        ],
        correct_option_id: 'a',
        explanation_ar: 'متجري يوفر 5 تصميمات مستقلة، وثيم Tech Dark مصمم خصيصًا لمتاجر الإلكترونيات والموبايلات.',
        explanation_en: 'Matjari includes 5 independent themes, with Tech Dark crafted specifically for electronics and gadgets.',
        review_article_slug: 'matjari-demo-and-onboarding-playbook',
      },
      {
        id: 'q-t3-5',
        question_type: 'mcq',
        prompt_ar: 'لاحظت في إحصائياتك: 500 زيارة على رابطك ← 50 تسجيل حساب ← 3 متاجر فقط اشتركت. ما الاحتمال الأرجح للتحسين؟',
        prompt_en: 'Your funnel shows 500 clicks → 50 signups → only 3 paid stores. What is the most likely area to improve?',
        options: [
          { id: 'a', ar: 'مراجعة متابعة المسجلين خلال الـ 14 يومًا المجانية ومساعدتهم في إضافة أول منتجات وتجربة المتجر', en: 'Improve trial follow-up during the 14 days to help signups add their first products and launch' },
          { id: 'b', ar: 'إرسال الرابط كـ Spam في 100 جروب', en: 'Spam the link across 100 groups' },
        ],
        correct_option_id: 'a',
        explanation_ar: 'نسبة التسجيل (10%) ممتازة، والفجوة في مرحلة تفعيل التجربة؛ المتابعة الاستشارية في أول 48 ساعة ترفع التحويل بشكل ملحوظ.',
        explanation_en: 'A 10% signup rate is healthy; the bottleneck is post-signup activation, where 48h onboarding check-ins help most.',
        review_article_slug: 'reading-funnel-analytics',
      },
    ],
  },
];

export const ACADEMY_SCRIPTS_SEED: AcademyScriptSeed[] = [
  {
    id: 'scr-wa-1',
    channel: 'whatsapp',
    stage: 'first_contact',
    industry: 'عام / محلات التجزئة',
    title_ar: 'رسالة واتساب افتتاحية هادئة (بدون إزعاج)',
    title_en: 'Polite WhatsApp First-Touch Message',
    body_ar: `السلام عليكم أستاذ [اسم_العميل]، شفت منتجاتكم المميزة في [اسم_المحل] وربنا يبارك في شغلكم.\nسؤال سريع: هل بتستقبلوا الطلبات حاليًا عن طريق إرسال الصور والأسعار يدويًا على واتساب، ولا عندكم رابط متجر منظم يختار منه العميل ويوصلكم الطلب جاهز؟`,
    body_en: `Hello [Name], I saw your great products at [Shop Name]. Quick question: are you currently taking orders by sending photos and prices manually on WhatsApp, or do you use an organized storefront link where customers pick items and send ready orders?`,
    wrong_example_ar: `اشترك الآن في أفضل متجر إلكتروني في مصر بـ 200 جنيه واضمن مضاعفة مبيعاتك فورًا من هنا: [رابط_الإحالة]`,
    wrong_example_en: `Buy the best store in Egypt right now and double your sales guaranteed here: [REFERRAL_LINK]`,
  },
  {
    id: 'scr-wa-2',
    channel: 'whatsapp',
    stage: 'demo',
    industry: 'عام',
    title_ar: 'رسالة إرسال التجربة المجانية 14 يومًا بعد اهتمام العميل',
    title_en: 'Sharing the 14-Day Free Trial After Interest',
    body_ar: `ممتاز جدًا! منصة «متجري» من دعيدر بتعملك متجر كامل باسم محلك ولوجو شغلك بـ 5 تصميمات تختار منهم، والعميل يدخل يختار ويبعتلك الطلب مرتّب على واتساب بدون أي عمولة على مبيعاتك.\nتقدر تبدأ تجربة مجانية 14 يومًا كاملة بدون دفع مقدم وبدون خصم تلقائي من هنا:\n[رابط_الإحالة]\nولو حبيت أساعدك نضيف أول 3 منتجات سوا في 5 دقايق قولي.`,
    body_en: `Awesome! Daidar Matjari gives you a branded online store with 5 themes and structured WhatsApp orders with 0% sales commission.\nYou can start a full 14-day free trial (no upfront payment, no auto-charge) here:\n[REFERRAL_LINK]\nLet me know if you'd like a 5-minute hand adding your first 3 products.`,
  },
  {
    id: 'scr-wa-3',
    channel: 'whatsapp',
    stage: 'follow_up',
    industry: 'متابعة التجربة المجانية',
    title_ar: 'رسالة متابعة اليوم الثاني للتجربة المجانية',
    title_en: 'Day-2 Free Trial Activation Check-in',
    body_ar: `أهلًا أستاذ [اسم_العميل]، حبيت أطمن عليك — هل جربت ترفع أول 3 منتجات على متجرك وتشوف شكله على الموبايل؟\nلو واقف معاك أي خطوة في اختيار التصميم أو اللوجو ابعتلي هنا وأساعدك فورًا.`,
    body_en: `Hi [Name], just checking in — did you get a chance to add your first 3 products and preview your store on mobile? Happy to help anytime with theme or logo setup.`,
  },
  {
    id: 'scr-fb-1',
    channel: 'facebook',
    stage: 'first_contact',
    industry: 'ملابس وأحذية وعطور',
    title_ar: 'منشور فيسبوك تعليمي يجذب أصحاب المحلات',
    title_en: 'Educational Facebook Post for Local Merchants',
    body_ar: `أكبر سبب بيضيّع طلبات من أصحاب المحلات على فيسبوك وواتساب مش السعر… بل التأخير في الرد وتشتيت الزبون بين عشرات الصور!\n\nلما يبقى عندك رابط متجر منظم فيه صور منتجاتك وأسعارك وشارات «عرض» و«متوفر اليوم»، الزبون بيتصفح براحته ويبعتلك الطلب كامل بالاسم والعنوان والكمية في ثواني — وبدون أي عمولة على المبيعات.\n\nتقدر تجرب متجري من دعيدر لمدة 14 يومًا مجانًا بدون دفع مقدم من هنا:\n[رابط_الإحالة]`,
    body_en: `The #1 reason local shops lose online orders isn’t price — it’s slow replies and scattered photos in DMs.\n\nWith a clean storefront link showing photos, clear prices, and Offer/Available Today badges, buyers order in seconds with 0% sales commission.\n\nTry Daidar Matjari free for 14 days (no upfront payment):\n[REFERRAL_LINK]`,
  },
  {
    id: 'scr-obj-1',
    channel: 'objection',
    stage: 'objection',
    industry: 'ردود الاعتراضات',
    title_ar: 'اعتراض 1: «واتساب وفيسبوك مكفيني»',
    title_en: 'Objection 1: "WhatsApp & Facebook are enough"',
    body_ar: `ممتاز جدًا وشغلك عليهم أساس قوي! الفكرة إن متجري مش بيلغي واتساب — بالعكس، بدل ما تقعد تبعت صور وأسعار لكل عميل لوحده، بتحط رابط متجرك في الرد التلقائي وفي البايو، والعميل يختار اللي عاوزه ويبعتلك الطلب جاهز ومجموع على واتساب.`,
    body_en: `That's a strong foundation! Matjari doesn't replace WhatsApp — it upgrades it: put one link in your bio/auto-reply so customers pick items and send complete, totaled orders straight to your WhatsApp.`,
    wrong_example_ar: `لأ طبعًا واتساب قديم ومش احترافي ومش هتعرف تكبر بيه!`,
    wrong_example_en: `No, WhatsApp is outdated and unprofessional — you'll fail without a store!`,
  },
  {
    id: 'scr-obj-2',
    channel: 'objection',
    stage: 'objection',
    industry: 'ردود الاعتراضات',
    title_ar: 'اعتراض 2: «خايف أدفع وميشتغلش معايا»',
    title_en: 'Objection 2: "Afraid to pay before seeing results"',
    body_ar: `عندك حق تمامًا، وعشان كده دعيدر عاملة 14 يومًا تجربة مجانية كاملة بدون دفع مقدم وبدون خصم تلقائي. ارفع منتجاتك وجرّبه مع زبائنك الحقيقيين الأول؛ لو لقيته وفّر وقتك ونظّم طلباتك اشترك، ولو مش مناسب مفيش أي التزام عليك:\n[رابط_الإحالة]`,
    body_en: `Totally fair — that’s why you get a full 14-day free trial with zero upfront payment and zero auto-charge. Test it with your real customers first and decide with zero pressure:\n[REFERRAL_LINK]`,
    wrong_example_ar: `ده مبلغ بسيط جدًا 200 جنيه مش مستاهلة تفكير!`,
    wrong_example_en: `It's only 200 EGP, why are you overthinking it!`,
  },
  {
    id: 'scr-obj-3',
    channel: 'objection',
    stage: 'objection',
    industry: 'ردود الاعتراضات',
    title_ar: 'اعتراض 3: «هل بتضمنلي مبيعات؟»',
    title_en: 'Objection 3: "Do you guarantee sales?"',
    body_ar: `بكل صراحة ومهنية: مفيش منصة صادقة تضمن مبيعات، لأن المبيعات بتعتمد على جودة منتجك وسعرك وتسويقك. دور متجري إنه يقدّم منتجاتك بشكل فخم وسريع ويشيل العوائق قدام الزبون وهو بيطلب، وده اللي بيرفع فرص إتمام الطلب من زوارك الفعليين.`,
    body_en: `Honestly, no trustworthy platform guarantees sales, because sales depend on your product, pricing, and marketing. Matjari removes buying friction and elevates your shop’s credibility so more of your real visitors complete orders.`,
    wrong_example_ar: `طبعًا مضمون أول ما تعمل المتجر الزباين هتشتري لوحدها!`,
    wrong_example_en: `Of course, sales are guaranteed the moment you launch!`,
  },
  {
    id: 'scr-reels-1',
    channel: 'tiktok',
    stage: 'first_contact',
    industry: 'فيديو قصير (Reels / TikTok — بدون أشخاص أو موسيقى)',
    title_ar: 'سيناريو فيديو تسجيل شاشة 30 ثانية (Voiceover فقط)',
    title_en: '30-Second Screen-Recording Video Script (Voiceover Only)',
    body_ar: `[ث 0–5 | تسجيل شاشة محادثة صور كثيرة] بتتعب كل يوم ترد على "بكام ده" وتبعت نفس الصور على واتساب؟\n[ث 5–15 | تسجيل شاشة فتح متجري واختيار تصميم] في أقل من 3 دقايق تقدر تعمل متجر إلكتروني باسم محلك وتختار من 5 تصميمات احترافية.\n[ث 15–25 | عرض كروت المنتجات والسلة] زبونك يشوف السعر والصورة ويضغط أضف للسلة ويوصلك الطلب جاهز على واتساب — و0% عمولة على المبيعات.\n[ث 25–30 | نص على الشاشة] جرّب 14 يومًا مجانًا بدون دفع مقدم — الرابط في البايو: [رابط_الإحالة]`,
    body_en: `[0–5s | Screen recording] Tired of manually sending product photos and prices in DMs all day?\n[5–15s | Storefront UI] Launch your branded store in under 3 minutes with 5 distinct themes.\n[15–25s | Mobile cart] Buyers browse cleanly and send structured orders to your WhatsApp with 0% commission.\n[25–30s | End card] Start your 14-day free trial — link in bio: [REFERRAL_LINK]`,
  },
];
