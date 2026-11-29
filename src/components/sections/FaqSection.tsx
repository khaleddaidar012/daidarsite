'use client'

import { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { HelpCircle, Plus, Search } from 'lucide-react'
import clsx from 'clsx'
import type { Locale } from '@/types'
import { EASE_PREMIUM, ScrollReveal } from '@/components/motion/MotionPrimitives'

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
    aAr: 'أرسل لنا فكرة مشروعك عبر صفحة «اطلب مشروعك» أو تواصل معنا مباشرة على واتساب. نرتّب جلسة سريعة لفهم نشاطك وأهدافك، ثم نقدم لك خطة واضحة تشمل المزايا والمدة الزمنية والتكلفة التفصيلية قبل البدء.',
    qEn: 'How do I start my project with Daidar Solutions?',
    aEn: 'Send your idea through our Request Service page or message us on WhatsApp. We align on your goals and deliver a clear scope, timeline, and transparent quote before writing a single line of code.',
  },
  {
    cat: 'start',
    qAr: 'كم تبلغ تكلفة تصميم موقع إلكتروني أو متجر أو نظام مخصص؟',
    aAr: 'تعتمد التكلفة على نوع المشروع وحجم المزايا. يمكنك إطلاق متجر إلكتروني جاهز فورًا عبر منصة «متجري» في دعيدر هب ابتداءً من ٣٥٠ جنيهًا شهريًا وفق الباقة الحالية، أما المواقع والأنظمة المخصصة فيتم تسعيرها بشفافية كاملة بعد فهم المتطلبات بدون مصاريف مخفية.',
    qEn: 'How much does a website, online store, or custom system cost?',
    aEn: 'Pricing depends on scope. You can launch an online store immediately through Matjari inside Daidar Hub starting at 350 EGP/month under the current plan, while custom websites and business systems receive a transparent quote tailored to your requirements.',
  },
  {
    cat: 'start',
    qAr: 'كم يستغرق تنفيذ المشروع من البداية حتى الإطلاق؟',
    aAr: 'متجر «متجري» الجاهز يُفعّل خلال وقت قصير بعد التسجيل. المواقع الاحترافية تستغرق عادةً من أسبوع إلى ٣ أسابيع، والمتاجر والأنظمة المخصصة من ٣ إلى ٨ أسابيع حسب حجم الشاشات والتقارير مع جدول زمني واضح.',
    qEn: 'How long does it take to build and launch a project?',
    aEn: 'A ready Matjari store activates shortly after signup. Custom business websites typically take 1–3 weeks, and custom ERP/CRM/e-commerce systems take 3–8 weeks depending on complexity.',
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
    aAr: '«متجري» حل سحابي جاهز يبدأ من ٣٥٠ جنيهًا شهريًا بتصميمات احترافية ورابط خاص أو دومين مخصص — مثالي للبداية السريعة واختبار السوق. أما المتجر المخصص فيناسب العلامات التجارية التي تحتاج تصميمًا فريدًا وتكاملات خاصة مع أنظمة داخلية.',
    qEn: 'What is the difference between Matjari (subscription) and a custom-built store?',
    aEn: 'Matjari is a ready-to-launch cloud store starting at 350 EGP/month with curated themes and custom domain support—ideal for fast launches. Custom stores fit established brands requiring bespoke UX or deep internal integrations.',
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
    aEn: 'Not at all. Dashboards are designed to be intuitive on both mobile and desktop, and we also offer optional System Management packages if you want our team to assist with routine operations.',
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
    aAr: 'تحصل على شفافية كاملة عبر نظام تتبع المشاريع الخاص بدعيدر، مع كود متابعة يعرض المراحل المنجزة وما يجري العمل عليه حاليًا ومعاينة فعلية أولًا بأول.',
    qEn: 'How can I track my project progress during development?',
    aEn: 'You get a dedicated live tracking code showing milestones, current status, and preview builds so you always know where your project stands.',
  },
  {
    cat: 'process',
    qAr: 'كيف أضمن أن التصميم يناسب طبيعة نشاطي قبل البرمجة؟',
    aAr: 'نبدأ بفهم هويتك والجمهور المستهدف ونعرض عليك تصور الواجهات وتجربة المستخدم لأخذ موافقتك قبل التنفيذ النهائي، مما يضمن خروج المشروع بالشكل الذي يليق بنشاطك.',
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
    qAr: 'هل يمكن تطوير المشروع وتوسيعه مستقبلًا بإضافة مزايا جديدة؟',
    aAr: 'بالتأكيد! نبني كل مشروع بكود نظيف ومعمارية منظمة قابلة للتوسع في أي وقت؛ كلما نما عملك يمكننا إضافة وحدات أو تقارير أو خدمات جديدة بسلاسة دون إعادة البناء من الصفر.',
    qEn: 'Can we expand the project with new features later?',
    aEn: 'Absolutely. We engineer clean, modular architectures so new modules, reports, and integrations can be added smoothly as your business scales.',
  },
  {
    cat: 'security',
    qAr: 'كيف تهتمون بسرعة الموقع وأمان بيانات العملاء والطلبات؟',
    aAr: 'نعتمد على بنية Cloudflare السحابية العالمية للسرعة والاستقرار، مع تشفير HTTPS وفصل واضح للصلاحيات وحماية الواجهات والخوادم ومراجعة الجودة قبل الإطلاق.',
    qEn: 'How do you handle performance and data security?',
    aEn: 'We deploy on Cloudflare cloud infrastructure with full HTTPS encryption, role-based access control, server-side input protection, and pre-release checks.',
  },
  {
    cat: 'security',
    qAr: 'هل تتوافق المواقع والمتاجر مع الهواتف ومحركات البحث (SEO)؟',
    aAr: 'نعم بالتأكيد. نصمم بأسلوب متوافق مع مختلف الشاشات والهواتف الذكية، مع هيكلة سليمة للعناوين والروابط وسرعة التصفح، بالإضافة لقسم المقالات الذي يدعم ظهورك في نتائج البحث.',
    qEn: 'Are sites mobile-friendly and SEO-ready?',
    aEn: 'Yes. Every build is responsive across mobile and desktop, structured with clean semantic metadata, fast loading, and an integrated articles engine.',
  },
  {
    cat: 'security',
    qAr: 'هل تقدمون دعمًا فنيًا وصيانة بعد تسليم المشروع؟',
    aAr: 'بالتأكيد! شعارنا هو «شركاء نجاح»، لذلك نوفر دعمًا فنيًا منظمًا وفق شروط الخدمة لمتابعة الاستقرار ومعالجة أي ملاحظات مع خيارات صيانة وتطوير مستمر.',
    qEn: 'Do you provide technical support and maintenance after delivery?',
    aEn: 'Yes! Guided by our motto "Partners in Success," we provide post-launch support under clear service terms plus ongoing maintenance and development options.',
  },
]

export function FaqSection({ locale }: { locale: Locale }) {
  const isAr = locale === 'ar'
  const [activeCat, setActiveCat] = useState<FaqCat>('all')
  const [search, setSearch] = useState('')
  const [openIndex, setOpenIndex] = useState<number | null>(1)

  const categories: Array<{ id: FaqCat; label: string }> = isAr
    ? [
        { id: 'all', label: 'الكل (15)' },
        { id: 'start', label: 'البدء والتكلفة' },
        { id: 'hub', label: 'المتاجر ودعيدر هب' },
        { id: 'process', label: 'التنفيذ والتوسع' },
        { id: 'security', label: 'الأمان والدعم' },
      ]
    : [
        { id: 'all', label: 'All (15)' },
        { id: 'start', label: 'Getting Started & Pricing' },
        { id: 'hub', label: 'Stores & Daidar Hub' },
        { id: 'process', label: 'Process & Scaling' },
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
      className="py-20 lg:py-28 bg-[#F4F8FC] dark:bg-[#061326]"
      aria-labelledby="faq-heading"
    >
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <ScrollReveal className="text-center max-w-2xl mx-auto mb-12">
          <span className="inline-flex items-center gap-2 rounded-full bg-[#e6f5fd] dark:bg-[#0d2442] border border-[#bde4fb] dark:border-[#1c3d68] px-4 py-1.5 text-xs font-extrabold text-[#0099DC] dark:text-[#38D5FF] mb-4">
            <HelpCircle size={13} />
            {isAr ? 'الأسئلة الشائعة' : 'Frequently Asked Questions'}
          </span>
          <h2
            id="faq-heading"
            className="text-3xl sm:text-4xl lg:text-[42px] font-black text-[#071B33] dark:text-[#f0f7ff] leading-[1.18] tracking-tight mb-3"
          >
            {isAr ? 'أهم ١٥ سؤالًا قبل أن تبدأ مشروعك' : 'Top 15 Questions Before Starting'}
          </h2>
          <p className="text-sm sm:text-base text-[#496583] dark:text-[#9cb8d6] leading-relaxed">
            {isAr
              ? 'إجابات صريحة وواضحة حول التكلفة، مدة التنفيذ، منصة متجري، الملكية، والتوسع والدعم الفني.'
              : 'Clear, honest answers covering pricing, timelines, Matjari stores, ownership, scaling, and ongoing support.'}
          </p>
        </ScrollReveal>

        {/* Category Filter & Instant Search */}
        <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-3 rounded-2xl bg-white dark:bg-[#0c1d35] border border-[#dce8f5] dark:border-[#1b3457] p-3.5 shadow-sm">
          <div className="flex flex-wrap items-center gap-1.5">
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  setActiveCat(cat.id)
                  setOpenIndex(null)
                }}
                className={clsx(
                  'rounded-xl px-3.5 py-2 text-xs font-extrabold transition-all cursor-pointer',
                  activeCat === cat.id
                    ? 'bg-[#0099DC] text-white shadow-sm'
                    : 'bg-[#f4f8fc] dark:bg-[#122949] text-[#425c79] dark:text-[#a8c3e0] hover:bg-[#e4f2fc] dark:hover:bg-[#19355c]'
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
              className="w-full rounded-xl border border-[#dce8f5] dark:border-[#1f375b] bg-[#f7fafd] dark:bg-[#09182c] ps-9 pe-3 py-2 text-xs sm:text-sm text-[#071B33] dark:text-[#eef5fd] placeholder:text-[#7a92ae] focus:outline-none focus:ring-2 focus:ring-[#0099DC]"
            />
          </div>
        </div>

        {/* Animated Accordion List */}
        {!filtered.length ? (
          <div className="rounded-2xl border border-dashed border-[#c7d9ec] dark:border-[#1f375b] bg-white dark:bg-[#0c1d35] p-8 text-center text-sm font-bold text-[#526a87] dark:text-[#9cb6d3]">
            {isAr
              ? 'لا توجد أسئلة مطابقة لبحثك. جرّب كلمة أخرى أو تواصل معنا مباشرة على واتساب.'
              : 'No matching questions found. Try another keyword or chat with us on WhatsApp.'}
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((item) => {
              const isOpen = openIndex === item.num
              const question = isAr ? item.qAr : item.qEn
              const answer = isAr ? item.aAr : item.aEn
              return (
                <div
                  key={item.num}
                  className={clsx(
                    'rounded-[20px] border bg-white dark:bg-[#0c1d35] transition-all overflow-hidden',
                    isOpen
                      ? 'border-[#0099DC] shadow-[0_10px_28px_rgba(0,153,220,0.12)]'
                      : 'border-[#dce8f5] dark:border-[#1b3457] hover:border-[#9fd4f9] dark:hover:border-[#2a4d7d]'
                  )}
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenIndex(isOpen ? null : item.num)}
                    className="w-full px-5 py-4 flex items-center justify-between gap-3 text-start cursor-pointer"
                  >
                    <span className="flex items-center gap-3.5 min-w-0">
                      <span
                        className={clsx(
                          'grid h-8 w-8 shrink-0 place-items-center rounded-xl text-[11px] font-mono font-black transition-colors',
                          isOpen
                            ? 'bg-[#0099DC] text-white'
                            : 'bg-[#eaf5fe] dark:bg-[#132c4e] text-[#0099DC] dark:text-[#38D5FF]'
                        )}
                      >
                        {String(item.num).padStart(2, '0')}
                      </span>
                      <span className="text-sm sm:text-[15.5px] font-black text-[#071B33] dark:text-[#f0f7ff] leading-snug">
                        {question}
                      </span>
                    </span>
                    <span
                      className={clsx(
                        'grid h-8 w-8 shrink-0 place-items-center rounded-full transition-all duration-300',
                        isOpen
                          ? 'bg-[#0099DC] text-white rotate-45'
                          : 'bg-[#f4f8fc] dark:bg-[#142a4a] text-[#0099DC] dark:text-[#38D5FF]'
                      )}
                    >
                      <Plus size={15} />
                    </span>
                  </button>

                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        key="content"
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.25, ease: EASE_PREMIUM }}
                        className="overflow-hidden"
                      >
                        <div className="px-5 pb-5 ps-16 text-xs sm:text-[14.5px] text-[#496583] dark:text-[#a8c2de] leading-relaxed border-t border-[#eef4fb] dark:border-[#172e4f] pt-3.5">
                          {answer}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </section>
  )
}
