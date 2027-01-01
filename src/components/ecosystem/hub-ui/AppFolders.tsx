'use client'

import { useState } from 'react'
import { ArrowUpLeft, ArrowUpRight, CheckCircle2, Clock3, CreditCard, Link2, Settings, X } from 'lucide-react'
import type { FavoriteKey } from '../../../../shared/hub-favorites'
import { FolderDialog } from './FolderDialog'
import { Favorites, FavoriteStar, FavoriteNotice } from './Favorites'
import type { FavoritesController } from './useFavorites'
import type { AppState } from './appAccess'
import { HubAppIcon, HubCounter, HubViewToggle } from './HubControls'
import ui from './hub.module.css'
import s from './folders.module.css'

type App = { id: FavoriteKey; label: string; href: string; brand: string; state: AppState; connections?: string }
type Props = {
  ar: boolean
  apps: App[]
  filter: string | null
  onFilter: (next: string | null) => void
  favorites: App[]
  pinnable: App[]
  pins: FavoritesController
  counts: Partial<Record<FavoriteKey, number>>
}

// Presentation order only. Visibility and destinations come from the workspace.
const groups = [
  { id: 'commerce', ar: 'التجارة والمبيعات', en: 'Commerce & sales', keys: ['d_store','d_flow','inventory','cashier','d_ship','d_pay'] },
  { id: 'operations', ar: 'العملاء والتشغيل', en: 'Customers & operations', keys: ['d_crm','d_booking','d_inbox'] },
  { id: 'growth', ar: 'التسويق والنمو', en: 'Marketing & growth', keys: ['d_marketing','d_social','d_ads','d_analytics'] },
  { id: 'tools', ar: 'الأدوات والمعرفة', en: 'Tools & learning', keys: ['d_tools','d_academy','d_ai','d_community','d_partners'] },
] as const satisfies readonly { id: string; ar: string; en: string; keys: readonly FavoriteKey[] }[]

const shortNames: Partial<Record<FavoriteKey, string>> = {
  d_marketing: 'التسويق', d_social: 'المحتوى', d_inbox: 'المحادثات',
  d_academy: 'الأكاديمية', d_community: 'المجتمع',
}

const summaries: Record<FavoriteKey, [string, string]> = {
  d_store: ['إدارة المنتجات والطلبات وواجهة متجرك', 'Manage products, orders and your storefront'],
  cashier: ['البيع بالباركود وطباعة الفواتير وإدارة الورديات', 'Scan products, print receipts and manage shifts'],
  inventory: ['الأسعار والكميات والجرد وتنبيهات النواقص', 'Prices, counts and low-stock alerts'],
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

export function AppFolders({ ar, apps, favorites, pinnable, pins, counts, filter, onFilter }: Props) {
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

  function toggle(key: FavoriteKey) {
    const ids = favorites.map(app=>app.id)
    void pins.save(ids.includes(key) ? ids.filter(id=>id!==key) : [...ids,key])
  }

  function tile(app: App, expanded = false) {
    const favorite = favorites.some(item => item.id === app.id)
    const count = counts[app.id]
    const name = app.label.split(' (')[0]
    const star = pinnable.some(item=>item.id===app.id) && <FavoriteStar app={app} ar={ar}
      model={pins} pinned={favorite} onToggle={()=>toggle(app.id)}/>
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
          <span className={s.state}><StateIcon size={15} aria-hidden/>{ar ? arabic : english}</span>
        </a>
        {star}
        {app.connections && <a className={s.connect} href={app.connections}>
          {ar ? 'مركز الحسابات' : 'Accounts Center'}<Arrow size={14} aria-hidden/>
        </a>}
      </article>
    }
    const link = <a key={app.id} href={app.href} data-folder-app={app.id}
      className={expanded ? ui.panel + ' ' + s.card : s.shortcut}
      onClick={expanded ? event => { if (!event.ctrlKey && !event.metaKey && !event.shiftKey) dismiss() } : undefined}>
      {icon}
      <strong className={ui.heading}>{ar && !expanded ? shortNames[app.id] ?? name : name}</strong>
      {expanded && <>
        {ar && <bdi dir="ltr">{app.brand}</bdi>}
        <span className={s.description}>{summaries[app.id][ar ? 0 : 1]}</span>
      </>}
    </a>
    return expanded ? <div key={app.id} className={s.folderEntry}>{link}{star}</div> : link
  }

  return <>
    <Favorites ar={ar} apps={pinnable} pinned={favorites} model={pins} toggle={toggle} counts={counts}/>
    <section className={s.area} aria-labelledby="hub-folders-title">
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
      <FavoriteNotice ar={ar} model={pins}/>
      <div className={s.apps}>{current.items.map(app => tile(app, true))}</div>
    </FolderDialog>}
    </section>
  </>
}
