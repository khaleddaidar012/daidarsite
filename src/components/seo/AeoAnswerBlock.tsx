import Link from 'next/link'
import { CheckCircle2, HelpCircle } from 'lucide-react'
import { getAeoAnswersByGroup, type AeoAnswerGroup } from '@/data/aeo-answers'

type Props = {
  locale: 'ar' | 'en'
  group: AeoAnswerGroup
}

export function AeoAnswerBlock({ locale, group }: Props) {
  const isAr = locale === 'ar'
  const items = getAeoAnswersByGroup(group)
  if (!items.length) return null

  return (
    <section
      aria-labelledby={`aeo-heading-${group}`}
      className="rounded-[24px] border border-[#dfe7ed] dark:border-[#1c334d] bg-[#f6f8fa] dark:bg-[#0c1d31] p-6 sm:p-8 space-y-6"
    >
      <div className="space-y-1.5">
        <span className="inline-flex items-center gap-1.5 rounded-[6px] bg-[#edf8fc] dark:bg-[#103d50] px-3 py-1 text-[11px] font-extrabold text-[#08708c] dark:text-[#5bdcf1]">
          <HelpCircle size={13} />
          {isAr ? 'إجابات مباشرة ومختصرة' : 'Concise Direct Answers'}
        </span>
        <h2
          id={`aeo-heading-${group}`}
          className="text-[22px] sm:text-[26px] font-extrabold text-[#11263c] dark:text-white"
        >
          {isAr ? 'ملخص عملي لأهم الأسئلة قبل اتخاذ القرار' : 'Quick Factual Answers Before You Decide'}
        </h2>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {items.map((item) => (
          <article
            key={item.id}
            className="rounded-[18px] border border-[#dfe7ed] dark:border-[#1c334d] bg-white dark:bg-[#081525] p-5 flex flex-col justify-between gap-4"
          >
            <div className="space-y-3">
              <h3 className="text-[16px] font-extrabold text-[#11263c] dark:text-white leading-snug">
                {isAr ? item.questionAr : item.questionEn}
              </h3>
              <p className="text-[13.5px] text-[#355066] dark:text-[#b4c8d8] leading-[1.85]">
                {isAr ? item.directAnswerAr : item.directAnswerEn}
              </p>
              <ul className="space-y-1.5 pt-1">
                {(isAr ? item.keyFactsAr : item.keyFactsEn).map((fact) => (
                  <li key={fact} className="flex items-start gap-2 text-[12.5px] text-[#4d677d] dark:text-[#9cb4c7]">
                    <CheckCircle2 size={14} className="text-[#08bde1] shrink-0 mt-1" />
                    <span>{fact}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="pt-2 border-t border-[#eef3f7] dark:border-[#172b42]">
              <Link
                href={item.sourceHref(locale)}
                className="text-[12.5px] font-extrabold text-[#0088c2] dark:text-[#5bdcf1] hover:underline"
              >
                {isAr ? item.sourceLabelAr : item.sourceLabelEn}
              </Link>
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}
