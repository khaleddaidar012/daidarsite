'use client';

import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bell,
  ChevronDown,
  Globe,
  LogOut,
  Menu,
  Moon,
  PanelLeft,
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

export interface AppShellBreadcrumb {
  label: string;
  href?: string;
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
  breadcrumbs?: AppShellBreadcrumb[];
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
  authStatus?: 'loading' | 'authenticated' | 'unauthenticated';
  authLoading?: boolean;
  onNavigate?: (href: string) => void;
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
  breadcrumbs = [],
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
  authStatus,
  authLoading = false,
  onNavigate,
  onLogout,
  accountMenuActions = [],
  headerAction,
  children,
}) => {
  const [collapsed, setCollapsed] = useState<boolean>(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [workspaceMenuOpen, setWorkspaceMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [logoFailed, setLogoFailed] = useState(false);

  // Hydrate persisted sidebar collapse state after mount to prevent hydration mismatch
  useEffect(() => {
    try {
      if (localStorage.getItem('daidar-sidebar-collapsed') === '1') {
        setCollapsed(true);
      }
    } catch {
      // ignore
    }
  }, []);

  const handleToggleCollapse = () => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('daidar-sidebar-collapsed', next ? '1' : '0');
      } catch {
        // ignore
      }
      return next;
    });
  };

  useEffect(() => {
    if (!drawerOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDrawerOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [drawerOpen]);

  const resolvedAuthStatus: 'loading' | 'authenticated' | 'unauthenticated' =
    authStatus ?? (authLoading ? 'loading' : user ? 'authenticated' : 'unauthenticated');
  const isAuthLoading = resolvedAuthStatus === 'loading';
  const isAuthenticated = resolvedAuthStatus === 'authenticated' && Boolean(user);

  const handleLinkClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    targetHref?: string,
    external?: boolean
  ) => {
    setDrawerOpen(false);
    setWorkspaceMenuOpen(false);
    setAccountOpen(false);
    if (
      !onNavigate ||
      !targetHref ||
      external ||
      !targetHref.startsWith('/') ||
      targetHref.startsWith('//') ||
      targetHref.startsWith('/api/') ||
      e.metaKey ||
      e.ctrlKey ||
      e.shiftKey ||
      e.altKey ||
      e.button !== 0
    ) {
      return;
    }
    e.preventDefault();
    onNavigate(targetHref);
  };

  const text = (a: string, e: string) => (ar ? a : e);
  const BackIcon = ar ? ArrowRight : ArrowLeft;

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
      data-daidar-shell="locked-viewport"
      className="h-[100dvh] w-full flex overflow-hidden bg-[#F5F8FA] dark:bg-[#06111F] text-[#081525] dark:text-slate-100 transition-colors duration-200"
    >
      {/* Mobile / Tablet Drawer Backdrop */}
      {drawerOpen && (
        <div
          onClick={() => setDrawerOpen(false)}
          className="fixed inset-0 z-40 bg-[#081525]/60 backdrop-blur-[2px] lg:hidden"
          aria-hidden="true"
        />
      )}

      {/* ── LOCKED FULL-HEIGHT COLLAPSIBLE NAVY SIDEBAR (DESIGN_SYSTEM.md: #081525 -> #102A40) ── */}
      <aside
        data-daidar-sidebar="true"
        aria-label={text('القائمة الجانبية', 'Sidebar navigation')}
        className={`fixed inset-y-0 start-0 z-50 h-full flex flex-col text-white transition-[width,transform] duration-200 lg:relative lg:translate-x-0 shrink-0 ${
          drawerOpen ? 'translate-x-0' : ar ? 'translate-x-full' : '-translate-x-full'
        } ${collapsed ? 'w-[264px] lg:w-[78px]' : 'w-[268px] lg:w-[252px]'}`}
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

        <div className="relative z-10 flex flex-col h-full min-h-0">
          {/* Brand Header */}
          <div className={`flex items-center justify-between gap-2 px-4 h-16 border-b border-white/10 shrink-0 ${collapsed ? 'lg:flex-col lg:h-auto lg:py-3 lg:px-0' : ''}`}>
            <a
              href={brandHref}
              onClick={(e) => handleLinkClick(e, brandHref, false)}
              className="flex items-center gap-3 min-w-0 group focus:outline-none"
            >
              <div className="h-9 w-9 rounded-xl bg-white p-1.5 shadow-sm flex items-center justify-center shrink-0">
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
                <span className="block text-[15px] font-bold tracking-tight text-white truncate leading-snug">
                  {brandTitle}
                </span>
                {brandSubtitle && (
                  <span className="block text-[11px] text-slate-300/80 truncate leading-tight">
                    {brandSubtitle}
                  </span>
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
              onClick={handleToggleCollapse}
              aria-expanded={!collapsed}
              aria-label={collapsed ? text('توسيع القائمة', 'Expand sidebar') : text('طي القائمة', 'Collapse sidebar')}
              title={collapsed ? text('توسيع القائمة', 'Expand sidebar') : text('طي القائمة', 'Collapse sidebar')}
              className="hidden lg:grid h-8 w-8 place-items-center rounded-lg border border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/10 hover:text-[#4DD8E8] transition-colors cursor-pointer shrink-0"
            >
              <PanelLeft className="w-4 h-4" />
            </button>
          </div>

          {/* Workspace / Store Switcher — Fixed 52px height across all 3 auth states */}
          {(currentWorkspaceName || isAuthLoading) && (
            <div className={`px-3 pt-3 pb-2 shrink-0 ${collapsed ? 'lg:px-2' : ''}`}>
              {isAuthLoading ? (
                <div className="h-[52px] rounded-xl bg-white/[0.06] animate-pulse" aria-hidden="true" />
              ) : (
                <div className="relative">
                  <button
                    type="button"
                    aria-label={currentWorkspaceName}
                    onClick={() => workspaces.length > 0 && setWorkspaceMenuOpen((v) => !v)}
                    className={`w-full flex items-center gap-2.5 rounded-xl border border-white/10 bg-white/[0.06] hover:bg-white/[0.1] px-2.5 py-2 text-start transition-colors ${
                      workspaces.length > 0 ? 'cursor-pointer' : 'cursor-default'
                    } ${collapsed ? 'lg:justify-center lg:px-0' : ''
                    }`}
                  >
                    {currentWorkspaceLogo ? (
                      <img
                        src={currentWorkspaceLogo}
                        alt={currentWorkspaceName || ''}
                        onError={(e) => {
                          (e.currentTarget as HTMLImageElement).style.display = 'none';
                        }}
                        className="h-8 w-8 rounded-lg object-cover bg-white/10 shrink-0"
                      />
                    ) : (
                      <span className="grid h-8 w-8 place-items-center rounded-lg bg-[#08BCD4]/20 text-[#4DD8E8] text-xs font-bold shrink-0">
                        {(currentWorkspaceName || 'DH').slice(0, 2).toUpperCase()}
                      </span>
                    )}
                    <div className={`flex-1 min-w-0 ${collapsed ? 'lg:hidden' : ''}`}>
                      <span className="block text-[13px] font-semibold text-white truncate">
                        {currentWorkspaceName}
                      </span>
                      {currentWorkspaceBadge && (
                        <span className="block text-[11px] text-[#4DD8E8] truncate">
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
                    <div className={`absolute start-0 top-full mt-1.5 z-50 rounded-xl border border-slate-700 bg-[#0D2137] p-1.5 shadow-xl space-y-1 w-full ${collapsed ? 'lg:w-60' : ''}`}>
                      <span className="block px-2.5 py-1 text-[11px] font-semibold text-slate-400">
                        {text('التبديل بين الأنشطة والخدمات', 'Switch workspace / service')}
                      </span>
                      {workspaces.map((ws) =>
                        ws.href ? (
                          <a
                            key={ws.id}
                            href={ws.href}
                            onClick={(e) => handleLinkClick(e, ws.href, false)}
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
              )}
            </div>
          )}

          {/* Independently Scrollable Sidebar Navigation */}
          <nav className="flex-1 min-h-0 overflow-y-auto px-3 py-3 space-y-5">
            {navGroups.map((group) => (
              <div key={group.id} className="space-y-1">
                {group.label && (
                  <p
                    className={`px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400/90 ${
                      collapsed ? 'lg:hidden' : ''
                    }`}
                  >
                    {group.label}
                  </p>
                )}
                {group.items.map((item) => {
                  const Icon = item.icon;
                  // Approved 013/014/015 Active Pill: Solid Cyan #08BCD4 with Dark Navy #081525 bold text
                  const baseCls = `group relative flex items-center gap-3 w-full min-h-[44px] rounded-xl px-3 py-2.5 text-sm transition-colors cursor-pointer ${
                    item.active
                      ? 'bg-[#08BCD4] text-[#081525] font-bold shadow-xs'
                      : 'text-slate-200/90 font-medium hover:bg-white/[0.08] hover:text-white'
                  } ${collapsed ? 'lg:justify-center lg:px-0' : ''}`;

                  const inner = (
                    <>
                      <Icon
                        className={`w-[19px] h-[19px] shrink-0 ${
                          item.active ? 'text-[#081525]' : 'text-slate-300/90 group-hover:text-white'
                        }`}
                      />
                      <span className={`flex-1 truncate text-start ${collapsed ? 'lg:hidden' : ''}`}>
                        {item.label}
                      </span>
                      {item.badge !== undefined && item.badge !== 0 && item.badge !== '' && (
                        <span
                          className={`min-w-[22px] h-5 px-1.5 rounded-full text-[11px] font-bold flex items-center justify-center shrink-0 ${
                            item.active
                              ? 'bg-[#081525]/15 text-[#081525]'
                              : 'bg-white/15 text-slate-100'
                          } ${collapsed ? 'lg:hidden' : ''}`}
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
                        aria-label={item.label} title={collapsed ? item.label : undefined}
                        aria-current={item.active ? 'page' : undefined}
                        onClick={(e) => handleLinkClick(e, item.href, item.external)}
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
                      aria-label={item.label} title={collapsed ? item.label : undefined}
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

          {/* Pinned Account Footer — Strict 3-State Rendering */}
          {isAuthLoading ? (
            <div className="border-t border-white/10 p-3 shrink-0">
              <div className="h-[52px] rounded-xl bg-white/[0.06] animate-pulse" aria-hidden="true" />
            </div>
          ) : isAuthenticated && user ? (
            <div className="border-t border-white/10 p-3 shrink-0">
              <div className={`flex items-center gap-2.5 rounded-xl bg-white/[0.05] p-2 ${collapsed ? 'lg:justify-center lg:bg-transparent lg:p-0' : ''}`}>
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#08BCD4] text-[#081525] text-xs font-bold shrink-0">
                  {initials}
                </span>
                <div className={`flex-1 min-w-0 ${collapsed ? 'lg:hidden' : ''}`}>
                  <span className="block text-[13px] font-semibold text-white truncate">{user.name}</span>
                  {user.email && (
                    <span dir="ltr" className="block text-[11px] text-slate-400 truncate">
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
                    className={`grid h-8 w-8 place-items-center rounded-lg text-slate-300 hover:bg-rose-500/20 hover:text-rose-300 transition-colors cursor-pointer shrink-0 ${
                      collapsed ? 'lg:hidden' : ''
                    }`}
                  >
                    <LogOut className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          ) : null}
        </div>
      </aside>

      {/* ── MAIN WORKSPACE COLUMN (Header stays locked; ONLY <main> scrolls) ── */}
      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
        {/* Locked 64px Header — NEVER scrolls out of view */}
        <header
          data-daidar-header="true"
          className="shrink-0 z-30 border-b border-slate-200/90 dark:border-[#1E3A5F] bg-white dark:bg-[#0B192C]"
        >
          <div className="h-16 max-w-[1440px] mx-auto px-4 sm:px-6 flex items-center justify-between gap-3">
            {/* Start: Mobile Menu + Back + Breadcrumbs / Page Title */}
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
                  className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 dark:border-[#1E3A5F] bg-white dark:bg-[#132945] hover:bg-slate-50 dark:hover:bg-[#1A3558] px-3 text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 shrink-0 cursor-pointer"
                >
                  <BackIcon className="w-4 h-4" />
                  <span className="hidden xl:inline">{backLabel || text('رجوع', 'Back')}</span>
                </button>
              )}

              <div className="min-w-0">
                {breadcrumbs.length > 0 ? (
                  <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm truncate">
                    {breadcrumbs.map((crumb, idx) => {
                      const isLast = idx === breadcrumbs.length - 1;
                      return (
                        <React.Fragment key={idx}>
                          {idx > 0 && <span className={`${onBack ? 'hidden lg:inline ' : ''}text-slate-400 select-none`}>/</span>}
                          {crumb.href && !isLast ? (
                            <a
                              href={crumb.href}
                              onClick={(e) => handleLinkClick(e, crumb.href, false)}
                              className={`${onBack ? 'hidden lg:inline ' : ''}font-medium text-slate-500 dark:text-slate-400 hover:text-[#081525] dark:hover:text-white truncate`}
                            >
                              {crumb.label}
                            </a>
                          ) : crumb.onClick && !isLast ? (
                            <button
                              type="button"
                              onClick={crumb.onClick}
                              className={`${onBack ? 'hidden lg:inline ' : ''}font-medium text-slate-500 dark:text-slate-400 hover:text-[#081525] dark:hover:text-white truncate cursor-pointer`}
                            >
                              {crumb.label}
                            </button>
                          ) : (
                            <span className="font-bold text-[#081525] dark:text-white truncate">
                              {crumb.label}
                            </span>
                          )}
                        </React.Fragment>
                      );
                    })}
                  </nav>
                ) : (
                  <>
                    <h1 className="text-[15px] sm:text-lg font-bold text-[#081525] dark:text-white truncate leading-tight">
                      {pageTitle}
                    </h1>
                    {pageSubtitle && (
                      <p className="hidden sm:block text-xs text-slate-500 dark:text-slate-400 truncate">
                        {pageSubtitle}
                      </p>
                    )}
                  </>
                )}
              </div>
            </div>

            {/* Center: Pill Global Search (Desktop xl+ so 768px–1279px tablets keep full breadcrumb room) */}
            {onSearchChange && (
              <div className="hidden xl:flex items-center flex-1 max-w-md mx-2">
                <div className="relative w-full">
                  <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-4 pointer-events-none" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => onSearchChange(e.target.value)}
                    placeholder={searchPlaceholder || text('ابحث في خدمات دعيدر…', 'Search Daidar services…')}
                    className="w-full h-10 rounded-full border border-slate-200 dark:border-[#1E3A5F] bg-[#F5F8FA] dark:bg-[#0D1E33] ps-10 pe-4 text-sm text-[#081525] dark:text-slate-100 placeholder:text-slate-400 focus:border-[#08BCD4] focus:bg-white dark:focus:bg-[#132945] focus:outline-none transition-colors"
                  />
                </div>
              </div>
            )}

            {/* End: Mobile Search + Notifications + Lang + Theme + Action + Account (fixed height, zero shift) */}
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              {onSearchChange && (
                <button
                  type="button"
                  onClick={() => setMobileSearchOpen((v) => !v)}
                  aria-label={text('بحث', 'Search')}
                  className="xl:hidden grid h-10 w-10 place-items-center rounded-xl border border-slate-200 dark:border-[#1E3A5F] bg-slate-50 dark:bg-[#132945] text-slate-700 dark:text-slate-200 cursor-pointer"
                >
                  <Search className="w-4 h-4" />
                </button>
              )}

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
                    className="relative grid h-10 w-10 place-items-center rounded-xl border border-slate-200 dark:border-[#1E3A5F] bg-white dark:bg-[#132945] hover:bg-slate-50 dark:hover:bg-[#1A3558] text-slate-700 dark:text-slate-200 cursor-pointer"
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

              {/* Language Switcher */}
              <button
                type="button"
                onClick={onToggleLanguage}
                title={ar ? 'Switch to English' : 'التبديل إلى العربية'}
                aria-label={ar ? 'Switch to English' : 'التبديل إلى العربية'}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-slate-200 dark:border-[#1E3A5F] bg-white dark:bg-[#132945] hover:bg-slate-50 dark:hover:bg-[#1A3558] px-3 text-xs sm:text-sm font-semibold text-[#081525] dark:text-slate-100 cursor-pointer"
              >
                <Globe className="w-4 h-4 text-[#08BCD4]" />
                <span>{ar ? 'English' : 'عربي'}</span>
              </button>

              {/* Light / Dark Mode Switcher */}
              <button
                type="button"
                onClick={onToggleTheme}
                title={isDark ? text('الوضع الفاتح', 'Light mode') : text('الوضع الداكن', 'Dark mode')}
                aria-label={isDark ? text('الوضع الفاتح', 'Light mode') : text('الوضع الداكن', 'Dark mode')}
                className="grid h-10 w-10 place-items-center rounded-xl border border-slate-200 dark:border-[#1E3A5F] bg-white dark:bg-[#132945] hover:bg-slate-50 dark:hover:bg-[#1A3558] text-slate-700 dark:text-amber-300 cursor-pointer"
              >
                {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>

              {/* Contextual Primary Action */}
              {headerAction && <div className="hidden sm:flex items-center">{headerAction}</div>}

              {/* Strict 3-State Auth Slot (Fixed h-10 w-[104px] skeleton during loading -> Zero Header Shift) */}
              {isAuthLoading ? (
                <div
                  data-auth-slot="loading"
                  aria-label={text('جارٍ التحقق من الجلسة', 'Checking session')}
                  className="hidden sm:block h-10 w-[104px] rounded-xl bg-slate-100 dark:bg-[#132945] animate-pulse shrink-0"
                />
              ) : isAuthenticated && user ? (
                <div data-auth-slot="authenticated" className="relative hidden sm:block">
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
                    <span className="hidden xl:inline max-w-[110px] truncate">{user.name}</span>
                    <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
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
                            onClick={(e) => handleLinkClick(e, act.href, false)}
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
              ) : null}
            </div>
          </div>

          {/* Expandable Search Bar (< xl) */}
          {mobileSearchOpen && onSearchChange && (
            <div className="xl:hidden border-t border-slate-200 dark:border-[#1E3A5F] bg-white dark:bg-[#0B192C] px-4 py-2.5">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3.5" />
                <input
                  type="search"
                  autoFocus
                  value={searchQuery}
                  onChange={(e) => onSearchChange(e.target.value)}
                  placeholder={searchPlaceholder || text('ابحث هنا…', 'Search…')}
                  className="w-full h-10 rounded-full border border-slate-200 dark:border-[#1E3A5F] bg-[#F5F8FA] dark:bg-[#0D1E33] ps-10 pe-4 text-sm text-[#081525] dark:text-slate-100 focus:border-[#08BCD4] focus:outline-none"
                />
              </div>
            </div>
          )}
        </header>

        {/* Independent Main Scroll Container — Zero Horizontal Overflow, Locked Sidebar & Header */}
        <main
          data-daidar-main="true"
          className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden scroll-smooth"
        >
          <div className="w-full max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 py-6">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
};

export default DaidarAppShell;
