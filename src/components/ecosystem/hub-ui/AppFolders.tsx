'use client'

import { useEffect, useRef, useState } from 'react'
import { ArrowUpLeft, ArrowUpRight, CheckCircle2, Clock3, CreditCard, Link2, Settings, Star, X } from 'lucide-react'
import type { HubServiceKey } from '../../../../shared/hub-service-registry'
import type { AppState } from './appAccess'
import { HubAppIcon, HubCounter, HubViewToggle } from './HubControls'
import ui from './hub.module.css'
import s from './folders.module.css'

type App = { id: HubServiceKey; label: string; href: string; brand: string; state: AppState; connections?: string }
type Props = {
  ar: boolean
  apps: App[]
  filter: string | null
  onFilter: (next: string | null) => void
  favorites: { id: HubServiceKey }[]
  counts: Partial<Record<HubServiceKey, number>>
}

// Presentation order only. Visibility and destinations come from the workspace.
const groups = [
  { id: 'commerce', ar: 'التجارة والمبيعات', en: 'Commerce & sales', keys: ['d_store','d_flow','d_ship','d_pay'] },
  { id: 'operations', ar: 'العملاء والتشغيل', en: 'Customers & operations', keys: ['d_crm','d_booking','d_inbox'] },
  { id: 'growth', ar: 'التسويق والنمو', en: 'Marketing & growth', keys: ['d_marketing','d_social','d_ads','d_analytics'] },
  { id: 'tools', ar: 'الأدوات والمعرفة', en: 'Tools & learning', keys: ['d_tools','d_academy','d_ai','d_community','d_partners'] },
] as const satisfies readonly { id: string; ar: string; en: string; keys: readonly HubServiceKey[] }[]

const shortNames: Partial<Record<HubServiceKey, string>> = {
  d_marketing: 'التسويق', d_social: 'المحتوى', d_inbox: 'المحادثات',
  d_academy: 'الأكاديمية', d_community: 'المجتمع',
}

const summaries: Record<HubServiceKey, [string, string]> = {
  d_store: ['إدارة المنتجات والطلبات وواجهة متجرك', 'Manage products, orders and your storefront'],
  d_flow: ['الكاشير والفواتير ومتابعة المخزون', 'Ring up sales and track inventory'],
  d_ship: ['تجهيز الشحنات ومتابعة التسليم', 'Prepare shipments and track deliveries'],
  d_pay: ['متابعة التحصيل ووسائل الدفع', 'Review payments and collections'],
  d_crm: ['بيانات العملاء ومراحل البيع', 'Manage contacts and sales stages'],
  d_booking: ['تنظيم المواعيد والحجوزات', 'Manage appointments and bookings'],
  d_inbox: ['محادثات العملاء والردود السريعة', 'View conversations and quick replies'],
  d_marketing: ['إعداد العروض وكوبونات الخصم', 'Create offers and discount codes'],
  d_social: ['إعداد المحتوى ومعاينة المنشورات', 'Draft and preview social posts'],
  d_ads: ['تخطيط الحملات وميزانية الإعلانات', 'Plan campaigns and ad budgets'],
  d_analytics: ['تقارير الزيارات والمبيعات', 'Review traffic and sales reports'],
  d_tools: ['حاسبات وأدوات لإدارة مشروعك', 'Find business tools and calculators'],
  d_academy: ['دروس عملية لتنمية نشاطك', 'Learn how to grow your business'],
  d_ai: ['مساعدة في كتابة وصف المنتجات', 'Get help writing product descriptions'],
  d_community: ['أسئلة وتجارب أصحاب الأعمال', 'Share questions and business advice'],
  d_partners: ['روابط الإحالة ومتابعة العمولات', 'Track referrals and commissions'],
}

function FolderDialog({ title, trigger, dismiss, children }: {
  title: string; trigger: HTMLButtonElement; dismiss: () => void; children: React.ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current!
    const main = dialog.closest<HTMLElement>('[data-daidar-main]') ?? document.documentElement
    const previous = main.style.overflow
    main.style.overflow = 'hidden'
    dialog.showModal()
    return () => {
      dialog.close()
      main.style.overflow = previous
      if (trigger.isConnected) trigger.focus({ preventScroll: true })
    }
  }, [trigger])

  return <dialog ref={ref} className={s.dialog} aria-label={title}
    onKeyDown={event => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.stopPropagation()
        event.preventDefault()
      }
    }}
    onCancel={event => { event.preventDefault(); dismiss() }}
    onClick={event => { if (event.target === event.currentTarget) dismiss() }}>
    <div className={s.surface}>{children}</div>
  </dialog>
}

const states = {
  open: [CheckCircle2, 'جاهز للفتح', 'Ready to open'],
  setup: [Settings, 'إعداد المتجر', 'Set up store'],
  booking: [Settings, 'إدارة المواعيد', 'Manage appointments'],
  select: [Settings, 'اختر متجرك', 'Select store'],
  external: [Link2, 'ربط خارجي لبعض المزايا', 'Some features need a provider'],
  connect: [Link2, 'عرض متطلبات الربط', 'View connection requirements'],
  soon: [Clock3, 'قريبًا · عرض التفاصيل', 'Coming soon · Details'],
  subscribe: [CreditCard, 'عرض الاشتراك', 'View membership'],
  renew: [CreditCard, 'تجديد الاشتراك', 'Renew membership'],
} as const satisfies Record<AppState, readonly [typeof Link2, string, string]>

export function AppFolders({ ar, apps, favorites, counts, filter, onFilter }: Props) {
  const [opened, setOpened] = useState<{ id: string; trigger: HTMLButtonElement } | null>(null)
  const dismiss = () => setOpened(null)
  const Arrow = ar ? ArrowUpLeft : ArrowUpRight
  const byId = new Map(apps.map(app => [app.id, app]))
  const folders = groups.map(group => ({
    id: group.id, title: ar ? group.ar : group.en,
    items: group.keys.map(key => byId.get(key)).filter((app): app is App => !!app),
  })).filter(group => group.items.length)
  const current = folders.find(group => group.id === opened?.id)
  const selected = folders.find(group => group.id === filter)
  const grouped = filter === null
  const results = selected?.items ?? folders.flatMap(group => group.items)
  if (!folders.length) return null
  const resultCount = <bdi role="status" aria-atomic="true" dir="ltr">{results.length}</bdi>

  function tile(app: App, expanded = false) {
    const favorite = favorites.some(item => item.id === app.id)
    const status = favorite ? (ar ? 'في المفضلة' : 'Favorite') : (ar ? 'خارج المفضلة' : 'Not a favorite')
    const count = counts[app.id]
    const name = app.label.split(' (')[0]
    const star = <span role="img" aria-label={status} title={status} className={s.star} data-on={favorite}>
      <Star size={16} aria-hidden fill={favorite ? 'currentColor' : 'none'}/>
    </span>
    const icon = <span className={s.tile}>
      <HubAppIcon app={app.id}/>
      {count != null && count > 0 && <bdi dir="ltr" className={s.badge}>{count}</bdi>}
    </span>
    if (!grouped) {
      const [StateIcon, arabic, english] = states[app.state]
      return <article key={app.id} className={ui.panel + ' ' + s.entry} data-directory-app={app.id} data-state={app.state}>
        <a href={app.href} className={s.launch}>
          {icon}
          <span className={s.name}>
            <strong className={ui.heading}>{ar ? shortNames[app.id] ?? name : name}</strong>
            {ar && <bdi dir="ltr">{app.brand}</bdi>}
          </span>
          {star}
          <span className={s.state}><StateIcon size={15} aria-hidden/>{ar ? arabic : english}</span>
        </a>
        {app.connections && <a className={s.connect} href={app.connections}>
          {ar ? 'مركز الحسابات' : 'Accounts Center'}<Arrow size={14} aria-hidden/>
        </a>}
      </article>
    }
    return <a key={app.id} href={app.href} data-folder-app={app.id}
      className={expanded ? ui.panel + ' ' + s.card : s.shortcut}
      onClick={expanded ? event => { if (!event.ctrlKey && !event.metaKey && !event.shiftKey) dismiss() } : undefined}>
      {expanded && star}
      {icon}
      <strong className={ui.heading}>{ar && !expanded ? shortNames[app.id] ?? name : name}</strong>
      {expanded && <>
        {ar && <bdi dir="ltr">{app.brand}</bdi>}
        <span className={s.description}>{summaries[app.id][ar ? 0 : 1]}</span>
      </>}
    </a>
  }

  return <section className={s.area} aria-labelledby="hub-folders-title">
    <div className={s.toolbar}>
      <h2 id="hub-folders-title">
        {grouped ? (ar ? 'مساحة تطبيقاتك' : 'Your apps') : (ar ? 'كل تطبيقاتك' : 'All your apps')}
      </h2>
      <HubViewToggle ar={ar} grouped={grouped} onChange={value => onFilter(value ? null : 'all')}/>
    </div>
    {!grouped ? <>
      <div className={s.filters} role="group" aria-label={ar ? 'تصفية التطبيقات' : 'Filter apps'}>
        <button type="button" aria-pressed={!selected} onClick={() => onFilter('all')}>
          {ar ? 'الكل' : 'All'} {!selected && resultCount}
        </button>
        {folders.map(group => <button type="button" key={group.id} data-filter={group.id}
          aria-pressed={selected?.id === group.id} onClick={() => onFilter(group.id)}>{group.title} {selected?.id === group.id && resultCount}</button>)}
      </div>
      <div className={s.directory}>{results.map(app => tile(app))}</div>
    </> : <div className={s.groups}>
      {folders.map(group => <div key={group.id} className={ui.panel + ' ' + s.folder} data-folder={group.id}>
        <h3><button type="button" aria-haspopup="dialog" aria-expanded={current?.id === group.id}
          onClick={event => setOpened({ id: group.id, trigger: event.currentTarget })}>
          <span>{group.title}</span><HubCounter count={group.items.length}/><Arrow size={17} aria-hidden/>
        </button></h3>
        <div className={s.apps}>{group.items.map(app => tile(app))}</div>
      </div>)}
    </div>}
    {grouped && current && opened && <FolderDialog title={current.title} trigger={opened.trigger} dismiss={dismiss}>
      <div className={s.top}>
        <h3>{current.title}</h3>
        <button type="button" aria-label={ar ? 'إغلاق المجلد' : 'Close folder'} onClick={dismiss}><X size={18} aria-hidden/></button>
      </div>
      <div className={s.apps}>{current.items.map(app => tile(app, true))}</div>
    </FolderDialog>}
  </section>
}
