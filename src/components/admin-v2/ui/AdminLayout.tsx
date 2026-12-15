'use client'

import React, { useEffect, useMemo, useRef, useState } from 'react'
import {
  Activity,
  BarChart3,
  Bell,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Cpu,
  CreditCard,
  ExternalLink,
  Globe,
  HardDrive,
  Inbox,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  PackageCheck,
  PanelLeftClose,
  PanelLeftOpen,
  Repeat,
  Search,
  Settings,
  ShieldCheck,
  Store,
  Sun,
  Tag,
  Users,
  X,
} from 'lucide-react'
import type { AdminLocale, AdminTab, AdminUserAccount, PendingNotifications } from '../types'
import { TAB_TITLES } from '../i18n'

interface NavGroup {
  id: string
  titleAr: string
  titleEn: string
  items: Array<{
    id: AdminTab
    labelAr: string
    labelEn: string
    icon: React.ReactNode
    badgeKey?: Exclude<keyof PendingNotifications, 'signatures'>
  }>
}

const NAV_GROUPS: NavGroup[] = [
  {
    id: 'core',
    titleAr: 'القيادة',
    titleEn: 'Leadership',
    items: [
      { id: 'overview', labelAr: 'لوحة القيادة', labelEn: 'Overview', icon: <LayoutDashboard className="h-[18px] w-[18px]" /> },
    ],
  },
  {
    id: 'customers',
    titleAr: 'العملاء',
    titleEn: 'Customers',
    items: [
      { id: 'customers', labelAr: 'العملاء والحسابات', labelEn: 'Customers', icon: <Users className="h-[18px] w-[18px]" /> },
    ],
  },
  {
    id: 'products',
    titleAr: 'المنتجات والمنصات',
    titleEn: 'Products & Platforms',
    items: [
      { id: 'stores', labelAr: 'المتاجر الإلكترونية', labelEn: 'Stores', icon: <Store className="h-[18px] w-[18px]" />, badgeKey: 'expiringStores' },
      { id: 'domains', labelAr: 'الدومينات', labelEn: 'Domains', icon: <Globe className="h-[18px] w-[18px]" />, badgeKey: 'domainRequests' },
      { id: 'systems', labelAr: 'الأنظمة والإضافات', labelEn: 'Systems & Add-ons', icon: <Cpu className="h-[18px] w-[18px]" /> },
      { id: 'releases', labelAr: 'الإصدارات', labelEn: 'Releases', icon: <HardDrive className="h-[18px] w-[18px]" /> },
      { id: 'licenses', labelAr: 'التراخيص والأجهزة', labelEn: 'Licenses & Devices', icon: <KeyRound className="h-[18px] w-[18px]" />, badgeKey: 'deviceTransfers' },
      { id: 'services', labelAr: 'الخدمات الأخرى', labelEn: 'Other Services', icon: <Clock className="h-[18px] w-[18px]" /> },
    ],
  },
  {
    id: 'finance',
    titleAr: 'المالية والعمليات',
    titleEn: 'Finance & Operations',
    items: [
      { id: 'subscriptions', labelAr: 'الاشتراكات', labelEn: 'Subscriptions', icon: <Repeat className="h-[18px] w-[18px]" /> },
      { id: 'payments', labelAr: 'مراجعة المدفوعات', labelEn: 'Payments', icon: <CreditCard className="h-[18px] w-[18px]" />, badgeKey: 'storePayments' },
      { id: 'requests', labelAr: 'مركز الطلبات', labelEn: 'Requests', icon: <Inbox className="h-[18px] w-[18px]" />, badgeKey: 'hubOrders' },
      { id: 'pricing', labelAr: 'التسعير المركزي', labelEn: 'Pricing', icon: <Tag className="h-[18px] w-[18px]" /> },
    ],
  },
  {
    id: 'analytics',
    titleAr: 'التحليلات',
    titleEn: 'Analytics',
    items: [
      { id: 'analytics', labelAr: 'إحصائيات متجري', labelEn: 'Matjari Analytics', icon: <BarChart3 className="h-[18px] w-[18px]" /> },
    ],
  },
  {
    id: 'system',
    titleAr: 'الإدارة والنظام',
    titleEn: 'Administration',
    items: [
      { id: 'settings', labelAr: 'إعدادات النظام', labelEn: 'Settings', icon: <Settings className="h-[18px] w-[18px]" /> },
      { id: 'audit-logs', labelAr: 'سجل النشاط', labelEn: 'Audit Logs', icon: <Activity className="h-[18px] w-[18px]" /> },
    ],
  },
]

export interface QuickSearchResult {
  id: string
  type: 'section' | 'customer' | 'store' | 'order'
  title: string
  subtitle?: string
  tab: AdminTab
}

export function AdminLayout({
  locale,
  activeTab,
  onNavigate,
  account,
  notifications,
  quickSearchItems,
  onLogout,
  children,
}: {
  locale: AdminLocale
  activeTab: AdminTab
  onNavigate: (tab: AdminTab, filterHint?: string) => void
  account: AdminUserAccount
  notifications: PendingNotifications
  quickSearchItems: QuickSearchResult[]
  onLogout: () => void
  children: React.ReactNode
}) {
  const ar = locale === 'ar'
  const [collapsed, setCollapsed] = useState(false)
  const [closedGroups, setClosedGroups] = useState<string[]>([])
  const groupPreferencesKey = `daidar-admin-nav-groups:${account.user.id}`
  const [mobileOpen, setMobileOpen] = useState(false)
  const [isDark, setIsDark] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [notifOpen, setNotifOpen] = useState(false)
  const [accountOpen, setAccountOpen] = useState(false)
  const searchRef = useRef<HTMLDivElement>(null)
  const notifRef = useRef<HTMLDivElement>(null)
  const accountRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const saved = typeof window !== 'undefined' ? window.localStorage.getItem('daidar-admin-sidebar') : null
    if (saved === 'collapsed') setCollapsed(true)
    const dark = typeof document !== 'undefined' && document.documentElement.classList.contains('dark')
    setIsDark(dark)
  }, [])

  useEffect(() => {
    try {
      const stored: unknown = JSON.parse(window.localStorage.getItem(groupPreferencesKey) ?? '[]')
      setClosedGroups(Array.isArray(stored) ? NAV_GROUPS.filter(({ id }) => stored.includes(id)).map(({ id }) => id) : [])
    } catch {
      setClosedGroups([])
    }
  }, [groupPreferencesKey])

  const toggleGroup = (id: string) => {
    const next = closedGroups.includes(id) ? closedGroups.filter((group) => group !== id) : [...closedGroups, id]
    setClosedGroups(next)
    try {
      window.localStorage.setItem(groupPreferencesKey, JSON.stringify(next))
    } catch {}
  }

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) setSearchOpen(false)
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) setNotifOpen(false)
      if (accountRef.current && !accountRef.current.contains(e.target as Node)) setAccountOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setSearchOpen(true)
      }
      if (e.key === 'Escape') {
        setSearchOpen(false)
        setNotifOpen(false)
        setAccountOpen(false)
        setMobileOpen(false)
      }
    }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [])

  const toggleCollapsed = () => {
    setCollapsed((prev) => {
      const next = !prev
      try {
        window.localStorage.setItem('daidar-admin-sidebar', next ? 'collapsed' : 'expanded')
      } catch {}
      return next
    })
  }

  const toggleTheme = () => {
    const next = !isDark
    setIsDark(next)
    document.documentElement.classList.toggle('dark', next)
    try {
      window.localStorage.setItem('theme', next ? 'dark' : 'light')
    } catch {}
  }

  const switchLocaleHref = useMemo(() => {
    const targetLocale = ar ? 'en' : 'ar'
    return activeTab === 'overview' ? `/${targetLocale}/hub/admin` : `/${targetLocale}/hub/admin/${activeTab}`
  }, [ar, activeTab])

  const filteredQuickResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    const sectionItems: QuickSearchResult[] = NAV_GROUPS.flatMap((g) =>
      g.items.map((item) => ({
        id: `sec-${item.id}`,
        type: 'section' as const,
        title: ar ? item.labelAr : item.labelEn,
        subtitle: ar ? TAB_TITLES[item.id].descAr : TAB_TITLES[item.id].descEn,
        tab: item.id,
      }))
    )
    const pool = [...sectionItems, ...quickSearchItems]
    if (!q) return sectionItems.slice(0, 6)
    return pool
      .filter((item) => item.title.toLowerCase().includes(q) || (item.subtitle || '').toLowerCase().includes(q))
      .slice(0, 10)
  }, [searchQuery, quickSearchItems, ar])

  const getBadgeCount = (key?: Exclude<keyof PendingNotifications, 'signatures'>) => {
    if (!key) return 0
    if (key === 'storePayments') return notifications.storePayments + notifications.employeeRenewals
    return notifications[key] || 0
  }

  const readKey = `daidar-hub-read-notifications:${account.user.id}`
  const [readState, setReadState] = useState<{ key: string; counts: Record<string, string> }>()
  const readCounts = readState?.key === readKey ? readState.counts : {}
  useEffect(() => {
    let counts: Record<string, string> = {}
    try {
      const stored: unknown = JSON.parse(localStorage.getItem(readKey) ?? '{}')
      if (stored && typeof stored === 'object' && !Array.isArray(stored)) counts = stored as Record<string, string>
    } catch {}
    setReadState({ key: readKey, counts })
  }, [readKey])
  const markNotificationRead = (id: string, signature: string) => {
    const counts = { ...readCounts, [id]: signature }
    setReadState({ key: readKey, counts })
    try { localStorage.setItem(readKey, JSON.stringify(counts)) } catch {}
  }
  const notificationRows = [
    {
      tab: 'stores' as AdminTab,
      label: ar ? 'متاجر تنتهي خلال ١٤ يومًا' : 'Stores expiring within 14 days',
      id: 'expiringStores', count: notifications.expiringStores,
    },
    {
      tab: 'payments' as AdminTab,
      label: ar ? 'إيصالات اشتراكات المتاجر' : 'Store payment receipts',
      id: 'storePayments', count: notifications.storePayments,
    },
    {
      tab: 'payments' as AdminTab,
      label: ar ? 'طلبات تجديد الموظفين' : 'Employee renewal requests',
      id: 'employeeRenewals', count: notifications.employeeRenewals,
    },
    {
      tab: 'domains' as AdminTab,
      label: ar ? 'طلبات الدومينات النشطة' : 'Active domain requests',
      id: 'domainRequests', count: notifications.domainRequests,
    },
    {
      tab: 'requests' as AdminTab,
      label: ar ? 'طلبات الأنظمة والخدمات المعلقة' : 'Pending system/service orders',
      id: 'hubOrders', count: notifications.hubOrders,
    },
    {
      tab: 'licenses' as AdminTab,
      label: ar ? 'طلبات نقل الأجهزة' : 'Device transfer requests',
      id: 'deviceTransfers', count: notifications.deviceTransfers,
    },
  ]
  const unreadRows = notificationRows.filter(({ id, count }) => count > 0 && (notifications.signatures?.[id] ?? String(count)) !== readCounts[id])
  const unreadTotal = unreadRows.reduce((sum, row) => sum + row.count, 0)
  const activeMeta = TAB_TITLES[activeTab]

  const renderSidebarBody = (isMobileDrawer = false) => (
    <div className="flex h-full flex-col bg-[#071B33] text-slate-200">
      {/* Brand header */}
      <div className="flex h-16 shrink-0 items-center justify-between gap-2 border-b border-white/10 px-4">
        <button
          type="button"
          onClick={() => {
            onNavigate('overview')
            setMobileOpen(false)
          }}
          className="flex min-w-0 items-center gap-2.5 text-start"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#008CCF] to-[#38BDF8] shadow-md shadow-[#008CCF]/25">
            <img src="/icon.png" alt="Daidar" className="h-6 w-6 rounded-md object-contain" />
          </span>
          {(!collapsed || isMobileDrawer) && (
            <span className="min-w-0">
              <span className="block truncate text-sm font-black tracking-tight text-white">
                {ar ? 'دعيدر هب' : 'Daidar Hub'}
              </span>
              <span className="block truncate text-[11px] font-semibold text-[#38BDF8]">
                {ar ? 'مركز التحكم الإداري V2' : 'Admin Control Center V2'}
              </span>
            </span>
          )}
        </button>
        {isMobileDrawer ? (
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-300 hover:bg-white/10"
          >
            <X className="h-4 w-4" />
          </button>
        ) : (
          <button
            type="button"
            onClick={toggleCollapsed}
            title={collapsed ? (ar ? 'توسيع القائمة' : 'Expand sidebar') : ar ? 'طي القائمة' : 'Collapse sidebar'}
            className="hidden h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition hover:bg-white/10 hover:text-white lg:inline-flex"
          >
            {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
          </button>
        )}
      </div>

      {/* Navigation groups */}
      <nav className="min-h-0 flex-1 space-y-3.5 overflow-y-auto px-3 py-3">
        {NAV_GROUPS.map((group) => {
          const iconsOnly = collapsed && !isMobileDrawer
          const open = iconsOnly || !closedGroups.includes(group.id)
          const current = group.items.some(({ id }) => id === activeTab)
          const pending = group.items.reduce((sum, item) => sum + getBadgeCount(item.badgeKey), 0)
          return (
          <div key={group.id} className="space-y-0.5">
            {!iconsOnly && (
              <button type="button" aria-expanded={open} onClick={() => toggleGroup(group.id)}
                className={`flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-start text-xs font-bold hover:bg-white/10 ${current ? 'text-sky-300' : 'text-slate-300'}`}>
                <span className="flex-1">{ar ? group.titleAr : group.titleEn}</span>
                {!open && pending > 0 && <span className="text-amber-300">{pending}</span>}
                <ChevronDown className={`h-4 w-4 transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden />
              </button>
            )}
            {open && group.items.map((item) => {
              const active = activeTab === item.id
              const badge = getBadgeCount(item.badgeKey)
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-current={active ? 'page' : undefined}
                  onClick={() => {
                    onNavigate(item.id)
                    setMobileOpen(false)
                  }}
                  title={collapsed && !isMobileDrawer ? (ar ? item.labelAr : item.labelEn) : undefined}
                  className={`group relative flex w-full items-center gap-3 rounded-xl px-3 py-2 text-[13px] font-bold transition ${
                    active
                      ? 'bg-[#008CCF] text-white shadow-md shadow-[#008CCF]/25'
                      : 'text-slate-300 hover:bg-white/10 hover:text-white'
                  } ${collapsed && !isMobileDrawer ? 'justify-center px-2' : ''}`}
                >
                  <span className="shrink-0">{item.icon}</span>
                  {(!collapsed || isMobileDrawer) && (
                    <>
                      <span className="min-w-0 flex-1 truncate text-start">
                        {ar ? item.labelAr : item.labelEn}
                      </span>
                      {badge > 0 && (
                        <span
                          className={`rounded-full px-2 py-0.5 text-[11px] font-extrabold ${
                            active
                              ? 'bg-white/25 text-white'
                              : 'bg-amber-500/20 text-amber-300 ring-1 ring-amber-400/30'
                          }`}
                        >
                          {badge}
                        </span>
                      )}
                    </>
                  )}
                  {collapsed && !isMobileDrawer && badge > 0 && (
                    <span className="absolute end-1.5 top-1.5 h-2 w-2 rounded-full bg-amber-400" />
                  )}
                </button>
              )
            })}
          </div>
          )
        })}
      </nav>

      {/* Footer status pill */}
      <div className="shrink-0 border-t border-white/10 p-3">
        <a
          href={`/${locale}/hub`}
          className={`flex items-center gap-2.5 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs font-bold text-slate-300 transition hover:bg-white/10 hover:text-white ${
            collapsed && !isMobileDrawer ? 'justify-center px-2' : ''
          }`}
        >
          <ExternalLink className="h-4 w-4 shrink-0 text-[#38BDF8]" />
          {(!collapsed || isMobileDrawer) && (
            <span className="truncate">{ar ? 'العودة لبوابة دعيدر هب' : 'Back to Daidar Hub'}</span>
          )}
        </a>
      </div>
    </div>
  )

  return (
    <div
      dir={ar ? 'rtl' : 'ltr'}
      className="flex min-h-screen w-full max-w-full overflow-x-clip bg-[#F4F7FB] text-slate-900 dark:bg-[#071324] dark:text-slate-100"
    >
      {/* Desktop Fixed Sidebar */}
      <aside
        className={`sticky top-0 hidden h-screen shrink-0 border-e border-slate-200 transition-all duration-200 dark:border-slate-800 lg:block ${
          collapsed ? 'w-[76px]' : 'w-[260px]'
        }`}
      >
        {renderSidebarBody(false)}
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-[100] flex bg-slate-950/60 backdrop-blur-sm lg:hidden"
          onClick={() => setMobileOpen(false)}
        >
          <div className="h-full w-[280px] max-w-[85vw] shadow-2xl" onClick={(e) => e.stopPropagation()}>
            {renderSidebarBody(true)}
          </div>
        </div>
      )}

      {/* Main Column */}
      <div className="flex min-h-screen min-w-0 max-w-full flex-1 flex-col">
        {/* Sticky Topbar */}
        <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-3 border-b border-slate-200 bg-white/95 px-4 backdrop-blur dark:border-slate-800 dark:bg-[#0D1D33]/95 sm:px-6">
          {/* Start: Mobile menu + Breadcrumbs */}
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label={ar ? 'فتح القائمة الجانبية' : 'Open sidebar'}
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <nav aria-label="Breadcrumb" className="hidden items-center gap-1.5 text-sm sm:flex">
              <button
                type="button"
                onClick={() => onNavigate('overview')}
                className="font-bold text-slate-500 transition hover:text-[#008CCF] dark:text-slate-400"
              >
                {ar ? 'مركز التحكم' : 'Control Center'}
              </button>
              {activeTab !== 'overview' && (
                <>
                  {ar ? (
                    <ChevronLeft className="h-4 w-4 text-slate-400" />
                  ) : (
                    <ChevronRight className="h-4 w-4 text-slate-400" />
                  )}
                  <span className="truncate font-extrabold text-slate-900 dark:text-white">
                    {ar ? activeMeta.ar : activeMeta.en}
                  </span>
                </>
              )}
            </nav>
            <span className="truncate text-sm font-black text-slate-900 dark:text-white sm:hidden">
              {ar ? activeMeta.ar : activeMeta.en}
            </span>
          </div>

          {/* Center/End: Global Quick Search + Controls */}
          <div className="flex items-center gap-2">
            {/* Quick Search */}
            <div ref={searchRef} className="relative hidden md:block">
              <button
                type="button"
                onClick={() => setSearchOpen((v) => !v)}
                className="flex w-56 items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-500 transition hover:border-[#008CCF]/40 hover:bg-white dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400 lg:w-72"
              >
                <Search className="h-4 w-4 shrink-0 text-slate-400" />
                <span className="flex-1 truncate text-start">
                  {ar ? 'بحث سريع عن قسم، عميل، متجر...' : 'Quick search section, customer, store...'}
                </span>
                <kbd className="rounded bg-white px-1.5 py-0.5 font-mono text-[10px] text-slate-400 ring-1 ring-slate-200 dark:bg-slate-800 dark:ring-slate-700">
                  Ctrl+K
                </kbd>
              </button>
              {searchOpen && (
                <div className="absolute end-0 top-full z-50 mt-2 w-96 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-[#0D1D33]">
                  <div className="flex items-center gap-2 border-b border-slate-200 px-3.5 py-2.5 dark:border-slate-800">
                    <Search className="h-4 w-4 text-[#008CCF]" />
                    <input
                      autoFocus
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder={ar ? 'اكتب للبحث الفوري...' : 'Type to jump...'}
                      className="w-full bg-transparent text-sm text-slate-900 focus:outline-none dark:text-white"
                    />
                  </div>
                  <div className="max-h-72 overflow-y-auto p-1.5">
                    {filteredQuickResults.length === 0 ? (
                      <p className="py-6 text-center text-xs text-slate-500">
                        {ar ? 'لا توجد نتائج مطابقة' : 'No matching results'}
                      </p>
                    ) : (
                      filteredQuickResults.map((res) => (
                        <button
                          key={res.id}
                          type="button"
                          onClick={() => {
                            onNavigate(res.tab)
                            setSearchOpen(false)
                            setSearchQuery('')
                          }}
                          className="flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-start transition hover:bg-sky-50 dark:hover:bg-slate-800"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-sm font-bold text-slate-900 dark:text-white">{res.title}</p>
                            {res.subtitle && (
                              <p className="truncate text-xs text-slate-500 dark:text-slate-400">{res.subtitle}</p>
                            )}
                          </div>
                          <span className="shrink-0 rounded-lg bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                            {res.type === 'section'
                              ? ar
                                ? 'قسم'
                                : 'Section'
                              : res.type === 'store'
                                ? ar
                                  ? 'متجر'
                                  : 'Store'
                                : res.type === 'customer'
                                  ? ar
                                    ? 'عميل'
                                    : 'Customer'
                                  : ar
                                    ? 'طلب'
                                    : 'Order'}
                          </span>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Notifications */}
            <div ref={notifRef} className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((v) => !v)}
                aria-label={ar ? 'الإشعارات والمهام المعلقة' : 'Pending notifications'}
                className="relative inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <Bell className="h-[18px] w-[18px]" />
                {unreadTotal > 0 && (
                  <span className="absolute -end-1 -top-1 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-black text-white">
                    {unreadTotal > 99 ? '99+' : unreadTotal}
                  </span>
                )}
              </button>
              {notifOpen && (
                <div className="absolute end-0 top-full z-50 mt-2 w-80 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-[#0D1D33]">
                  <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3 dark:border-slate-800">
                    <span className="text-sm font-black text-slate-900 dark:text-white">
                      {ar ? 'الإشعارات غير المقروءة' : 'Unread notifications'}
                    </span>
                    <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-extrabold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                      {unreadTotal}
                    </span>
                  </div>
                  <div className="divide-y divide-slate-100 p-1.5 dark:divide-slate-800">
                    {unreadTotal === 0 && (
                      <p className="px-3 py-2.5 text-sm text-slate-600 dark:text-slate-300">
                        {ar ? 'لا توجد إشعارات غير مقروءة.' : 'No unread notifications.'}
                      </p>
                    )}
                    {unreadRows.map((row) => (
                      <button
                        key={row.label}
                        type="button"
                        onClick={() => {
                          markNotificationRead(row.id, notifications.signatures?.[row.id] ?? String(row.count))
                          onNavigate(row.tab)
                          setNotifOpen(false)
                        }}
                        className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-start text-sm hover:bg-slate-50 dark:hover:bg-slate-800"
                      >
                        <span className="font-semibold text-slate-700 dark:text-slate-200">{row.label}</span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-xs font-extrabold ${
                            row.count > 0
                              ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300'
                              : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                          }`}
                        >
                          {row.count}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Language Switcher */}
            <a
              href={switchLocaleHref}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-extrabold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              {ar ? 'EN' : 'AR'}
            </a>

            {/* Dark Mode Toggle */}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={ar ? 'تبديل المظهر الداكن' : 'Toggle dark mode'}
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              {isDark ? <Sun className="h-[18px] w-[18px] text-amber-400" /> : <Moon className="h-[18px] w-[18px]" />}
            </button>

            {/* Account Dropdown */}
            <div ref={accountRef} className="relative">
              <button
                type="button"
                onClick={() => setAccountOpen((v) => !v)}
                className="flex h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-2.5 text-start transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:hover:bg-slate-800"
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#0E2B49] text-xs font-black text-white dark:bg-[#008CCF]">
                  {(account.user.name || 'A').slice(0, 1).toUpperCase()}
                </span>
                <span className="hidden max-w-[120px] truncate text-xs font-extrabold text-slate-800 dark:text-slate-200 xl:block">
                  {account.user.name}
                </span>
                <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
              </button>
              {accountOpen && (
                <div className="absolute end-0 top-full z-50 mt-2 w-64 overflow-hidden rounded-2xl border border-slate-200 bg-white p-2 shadow-2xl dark:border-slate-700 dark:bg-[#0D1D33]">
                  <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-900">
                    <div className="flex items-center gap-2">
                      <ShieldCheck className="h-4 w-4 text-[#008CCF]" />
                      <span className="text-xs font-extrabold text-[#008CCF]">
                        {ar ? 'إدارة المنصة' : 'Platform Admin'}
                      </span>
                    </div>
                    <p className="mt-1 truncate text-sm font-black text-slate-900 dark:text-white">
                      {account.user.name}
                    </p>
                    <p className="truncate text-xs text-slate-500 dark:text-slate-400" dir="ltr">
                      {account.user.email}
                    </p>
                  </div>
                  <div className="mt-1.5 space-y-1">
                    <a
                      href={`/${locale}/hub/dashboard`}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-bold text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      <PackageCheck className="h-4 w-4 text-slate-400" />
                      <span>{ar ? 'لوحة العميل' : 'Customer Dashboard'}</span>
                    </a>
                    <button
                      type="button"
                      onClick={onLogout}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-start text-sm font-bold text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/50"
                    >
                      <LogOut className="h-4 w-4" />
                      <span>{ar ? 'تسجيل الخروج' : 'Sign out'}</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Full-Width Independent Scrollable Main Content */}
        <main className="min-w-0 flex-1 px-4 py-5 sm:px-6 lg:px-8">{children}</main>
      </div>
    </div>
  )
}
