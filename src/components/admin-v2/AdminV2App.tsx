'use client'

import React, { useCallback, useEffect, useMemo, useState } from 'react'
import type {
  AdminLocale,
  AdminTab,
  AdminUserAccount,
  PendingNotifications,
  StoreAnalyticsPayload,
  ToastItem,
  WorkspacePayload,
} from './types'
import { normalizeAdminTab } from './types'
import { adminApi } from './api'
import { daysUntil } from './i18n'
import { AdminLayout, type QuickSearchResult } from './ui/AdminLayout'
import { ErrorBanner, ToastHost } from './ui/Primitives'
import { OverviewView } from './views/OverviewView'
import { CustomersView } from './views/CustomersView'
import { StoresView } from './views/StoresView'
import { DomainsView } from './views/DomainsView'
import { SystemsView } from './views/SystemsView'
import { PricingView } from './views/PricingView'
import { ReleasesView } from './views/ReleasesView'
import { LicensesView } from './views/LicensesView'
import { ServicesView } from './views/ServicesView'
import { SubscriptionsView } from './views/SubscriptionsView'
import { PaymentsView } from './views/PaymentsView'
import { RequestsView } from './views/RequestsView'
import { SettingsView } from './views/SettingsView'
import { AuditLogsView } from './views/AuditLogsView'
import { StoreAnalyticsView } from './views/StoreAnalyticsView'
import { PartnersAdminView } from './views/PartnersAdminView'

export function AdminV2App({
  locale,
  account,
  initialTab = 'overview',
}: {
  locale: AdminLocale
  account: AdminUserAccount
  initialTab?: string
}) {
  const ar = locale === 'ar'
  const [activeTab, setActiveTab] = useState<AdminTab>(() => normalizeAdminTab(initialTab))
  const [pendingAction, setPendingAction] = useState<string | undefined>(undefined)

  const [workspace, setWorkspace] = useState<WorkspacePayload | null>(null)
  const [storeAnalytics, setStoreAnalytics] = useState<StoreAnalyticsPayload | null>(null)
  const [paidRevenue, setPaidRevenue] = useState<Awaited<ReturnType<typeof adminApi.getPaidStoreRevenue>> | null>(null)
  const [workspaceLoading, setWorkspaceLoading] = useState(true)
  const [workspaceError, setWorkspaceError] = useState('')
  const [notifications, setNotifications] = useState<PendingNotifications>({
    storePayments: 0,
    employeeRenewals: 0,
    domainRequests: 0,
    hubOrders: 0,
    deviceTransfers: 0,
    expiringStores: 0,
    total: 0,
  })
  const [toasts, setToasts] = useState<ToastItem[]>([])

  const notify = useCallback(
    (type: ToastItem['type'], title: string, description?: string) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
      setToasts((prev) => [...prev, { id, type, title, description }])
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id))
      }, 5000)
    },
    []
  )

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  // Sync browser URL & back/forward buttons seamlessly
  useEffect(() => {
    setActiveTab(normalizeAdminTab(initialTab))
  }, [initialTab])

  useEffect(() => {
    const onPopState = () => {
      const parts = window.location.pathname.split('/').filter(Boolean)
      const adminIdx = parts.indexOf('admin')
      if (adminIdx >= 0) {
        setActiveTab(normalizeAdminTab(parts[adminIdx + 1]))
      }
    }
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])

  const navigate = useCallback(
    (tab: AdminTab, actionHint?: string) => {
      setActiveTab(tab)
      setPendingAction(actionHint)
      if (typeof window !== 'undefined') {
        const nextPath = tab === 'overview' ? `/${locale}/hub/admin` : `/${locale}/hub/admin/${tab}`
        if (window.location.pathname !== nextPath) {
          window.history.pushState({ tab }, '', nextPath)
        }
        window.scrollTo({ top: 0, behavior: 'smooth' })
      }
    },
    [locale]
  )

  const loadCoreSummary = useCallback(async () => {
    setWorkspaceLoading(true)
    setWorkspaceError('')
    try {
      const [ws, analytics, empReqs, domReqs, transfers, revenue] = await Promise.all([
        adminApi.getWorkspace(1),
        adminApi.getStoreAnalytics().catch(() => null),
        adminApi.getEmployeeRenewalRequests().catch(() => []),
        adminApi.getDomainRequests().catch(() => []),
        adminApi.getHubTransfers().catch(() => []),
        adminApi.getPaidStoreRevenue().catch(() => null),
      ])
      setWorkspace(ws)
      setStoreAnalytics(analytics)
      setPaidRevenue(revenue)

      const storePayments = (ws.store_requests || []).filter((r) => r.status === 'pending')
      const employeeRenewals = empReqs.filter((r) => r.status === 'pending')
      const domainRequests = domReqs.filter((r) => ['pending', 'approved', 'purchased', 'linking'].includes(r.status))
      const hubOrders = (ws.requests || []).filter((r) => ['under_review', 'needs_info'].includes(r.status))
      const deviceTransfers = transfers
      const expiringStores = (ws.stores || []).filter((s) => {
        const d = daysUntil(s.end_date)
        return s.is_active === 1 && d !== null && d > 0 && d <= 14
      })

      const pending = { storePayments, employeeRenewals, domainRequests, hubOrders, deviceTransfers, expiringStores }
      const signatures = Object.fromEntries(Object.entries(pending).map(([key, rows]) => [
        key, JSON.stringify(rows.map(({ id }) => id).sort()),
      ]))
      setNotifications({
        storePayments: storePayments.length,
        employeeRenewals: employeeRenewals.length,
        domainRequests: domainRequests.length,
        hubOrders: hubOrders.length,
        deviceTransfers: deviceTransfers.length,
        expiringStores: expiringStores.length,
        total: Object.values(pending).reduce((sum, rows) => sum + rows.length, 0),
        signatures,
      })
    } catch (e) {
      setWorkspaceError(e instanceof Error ? e.message : ar ? 'تعذر تحميل ملخص لوحة الإدارة' : 'Failed to load workspace')
    } finally {
      setWorkspaceLoading(false)
    }
  }, [ar])

  useEffect(() => {
    void loadCoreSummary()
  }, [loadCoreSummary])

  const quickSearchItems = useMemo<QuickSearchResult[]>(() => {
    if (!workspace) return []
    const customers: QuickSearchResult[] = (workspace.customers || []).slice(0, 20).map((c) => ({
      id: `c-${c.id}`,
      type: 'customer',
      title: c.name || c.email,
      subtitle: c.email,
      tab: 'customers',
    }))
    const stores: QuickSearchResult[] = (workspace.stores || []).slice(0, 20).map((s) => ({
      id: `s-${s.id}`,
      type: 'store',
      title: s.name,
      subtitle: `${s.activity_type || ''} · ${s.whatsapp_number}`,
      tab: 'stores',
    }))
    const orders: QuickSearchResult[] = (workspace.requests || []).slice(0, 15).map((r) => ({
      id: `o-${r.id}`,
      type: 'order',
      title: r.order_number,
      subtitle: `${r.name} · ${r.email}`,
      tab: 'requests',
    }))
    return [...stores, ...customers, ...orders]
  }, [workspace])

  const handleLogout = async () => {
    try {
      await adminApi.logout()
    } catch {}
    window.location.href = `/${locale}/hub/login?return_to=${encodeURIComponent(window.location.pathname.replace(/\/$/, ''))}`
  }

  const clearAction = useCallback(() => setPendingAction(undefined), [])

  return (
    <>
      <AdminLayout
        locale={locale}
        activeTab={activeTab}
        onNavigate={navigate}
        account={account}
        notifications={notifications}
        quickSearchItems={quickSearchItems}
        onLogout={handleLogout}
      >
        {workspaceError && activeTab === 'overview' && (
          <div className="mb-4">
            <ErrorBanner message={workspaceError} onRetry={() => void loadCoreSummary()} />
          </div>
        )}

        {activeTab === 'overview' && (
          <OverviewView
            locale={locale}
            adminId={account.user.id}
            workspace={workspace}
            storeAnalytics={storeAnalytics}
            paidRevenue={paidRevenue}
            notifications={notifications}
            loading={workspaceLoading}
            onRefresh={() => void loadCoreSummary()}
            onNavigate={navigate}
          />
        )}

        {activeTab === 'customers' && (
          <CustomersView
            locale={locale}
            workspace={workspace}
            loading={workspaceLoading}
            onRefresh={() => void loadCoreSummary()}
            notify={notify}
          />
        )}

        {activeTab === 'analytics' && <StoreAnalyticsView locale={locale} paidRevenue={paidRevenue} loading={workspaceLoading} />}

        {activeTab === 'stores' && (
          <StoresView
            locale={locale}
            initialAction={pendingAction}
            onClearAction={clearAction}
            onNavigate={navigate}
            onDataChanged={() => void loadCoreSummary()}
            notify={notify}
          />
        )}

        {activeTab === 'domains' && (
          <DomainsView
            locale={locale}
            onDataChanged={() => void loadCoreSummary()}
            notify={notify}
          />
        )}

        {activeTab === 'systems' && (
          <SystemsView
            locale={locale}
            onNavigate={navigate}
            onDataChanged={() => void loadCoreSummary()}
            notify={notify}
          />
        )}

        {activeTab === 'pricing' && (
          <PricingView
            locale={locale}
            onNavigate={navigate}
            onDataChanged={() => void loadCoreSummary()}
            notify={notify}
          />
        )}

        {activeTab === 'releases' && (
          <ReleasesView
            locale={locale}
            initialAction={pendingAction}
            onClearAction={clearAction}
            onDataChanged={() => void loadCoreSummary()}
            notify={notify}
          />
        )}

        {activeTab === 'licenses' && (
          <LicensesView
            locale={locale}
            onDataChanged={() => void loadCoreSummary()}
            notify={notify}
          />
        )}

        {activeTab === 'services' && (
          <ServicesView
            locale={locale}
            workspace={workspace}
            initialAction={pendingAction}
            onClearAction={clearAction}
            onDataChanged={() => void loadCoreSummary()}
            notify={notify}
          />
        )}

        {activeTab === 'subscriptions' && (
          <SubscriptionsView
            locale={locale}
            initialAction={pendingAction}
            onClearAction={clearAction}
            onDataChanged={() => void loadCoreSummary()}
            notify={notify}
          />
        )}

        {activeTab === 'payments' && (
          <PaymentsView
            locale={locale}
            onDataChanged={() => void loadCoreSummary()}
            notify={notify}
          />
        )}

        {activeTab === 'requests' && (
          <RequestsView
            locale={locale}
            onDataChanged={() => void loadCoreSummary()}
            notify={notify}
          />
        )}

        {activeTab === 'partners' && (
          <PartnersAdminView
            locale={locale}
            onNotify={notify}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsView
            locale={locale}
            onNavigate={navigate}
            onDataChanged={() => void loadCoreSummary()}
            notify={notify}
          />
        )}

        {activeTab === 'audit-logs' && (
          <AuditLogsView
            locale={locale}
            workspace={workspace}
            loading={workspaceLoading}
            onRefresh={() => void loadCoreSummary()}
          />
        )}
      </AdminLayout>

      <ToastHost toasts={toasts} onDismiss={dismissToast} />
    </>
  )
}
