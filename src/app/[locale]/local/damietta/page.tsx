import type { Metadata } from 'next'
import Link from 'next/link'
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  CheckCircle2,
  Globe,
  MapPin,
  MessageCircle,
  ShieldCheck,
  Store,
} from 'lucide-react'
import type { Locale } from '@/types'
import { DAIDAR_BRAND_ENTITY } from '@/data/brand-entity'
import {
  buildAlternates,
  buildFaqJsonLd,
  buildOrganizationJsonLd,
  SITE_URL,
} from '@/lib/seo'
import { Breadcrumbs } from '@/components/ui/Breadcrumbs'

type Props = { params: Promise<{ locale: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale: rawLocale } = await params
  const locale = (rawLocale === 'en' ? 'en' : 'ar') as Locale
  const isAr = locale === 'ar'

  return {
    title: isAr
      ? 'شركة برمجة وتصميم مواقع في دمياط ودمياط الجديدة'
      : 'Software & Web Development in Damietta, Egypt',
    description: isAr
      ? 'دعيدر للحلول البرمجية: تصميم مواقع إلكترونية، متاجر منصة متجري، وأنظمة ERP/CRM للشركات والأنشطة في دمياط ودمياط الجديدة مع تغطية أونلاين لمصر.'
      : 'Daidar Solutions delivers business websites, Matjari online stores, and custom ERP/CRM systems in Damietta & New Damietta with online delivery across Egypt.',
    alternates: buildAlternates(locale, '/local/damietta'),
  }
}

const DAMIETTA_FAQS = [
  {
    qAr: 'هل تخدم دعيدر للحلول البرمجية الأنشطة التجارية في دمياط ودمياط الجديدة فقط؟',
    aAr: 'الأولوية المحلية لنا هي دمياط ودمياط الجديدة والمناطق القريبة، ونقدّم أيضًا جميع خدماتنا وتنفيذ المشاريع والدعم أونلاين للشركات والأنشطة في القاهرة والإسكندرية والمنصورة وبورسعيد وباقي محافظات مصر دون ادعاء فروع وهمية.',
    qEn: 'Does Daidar Solutions only serve Damietta and New Damietta?',
    aEn: 'Our primary local focus is Damietta & New Damietta, and we serve clients online across Cairo, Giza, Alexandria, Mansoura, Port Said, and all Egyptian governorates without claiming fake branch offices.',
  },
  {
    qAr: 'ما الفرق بين هذه الصفحة وصفحة حلول معارض الأثاث والموبليا؟',
    aAr: 'هذه الصفحة مخصصة لجميع الأنشطة والشركات في دمياط ودمياط الجديدة (شركات شحن، مقاولات، عيادات، محلات، مكاتب، مصانع). أما إذا كان نشاطك معرض أو مصنع أثاث وموبليا فلدينا صفحة قطاعية مخصصة له في /industries/furniture-damietta.',
    qEn: 'How does this page differ from the Damietta furniture industry page?',
    aEn: 'This page covers all business types in Damietta & New Damietta (logistics, contracting, clinics, retail, offices). Furniture showrooms and factories have a dedicated industry guide at /industries/furniture-damietta.',
  },
  {
    qAr: 'كيف أبدأ مشروع موقع أو متجر إلكتروني معكم في دمياط؟',
    aAr: 'للمتاجر السريعة يمكنك التسجيل مباشرة في منصة متجري بتجربة مجانية 14 يومًا (تبدأ من 200 ج.م/شهر). أما للمواقع والأنظمة المخصصة، أرسل تفاصيل نشاطك عبر صفحة اطلب خدمة أو واتساب وسنحدد معك النطاق وعرض السعر بوضوح.',
    qEn: 'How do I start a website or store project with Daidar in Damietta?',
    aEn: 'For fast online stores, start directly on Matjari with a 14-day free trial (from 200 EGP/mo). For custom websites or ERP/CRM builds, send your brief via our Request page or WhatsApp for a clear written quote.',
  },
] as const

export default async function LocalDamiettaPage({ params }: Props) {
  const { locale: rawLocale } = await params
  const locale = (rawLocale === 'en' ? 'en' : 'ar') as Locale
  const isAr = locale === 'ar'
  const Arrow = isAr ? ArrowLeft : ArrowRight

  const orgJsonLd = buildOrganizationJsonLd(locale)
  const localServiceJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Service',
    name: isAr
      ? 'تطوير المواقع والمتاجر والأنظمة في دمياط ودمياط الجديدة'
      : 'Website, Store & Custom System Development in Damietta & New Damietta',
    provider: { '@id': DAIDAR_BRAND_ENTITY.entityId },
    areaServed: [
      { '@type': 'City', name: isAr ? 'دمياط' : 'Damietta' },
      { '@type': 'City', name: isAr ? 'دمياط الجديدة' : 'New Damietta' },
      { '@type': 'Country', name: isAr ? 'مصر' : 'Egypt' },
    ],
    url: `${SITE_URL}/${locale}/local/damietta`,
  }
  const faqJsonLd = buildFaqJsonLd(
    DAMIETTA_FAQS.map((f) => ({ q: isAr ? f.qAr : f.qEn, a: isAr ? f.aAr : f.aEn }))
  )

  return (
    <div className="pt-28 pb-24 bg-white dark:bg-[#081525]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify([orgJsonLd, localServiceJsonLd, faqJsonLd]),
        }}
      />

      <div className="mx-auto max-w-[1160px] px-5 sm:px-8 lg:px-10 space-y-16">
        {/* Breadcrumbs + Hero */}
        <section>
          <Breadcrumbs
            locale={locale}
            items={[
              { name: isAr ? 'الرئيسية' : 'Home', path: `/${locale}` },
              { name: isAr ? 'خدماتنا' : 'Services', path: `/${locale}/services` },
              {
                name: isAr ? 'دمياط ودمياط الجديدة' : 'Damietta & New Damietta',
                path: `/${locale}/local/damietta`,
              },
            ]}
          />

          <header className="max-w-3xl">
            <span className="inline-flex items-center gap-1.5 rounded-[6px] bg-[#edf8fc] dark:bg-[#103d50] px-3 py-1 text-[11.5px] font-extrabold text-[#08708c] dark:text-[#5bdcf1] mb-4">
              <MapPin size={13} />
              <span>{isAr ? 'تغطية محلية في دمياط ودمياط الجديدة + أونلاين لمصر' : 'Damietta & New Damietta Focus + Online Across Egypt'}</span>
            </span>

            <h1 className="text-[30px] sm:text-[42px] font-extrabold text-[#11263c] dark:text-white leading-[1.28] tracking-[-1px] mb-4">
              {isAr
                ? 'شركة برمجة وتصميم مواقع ومتاجر في دمياط ودمياط الجديدة'
                : 'Software, Website & Store Development in Damietta & New Damietta'}
            </h1>

            <p className="text-[15.5px] text-[#64768a] dark:text-[#96b0c7] leading-[1.95] mb-7">
              {isAr
                ? 'في دعيدر للحلول البرمجية نساعد الشركات والأنشطة التجارية والخدمية في دمياط ودمياط الجديدة على بناء حضور رقمي عملي وأنظمة إدارة واضحة — من المواقع التعريفية ومتاجر «متجري» السحابية حتى أنظمة ERP وCRM وتطبيقات Windows المخصصة.'
                : 'Daidar Solutions helps businesses in Damietta and New Damietta launch practical websites, Matjari cloud stores, and custom ERP/CRM or Windows systems—with clear EGP pricing and direct support.'}
            </p>

            <div className="flex flex-wrap gap-3">
              <Link
                href={`/${locale}/request`}
                className="inline-flex items-center gap-2 min-h-[48px] px-6 rounded-[10px] bg-[#081525] hover:bg-[#11263c] dark:bg-[#08bde1] dark:text-[#081525] text-white text-[13.5px] font-extrabold transition-colors"
              >
                <span>{isAr ? 'اطلب استشارة لمشروعك' : 'Request a Project Consultation'}</span>
                <Arrow size={15} />
              </Link>
              <a
                href={DAIDAR_BRAND_ENTITY.contact.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 min-h-[48px] px-5 rounded-[10px] border border-[#dfe7ed] dark:border-[#1c334d] bg-[#f6f8fa] dark:bg-[#0c1d31] hover:border-[#08bde1] text-[#11263c] dark:text-white text-[13.5px] font-extrabold transition-colors"
              >
                <MessageCircle size={16} className="text-[#0088c2]" />
                <span dir="ltr">{DAIDAR_BRAND_ENTITY.contact.phoneDisplay}</span>
              </a>
            </div>
          </header>
        </section>

        {/* Clear Service Model: Local Focus vs Online Egypt Coverage */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="rounded-[22px] border border-[#08bde1]/50 bg-[#f7fdff] dark:bg-[#0c233a] p-7 space-y-3">
            <div className="inline-flex items-center gap-2 text-[13px] font-extrabold text-[#0088c2] dark:text-[#5bdcf1]">
              <MapPin size={16} />
              <span>{isAr ? 'منطقة الأولوية المحلية: دمياط ودمياط الجديدة' : 'Primary Local Area: Damietta & New Damietta'}</span>
            </div>
            <p className="text-[14px] text-[#34495e] dark:text-[#dbe9f6] leading-[1.9]">
              {isAr
                ? 'نخدم الأنشطة والشركات والمكاتب والمصانع في دمياط ودمياط الجديدة ورأس البر ودمياط القديمة بتواصل مباشر وفهم لطبيعة السوق المحلي — مع إمكانية التنسيق الميداني عند الحاجة أو التنفيذ الكامل أونلاين.'
                : 'We serve companies, factories, showrooms, and offices across Damietta and New Damietta with direct communication and deep local market context.'}
            </p>
          </div>

          <div className="rounded-[22px] border border-[#dfe7ed] dark:border-[#1c334d] bg-[#f6f8fa] dark:bg-[#0c1d31] p-7 space-y-3">
            <div className="inline-flex items-center gap-2 text-[13px] font-extrabold text-[#11263c] dark:text-white">
              <Globe size={16} className="text-[#08bde1]" />
              <span>{isAr ? 'تغطية أونلاين لجميع محافظات مصر' : 'Online Service Delivery Across Egypt'}</span>
            </div>
            <p className="text-[14px] text-[#4d677d] dark:text-[#a1b9c9] leading-[1.9]">
              {isAr
                ? `ننفّذ المشاريع عن بُعد بشفافية كاملة ومتابعة عبر رابط تتبع المشروع المباشر لعملائنا في ${DAIDAR_BRAND_ENTITY.locationModel.onlineCoverageRegionsAr.join('، ')} وباقي محافظات مصر — بدون ادعاء وجود فروع فعلية في كل محافظة.`
                : `We deliver projects remotely with live milestone tracking for clients in ${DAIDAR_BRAND_ENTITY.locationModel.onlineCoverageRegionsEn.join(', ')}, and across Egypt—without claiming fake branch addresses.`}
            </p>
          </div>
        </section>

        {/* Services Available in Damietta & Across Egypt */}
        <section aria-labelledby="damietta-services-heading">
          <h2
            id="damietta-services-heading"
            className="text-[24px] sm:text-[30px] font-extrabold text-[#11263c] dark:text-white mb-6"
          >
            {isAr ? 'الخدمات والحلول المتاحة للأنشطة في دمياط ومصر' : 'Solutions Available for Damietta & Egypt Businesses'}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {[
              {
                icon: Globe,
                title: isAr ? 'تصميم وبرمجة المواقع الإلكترونية' : 'Corporate & Business Websites',
                desc: isAr
                  ? 'مواقع سريعة بالعربية والإنجليزية لشركات الشحن والمقاولات والخدمات والتصدير، مهيّأة للظهور في نتائج بحث مصر.'
                  : 'Fast AR/EN websites for logistics, contracting, export, and service businesses built for Egypt search.',
                href: `/${locale}/services/websites`,
              },
              {
                icon: Store,
                title: isAr ? 'منصة متجري للمتاجر الإلكترونية (من 200 ج.م/شهر)' : 'Matjari Cloud Stores (from 200 EGP/mo)',
                desc: isAr
                  ? 'أطلق متجرك الإلكتروني بتجربة 14 يومًا مجانًا، 5 تصميمات جاهزة، رابط وQR، وبدون عمولة على مبيعاتك.'
                  : 'Launch an online store with a 14-day free trial, 5 curated themes, QR sharing, and 0% commission.',
                href: `/${locale}/hub/stores`,
              },
              {
                icon: Building2,
                title: isAr ? 'أنظمة ERP و CRM وتطبيقات Windows المخصصة' : 'Custom ERP, CRM & Windows Software',
                desc: isAr
                  ? 'أنظمة مخصصة لإدارة المشاريع والحسابات والموردين والمبيعات والحجوزات وفق طريقة عمل شركتك الفعلية.'
                  : 'Tailored web ERP/CRM and Windows desktop applications structured around your real operations.',
                href: `/${locale}/services/erp-crm-systems`,
              },
              {
                icon: ShieldCheck,
                title: isAr ? 'حلول معارض ومصانع الأثاث والموبليا' : 'Furniture Showrooms & Factories',
                desc: isAr
                  ? 'دليل مخصص لمعارض ومصانع الأثاث في دمياط ومصر لتنظيم كتالوج الغرف وطلبات التفصيل والتصدير.'
                  : 'Dedicated industry solution for Damietta & Egyptian furniture showrooms, catalogs, and export.',
                href: `/${locale}/industries/furniture-damietta`,
              },
            ].map((card) => {
              const Icon = card.icon
              return (
                <Link
                  key={card.href}
                  href={card.href}
                  className="group rounded-[20px] border border-[#dfe7ed] dark:border-[#1c334d] bg-white dark:bg-[#0c1d31] hover:border-[#08bde1] p-6 transition-colors block space-y-2.5"
                >
                  <div className="h-10 w-10 rounded-[11px] bg-[#edf8fc] dark:bg-[#103d50] text-[#0088c2] dark:text-[#5bdcf1] grid place-items-center">
                    <Icon size={19} />
                  </div>
                  <h3 className="text-[17px] font-extrabold text-[#11263c] dark:text-white group-hover:text-[#0088c2]">
                    {card.title}
                  </h3>
                  <p className="text-[13.5px] text-[#4d677d] dark:text-[#a1b9c9] leading-[1.85]">{card.desc}</p>
                </Link>
              )
            })}
          </div>
        </section>

        {/* Verified Official Contact & Quick Links */}
        <section className="rounded-[22px] border border-[#dfe7ed] dark:border-[#1c334d] bg-[#f6f8fa] dark:bg-[#0c1d31] p-7 space-y-4">
          <h2 className="text-[20px] font-extrabold text-[#11263c] dark:text-white">
            {isAr ? 'بيانات التواصل الرسمية لدعيدر للحلول البرمجية' : 'Official Daidar Solutions Contact Details'}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-[13.5px]">
            <div className="flex items-start gap-2.5">
              <CheckCircle2 size={16} className="text-[#08bde1] shrink-0 mt-1" />
              <div>
                <div className="font-extrabold text-[#11263c] dark:text-white">{isAr ? 'الاسم الرسمي' : 'Official Brand'}</div>
                <div className="text-[#4d677d] dark:text-[#a1b9c9]">
                  {isAr ? DAIDAR_BRAND_ENTITY.nameAr : DAIDAR_BRAND_ENTITY.nameEn}
                </div>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <CheckCircle2 size={16} className="text-[#08bde1] shrink-0 mt-1" />
              <div>
                <div className="font-extrabold text-[#11263c] dark:text-white">{isAr ? 'الهاتف والواتساب' : 'Phone & WhatsApp'}</div>
                <a href={DAIDAR_BRAND_ENTITY.contact.whatsappUrl} target="_blank" rel="noopener noreferrer" dir="ltr" className="text-[#0088c2] font-bold hover:underline">
                  {DAIDAR_BRAND_ENTITY.contact.phoneDisplay}
                </a>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <CheckCircle2 size={16} className="text-[#08bde1] shrink-0 mt-1" />
              <div>
                <div className="font-extrabold text-[#11263c] dark:text-white">{isAr ? 'البريد الإلكتروني' : 'Email'}</div>
                <a href={`mailto:${DAIDAR_BRAND_ENTITY.contact.email}`} className="text-[#0088c2] font-bold hover:underline break-all">
                  {DAIDAR_BRAND_ENTITY.contact.email}
                </a>
              </div>
            </div>
          </div>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link href={`/${locale}/pricing`} className="text-[12.5px] font-extrabold text-[#0088c2] hover:underline">
              {isAr ? 'الأسعار الرسمية في مصر ←' : 'Official Egypt Pricing →'}
            </Link>
            <Link href={`/${locale}/portfolio`} className="text-[12.5px] font-extrabold text-[#0088c2] hover:underline">
              {isAr ? 'سابقة أعمالنا الحقيقية ←' : 'Real Client Portfolio →'}
            </Link>
          </div>
        </section>

        {/* Local FAQ */}
        <section aria-labelledby="local-faq-heading">
          <h2 id="local-faq-heading" className="text-[22px] sm:text-[26px] font-extrabold text-[#11263c] dark:text-white mb-5">
            {isAr ? 'أسئلة شائعة حول العمل معنا في دمياط ومصر' : 'Local Service FAQ'}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {DAMIETTA_FAQS.map((faq) => (
              <article
                key={faq.qEn}
                className="rounded-[18px] border border-[#dfe7ed] dark:border-[#1c334d] bg-[#f6f8fa] dark:bg-[#0c1d31] p-6"
              >
                <h3 className="text-[15px] font-extrabold text-[#11263c] dark:text-white mb-2">
                  {isAr ? faq.qAr : faq.qEn}
                </h3>
                <p className="text-[13.5px] text-[#4d677d] dark:text-[#a1b9c9] leading-[1.85]">
                  {isAr ? faq.aAr : faq.aEn}
                </p>
              </article>
            ))}
          </div>
        </section>
      </div>
    </div>
  )
}
