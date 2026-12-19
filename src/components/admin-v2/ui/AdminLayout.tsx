'use client'

import React, { useEffect, useMemo, useRef, useState } from 'react'
import {
  Activity,
  BarChart3,
  Bell,
  Blocks,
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
  PackageCheck,
  Repeat,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  Store,
  Tag,
  Users,
  X,
} from 'lucide-react'
import '@/components/admin/admin.css'
import AdminClock from '@/components/admin/AdminClock'
import type { AdminLocale, AdminTab, AdminUserAccount, PendingNotifications } from '../types'
import { TAB_TITLES } from '../i18n'

interface NavItem {
  id: AdminTab
  labelAr: string
  labelEn: string
  icon: React.ReactNode
  badgeKey?: Exclude<keyof PendingNotifications, 'signatures'>
  accent?: boolean
}

const NAV_ITEMS: NavItem[] = [
  { id: 'overview', labelAr: 'لوحة القيادة', labelEn: 'Overview', icon: <LayoutDashboard size={18} /> },
  { id: 'customers', labelAr: 'العملاء والحسابات', labelEn: 'Customers', icon: <Users size={18} /> },
  { id: 'stores', labelAr: 'المتاجر الإلكترونية', labelEn: 'Stores', icon: <Store size={18} />, badgeKey: 'expiringStores' },
  { id: 'analytics', labelAr: 'إحصائيات متجري', labelEn: 'Matjari Analytics', icon: <BarChart3 size={18} />, accent: true },
  { id: 'domains', labelAr: 'الدومينات', labelEn: 'Domains', icon: <Globe size={18} />, badgeKey: 'domainRequests' },
  { id: 'subscriptions', labelAr: 'الاشتراكات', labelEn: 'Subscriptions', icon: <Repeat size={18} /> },
  { id: 'payments', labelAr: 'مراجعة المدفوعات', labelEn: 'Payments', icon: <CreditCard size={18} />, badgeKey: 'storePayments' },
  { id: 'requests', labelAr: 'مركز الطلبات', labelEn: 'Requests', icon: <Inbox size={18} />, badgeKey: 'hubOrders' },
  { id: 'pricing', labelAr: 'التسعير المركزي', labelEn: 'Pricing', icon: <Tag size={18} /> },
  { id: 'partners', labelAr: 'شركاء دعيدر والمستويات', labelEn: 'Daidar Partners', icon: <Sparkles size={18} />, accent: true },
  { id: 'systems', labelAr: 'الأنظمة والإضافات', labelEn: 'Systems & Add-ons', icon: <Cpu size={18} /> },
  { id: 'releases', labelAr: 'الإصدارات', labelEn: 'Releases', icon: <HardDrive size={18} /> },
  { id: 'licenses', labelAr: 'التراخيص والأجهزة', labelEn: 'Licenses & Devices', icon: <KeyRound size={18} />, badgeKey: 'deviceTransfers' },
  { id: 'services', labelAr: 'الخدمات الأخرى', labelEn: 'Other Services', icon: <Clock size={18} /> },
  { id: 'settings', labelAr: 'إعدادات النظام', labelEn: 'Settings', icon: <Settings size={18} /> },
  { id: 'audit-logs', labelAr: 'سجل النشاط', labelEn: 'Audit Logs', icon: <Activity size={18} /> },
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
  const [mobileOpen, setMobileOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [notifOpen, setNotifOpen] = useState(false)
  const searchRef = useRef<HTMLDivElement>(null)
  const notifRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) setSearchOpen(false)
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) setNotifOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setSearchOpen(true)
      }
      if (e.key === 'Escape') {
        setSearchOpen(false)
        setNotifOpen(false)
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

  const switchLocaleHref = useMemo(() => {
    const targetLocale = ar ? 'en' : 'ar'
    return activeTab === 'overview' ? `/${targetLocale}/hub/admin` : `/${targetLocale}/hub/admin/${activeTab}`
  }, [ar, activeTab])

  const filteredQuickResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    const sectionItems: QuickSearchResult[] = NAV_ITEMS.map((item) => ({
      id: `sec-${item.id}`,
      type: 'section' as const,
      title: ar ? item.labelAr : item.labelEn,
      subtitle: ar ? TAB_TITLES[item.id].descAr : TAB_TITLES[item.id].descEn,
      tab: item.id,
    }))
    const pool = [...sectionItems, ...quickSearchItems]
    if (!q) return sectionItems.slice(0, 8)
    return pool
      .filter((item) => item.title.toLowerCase().includes(q) || (item.subtitle || '').toLowerCase().includes(q))
      .slice(0, 12)
  }, [searchQuery, quickSearchItems, ar])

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

  const notificationRows = useMemo(
    () => [
      { tab: 'stores' as AdminTab, label: ar ? 'متاجر تنتهي خلال ١٤ يومًا' : 'Stores expiring within 14 days', id: 'expiringStores', count: notifications.expiringStores },
      { tab: 'payments' as AdminTab, label: ar ? 'إيصالات اشتراكات المتاجر' : 'Store payment receipts', id: 'storePayments', count: notifications.storePayments },
      { tab: 'payments' as AdminTab, label: ar ? 'طلبات تجديد الموظفين' : 'Employee renewal requests', id: 'employeeRenewals', count: notifications.employeeRenewals },
      { tab: 'domains' as AdminTab, label: ar ? 'طلبات الدومينات النشطة' : 'Active domain requests', id: 'domainRequests', count: notifications.domainRequests },
      { tab: 'requests' as AdminTab, label: ar ? 'طلبات الأنظمة والخدمات المعلقة' : 'Pending system/service orders', id: 'hubOrders', count: notifications.hubOrders },
      { tab: 'licenses' as AdminTab, label: ar ? 'طلبات نقل الأجهزة' : 'Device transfer requests', id: 'deviceTransfers', count: notifications.deviceTransfers },
    ],
    [ar, notifications]
  )

  const getSignature = (id: string, count: number) => notifications.signatures?.[id] ?? String(count)
  const isRowUnread = (id: string, count: number) => count > 0 && readCounts[id] !== getSignature(id, count)

  const markKeysRead = (entries: Array<{ id: string; count: number }>) => {
    const valid = entries.filter((e) => e.count > 0)
    if (valid.length === 0) return
    const nextCounts = { ...readCounts }
    let changed = false
    for (const entry of valid) {
      const sig = getSignature(entry.id, entry.count)
      if (nextCounts[entry.id] !== sig) {
        nextCounts[entry.id] = sig
        changed = true
      }
    }
    if (!changed) return
    setReadState({ key: readKey, counts: nextCounts })
    try {
      localStorage.setItem(readKey, JSON.stringify(nextCounts))
    } catch {}
  }

  // Automatically clear a section's badge once the admin opens/views that section
  useEffect(() => {
    if (readState?.key !== readKey) return
    const matching = notificationRows.filter((row) => row.tab === activeTab && row.count > 0)
    if (matching.length > 0) {
      markKeysRead(matching)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab, readState?.key, notifications.signatures, notifications.total])

  const getBadgeCount = (key?: Exclude<keyof PendingNotifications, 'signatures'>) => {
    if (!key) return 0
    if (key === 'storePayments') {
      const p = isRowUnread('storePayments', notifications.storePayments) ? notifications.storePayments : 0
      const r = isRowUnread('employeeRenewals', notifications.employeeRenewals) ? notifications.employeeRenewals : 0
      return p + r
    }
    const val = notifications[key] || 0
    return isRowUnread(key, val) ? val : 0
  }

  const activeRows = notificationRows.filter(({ count }) => count > 0)
  const unreadRows = notificationRows.filter(({ id, count }) => isRowUnread(id, count))
  const unreadTotal = unreadRows.reduce((sum, row) => sum + row.count, 0)
  const activeMeta = TAB_TITLES[activeTab]

  return (
    <main dir={ar ? 'rtl' : 'ltr'} className="admin-workspace min-h-screen text-slate-900">
      {/* Unified Sticky Topbar — Identical to Main Admin (/admin) */}
      <header className="admin-topbar">
        <div className="admin-topbar-inner">
          {/* Brand */}
          <button
            type="button"
            onClick={() => onNavigate('overview')}
            className="admin-brand text-start"
          >
            <img src="/logo.png" alt="دعيدر" />
            <span>
              {ar ? 'دعيدر هب' : 'Daidar Hub'}
              <span className="admin-brand-caption">
                {ar ? 'إدارة المنظومة والمتاجر' : 'Hub Control Center'}
              </span>
            </span>
          </button>

          {/* Desktop Single-Row Icon Nav with Tooltips */}
          <nav aria-label={ar ? 'أقسام إدارة دعيدر هب' : 'Hub Admin Sections'} className="admin-nav hidden lg:flex">
            {NAV_ITEMS.map((item) => {
              const badge = getBadgeCount(item.badgeKey)
              const label = ar ? item.labelAr : item.labelEn
              return (
                <button
                  key={item.id}
                  type="button"
                  data-tooltip={label}
                  aria-label={label}
                  aria-current={activeTab === item.id ? 'page' : undefined}
                  onClick={() => onNavigate(item.id)}
                  className={[
                    activeTab === item.id ? 'active' : '',
                    item.accent ? 'crm-nav-button' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                >
                  {item.icon}
                  <span className="admin-nav-label">{label}</span>
                  {badge > 0 && (
                    <span className="admin-unread-badge">
                      {badge > 99 ? '99+' : badge}
                    </span>
                  )}
                </button>
              )
            })}
          </nav>

          {/* Uniform Header Actions (Exact 38px height match) */}
          <div className="admin-header-actions">
            {/* Switch to Main Admin */}
            <a href="/admin" className="admin-hub-link">
              <Blocks size={16} />
              <span>{ar ? 'الإدارة الرئيسية' : 'Main Admin'}</span>
            </a>

            {/* Quick Search (Ctrl+K) */}
            <div ref={searchRef} className="relative">
              <button
                type="button"
                className="admin-notification-bell"
                onClick={() => setSearchOpen((v) => !v)}
                title={ar ? 'بحث سريع (Ctrl+K)' : 'Quick Search (Ctrl+K)'}
                aria-label={ar ? 'بحث سريع' : 'Quick search'}
              >
                <Search size={17} />
              </button>
              {searchOpen && (
                <div className="absolute end-0 top-full z-50 mt-2 w-80 sm:w-96 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
                  <div className="flex items-center gap-2 border-b border-slate-200 px-3.5 py-2.5">
                    <Search className="h-4 w-4 text-sky-600" />
                    <input
                      autoFocus
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder={ar ? 'ابحث عن قسم، عميل، متجر…' : 'Search section, customer, store…'}
                      className="!mt-0 !min-h-0 w-full border-0 bg-transparent text-sm text-slate-900 focus:outline-none"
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
                          className="flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-start transition hover:bg-sky-50"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-sm font-bold text-slate-900">{res.title}</p>
                            {res.subtitle && (
                              <p className="truncate text-xs text-slate-500">{res.subtitle}</p>
                            )}
                          </div>
                          <span className="shrink-0 rounded-lg bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600">
                            {res.type === 'section'
                              ? ar ? 'قسم' : 'Section'
                              : res.type === 'store'
                                ? ar ? 'متجر' : 'Store'
                                : res.type === 'customer'
                                  ? ar ? 'عميل' : 'Customer'
                                  : ar ? 'طلب' : 'Order'}
                          </span>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Notifications Bell */}
            <div ref={notifRef} className="admin-notifications">
              <button
                type="button"
                className="admin-notification-bell"
                onClick={() => {
                  const willOpen = !notifOpen
                  setNotifOpen(willOpen)
                  if (willOpen && activeRows.length > 0) {
                    markKeysRead(activeRows)
                  }
                }}
                title={ar ? 'الإشعارات والمهام المعلقة' : 'Pending notifications'}
                aria-label={ar ? 'الإشعارات والمهام المعلقة' : 'Pending notifications'}
              >
                <Bell size={17} />
                {unreadTotal > 0 && (
                  <span className="admin-notification-badge">
                    {unreadTotal > 99 ? '99+' : unreadTotal}
                  </span>
                )}
              </button>
              {notifOpen && (
                <div className="absolute end-0 top-full z-50 mt-2 w-80 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
                  <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
                    <span className="text-sm font-black text-slate-900">
                      {ar ? 'الإشعارات والمهام المعلقة' : 'Pending notifications'}
                    </span>
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-extrabold text-slate-700">
                      {activeRows.reduce((s, r) => s + r.count, 0)}
                    </span>
                  </div>
                  <div className="divide-y divide-slate-100 p-1.5">
                    {activeRows.length === 0 && (
                      <p className="px-3 py-3 text-center text-xs text-slate-500">
                        {ar ? 'لا توجد إشعارات معلقة حاليًا.' : 'No pending notifications.'}
                      </p>
                    )}
                    {activeRows.map((row) => (
                      <button
                        key={row.id}
                        type="button"
                        onClick={() => {
                          markKeysRead([row])
                          onNavigate(row.tab)
                          setNotifOpen(false)
                        }}
                        className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-start text-sm hover:bg-slate-50"
                      >
                        <span className="font-semibold text-slate-700">{row.label}</span>
                        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-extrabold text-amber-800">
                          {row.count}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Language Switch */}
            <a
              href={switchLocaleHref}
              title={ar ? 'Switch to English' : 'التبديل للعربية'}
              aria-label={ar ? 'Switch to English' : 'التبديل للعربية'}
              className="text-xs font-extrabold"
            >
              {ar ? 'EN' : 'AR'}
            </a>

            {/* Open Customer Hub */}
            <a
              href={`/${locale}/hub/dashboard`}
              title={ar ? 'لوحة العميل' : 'Customer Hub'}
              aria-label={ar ? 'لوحة العميل' : 'Customer Hub'}
            >
              <PackageCheck size={17} />
            </a>

            {/* Open Live Site */}
            <a
              href={`/${locale}`}
              target="_blank"
              rel="noreferrer"
              title={ar ? 'عرض الموقع' : 'View Website'}
              aria-label={ar ? 'عرض الموقع' : 'View Website'}
            >
              <ExternalLink size={17} />
            </a>

            {/* Sign Out */}
            <button
              type="button"
              onClick={onLogout}
              title={ar ? 'تسجيل الخروج' : 'Sign out'}
              aria-label={ar ? 'تسجيل الخروج' : 'Sign out'}
            >
              <LogOut size={17} />
            </button>

            {/* Mobile Menu Trigger */}
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label={ar ? 'فتح قائمة الأقسام' : 'Open sections menu'}
              className="lg:!hidden"
            >
              <Menu size={18} />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs lg:hidden"
          onClick={() => setMobileOpen(false)}
        >
          <div
            className="flex h-full w-72 max-w-[85vw] flex-col bg-white p-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between border-b border-slate-200 pb-3">
              <span className="text-sm font-black text-slate-900">
                {ar ? 'أقسام إدارة دعيدر هب' : 'Daidar Hub Sections'}
              </span>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
              >
                <X size={18} />
              </button>
            </div>
            <div className="flex-1 space-y-1 overflow-y-auto">
              {NAV_ITEMS.map((item) => {
                const badge = getBadgeCount(item.badgeKey)
                const active = activeTab === item.id
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onNavigate(item.id)
                      setMobileOpen(false)
                    }}
                    className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-sm font-bold transition ${
                      active ? 'bg-sky-50 text-sky-700' : 'text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      {item.icon}
                      <span>{ar ? item.labelAr : item.labelEn}</span>
                    </span>
                    {badge > 0 && (
                      <span className="rounded-full bg-rose-600 px-2 py-0.5 text-[10px] font-extrabold text-white">
                        {badge > 99 ? '99+' : badge}
                      </span>
                    )}
                  </button>
                )
              })}
            </div>
          </div>
        </div>
      )}

      {/* Main Content Container — Matching Main Admin (/admin) */}
      <div className="admin-content mx-auto max-w-[1280px]">
        {/* Deep Navy Welcome Banner + Live Clock */}
        <section className="admin-welcome">
          <div>
            <span className="admin-eyebrow">
              <Sparkles size={15} />
              {ar ? 'مركز التحكم الإداري · دعيدر هب' : 'Enterprise Control Center · Daidar Hub'}
            </span>
            <h1>
              {activeTab === 'overview'
                ? ar
                  ? 'أهلًا بيك في إدارة دعيدر هب'
                  : 'Welcome to Daidar Hub Admin'
                : ar
                  ? activeMeta.ar
                  : activeMeta.en}
              <span className="text-sky-300">.</span>
            </h1>
            <p>
              {activeTab === 'overview'
                ? ar
                  ? 'إدارة المتاجر والاشتراكات والمدفوعات والتحليلات التسويقية لمتجري في مساحة واحدة هادئة وواضحة.'
                  : 'Manage stores, subscriptions, payments, and Matjari marketing analytics in one calm workspace.'
                : ar
                  ? activeMeta.descAr
                  : activeMeta.descEn}
            </p>
            <span className="admin-account">
              <ShieldCheck size={14} />
              <bdi>{account.user.email}</bdi>
            </span>
          </div>
          <AdminClock />
        </section>

        {/* Active View Content */}
        <div className="min-w-0">{children}</div>

        {/* Unified Footer */}
        <footer className="admin-footer">
          <span>{ar ? 'دعيدر للحلول البرمجية' : 'Daidar Solutions'}</span>
          <span>
            {ar
              ? 'إدارة دعيدر هب · كل المتاجر والاشتراكات في مكان واحد'
              : 'Daidar Hub Admin · Stores & subscriptions in one place'}
          </span>
        </footer>
      </div>
    </main>
  )
}
