import Link from 'next/link'
import { ArrowLeft, ArrowRight, Globe, Store, Wrench } from 'lucide-react'
import type { Locale } from '@/types'

export function ToolServiceLinks({ locale }: { locale: Locale }) {
  const ar = locale === 'ar'
  const Arrow = ar ? ArrowLeft : ArrowRight
  const links = [
    { href: '', Icon: Globe, label: ar ? 'موقعنا الرئيسي' : 'Daidar home', description: ar ? 'تعرّف على دعيدر وحلولها لأصحاب المشاريع.' : 'Explore Daidar and its business solutions.' },
    { href: '/hub/stores', Icon: Store, event: 'matjari', label: ar ? 'افتح متجرك الإلكتروني مجانًا' : 'Open your store for free', description: ar ? 'جرّب منصة متجري مجانًا لمدة 14 يومًا.' : 'Try Matjari free for 14 days.' },
    { href: '/request', Icon: Wrench, event: 'request', label: ar ? 'خدمات أخرى' : 'Other services', description: ar ? 'اطلب خدمة أو ابعت تفاصيل مشروعك.' : 'Request a service or tell us about your project.' },
  ]
  return <section aria-label={ar ? 'روابط دعيدر' : 'Daidar links'} className="grid gap-3 sm:grid-cols-3">
    {links.map(({ href, Icon, event, label, description }) => <Link
      key={href} href={'/' + locale + href} data-tool-event={event}
      className="group flex min-w-0 items-center gap-3 rounded-2xl border border-sky-100 bg-white p-4 text-slate-900 shadow-sm transition-colors hover:border-sky-500 focus-visible:ring-2 focus-visible:ring-sky-600 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
    >
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-200"><Icon size={21} aria-hidden /></span>
      <span className="min-w-0 flex-1"><strong className="block text-base leading-snug">{label}</strong><span className="mt-1 block text-sm leading-snug text-slate-600 dark:text-slate-300">{description}</span></span>
      <Arrow size={16} aria-hidden className="shrink-0 text-sky-700 dark:text-sky-300" />
    </Link>)}
  </section>
}
