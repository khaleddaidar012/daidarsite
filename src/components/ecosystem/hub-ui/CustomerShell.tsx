'use client'

import { useEffect, useRef, useState, type ReactNode, type MouseEvent } from 'react'
import { Bell, ChevronDown, ChevronsUpDown, Globe, LogOut, Menu, Moon, PanelLeft, Search, Sun, X } from 'lucide-react'
import type { AppShellNavItem, AppShellNavGroup, AppShellNotification } from '../../../../shared/DaidarAppShell'
import { HubCounter, HubSearch } from './HubControls'
import ui from './hub.module.css'
import s from './shell.module.css'

type LinkItem = { label: string; href: string; active?: boolean }
interface Props {
  ar: boolean
  dark: boolean
  title: string
  user: string
  workspace: string
  spaces: LinkItem[]
  groups: AppShellNavGroup[]
  actions: LinkItem[]
  apps: AppShellNavItem[]
  notices: AppShellNotification[]
  unread: number
  storeActions?: ReactNode
  storeSearch?: { value: string; change: (value: string) => void; label: string }
  route: string
  navigate: (href: string) => void
  toggleLanguage: () => void
  toggleTheme: () => void
  logout: () => void
  children: ReactNode
}

type Popup = 'spaces' | 'profile' | 'alerts' | 'search' | null
export function CustomerShell(p: Props) {
  const t = (ar: string, en: string) => p.ar ? ar : en
  const [collapsed, setCollapsed] = useState(false)
  const [drawer, setDrawer] = useState(false)
  const [popup, setPopup] = useState<Popup>(null)
  const [query, setQuery] = useState('')
  const search = useRef<HTMLDivElement>(null)
  const menuButton = useRef<HTMLButtonElement>(null)
  const sidebar = useRef<HTMLElement>(null)
  const trigger = useRef<HTMLElement | null>(null)
  const initial = Array.from(p.user.trim())[0]?.toUpperCase() || 'D'
  const signOut = t('تسجيل الخروج','Sign out')
  const alerts = t('الإشعارات','Notifications')
  const fold = collapsed ? t('توسيع القائمة','Expand sidebar') : t('طي القائمة','Collapse sidebar')
  const matched = p.apps.filter(item => item.label.toLowerCase().includes(query.trim().toLowerCase()))
  function close() {
    setPopup(null)
    setDrawer(false)
    setQuery('')
  }
  function open(next: Popup, el: HTMLElement) {
    trigger.current = el
    setPopup(current => current === next ? null : next)
  }
  function follow(e: MouseEvent<HTMLAnchorElement>, href: string) {
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return
    e.preventDefault()
    close()
    p.navigate(href)
  }
  useEffect(() => {
    try { setCollapsed(localStorage.getItem('daidar-sidebar-collapsed') === '1') } catch {}
    const wide = matchMedia('(min-width: 1024px)')
    const resize = () => close()
    wide.addEventListener('change', resize)
    return () => wide.removeEventListener('change', resize)
  }, [])
  useEffect(() => { document.title = p.title + ' | D_hub' }, [p.title])
  useEffect(() => {
    close()
    document.querySelector('[data-daidar-main]')?.scrollTo({top: 0, behavior: 'instant'})
  }, [p.route])
  useEffect(() => {
    if (drawer) sidebar.current?.querySelector<HTMLButtonElement>('button:not([aria-expanded])')?.focus()
  }, [drawer])
  useEffect(() => {
    if (popup === 'search') search.current?.querySelector('input')?.focus()
    function outside(e: Event) {
      if (popup && !(e.target as Element).closest('[data-hub-popup="' + popup + '"]')) setPopup(null)
    }
    function key(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        if (popup) { setPopup(null); trigger.current?.focus() }
        else if (drawer) { close(); menuButton.current?.focus() }
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        trigger.current = search.current?.querySelector('input') ?? null
        setDrawer(false)
        setPopup('search')
      }
    }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('focusin', outside)
    document.addEventListener('keydown', key)
    return () => {
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('focusin', outside)
      document.removeEventListener('keydown', key)
    }
  }, [popup, drawer])

  function menuLink(item: LinkItem) {
    return <a key={item.href} href={item.href} aria-current={item.active ? 'page' : undefined}
      onClick={e => follow(e,item.href)}>{item.label}</a>
  }
  function row(item: AppShellNavItem) {
    const Icon = item.icon
    const attrs = {
      className: s.item, title: item.label, 'aria-label': item.label,
      'aria-current': item.active ? 'page' as const : undefined,
    }
    const content = <><Icon className={s.glyph}/><span className={s.label}>{item.label}</span>
      {!!item.badge && <span className={s.badge}>{item.badge}</span>}</>
    if (item.href) return <a key={item.id} {...attrs} href={item.href} onClick={e => follow(e,item.href!)}>{content}</a>
    return <button key={item.id} {...attrs} onClick={e => {
      if (item.id === 'alerts') {
        setDrawer(false)
        open('alerts', e.currentTarget)
      } else { close(); item.onClick?.() }
    }}>{content}</button>
  }
  const theme = t('تغيير المظهر','Toggle theme')
  const language = t('English','العربية')
  const searchLabel = p.storeSearch?.label || t('ابحث عن تطبيق أو خدمة…','Search apps and services…')
  return <div className={ui.root + ' ' + s.frame} dir={p.ar?'rtl':'ltr'} data-folded={collapsed} data-drawer={drawer}>
    {drawer && <button className={s.scrim} aria-label={t('إغلاق','Close')} onClick={close} tabIndex={-1}/>}
    <aside ref={sidebar} className={s.sidebar} aria-label={t('قائمة هب','Hub navigation')}>
      <div className={s.brand}>
        <a aria-label={t('دعيدر هب','Daidar Hub')} href={p.spaces[0].href} onClick={e => follow(e,p.spaces[0].href)}>
          <img src="/daidar-logo.png" alt="" width="36" height="36"/>
          <span className={ui.heading}>{t('دعيدر هب','Daidar Hub')}<small>DAIDAR HUB</small></span>
        </a>
        <button className={s.fold} aria-expanded={!collapsed} aria-label={fold} title={fold} onClick={() => {
          setCollapsed(!collapsed)
          try { localStorage.setItem('daidar-sidebar-collapsed',collapsed?'0':'1') } catch {}
        }}><PanelLeft size={18}/></button>
        <button className={s.mobile} aria-label={t('إغلاق القائمة','Close menu')} onClick={() => { close(); menuButton.current?.focus() }}><X size={20}/></button>
      </div>
      <div data-hub-popup="spaces" className={s.spaces}>
        <button className={s.workspace} title={p.workspace} aria-label={t('تبديل مساحة العمل','Switch workspace')} aria-expanded={popup==='spaces'} onClick={e=>open('spaces',e.currentTarget)}>
          <b>D</b><span className={s.label}><strong>{p.workspace}</strong><small>{t('حساب','Account')} <bdi>D_hub</bdi></small></span>
          <ChevronsUpDown size={16}/>
        </button>
        {popup==='spaces' && <div className={s.menu}>{p.spaces.map(menuLink)}</div>}
      </div>
      <nav className={s.nav}>
        {p.groups.filter(g=>g.items.length).map(group=><div key={group.id} className={s.group} data-group={group.id}>
          <div className={s.caption}>{group.label}</div>
          {group.items.map(row)}
        </div>)}
      </nav>
      <div className={s.foot}>
        <a href={p.actions[0].href} aria-label={p.user} onClick={e=>follow(e,p.actions[0].href)}>
          <b className={s.avatar}>{initial}</b><span className={s.label}><strong>{p.user}</strong><small>{p.actions[0].label}</small></span>
        </a>
        <button title={signOut} aria-label={signOut} onClick={p.logout}><LogOut size={18}/></button>
      </div>
    </aside>
    <div className={s.viewport} inert={drawer || undefined}>
      <header className={s.top}>
        <div className={s.title}>
          <button ref={menuButton} className={s.mobile} aria-expanded={drawer} aria-label={t('القائمة','Menu')} onClick={()=>setDrawer(true)}><Menu size={21}/></button>
          <strong className={ui.heading} title={p.title}>{p.title}</strong>
        </div>
        <div ref={search} className={s.search} data-hub-popup="search" data-open={popup==='search'}
          onFocus={()=>setPopup('search')} onKeyDown={e=>{
            if(e.key==='Enter' && !p.storeSearch && query.trim() && matched[0]?.href){
              e.preventDefault(); p.navigate(matched[0].href); close()
            }
          }}>
          <HubSearch value={p.storeSearch?.value ?? query} label={searchLabel}
            onChange={p.storeSearch?.change ?? (value=>{setQuery(value);setPopup('search')})}/>
          {popup==='search' && !p.storeSearch && query.trim() && <div className={s.menu}>
            {matched.filter(i=>i.href).map(i=>menuLink({label:i.label,href:i.href!}))}
            {!matched.length && <p role="status">{t('لم نجد خدمة بهذا الاسم','No matching service')}</p>}
          </div>}
        </div>
        <div className={s.tools}>
          <button aria-label={searchLabel} className={s.find} data-hub-popup="search" onClick={e=>open('search',e.currentTarget)}><Search size={19}/></button>
          <div data-hub-popup="alerts">
            <button className={s.bell} aria-label={alerts} title={alerts} aria-expanded={popup==='alerts'} onClick={e=>open('alerts',e.currentTarget)}>
              <Bell size={19}/>{p.unread>0 && <i/>}
            </button>
            {popup==='alerts' && <div className={s.menu}>
              <strong>{alerts} <HubCounter count={p.unread}/></strong>
              {p.notices.length===0 && <p>{t('لا توجد إشعارات جديدة','No new notifications')}</p>}
              {p.notices.map(n=><button key={n.id} onClick={()=>{close();n.onClick?.()}}>{n.title}{n.body && <small>{n.body}</small>}</button>)}
            </div>}
          </div>
          <button className={s.desktop} aria-label={theme} title={theme} onClick={p.toggleTheme}>{p.dark?<Sun size={19}/>:<Moon size={19}/>}</button>
          <button className={s.desktop} aria-label={language} title={language} onClick={p.toggleLanguage}><Globe size={18}/></button>
          <div data-hub-popup="profile" className={s.profile}>
            <button aria-label={t('قائمة الحساب','Account menu')} aria-expanded={popup==='profile'} onClick={e=>open('profile',e.currentTarget)}>
              <b className={s.avatar}>{initial}</b><ChevronDown size={14}/>
            </button>
            {popup==='profile' && <div className={s.menu}>
              <strong>{p.user}</strong>
              {p.actions.map(menuLink)}
              <button className={s.mobile} onClick={p.toggleTheme}>{theme}</button>
              <button className={s.mobile} onClick={p.toggleLanguage}>{language}</button>
              <button onClick={p.logout}>{signOut}</button>
            </div>}
          </div>
        </div>
      </header>
      <div data-daidar-main="true" className={s.scroll}>
        <div className={s.content}>
          {p.storeActions && <div className={s.actions}>{p.storeActions}</div>}
          {p.children}
        </div>
      </div>
    </div>
  </div>
}
