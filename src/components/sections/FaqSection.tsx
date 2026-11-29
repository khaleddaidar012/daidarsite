'use client'

import { useMemo, useState } from 'react'
import { HelpCircle, Plus, Search } from 'lucide-react'
import clsx from 'clsx'
import type { Locale } from '@/types'

type FaqCat = 'all' | 'start' | 'hub' | 'process' | 'security'

interface FaqItem {
  cat: Exclude<FaqCat, 'all'>
  qAr: string
  aAr: string
  qEn: string
  aEn: string
}

const FAQS: FaqItem[] = [
  {
    cat: 'start',
    qAr: 'كيف أبدأ مشروعي مع دعيدر للحلول البرمجية؟',
    aAr: 'أرسل لنا فكرة مشروعك عبر صفحة «اطلب خدمة» أو تواصل معنا مباشرة على واتساب. نرتّب جلسة سريعة لفهم نشاطك وأهدافك، ثم نقدم لك خطة واضحة تشمل المزايا والمدة الزمنية والتكلفة التفصيلية قبل البدء.',
    qEn: 'How do I start my project with Daidar Solutions?',
    aEn: 'Send your idea through our Request Service page or message us on WhatsApp. We align on your goals and deliver a clear scope, timeline, and transparent quote before writing a single line of code.',
  },
  {
    cat: 'start',
    qAr: 'كم تبلغ تكلفة تصميم موقع إلكتروني أو متجر أو نظام مخصص؟',
    aAr: 'تعتمد التكلفة على نوع المشروع وحجم المزايا. يمكنك إطلاق متجر إلكتروني جاهز فورًا عبر منصة «متجري» في دعيدر هب ابتداءً من ٣٥٠ جنيه شهريًا، أما المواقع والأنظمة المخصصة فيتم تسعيرها بشفافية كاملة بعد فهم المتطلبات بدون مصاريف مخفية.',
    qEn: 'How much does a website, online store, or custom system cost?',
    aEn: 'Pricing depends on scope. You can launch an online store immediately through Matjari inside Daidar Hub starting at 350 EGP/month, while custom websites and business systems receive a transparent milestone quote tailored to your exact requirements.',
  },
  {
    cat: 'start',
    qAr: 'كم يستغرق تنفيذ المشروع من البداية حتى الإطلاق؟',
    aAr: 'متجر «متجري» الجاهز يُفعّل خلال ساعات قليلة. المواقع الاحترافية تستغرق عادةً من أسبوع إلى ٣ أسابيع، والمتاجر والأنظمة المخصصة من ٣ إلى ٨ أسابيع حسب حجم الشاشات والتقارير مع جدول زمني واضح.',
    qEn: 'How long does it take to build and launch a project?',
    aEn: 'A ready Matjari store launches within hours. Custom business websites typically take 1–3 weeks, and custom ERP/CRM/e-commerce systems take 3–8 weeks depending on complexity.',
  },
  {
    cat: 'start',
    qAr: 'ما طرق الدفع المتاحة وهل يمكن تقسيم التكلفة على دفعات؟',
    aAr: 'نعم، في المشاريع المخصصة تُقسّم التكلفة على مراحل التنفيذ (دفعة بداية، ودفعات مرتبطة بإنجاز المراحل والتسليم)، مع إتاحة InstaPay و Vodafone Cash والتحويل البنكي بوضوح تام.',
    qEn: 'What payment methods do you accept, and are installments available?',
    aEn: 'Custom projects are structured into clear milestone payments (kickoff, progress milestones, and delivery) with support for InstaPay, Vodafone Cash, and bank transfers.',
  },
  {
    cat: 'hub',
    qAr: 'ما الفرق بين منصة «متجري» في دعيدر هب وبين بناء متجر مخصص بالكامل؟',
    aAr: '«متجري» حل سحابي جاهز يبدأ من ٣٥٠ جنيه شهريًا بـ ٥ ثيمات احترافية ورابط قصير أو دومين خاص — مثالي للبداية السريعة واختبار السوق. أما المتجر المخصص فيناسب العلامات التجارية التي تحتاج تصميمًا فريدًا وتكاملات خاصة مع أنظمة داخلية.',
    qEn: 'What is the difference between Matjari (subscription) and a custom-built store?',
    aEn: 'Matjari is a ready-to-launch cloud store starting at 350 EGP/month with 5 professional themes and custom domain support—ideal for fast launches. Custom stores fit established brands requiring bespoke UX or deep ERP/shipping integrations.',
  },
  {
    cat: 'hub',
    qAr: 'هل يمكن ربط متجري أو موقعي بدومين خاص باسم علامتي التجارية؟',
    aAr: 'نعم بالتأكيد! ندعم ربط الدومين الخاص (مثل yourbrand.com) سواء في المشاريع المخصصة أو داخل منصة «متجري»، مع إعداد DNS وشهادة الأمان HTTPS بالكامل.',
    qEn: 'Can I connect my own custom domain?',
    aEn: 'Yes! Custom domains with full DNS and HTTPS configuration are supported for both custom builds and Matjari storefronts inside Daidar Hub.',
  },
  {
    cat: 'hub',
    qAr: 'هل أحتاج لخبرة تقنية لإدارة موقعي أو متجري بعد التسليم؟',
    aAr: 'أبدًا! نُصمم لوحات التحكم بلغة واضحة وسهلة من الهاتف أو الكمبيوتر لإضافة المنتجات والمقالات ومتابعة الطلبات، ومع إمكانية الاشتراك في «خدمة إدارة السيستم» لو أردت فريقنا يتولى التشغيل اليومي عنك.',
    qEn: 'Do I need technical skills to manage my website or store?',
    aEn: 'Not at all. Dashboards are designed to be intuitive on both mobile and desktop, and we also offer optional daily System Management packages if you want our team to handle routine operations.',
  },
  {
    cat: 'hub',
    qAr: 'هل يمكن ربط الموقع أو النظام بواتساب والبريد الإلكتروني والتنبيهات؟',
    aAr: 'نعم، نوفر ربطًا مباشرًا مع واتساب لاستقبال طلبات واستفسارات العملاء برسائل منظمة، إلى جانب إشعارات البريد الإلكتروني وروابط التتبع وتكاملات API حسب احتياجك.',
    qEn: 'Can you integrate WhatsApp, email notifications, and external APIs?',
    aEn: 'Yes—direct WhatsApp inquiry/order links, email notifications, and clean API integrations are built into our workflow.',
  },
  {
    cat: 'process',
    qAr: 'كيف أتابع تقدم العمل في مشروعي أثناء التنفيذ؟',
    aAr: 'تحصل على شفافية كاملة عبر نظام تتبع المشاريع الخاص بدعيدر، مع رابط متابعة يعرض المراحل المنجزة وما يجري العمل عليه حاليًا ومعاينة فعلية أولًا بأول.',
    qEn: 'How can I track my project progress during development?',
    aEn: 'You get a dedicated live tracking link showing milestones, current status, and preview builds so you always know exactly where your project stands.',
  },
  {
    cat: 'process',
    qAr: 'كيف أضمن أن التصميم يناسب طبيعة نشاطي قبل البرمجة؟',
    aAr: 'نبدأ بفهم هويتك والجمهور المستهدف ونعرض عليك تصور الواجهات وتجربة المستخدم لأخذ موافقتك قبل التنفيذ النهائي، مما يضمن خروج المشروع بالشكل الذي يليق بشغلك.',
    qEn: 'How do I know the design will fit my brand before development?',
    aEn: 'We align on your brand identity and present UI/UX direction for your sign-off before finalizing engineering.',
  },
  {
    cat: 'process',
    qAr: 'هل أمتلك الدومين والبيانات وحقوق مشروعي بالكامل؟',
    aAr: 'نعم، في المشاريع المخصصة تمتلك مشروعك وبياناتك ودومينك بالكامل دون احتكار. وفي منصة «متجري» السحابية، بيانات منتجاتك وعملائك وطلباتك مملوكة لك وحدك بخصوصية كاملة.',
    qEn: 'Do I own my domain, data, and project rights?',
    aEn: 'Yes. Custom projects come with full ownership of your domain and data, and on Matjari your store catalog, customer, and order data remain strictly yours.',
  },
  {
    cat: 'process',
    qAr: 'ماذا لو أردت إضافة مميزات جديدة بعد الإطلاق؟',
    aAr: 'نبني كل مشروع بكود نظيف ومعمارية منظمة قابلة للتوسع في أي وقت؛ كلما نما شغلك يمكننا إضافة وحدات أو تقارير أو خدمات جديدة بسلاسة دون إعادة البناء من الصفر.',
    qEn: 'Can we add new features later after launch?',
    aEn: 'Absolutely. We engineer clean, modular architectures so new modules, reports, and integrations can be added smoothly as your business scales.',
  },
  {
    cat: 'security',
    qAr: 'كيف تضمنون سرعة الموقع وأمان بيانات العملاء والطلبات؟',
    aAr: 'نعتمد على بنية Cloudflare السحابية العالمية للسرعة والحماية، مع تشفير كامل HTTPS، وحماية الخادم ضد الثغرات الشائعة (XSS / CSRF)، وفصل دقيق للصلاحيات واختبارات آلية قبل النشر.',
    qEn: 'How do you ensure speed and data security?',
    aEn: 'We deploy on Cloudflare global infrastructure with full HTTPS encryption, server-side XSS/CSRF/permission enforcement, and automated tests before release.',
  },
  {
    cat: 'security',
    qAr: 'هل تتوافق المواقع والمتاجر مع الهواتف ومحركات البحث (SEO)؟',
    aAr: 'نعم ١٠٠٪. نصمم بأسلوب Mobile-First لأن أغلب العملاء يتصفحون من الهاتف، مع هيكلة سليمة للعناوين والروابط والسرعة، بالإضافة لقسم المقالات الذي يقوّي ظهورك في جوجل.',
    qEn: 'Are sites mobile-friendly and SEO-optimized?',
    aEn: '100%. Every build is mobile-first, fast-loading, and structured with clean semantic metadata and an integrated articles engine for organic search growth.',
  },
  {
    cat: 'security',
    qAr: 'هل تقدمون دعمًا فنيًا وصيانة بعد تسليم المشروع؟',
    aAr: 'بالتأكيد! شعارنا هو «شركاء نجاح»، لذلك لا تنتهي علاقتنا بالتسليم؛ نوفر متابعة فنية لضمان استقرار التشغيل ومعالجة أي ملاحظات مع خيارات صيانة وتطوير مستمر.',
    qEn: 'Do you provide technical support and maintenance after delivery?',
    aEn: 'Yes! Guided by our motto "Partners in Success," we provide post-launch stability care plus flexible ongoing support and feature development options.',
  },
]

export function FaqSection({ locale }: { locale: Locale }) {
  const isAr = locale === 'ar'
  const [activeCat, setActiveCat] = useState<FaqCat>('all')
  const [search, setSearch] = useState('')
  const [openIndex, setOpenIndex] = useState<number | null>(0)

  const categories: Array<{ id: FaqCat; label: string }> = isAr
    ? [
        { id: 'all', label: 'الكل (15)' },
        { id: 'start', label: 'البدء والتكلفة' },
        { id: 'hub', label: 'المتاجر ودعيدر هب' },
        { id: 'process', label: 'التنفيذ والملكية' },
        { id: 'security', label: 'الأمان والدعم' },
      ]
    : [
        { id: 'all', label: 'All (15)' },
        { id: 'start', label: 'Getting Started & Pricing' },
        { id: 'hub', label: 'Stores & Daidar Hub' },
        { id: 'process', label: 'Process & Ownership' },
        { id: 'security', label: 'Security & Support' },
      ]

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return FAQS.map((item, idx) => ({ ...item, num: idx + 1 })).filter((item) => {
      if (activeCat !== 'all' && item.cat !== activeCat) return false
      if (!q) return true
      const question = (isAr ? item.qAr : item.qEn).toLowerCase()
      const answer = (isAr ? item.aAr : item.aEn).toLowerCase()
      return question.includes(q) || answer.includes(q)
    })
  }, [activeCat, search, isAr])

  return (
    <section
      id="faq"
      className="py-16 lg:py-22 bg-[#f4f8fd] dark:bg-[#081324]"
      aria-labelledby="faq-heading"
    >
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-5xl">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#e6f4fe] dark:bg-[#102542] border border-[#c5e4fc] dark:border-[#1e3c66] px-3.5 py-1 text-xs font-extrabold text-[#0284c7] dark:text-[#38bdf8] mb-3">
            <HelpCircle size={13} />
            {isAr ? 'الأسئلة الشائعة' : 'Frequently Asked Questions'}
          </span>
          <h2
            id="faq-heading"
            className="text-2xl sm:text-4xl font-black text-[#0b1f3a] dark:text-[#eef5fd] leading-snug mb-3"
          >
            {isAr ? 'أهم ١٥ سؤالًا قبل أن تبدأ مشروعك' : 'Top 15 Questions Before Starting'}
          </h2>
          <p className="text-sm sm:text-base text-[#4e6682] dark:text-[#9cb6d3] leading-relaxed">
            {isAr
              ? 'إجابات صريحة وواضحة حول التكلفة، مدة التنفيذ، متجري، الملكية، والأمان والدعم الفني.'
              : 'Clear, transparent answers covering pricing, timelines, Matjari stores, ownership, security, and ongoing support.'}
          </p>
        </div>

        {/* Category Filter & Instant Search */}
        <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-3 rounded-2xl bg-white dark:bg-[#0f1f38] border border-[#dce7f4] dark:border-[#1e3558] p-3.5 shadow-sm">
          <div className="flex flex-wrap items-center gap-1.5">
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  setActiveCat(cat.id)
                  setOpenIndex(0)
                }}
                className={clsx(
                  'rounded-xl px-3 py-1.5 text-xs font-extrabold transition-all cursor-pointer',
                  activeCat === cat.id
                    ? 'bg-[#0284c7] text-white shadow-sm'
                    : 'bg-[#f1f7fd] dark:bg-[#142a48] text-[#435b78] dark:text-[#a8c3e0] hover:bg-[#e3f1fc] dark:hover:bg-[#1b365b]'
                )}
              >
                {cat.label}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-64 shrink-0">
            <Search
              size={15}
              className="pointer-events-none absolute top-1/2 -translate-y-1/2 start-3 text-[#7a92ae]"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={isAr ? 'ابحث في الأسئلة…' : 'Search questions…'}
              className="w-full rounded-xl border border-[#dce7f4] dark:border-[#1f375b] bg-[#f7fafd] dark:bg-[#0b182c] ps-9 pe-3 py-2 text-xs sm:text-sm text-[#0b1f3a] dark:text-[#eef5fd] placeholder:text-[#7a92ae] focus:outline-none focus:ring-2 focus:ring-[#0284c7]"
            />
          </div>
        </div>

        {/* Accordion List */}
        {!filtered.length ? (
          <div className="rounded-2xl border border-dashed border-[#c7d9ec] dark:border-[#1f375b] bg-white dark:bg-[#0f1f38] p-8 text-center text-sm font-bold text-[#526a87] dark:text-[#9cb6d3]">
            {isAr
              ? 'لا توجد أسئلة مطابقة لبحثك. جرّب كلمة أخرى أو تواصل معنا مباشرة على واتساب.'
              : 'No matching questions found. Try another keyword or chat with us on WhatsApp.'}
          </div>
        ) : (
          <div className="space-y-2.5">
            {filtered.map((item, idx) => {
              const isOpen = openIndex === item.num
              const question = isAr ? item.qAr : item.qEn
              const answer = isAr ? item.aAr : item.aEn
              return (
                <div
                  key={item.num}
                  className={clsx(
                    'rounded-2xl border bg-white dark:bg-[#0f1f38] transition-all overflow-hidden',
                    isOpen
                      ? 'border-[#38bdf8] shadow-[0_8px_24px_rgba(2,132,199,0.1)]'
                      : 'border-[#dce7f4] dark:border-[#1e3558] hover:border-[#9fd4f9] dark:hover:border-[#2a4d7d]'
                  )}
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenIndex(isOpen ? null : item.num)}
                    className="w-full px-5 py-4 flex items-center justify-between gap-3 text-start cursor-pointer"
                  >
                    <span className="flex items-center gap-3 min-w-0">
                      <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-[#eaf5fe] dark:bg-[#142c4e] text-[11px] font-mono font-black text-[#0284c7] dark:text-[#38bdf8]">
                        {String(item.num).padStart(2, '0')}
                      </span>
                      <span className="text-sm sm:text-[15px] font-extrabold text-[#0b1f3a] dark:text-[#eef5fd] leading-snug">
                        {question}
                      </span>
                    </span>
                    <span
                      className={clsx(
                        'grid h-7 w-7 shrink-0 place-items-center rounded-full transition-all duration-200',
                        isOpen
                          ? 'bg-[#0284c7] text-white rotate-45'
                          : 'bg-[#f1f7fd] dark:bg-[#152b4a] text-[#0284c7] dark:text-[#38bdf8]'
                      )}
                    >
                      <Plus size={15} />
                    </span>
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-5 ps-15 text-xs sm:text-sm text-[#4a627e] dark:text-[#a8c2de] leading-relaxed border-t border-[#eef4fb] dark:border-[#182e4d] pt-3.5">
                      {answer}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>
    </section>
  )
}
