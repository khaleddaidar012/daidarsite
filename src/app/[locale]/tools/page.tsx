import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowLeft, ArrowRight, Calculator, FileSpreadsheet, Sparkles, Store, Wrench } from 'lucide-react'
import type { Locale } from '@/types'
import { FREE_TOOLS, TOOL_CATEGORIES, type ToolCategoryId } from '@/data/tools'
import { buildAlternates, buildBreadcrumbJsonLd } from '@/lib/seo'

type Props = {
  params: Promise<{ locale: string }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale: rawLocale } = await params
  const locale = (rawLocale === 'en' ? 'en' : 'ar') as Locale
  const isAr = locale === 'ar'
  return {
    title: isAr ? '18 أداة وخدمة مجانية للتجار وأصحاب المشاريع' : '18 Free Business, Store & Excel Tools',
    description: isAr
      ? 'مكتبة أدوات دعيدر المجانية 100%: حاسبات تكلفة المواقع والمتاجر والأنظمة، حاسبات الأرباح والخصومات والأقساط، مولد QR وواتساب وفواتير وكتالوج، ونماذج Excel جاهزة.'
      : '18 free tools by Daidar Solutions: website/store/ERP cost estimators, profit/discount/break-even calculators, QR/WhatsApp/invoice/catalog generators, and Excel templates.',
    alternates: buildAlternates(locale, '/tools'),
  }
}

function CategoryIcon({ id }: { id: ToolCategoryId }) {
  if (id === 'cost') return <Store size={20} />
  if (id === 'commerce') return <Calculator size={20} />
  if (id === 'practical') return <Wrench size={20} />
  return <FileSpreadsheet size={20} />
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
            <span>{isAr ? '18 أداة مجانية 100% بدون تسجيل' : '18 Free Tools — No Signup Required'}</span>
          </span>
          <h1 className="text-3xl sm:text-5xl font-black text-[#071B33] dark:text-white leading-tight mb-4">
            {isAr ? 'أدوات وخدمات دعيدر المجانية' : 'Daidar Free Business Tools'}
          </h1>
          <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed">
            {isAr
              ? 'حاسبات تكلفة، حاسبات تجارية للمحلات، مولدات عملية للطباعة والتسويق، ونماذج Excel جاهزة للتحميل الفوري.'
              : 'Cost estimators, retail calculators, printable generators, and downloadable Excel templates built for merchants in Egypt.'}
          </p>
        </header>

        <div className="space-y-12">
          {TOOL_CATEGORIES.map((cat) => {
            const catTools = FREE_TOOLS.filter((t) => t.categoryId === cat.id)
            return (
              <section key={cat.id} id={cat.id}>
                <div className="flex items-center gap-3 mb-5">
                  <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#0099DC]/10 text-[#0099DC] dark:text-[#38D5FF]">
                    <CategoryIcon id={cat.id} />
                  </span>
                  <h2 className="text-xl sm:text-2xl font-black text-[#071B33] dark:text-white">
                    {isAr ? cat.labelAr : cat.labelEn}
                  </h2>
                  <span className="rounded-full bg-slate-100 dark:bg-slate-800 px-2.5 py-0.5 text-xs font-bold text-slate-500">
                    {catTools.length}
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {catTools.map((tool) => (
                    <Link
                      key={tool.slug}
                      href={`/${locale}/tools/${tool.slug}`}
                      className="group flex flex-col justify-between rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0c1d36] p-5 hover:border-[#0099DC] hover:shadow-lg transition-all"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-3">
                          <span className="rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-extrabold text-emerald-700 dark:text-emerald-300">
                            {isAr ? tool.badgeAr : tool.badgeEn}
                          </span>
                        </div>
                        <h3 className="text-base sm:text-lg font-black text-[#071B33] dark:text-white mb-2 group-hover:text-[#0099DC] transition-colors">
                          {isAr ? tool.titleAr : tool.titleEn}
                        </h3>
                        <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                          {isAr ? tool.shortDescAr : tool.shortDescEn}
                        </p>
                      </div>
                      <div className="mt-5 inline-flex items-center gap-1.5 text-sm font-extrabold text-[#0099DC] dark:text-[#38D5FF]">
                        <span>{isAr ? 'افتح الأداة' : 'Open Tool'}</span>
                        <Arrow size={15} />
                      </div>
                    </Link>
                  ))}
                </div>
              </section>
            )
          })}
        </div>
      </div>
    </div>
  )
}
