import { CheckCircle2, Code2, ShieldCheck, Zap } from 'lucide-react'
import { getTranslations } from '@/locales'
import type { Locale } from '@/types'

interface AboutSectionProps {
  locale: Locale
}

export function AboutSection({ locale }: AboutSectionProps) {
  const t = getTranslations(locale)
  const isAr = locale === 'ar'
  const valueIcons = [CheckCircle2, Zap, Code2, ShieldCheck]

  return (
    <section
      id="about"
      className="py-20 lg:py-28 bg-[#f6f8fa] dark:bg-[#0a1a2e] border-y border-[#dfe7ed] dark:border-[#1c334d]"
      aria-labelledby="about-heading"
    >
      <div className="mx-auto max-w-[1280px] px-5 sm:px-8 lg:px-10">
        {/* 2-Column Editorial Intro + 4-Tile Identity Board (design-preview) */}
        <div className="grid lg:grid-cols-12 gap-10 lg:gap-14 items-center">
          {/* Copy Column */}
          <div className={`lg:col-span-6 ${isAr ? 'text-right' : 'text-left'}`}>
            <div className="daidar-eyebrow mb-4">
              <span>{t.about.sectionLabel}</span>
            </div>
            <h2
              id="about-heading"
              className="text-[28px] sm:text-[36px] lg:text-[40px] font-extrabold text-[#11263c] dark:text-white leading-[1.35] tracking-[-1px]"
            >
              {t.about.title}{' '}
              <span className="text-[#0088c2] dark:text-[#5bdcf1]">— {t.about.titleHighlight}</span>
            </h2>

            <div className="space-y-4 mt-5 text-[#64768a] dark:text-[#96b0c7] leading-[2]">
              <p className="text-[15px] font-semibold text-[#11263c] dark:text-[#dceaf7]">
                {t.about.paragraph1}
              </p>
              <p className="text-[14px]">{t.about.paragraph2}</p>
            </div>
          </div>

          {/* 4-Tile Architectural Identity Board (design-preview) */}
          <div className="lg:col-span-6">
            <div
              dir="ltr"
              className="min-h-[360px] sm:min-h-[410px] rounded-[23px] bg-[#e8edf3] dark:bg-[#11243a] p-5 grid grid-cols-12 grid-rows-2 gap-3"
            >
              {/* Tile 1: Navy Logo */}
              <div className="col-span-7 rounded-[14px] bg-[#081525] flex items-center justify-center p-6">
                <div className="w-[88px] h-[88px] rounded-[15px] bg-white p-2.5 flex items-center justify-center shadow-md">
                  <img
                    src="/logo.png"
                    alt={t.about.companyAlt}
                    width={68}
                    height={68}
                    className="w-full h-full object-contain"
                  />
                </div>
              </div>

              {/* Tile 2: Wordmark */}
              <div className="col-span-5 rounded-[14px] bg-white dark:bg-[#0c1d31] flex flex-col items-start justify-center p-5">
                <strong className="font-mono text-[24px] sm:text-[28px] font-extrabold leading-[1.1] tracking-[-1px] text-[#11263c] dark:text-white">
                  Daidar
                </strong>
                <span className="font-mono text-[10px] tracking-[1.5px] text-[#6c8a9c] mt-3 uppercase">
                  {t.about.foundedLabel}
                </span>
              </div>

              {/* Tile 3: Cyan Slogan */}
              <div
                dir="rtl"
                className="col-span-7 rounded-[14px] bg-[#2ac4de] text-[#081525] flex items-center justify-center p-5 text-center text-[20px] sm:text-[23px] font-black leading-snug"
              >
                {isAr ? 'شركاء نجاح بإذن الله' : 'Partners in Success'}
              </div>

              {/* Tile 4: Brand Swatches */}
              <div className="col-span-5 rounded-[14px] bg-white dark:bg-[#0c1d31] flex items-center justify-center gap-2 p-4">
                {['#081525', '#11263c', '#0088c2', '#08bde1', '#edf8fc'].map((color) => (
                  <span
                    key={color}
                    aria-hidden="true"
                    className="h-[52px] w-[22px] rounded-full border border-black/5"
                    style={{ backgroundColor: color }}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Values Grid (design-preview: crisp white cards) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 mt-12">
          {t.about.values.map((value, i) => {
            const Icon = valueIcons[i] ?? CheckCircle2
            return (
              <div
                key={value.title}
                className="rounded-[17px] border border-[#dfe7ed] dark:border-[#1c334d] bg-white dark:bg-[#0c1d31] p-6"
              >
                <span className="grid place-items-center w-10 h-10 rounded-[10px] bg-[#ecf7fb] dark:bg-[#103d50] text-[#0b96b7] dark:text-[#46d6eb]">
                  <Icon size={19} />
                </span>
                <h3 className="text-[17px] font-extrabold text-[#11263c] dark:text-white mt-5 mb-2">
                  {value.title}
                </h3>
                <p className="text-[12.5px] text-[#64768a] dark:text-[#96b0c7] leading-[1.9]">
                  {value.description}
                </p>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
