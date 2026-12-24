'use client';

import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bell,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Globe,
  LogOut,
  Menu,
  Moon,
  Search,
  Sun,
  User as UserIcon,
  X,
} from 'lucide-react';

export interface AppShellNavItem {
  id: string;
  label: string;
  href?: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: number | string;
  active?: boolean;
  onClick?: () => void;
  external?: boolean;
}

export interface AppShellNavGroup {
  id: string;
  label: string;
  items: AppShellNavItem[];
}

export interface AppShellWorkspaceOption {
  id: string;
  name: string;
  subtitle?: string;
  badge?: string;
  href?: string;
  active?: boolean;
  onClick?: () => void;
}

export interface AppShellNotification {
  id: string;
  title: string;
  body?: string;
  time?: string;
  unread?: boolean;
  onClick?: () => void;
}

export interface DaidarAppShellProps {
  isArabic: boolean;
  onToggleLanguage: () => void;
  isDark: boolean;
  onToggleTheme: () => void;
  brandTitle: string;
  brandSubtitle?: string;
  brandLogoUrl?: string;
  brandHref?: string;
  pageTitle: string;
  pageSubtitle?: string;
  onBack?: () => void;
  backLabel?: string;
  navGroups: AppShellNavGroup[];
  workspaces?: AppShellWorkspaceOption[];
  currentWorkspaceName?: string;
  currentWorkspaceBadge?: string;
  currentWorkspaceLogo?: string;
  searchQuery?: string;
  onSearchChange?: (q: string) => void;
  searchPlaceholder?: string;
  notifications?: AppShellNotification[];
  unreadCount?: number;
  onNotificationsClick?: () => void;
  user?: { name: string; email?: string; roleLabel?: string } | null;
  onLogout?: () => void;
  accountMenuActions?: Array<{ label: string; href?: string; onClick?: () => void }>;
  headerAction?: React.ReactNode;
  children: React.ReactNode;
}

export const DaidarAppShell: React.FC<DaidarAppShellProps> = ({
  isArabic: ar,
  onToggleLanguage,
  isDark,
  onToggleTheme,
  brandTitle,
  brandSubtitle,
  brandLogoUrl = '/logo.png',
  brandHref = '/',
  pageTitle,
  pageSubtitle,
  onBack,
  backLabel,
  navGroups,
  workspaces = [],
  currentWorkspaceName,
  currentWorkspaceBadge,
  currentWorkspaceLogo,
  searchQuery = '',
  onSearchChange,
  searchPlaceholder,
  notifications = [],
  unreadCount = 0,
  onNotificationsClick,
  user,
  onLogout,
  accountMenuActions = [],
  headerAction,
  children,
}) => {
  const [collapsed, setCollapsed] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try {
      return localStorage.getItem('daidar-sidebar-collapsed') === '1';
    } catch {
      return false;
    }
  });
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [workspaceMenuOpen, setWorkspaceMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [logoFailed, setLogoFailed] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem('daidar-sidebar-collapsed', collapsed ? '1' : '0');
    } catch {
      // ignore
    }
  }, [collapsed]);

  useEffect(() => {
    if (!drawerOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDrawerOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [drawerOpen]);

  const text = (a: string, e: string) => (ar ? a : e);
  const BackIcon = ar ? ArrowRight : ArrowLeft;
  const CollapseIcon = ar ? (collapsed ? ChevronLeft : ChevronRight) : (collapsed ? ChevronRight : ChevronLeft);

  const initials = (user?.name || 'D')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0] || '')
    .join('')
    .toUpperCase();

  return (
    <div
      dir={ar ? 'rtl' : 'ltr'}
      className="min-h-screen flex bg-[#F5F8FA] dark:bg-[#06111F] text-[#081525] dark:text-slate-100 transition-colors duration-200 overflow-x-hidden"
    >
      {/* Mobile / Tablet Drawer Backdrop */}
      {drawerOpen && (
        <div
          onClick={() => setDrawerOpen(false)}
          className="fixed inset-0 z-40 bg-[#081525]/60 backdrop-blur-[2px] lg:hidden"
          aria-hidden="true"
        />
      )}

      {/* ── COLLAPSIBLE NAVY SIDEBAR (DESIGN_SYSTEM.md: #081525 -> #102A40, 248px / 76px) ── */}
      <aside
        aria-label={text('القائمة الجانبية', 'Sidebar navigation')}
        className={`fixed inset-y-0 start-0 z-50 flex flex-col text-white transition-all duration-200 lg:sticky lg:top-0 lg:h-screen shrink-0 ${
          drawerOpen ? 'translate-x-0' : ar ? 'translate-x-full lg:translate-x-0' : '-translate-x-full lg:translate-x-0'
        } ${collapsed ? 'w-[260px] lg:w-[78px]' : 'w-[268px] lg:w-[252px]'}`}
        style={{
          background: 'linear-gradient(165deg, #081525 0%, #0C2034 55%, #102A40 100%)',
        }}
      >
        {/* Subtle Cyan Dot Grid Pattern from 013/design.html */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundImage: 'radial-gradient(rgba(77, 216, 232, 0.11) 1px, transparent 1px)',
            backgroundSize: '22px 22px',
          }}
        />

        <div className="relative z-10 flex flex-col h-full">
          {/* Brand Header */}
          <div className="flex items-center justify-between gap-2 px-4 h-16 border-b border-white/10 shrink-0">
            <a
              href={brandHref}
              className="flex items-center gap-3 min-w-0 group focus:outline-none"
            >
              <div className="h-10 w-10 rounded-xl bg-white p-1.5 shadow-sm flex items-center justify-center shrink-0">
                {!logoFailed ? (
                  <img
                    src={brandLogoUrl}
                    alt={brandTitle}
                    onError={() => setLogoFailed(true)}
                    className="h-full w-full object-contain"
                  />
                ) : (
                  <span className="text-base font-bold text-[#081525]">D</span>
                )}
              </div>
              <div className={`min-w-0 ${collapsed ? 'lg:hidden' : ''}`}>
                <span className="block text-base font-bold tracking-tight text-white truncate">
                  {brandTitle}
                </span>
                {brandSubtitle && (
                  <span className="block text-xs text-slate-300/80 truncate">{brandSubtitle}</span>
                )}
              </div>
            </a>

            {/* Mobile Close */}
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              aria-label={text('إغلاق القائمة', 'Close menu')}
              className="lg:hidden grid h-9 w-9 place-items-center rounded-xl text-slate-300 hover:bg-white/10 hover:text-white cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Desktop Collapse Toggle */}
            <button
              type="button"
              onClick={() => setCollapsed((c) => !c)}
              aria-label={collapsed ? text('توسيع القائمة', 'Expand sidebar') : text('طي القائمة', 'Collapse sidebar')}
              title={collapsed ? text('توسيع القائمة', 'Expand sidebar') : text('طي القائمة', 'Collapse sidebar')}
              className="hidden lg:grid h-8 w-8 place-items-center rounded-lg text-slate-300 hover:bg-white/10 hover:text-[#4DD8E8] transition-colors cursor-pointer shrink-0"
            >
              <CollapseIcon className="w-4 h-4" />
            </button>
          </div>

          {/* Workspace / Store Switcher */}
          {currentWorkspaceName && (
            <div className={`px-3 pt-3 pb-2 shrink-0 ${collapsed ? 'lg:px-2' : ''}`}>
              <div className="relative">
                <button
                  type="button"
                  onClick={() => workspaces.length > 0 && setWorkspaceMenuOpen((v) => !v)}
                  className={`w-full flex items-center gap-2.5 rounded-xl border border-white/10 bg-white/[0.06] hover:bg-white/[0.1] px-2.5 py-2.5 text-start transition-colors ${
                    workspaces.length > 0 ? 'cursor-pointer' : 'cursor-default'
                  }`}
                >
                  {currentWorkspaceLogo ? (
                    <img
                      src={currentWorkspaceLogo}
                      alt={currentWorkspaceName}
                      onError={(e) => {
                        (e.currentTarget as HTMLImageElement).style.display = 'none';
                      }}
                      className="h-8 w-8 rounded-lg object-cover bg-white/10 shrink-0"
                    />
                  ) : (
                    <span className="grid h-8 w-8 place-items-center rounded-lg bg-[#08BCD4]/20 text-[#4DD8E8] text-xs font-bold shrink-0">
                      {currentWorkspaceName.slice(0, 2).toUpperCase()}
                    </span>
                  )}
                  <div className={`flex-1 min-w-0 ${collapsed ? 'lg:hidden' : ''}`}>
                    <span className="block text-sm font-semibold text-white truncate">
                      {currentWorkspaceName}
                    </span>
                    {currentWorkspaceBadge && (
                      <span className="block text-xs text-[#4DD8E8] truncate">
                        {currentWorkspaceBadge}
                      </span>
                    )}
                  </div>
                  {workspaces.length > 0 && (
                    <ChevronDown
                      className={`w-4 h-4 text-slate-300 shrink-0 transition-transform ${
                        workspaceMenuOpen ? 'rotate-180' : ''
                      } ${collapsed ? 'lg:hidden' : ''}`}
                    />
                  )}
                </button>

                {workspaceMenuOpen && workspaces.length > 0 && (
                  <div className="absolute inset-x-0 top-full mt-1.5 z-50 rounded-xl border border-slate-700 bg-[#0D2137] p-1.5 shadow-xl space-y-1">
                    <span className="block px-2.5 py-1 text-[11px] font-semibold text-slate-400">
                      {text('التبديل بين الأنشطة والخدمات', 'Switch workspace / service')}
                    </span>
                    {workspaces.map((ws) =>
                      ws.href ? (
                        <a
                          key={ws.id}
                          href={ws.href}
                          onClick={() => {
                            setWorkspaceMenuOpen(false);
                            setDrawerOpen(false);
                          }}
                          className={`flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-xs font-semibold transition-colors ${
                            ws.active
                              ? 'bg-[#08BCD4]/20 text-[#4DD8E8]'
                              : 'text-slate-200 hover:bg-white/10'
                          }`}
                        >
                          <div className="min-w-0">
                            <span className="block truncate">{ws.name}</span>
                            {ws.subtitle && <span className="block text-[11px] text-slate-400 truncate">{ws.subtitle}</span>}
                          </div>
                          {ws.badge && (
                            <span className="rounded-md bg-white/10 px-1.5 py-0.5 text-[10px] text-slate-200 shrink-0">
                              {ws.badge}
                            </span>
                          )}
                        </a>
                      ) : (
                        <button
                          key={ws.id}
                          type="button"
                          onClick={() => {
                            ws.onClick?.();
                            setWorkspaceMenuOpen(false);
                            setDrawerOpen(false);
                          }}
                          className={`w-full flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-start text-xs font-semibold transition-colors cursor-pointer ${
                            ws.active
                              ? 'bg-[#08BCD4]/20 text-[#4DD8E8]'
                              : 'text-slate-200 hover:bg-white/10'
                          }`}
                        >
                          <span className="truncate">{ws.name}</span>
                          {ws.badge && (
                            <span className="rounded-md bg-white/10 px-1.5 py-0.5 text-[10px] text-slate-200 shrink-0">
                              {ws.badge}
                            </span>
                          )}
                        </button>
                      )
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Scrollable Nav Groups */}
          <nav className="flex-1 overflow-y-auto px-3 py-2 space-y-5">
            {navGroups.map((group) => (
              <div key={group.id} className="space-y-1">
                {group.label && (
                  <p
                    className={`px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400 ${
                      collapsed ? 'lg:hidden' : ''
                    }`}
                  >
                    {group.label}
                  </p>
                )}
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const baseCls = `group relative flex items-center gap-3 w-full min-h-[44px] rounded-xl px-3 py-2.5 text-sm font-medium transition-colors cursor-pointer ${
                    item.active
                      ? 'bg-[#08BCD4]/15 text-[#4DD8E8] font-semibold'
                      : 'text-slate-200/90 hover:bg-white/[0.08] hover:text-white'
                  } ${collapsed ? 'lg:justify-center lg:px-0' : ''}`;

                  const inner = (
                    <>
                      {item.active && (
                        <span
                          aria-hidden="true"
                          className="absolute inset-y-2 start-0 w-[3px] rounded-full bg-[#08BCD4]"
                        />
                      )}
                      <Icon className={`w-5 h-5 shrink-0 ${item.active ? 'text-[#4DD8E8]' : 'text-slate-300 group-hover:text-white'}`} />
                      <span className={`flex-1 truncate text-start ${collapsed ? 'lg:hidden' : ''}`}>
                        {item.label}
                      </span>
                      {item.badge !== undefined && item.badge !== 0 && item.badge !== '' && (
                        <span
                          className={`min-w-[20px] h-5 px-1.5 rounded-full bg-[#08BCD4] text-[#081525] text-[11px] font-bold flex items-center justify-center shrink-0 ${
                            collapsed ? 'lg:hidden' : ''
                          }`}
                        >
                          {item.badge}
                        </span>
                      )}
                    </>
                  );

                  if (item.href) {
                    return (
                      <a
                        key={item.id}
                        href={item.href}
                        target={item.external ? '_blank' : undefined}
                        rel={item.external ? 'noopener noreferrer' : undefined}
                        title={collapsed ? item.label : undefined}
                        aria-current={item.active ? 'page' : undefined}
                        onClick={() => setDrawerOpen(false)}
                        className={baseCls}
                      >
                        {inner}
                      </a>
                    );
                  }

                  return (
                    <button
                      key={item.id}
                      type="button"
                      title={collapsed ? item.label : undefined}
                      aria-current={item.active ? 'page' : undefined}
                      onClick={() => {
                        item.onClick?.();
                        setDrawerOpen(false);
                      }}
                      className={baseCls}
                    >
                      {inner}
                    </button>
                  );
                })}
              </div>
            ))}
          </nav>

          {/* Account Footer pinned at bottom of Sidebar */}
          {user && (
            <div className="border-t border-white/10 p-3 shrink-0">
              <div className={`flex items-center gap-2.5 ${collapsed ? 'lg:justify-center' : ''}`}>
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#08BCD4] text-[#081525] text-xs font-bold shrink-0">
                  {initials}
                </span>
                <div className={`flex-1 min-w-0 ${collapsed ? 'lg:hidden' : ''}`}>
                  <span className="block text-sm font-semibold text-white truncate">{user.name}</span>
                  {user.email && (
                    <span dir="ltr" className="block text-xs text-slate-400 truncate">
                      {user.email}
                    </span>
                  )}
                </div>
                {onLogout && (
                  <button
                    type="button"
                    onClick={onLogout}
                    title={text('تسجيل الخروج', 'Sign out')}
                    aria-label={text('تسجيل الخروج', 'Sign out')}
                    className={`grid h-9 w-9 place-items-center rounded-xl text-slate-300 hover:bg-rose-500/20 hover:text-rose-300 transition-colors cursor-pointer shrink-0 ${
                      collapsed ? 'lg:hidden' : ''
                    }`}
                  >
                    <LogOut className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </aside>

      {/* ── MAIN WORKSPACE COLUMN ── */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Clean Minimal 64px Sticky Topbar */}
        <header className="sticky top-0 z-30 h-16 border-b border-slate-200 dark:border-[#1E3A5F] bg-white/95 dark:bg-[#0B192C]/95 backdrop-blur-md">
          <div className="h-full max-w-[1440px] mx-auto px-4 sm:px-6 flex items-center justify-between gap-3">
            {/* Left / Start: Mobile Menu + Back + Page Title */}
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                aria-label={text('فتح القائمة', 'Open menu')}
                className="lg:hidden grid h-10 w-10 place-items-center rounded-xl border border-slate-200 dark:border-[#1E3A5F] bg-slate-50 dark:bg-[#132945] text-slate-700 dark:text-slate-200 shrink-0 cursor-pointer"
              >
                <Menu className="w-5 h-5" />
              </button>

              {onBack && (
                <button
                  type="button"
                  onClick={onBack}
                  className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-slate-200 dark:border-[#1E3A5F] bg-white dark:bg-[#132945] hover:bg-slate-50 dark:hover:bg-[#1A3558] px-3 text-sm font-semibold text-slate-700 dark:text-slate-200 shrink-0 cursor-pointer"
                >
                  <BackIcon className="w-4 h-4" />
                  <span className="hidden sm:inline">{backLabel || text('رجوع', 'Back')}</span>
                </button>
              )}

              <div className="min-w-0">
                <h1 className="text-base sm:text-xl font-bold text-[#081525] dark:text-white truncate leading-tight">
                  {pageTitle}
                </h1>
                {pageSubtitle && (
                  <p className="hidden sm:block text-xs text-slate-500 dark:text-slate-400 truncate">
                    {pageSubtitle}
                  </p>
                )}
              </div>
            </div>

            {/* Center: Global Search (Desktop) */}
            {onSearchChange && (
              <div className="hidden md:flex items-center flex-1 max-w-md mx-2">
                <div className="relative w-full">
                  <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => onSearchChange(e.target.value)}
                    placeholder={searchPlaceholder || text('ابحث في المنتجات، الطلبات، العملاء…', 'Search products, orders, customers…')}
                    className="w-full h-10 rounded-xl border border-slate-200 dark:border-[#1E3A5F] bg-[#F5F8FA] dark:bg-[#0D1E33] ps-10 pe-3 text-sm text-[#081525] dark:text-slate-100 placeholder:text-slate-400 focus:border-[#08BCD4] focus:bg-white dark:focus:bg-[#132945] focus:outline-none transition-colors"
                  />
                </div>
              </div>
            )}

            {/* Right / End: Search (mobile) + Notifications + Lang + Theme + Action + Account */}
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              {onSearchChange && (
                <button
                  type="button"
                  onClick={() => setMobileSearchOpen((v) => !v)}
                  aria-label={text('بحث', 'Search')}
                  className="md:hidden grid h-10 w-10 place-items-center rounded-xl border border-slate-200 dark:border-[#1E3A5F] bg-slate-50 dark:bg-[#132945] text-slate-700 dark:text-slate-200 cursor-pointer"
                >
                  <Search className="w-4 h-4" />
                </button>
              )}

              {/* Language Switcher (Always visible & accessible!) */}
              <button
                type="button"
                onClick={onToggleLanguage}
                title={ar ? 'Switch to English' : 'التبديل إلى العربية'}
                aria-label={ar ? 'Switch to English' : 'التبديل إلى العربية'}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-slate-200 dark:border-[#1E3A5F] bg-slate-50 dark:bg-[#132945] hover:bg-slate-100 dark:hover:bg-[#1A3558] px-3 text-xs sm:text-sm font-semibold text-[#081525] dark:text-slate-100 cursor-pointer"
              >
                <Globe className="w-4 h-4 text-[#08BCD4]" />
                <span>{ar ? 'EN' : 'عربي'}</span>
              </button>

              {/* Light / Dark Mode Switcher */}
              <button
                type="button"
                onClick={onToggleTheme}
                title={isDark ? text('الوضع الفاتح', 'Light mode') : text('الوضع الداكن', 'Dark mode')}
                aria-label={isDark ? text('الوضع الفاتح', 'Light mode') : text('الوضع الداكن', 'Dark mode')}
                className="grid h-10 w-10 place-items-center rounded-xl border border-slate-200 dark:border-[#1E3A5F] bg-slate-50 dark:bg-[#132945] hover:bg-slate-100 dark:hover:bg-[#1A3558] text-slate-700 dark:text-amber-300 cursor-pointer"
              >
                {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>

              {/* Notifications */}
              {(notifications.length > 0 || onNotificationsClick || unreadCount > 0) && (
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => {
                      if (notifications.length > 0) {
                        setNotifOpen((v) => !v);
                        setAccountOpen(false);
                      } else {
                        onNotificationsClick?.();
                      }
                    }}
                    aria-label={text('الإشعارات', 'Notifications')}
                    className="relative grid h-10 w-10 place-items-center rounded-xl border border-slate-200 dark:border-[#1E3A5F] bg-slate-50 dark:bg-[#132945] hover:bg-slate-100 dark:hover:bg-[#1A3558] text-slate-700 dark:text-slate-200 cursor-pointer"
                  >
                    <Bell className="w-4 h-4" />
                    {unreadCount > 0 && (
                      <span className="absolute -top-1 -end-1 min-w-[18px] h-[18px] px-1 rounded-full bg-emerald-500 text-white text-[10px] font-bold flex items-center justify-center">
                        {unreadCount > 99 ? '99+' : unreadCount}
                      </span>
                    )}
                  </button>

                  {notifOpen && (
                    <div className="absolute end-0 top-full mt-2 w-80 max-w-[90vw] rounded-2xl border border-slate-200 dark:border-[#1E3A5F] bg-white dark:bg-[#0D1E33] shadow-xl p-3 z-50 space-y-2">
                      <div className="flex items-center justify-between px-1 pb-1 border-b border-slate-100 dark:border-[#1E3A5F]">
                        <span className="text-sm font-bold text-[#081525] dark:text-white">
                          {text('الإشعارات', 'Notifications')}
                        </span>
                        <button
                          type="button"
                          onClick={() => setNotifOpen(false)}
                          className="text-xs font-semibold text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
                        >
                          {text('إغلاق', 'Close')}
                        </button>
                      </div>
                      {notifications.length === 0 ? (
                        <p className="py-4 text-center text-xs text-slate-500 dark:text-slate-400">
                          {text('لا توجد إشعارات جديدة', 'No new notifications')}
                        </p>
                      ) : (
                        <div className="max-h-72 overflow-y-auto space-y-1">
                          {notifications.map((n) => (
                            <button
                              key={n.id}
                              type="button"
                              onClick={() => {
                                n.onClick?.();
                                setNotifOpen(false);
                              }}
                              className="w-full text-start rounded-xl p-2.5 hover:bg-slate-50 dark:hover:bg-[#132945] transition-colors cursor-pointer"
                            >
                              <span className="block text-xs font-bold text-[#081525] dark:text-white">
                                {n.title}
                              </span>
                              {n.body && (
                                <span className="block text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                  {n.body}
                                </span>
                              )}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Contextual Primary Action */}
              {headerAction && <div className="hidden sm:flex items-center">{headerAction}</div>}

              {/* Account Dropdown (shown on sm+ since mobile drawer has account footer) */}
              {user && (
                <div className="relative hidden sm:block">
                  <button
                    type="button"
                    onClick={() => {
                      setAccountOpen((v) => !v);
                      setNotifOpen(false);
                    }}
                    aria-label={text('قائمة الحساب', 'Account menu')}
                    className="inline-flex h-10 items-center gap-2 rounded-xl border border-slate-200 dark:border-[#1E3A5F] bg-white dark:bg-[#132945] hover:bg-slate-50 dark:hover:bg-[#1A3558] px-2.5 text-sm font-semibold text-[#081525] dark:text-slate-100 cursor-pointer"
                  >
                    <span className="grid h-7 w-7 place-items-center rounded-lg bg-[#081525] dark:bg-[#08BCD4] text-white dark:text-[#081525] text-xs font-bold">
                      {initials || <UserIcon className="w-4 h-4" />}
                    </span>
                    <span className="hidden xl:inline max-w-[120px] truncate">{user.name}</span>
                    <ChevronDown className="w-3.5 h-3.5 text-slate-400 hidden sm:inline" />
                  </button>

                  {accountOpen && (
                    <div className="absolute end-0 top-full mt-2 w-60 rounded-2xl border border-slate-200 dark:border-[#1E3A5F] bg-white dark:bg-[#0D1E33] shadow-xl p-2 z-50 space-y-1">
                      <div className="px-3 py-2 border-b border-slate-100 dark:border-[#1E3A5F]">
                        <p className="text-sm font-bold text-[#081525] dark:text-white truncate">{user.name}</p>
                        {user.email && (
                          <p dir="ltr" className="text-xs text-slate-500 dark:text-slate-400 truncate">
                            {user.email}
                          </p>
                        )}
                        {user.roleLabel && (
                          <span className="inline-block mt-1 rounded-md bg-sky-50 dark:bg-[#08BCD4]/15 px-2 py-0.5 text-[11px] font-semibold text-sky-800 dark:text-[#4DD8E8]">
                            {user.roleLabel}
                          </span>
                        )}
                      </div>
                      {accountMenuActions.map((act, idx) =>
                        act.href ? (
                          <a
                            key={idx}
                            href={act.href}
                            onClick={() => setAccountOpen(false)}
                            className="block rounded-xl px-3 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#132945]"
                          >
                            {act.label}
                          </a>
                        ) : (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => {
                              act.onClick?.();
                              setAccountOpen(false);
                            }}
                            className="w-full text-start rounded-xl px-3 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#132945] cursor-pointer"
                          >
                            {act.label}
                          </button>
                        )
                      )}
                      {onLogout && (
                        <button
                          type="button"
                          onClick={() => {
                            setAccountOpen(false);
                            onLogout();
                          }}
                          className="w-full flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                        >
                          <LogOut className="w-4 h-4" />
                          <span>{text('تسجيل الخروج', 'Sign out')}</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Mobile Expandable Search Bar */}
          {mobileSearchOpen && onSearchChange && (
            <div className="md:hidden border-t border-slate-200 dark:border-[#1E3A5F] bg-white dark:bg-[#0B192C] px-4 py-2.5">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3.5" />
                <input
                  type="search"
                  autoFocus
                  value={searchQuery}
                  onChange={(e) => onSearchChange(e.target.value)}
                  placeholder={searchPlaceholder || text('ابحث هنا…', 'Search…')}
                  className="w-full h-10 rounded-xl border border-slate-200 dark:border-[#1E3A5F] bg-[#F5F8FA] dark:bg-[#0D1E33] ps-10 pe-3 text-sm text-[#081525] dark:text-slate-100 focus:border-[#08BCD4] focus:outline-none"
                />
              </div>
            </div>
          )}
        </header>

        {/* Main Workspace Canvas — Full-Width SaaS Grid, Comfortable Padding */}
        <main className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6">
          {children}
        </main>
      </div>
    </div>
  );
};

export default DaidarAppShell;
