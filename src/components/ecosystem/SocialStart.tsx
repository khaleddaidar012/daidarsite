import { Palette, PenLine, ImagePlus, Send, ShieldCheck } from 'lucide-react'

export function SocialStart({
  ar,
  compose,
}: {
  ar: boolean
  compose: () => void
}) {
  const t = (a: string, b: string) => (ar ? a : b)
  const steps = [
    [
      Palette,
      'social-preview',
      t('صمّم', 'Design'),
      t('عاين شكل منشورك', 'Preview your layout'),
    ],
    [
      PenLine,
      'social-caption',
      t('اكتب', 'Write'),
      t('نص واحد أو نسخة لكل منصة', 'Tailor your caption'),
    ],
    [
      ImagePlus,
      'social-image',
      t('ارفع', 'Upload'),
      t('صورة من جهازك أو رابط', 'Device image or link'),
    ],
    [
      Send,
      'social-time',
      t('انشر', 'Publish'),
      t('جدولة داخلية فقط', 'Internal scheduling only'),
    ],
  ] as const
  function visit(id: string) {
    compose()
    requestAnimationFrame(() => {
      const el = document.getElementById(id)
      el?.focus({ preventScroll: true })
      el?.scrollIntoView({ block: 'center', behavior: 'smooth' })
    })
  }
  return (
    <section
      data-social-start=""
      className="rounded-2xl bg-gradient-to-bl from-[#12334b] via-[#0b2034] to-[#071a2b] p-4 text-white sm:p-6"
    >
      <header className="mb-5 text-center">
        <h1 dir="ltr" className="text-2xl font-bold">
          D Social
        </h1>
        <p className="mt-1 font-bold text-cyan-300">
          {t('من الفكرة إلى النشر', 'From idea to publication')}
        </p>
        <p className="mt-1 text-sm text-slate-300">
          {t(
            'جهّز محتوى نشاطك وراجعه قبل النشر',
            'Prepare and review content for your business',
          )}
        </p>
      </header>
      <div className="grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-4">
        {steps.map(([Icon, id, title, hint]) => (
          <button
            key={id}
            type="button"
            aria-controls={id}
            onClick={() => visit(id)}
            className="rounded-xl border border-white/5 bg-[#15354c] p-3 text-start transition-colors hover:border-cyan-400 hover:bg-[#19415a] focus-visible:outline-cyan-300 sm:p-4"
          >
            <Icon size={21} className="mb-3 text-cyan-300" />
            <strong className="block">{title}</strong>
            <span className="mt-1 block text-xs leading-5 text-slate-200">
              {hint}
            </span>
          </button>
        ))}
      </div>
      <footer className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/15 pt-4">
        <div className="flex items-start gap-2">
          <ShieldCheck className="shrink-0 text-cyan-300" size={19} />
          <div>
            <strong className="text-sm">
              {t('محتوى مسؤول بضوابط واضحة', 'Responsible content')}
            </strong>
            <p className="mt-1 text-xs leading-5 text-slate-300">
              {t(
                'نصوص وصور ثابتة فقط، بدون فيديوهات أو موسيقى.',
                'Text and still images only. No video or music.',
              )}
            </p>
          </div>
        </div>
        <small dir="ltr" className="text-xs text-slate-300">
          Powered by Daidar
        </small>
      </footer>
    </section>
  )
}
