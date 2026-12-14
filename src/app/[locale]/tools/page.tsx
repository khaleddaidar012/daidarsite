import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowLeft, ArrowRight, MessageCircle, Percent, Sparkles, Store } from 'lucide-react'
import type { Locale } from '@/types'
import { FREE_TOOLS } from '@/data/tools'
import { buildAlternates, buildBreadcrumbJsonLd } from '@/lib/seo'

type Props = {
  params: Promise<{ locale: string }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale: rawLocale } = await params
  const locale = (rawLocale === 'en' ? 'en' : 'ar') as Locale
  const isAr = locale === 'ar'
  return {
    title: isAr ? 'الأدوات والخدمات المجانية للتجار وأصحاب المشاريع' : 'Free Business & E-Commerce Tools',
    description: isAr
      ? 'مجموعة أدوات مجانية 100% من دعيدر للحلول البرمجية: حاسبة هامش الربح، مولد روابط واتساب المباشرة، وحاسبة تكلفة إنشاء متجر إلكتروني في مصر.'
      : '100% free tools by Daidar Solutions: profit margin calculator, WhatsApp direct link generator, and Egypt online store cost estimator.',
    alternates: buildAlternates(locale, '/tools'),
  }
}

export default async function FreeToolsHubPage({ params }: Props) {
  const { locale: rawLocale } = await params
  const locale = (rawLocale === 'en' ? 'en' : 'ar') as Locale
  const isAr = locale === 'ar'
  const Arrow = isAr ? ArrowLeft : ArrowRight

  const breadcrumb = buildBreadcrumbJsonLd([
    { name: isAr ? 'الرئيسية' : 'Home', path: `/${locale}` },
    { name: isAr ? 'الأدوات المجانية' : 'Free Tools', path: `/${locale}/tools` },
  ])

  const iconFor = (name: 'percent' | 'message' | 'store') => {
    if (name === 'percent') return Percent
    if (name === 'message') return MessageCircle
    return Store
  }

  return (
    <div className="pt-24 pb-20">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumb) }}
      />
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <header className="text-center max-w-3xl mx-auto mb-14">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0099DC]/10 px-4 py-1.5 text-xs font-extrabold text-[#0099DC] dark:text-[#38D5FF] mb-4">
            <Sparkles size={14} />
            <span>{isAr ? 'أدوات مجانية 100% بدون تسجيل' : '100% Free Tools — No Signup Required'}</span>
          </span>
          <h1 className="text-3xl sm:text-5xl font-black text-[#071B33] dark:text-white leading-tight mb-4">
            {isAr ? 'أدوات دعيدر المجانية لنمو مشروعك' : 'Daidar Free Tools to Grow Your Business'}
          </h1>
          <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed">
            {isAr
              ? 'حاسبات وأدوات عملية مصممة للتجار وأصحاب الأنشطة في مصر لحساب أرباحك وتجهيز روابط تواصلك وتقدير تكلفة متجرك بدقة.'
              : 'Practical calculators and utilities built for merchants and businesses in Egypt to calculate profit, build WhatsApp links, and plan store budgets.'}
          </p>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {FREE_TOOLS.map((tool) => {
            const Icon = iconFor(tool.iconName)
            return (
              <Link
                key={tool.slug}
                href={`/${locale}/tools/${tool.slug}`}
                className="group flex flex-col justify-between rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0c1d36] p-6 hover:border-[#0099DC] hover:shadow-lg transition-all"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-5">
                    <span className="grid h-12 w-12 place-items-center rounded-2xl bg-[#0099DC]/10 text-[#0099DC] dark:text-[#38D5FF]">
                      <Icon size={22} />
                    </span>
                    <span className="rounded-full bg-emerald-500/10 px-3 py-1 text-[11px] font-extrabold text-emerald-700 dark:text-emerald-300">
                      {isAr ? tool.badgeAr : tool.badgeEn}
                    </span>
                  </div>
                  <p className="text-xs font-bold text-[#0099DC] dark:text-[#38D5FF] mb-1.5">
                    {isAr ? tool.categoryAr : tool.categoryEn}
                  </p>
                  <h2 className="text-lg font-black text-[#071B33] dark:text-white mb-2 group-hover:text-[#0099DC] transition-colors">
                    {isAr ? tool.titleAr : tool.titleEn}
                  </h2>
                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {isAr ? tool.shortDescAr : tool.shortDescEn}
                  </p>
                </div>

                <div className="mt-6 inline-flex items-center gap-2 text-sm font-extrabold text-[#0099DC] dark:text-[#38D5FF]">
                  <span>{isAr ? 'افتح الأداة مجانًا' : 'Open Free Tool'}</span>
                  <Arrow size={16} />
                </div>
              </Link>
            )
          })}
        </div>
      </div>
    </div>
  )
}
