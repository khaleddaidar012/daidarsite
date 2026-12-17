import {storefrontUrl} from '../../../matjari/src/services/storefront-url'
import type {
  AuditRow,
  CustomerOverviewPayload,
  DomainRequestRow,
  DomainSettingsPayload,
  EmployeeRenewalRequestRow,
  EntitlementRow,
  HubCatalog,
  HubCustomerWithSubs,
  HubOrder,
  HubRelease,
  HubTransferRequest,
  ServiceSubscriptionRow,
  StoreAnalyticsPayload,
  StoreFunnelPayload,
  FunnelRange,
  StoreMerchantDetail,
  StorePaymentRequestRow,
  WorkspacePayload,
} from './types'

async function requestJson<T>(url: string, options: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string> | undefined),
  }
  if (options.body !== undefined && !(options.body instanceof FormData) && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json'
  }
  const res = await fetch(url, {
    cache: 'no-store',
    ...options,
    headers,
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    throw new Error(data?.error || data?.message || `HTTP ${res.status}`)
  }
  return data as T
}

export const adminApi = {
  // ---- Ecosystem Workspace & Customers ----
  getWorkspace(page = 1, signal?: AbortSignal) {
    return requestJson<WorkspacePayload>(`/api/ecosystem/admin/workspace?page=${page}`, { signal })
  },
  getCustomerOverview(id: string) {
    return requestJson<CustomerOverviewPayload>(`/api/ecosystem/admin/customer?id=${encodeURIComponent(id)}`)
  },
  deactivateCustomer(id: string) {
    return requestJson<{ success: boolean }>(`/api/ecosystem/admin/customer?id=${encodeURIComponent(id)}`, {
      method: 'DELETE',
      body: '{}',
    })
  },
  getEcosystemAdmin() {
    return requestJson<{ users: any[]; entitlements: EntitlementRow[]; audit: AuditRow[] }>('/api/ecosystem/admin')
  },
  updateEntitlement(payload: {
    operation_id: string
    system: 'store' | 'hub' | 'flow' | string
    resource_id: string
    action: 'renew' | 'suspend'
    months?: number
  }) {
    return requestJson<{ success: boolean }>('/api/ecosystem/admin/entitlements', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  },
  linkServiceOwnership(customer_id: string, resource_id: string) {
    return requestJson<{ success: boolean }>('/api/ecosystem/admin/service-links', {
      method: 'POST',
      body: JSON.stringify({ customer_id, resource_id }),
    })
  },
  getEcosystemConfig() {
    return requestJson<{ google?: boolean; hubOrigin?: string; storeOrigin?: string }>('/api/ecosystem/config')
  },
  logout() {
    return requestJson<any>('/api/ecosystem/logout', { method: 'POST', body: '{}' })
  },

  // ---- Stores & Domains (/api/ecosystem/admin/store/...) ----
  async getMerchants(opts?: { deleted?: boolean; includeDeleted?: boolean }): Promise<StoreMerchantDetail[]> {
    const qs = opts?.deleted ? '?deleted=1' : opts?.includeDeleted ? '?include_deleted=1' : ''
    const data = await requestJson<{ merchants?: StoreMerchantDetail[] }>(`/api/ecosystem/admin/store/admin/merchants${qs}`)
    return data.merchants || []
  },
  async getStoreAnalytics(): Promise<StoreAnalyticsPayload> {
    const data = await requestJson<{ analytics?: StoreAnalyticsPayload }>('/api/ecosystem/admin/store/admin/analytics')
    if (!data.analytics) throw new Error('Missing store analytics')
    return data.analytics
  },
  async getStoreFunnel(range: FunnelRange = '30d', includeTest = false): Promise<StoreFunnelPayload | null> {
    const qs = new URLSearchParams({ range, ...(includeTest ? { include_test: '1' } : {}) })
    const data = await requestJson<{ funnel?: StoreFunnelPayload }>(`/api/ecosystem/admin/store/admin/funnel?${qs}`)
    return data.funnel || null
  },
  saveCampaignSpend(payload: { source: string; campaign: string; day: string; spend_piasters: number }) {
    return requestJson<{ success: boolean }>('/api/ecosystem/admin/store/admin/funnel/spend', {
      method: 'POST', body: JSON.stringify(payload),
    })
  },
  async getMarketingAnalytics(params: {
    range?: FunnelRange
    source?: string
    campaign?: string
    device?: string
    internal?: 'exclude' | 'only' | 'include'
    includeTest?: boolean
  } = {}) {
    const qs = new URLSearchParams()
    if (params.range) qs.set('range', params.range)
    if (params.source && params.source !== 'all') qs.set('source', params.source)
    if (params.campaign && params.campaign !== 'all') qs.set('campaign', params.campaign)
    if (params.device && params.device !== 'all') qs.set('device', params.device)
    if (params.internal) qs.set('internal', params.internal)
    if (params.includeTest) qs.set('include_test', '1')
    const data = await requestJson<{ report?: any }>(`/api/ecosystem/admin/store/admin/marketing-analytics?${qs}`)
    return data.report || null
  },
  classifyMarketingAccount(payload: { user_id: string; classification: string; note?: string }) {
    return requestJson<{ success: boolean }>('/api/ecosystem/admin/store/admin/marketing-analytics/classify', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  },
  saveCampaignAnalytics(payload: {
    source: string
    campaign: string
    day: string
    spend_piasters: number
    impressions?: number | null
    clicks?: number | null
    meta_leads?: number | null
    notes?: string
  }) {
    return requestJson<{ success: boolean }>('/api/ecosystem/admin/store/admin/marketing-analytics/campaign', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  },
  getPaidStoreRevenue() {
    return requestJson<{ active_paid_stores: number; monthly_piastres: number }>('/api/ecosystem/admin/store/paid-revenue')
  },
  createMerchant(payload: {
    store_name: string
    activity_type: string
    whatsapp_number: string
    email?: string
    username: string
    password: string
    currency?: string
    plan_name?: string
    duration_months?: number
    price?: number
    activate_trial?: boolean
  }) {
    return requestJson<{ success: boolean; merchant: StoreMerchantDetail }>('/api/ecosystem/admin/store/admin/merchants', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  },
  activateStoreTrial(storeId: string) {
    return requestJson<{ success: boolean; subscription: StoreMerchantDetail['subscription'] }>(
      `/api/ecosystem/admin/store/admin/merchants/${encodeURIComponent(storeId)}/activate-trial`,
      { method: 'POST', body: '{}' }
    )
  },
  extendStoreTrial(storeId: string, days: number, reason: string) {
    return requestJson<{ success: boolean; subscription: StoreMerchantDetail['subscription'] }>(
      `/api/ecosystem/admin/store/admin/merchants/${encodeURIComponent(storeId)}/extend-trial`,
      { method: 'POST', body: JSON.stringify({ days, reason }) }
    )
  },
  softDeleteStore(storeId: string, confirm_name: string, reason?: string) {
    return requestJson<{ success: boolean; store_id: string; deleted_at: string; retention_until: string }>(
      `/api/ecosystem/admin/store/admin/merchants/${encodeURIComponent(storeId)}/soft-delete`,
      { method: 'POST', body: JSON.stringify({ confirm_name, reason }) }
    )
  },
  restoreStore(storeId: string) {
    return requestJson<{ success: boolean; store_id: string; is_active: number; effective_status: string }>(
      `/api/ecosystem/admin/store/admin/merchants/${encodeURIComponent(storeId)}/restore`,
      { method: 'POST', body: '{}' }
    )
  },
  toggleStoreStatus(storeId: string) {
    return requestJson<{ success: boolean; is_active: number }>(
      `/api/ecosystem/admin/store/admin/merchants/${encodeURIComponent(storeId)}/toggle-status`,
      { method: 'PUT', body: '{}' }
    )
  },
  cancelStoreSubscription(storeId:string){return requestJson<{success:boolean}>(`/api/ecosystem/admin/store/admin/merchants/${encodeURIComponent(storeId)}/cancel-subscription`,{method:'POST',body:'{}'})},
  renewStoreSubscription(storeId: string, months: number) {
    return requestJson<{ success: boolean; subscription: StoreMerchantDetail['subscription'] }>(
      `/api/ecosystem/admin/store/admin/merchants/${encodeURIComponent(storeId)}/renew-subscription`,
      { method: 'POST', body: JSON.stringify({ months }) }
    )
  },
  async getStorePaymentRequests(): Promise<StorePaymentRequestRow[]> {
    const data = await requestJson<{ requests?: StorePaymentRequestRow[] }>(
      '/api/ecosystem/admin/store/admin/subscription-requests'
    )
    return data.requests || []
  },
  async getStorePaymentProofBlob(id: string): Promise<Blob> {
    const res = await fetch(
      `/api/ecosystem/admin/store/admin/subscription-requests/${encodeURIComponent(id)}/proof`,
      { cache: 'no-store' }
    )
    if (!res.ok) throw new Error('تعذر تحميل إيصال التحويل')
    return res.blob()
  },
  reviewStorePaymentRequest(id: string, status: 'approved' | 'rejected') {
    return requestJson<{ success: boolean }>(
      `/api/ecosystem/admin/store/admin/subscription-requests/${encodeURIComponent(id)}/review`,
      { method: 'POST', body: JSON.stringify({ status }) }
    )
  },
  async getEmployeeRenewalRequests(): Promise<EmployeeRenewalRequestRow[]> {
    const data = await requestJson<{ requests?: EmployeeRenewalRequestRow[] }>(
      '/api/ecosystem/admin/store/admin/employee-renewal-requests'
    )
    return data.requests || []
  },
  async getEmployeeRenewalProofBlob(id: string): Promise<Blob> {
    const res = await fetch(
      `/api/ecosystem/admin/store/admin/employee-renewal-requests/${encodeURIComponent(id)}/proof`,
      { cache: 'no-store' }
    )
    if (!res.ok) throw new Error('تعذر تحميل إيصال التجديد')
    return res.blob()
  },
  reviewEmployeeRenewalRequest(id: string, status: 'approved' | 'rejected') {
    return requestJson<{ success: boolean }>(
      `/api/ecosystem/admin/store/admin/employee-renewal-requests/${encodeURIComponent(id)}/review`,
      { method: 'POST', body: JSON.stringify({ status }) }
    )
  },

  // ---- Domains ----
  async getDomainRequests(): Promise<DomainRequestRow[]> {
    const data = await requestJson<{ requests?: DomainRequestRow[] }>('/api/ecosystem/admin/store/admin/domains/requests')
    return data.requests || []
  },
  getDomainSettings() {
    return requestJson<DomainSettingsPayload>('/api/ecosystem/admin/store/admin/domains/settings')
  },
  saveDomainSettings(settings: { usd_egp: number; margin_egp: number; rate_date: string }) {
    return requestJson<{ success: boolean }>('/api/ecosystem/admin/store/admin/domains/settings', {
      method: 'PUT',
      body: JSON.stringify(settings),
    })
  },
  domainRequestAction(
    id: string,
    action: 'proof' | 'review' | 'check' | 'purchased' | 'link' | 'verify',
    body?: Record<string, unknown>
  ) {
    return requestJson<any>(
      `/api/ecosystem/admin/store/admin/domains/requests/${encodeURIComponent(id)}/${action}`,
      action === 'proof'
        ? { method: 'GET' }
        : { method: 'POST', body: JSON.stringify(body || {}) }
    )
  },
  getExistingDomainLinks(storeId: string) {
    return requestJson<{ links: Array<{ domain: string; status: string }> }>(
      `/api/ecosystem/admin/store/admin/domains/existing?store_id=${encodeURIComponent(storeId)}`
    )
  },
  existingDomainAction(payload: {
    domain: string
    store_id: string
    source_request_id?: string
    action: 'link' | 'verify'
  }) {
    return requestJson<{ status: string }>('/api/ecosystem/admin/store/admin/domains/existing', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  },
  getStoreShortLink(storeId: string) {
    return requestJson<{ slug: string }>(
      `/api/ecosystem/admin/store/admin/domains/short-link?store_id=${encodeURIComponent(storeId)}`
    )
  },
  saveStoreShortLink(store_id: string, slug: string) {
    return requestJson<{ success?: boolean; slug?: string }>('/api/ecosystem/admin/store/admin/domains/short-link', {
      method: 'PUT',
      body: JSON.stringify({ store_id, slug }),
    })
  },

  // ---- Hub Catalog, Orders, Releases, Transfers, Manual Subs, Services ----
  async getHubCatalog(): Promise<HubCatalog> {
    const data = await requestJson<{ catalog: HubCatalog }>('/api/ecosystem/admin/hub/hub-catalog')
    return data.catalog
  },
  saveHubCatalog(catalog: HubCatalog) {
    return requestJson<{ success: boolean; catalog: HubCatalog }>('/api/ecosystem/admin/hub/hub-catalog', {
      method: 'POST',
      body: JSON.stringify({ catalog }),
    })
  },
  async getHubOrders(status?: string): Promise<HubOrder[]> {
    const q = status ? `?status=${encodeURIComponent(status)}` : ''
    const data = await requestJson<{ orders?: HubOrder[] }>(`/api/ecosystem/admin/hub/hub-orders${q}`)
    return data.orders || []
  },
  reviewHubOrder(id: string, action: 'approve' | 'reject' | 'request-info', reason?: string) {
    return requestJson<{ success: boolean; status: string }>('/api/ecosystem/admin/hub/hub-orders', {
      method: 'POST',
      body: JSON.stringify({ id, action, reason: reason || '' }),
    })
  },
  async getHubReleases(): Promise<HubRelease[]> {
    const data = await requestJson<{ releases?: HubRelease[] }>('/api/ecosystem/admin/hub/hub-releases')
    return data.releases || []
  },
  publishHubRelease(id: string, published: boolean) {
    return requestJson<{ success: boolean }>('/api/ecosystem/admin/hub/hub-release-publish', {
      method: 'POST',
      body: JSON.stringify({ id, published }),
    })
  },
  uploadHubReleaseWithProgress(
    version: string,
    file: File,
    onProgress: (info: { loaded: number; total: number; percent: number; bytesPerSec: number }) => void
  ): Promise<{ success: boolean; id: string; version: string }> {
    return new Promise((resolve, reject) => {
      const form = new FormData()
      form.append('version', version)
      form.append('file', file)
      const xhr = new XMLHttpRequest()
      const startedAt = Date.now()
      xhr.open('POST', '/api/ecosystem/admin/hub/hub-releases', true)
      xhr.upload.onprogress = (ev) => {
        if (!ev.lengthComputable) return
        const elapsed = Math.max((Date.now() - startedAt) / 1000, 0.2)
        onProgress({
          loaded: ev.loaded,
          total: ev.total,
          percent: Math.min(100, Math.round((ev.loaded / ev.total) * 100)),
          bytesPerSec: ev.loaded / elapsed,
        })
      }
      xhr.onerror = () => reject(new Error('انقطع الاتصال أثناء رفع ملف الإصدار. تحقق من الشبكة وأعد المحاولة.'))
      xhr.onabort = () => reject(new Error('تم إلغاء رفع الإصدار.'))
      xhr.onload = () => {
        let parsed: any = {}
        try {
          parsed = JSON.parse(xhr.responseText || '{}')
        } catch {
          parsed = {}
        }
        if (xhr.status >= 200 && xhr.status < 300) {
          onProgress({ loaded: file.size, total: file.size, percent: 100, bytesPerSec: file.size })
          resolve(parsed)
        } else {
          reject(new Error(parsed?.error || `تعذر رفع الإصدار (HTTP ${xhr.status})`))
        }
      }
      xhr.send(form)
    })
  },
  async getHubTransfers(): Promise<HubTransferRequest[]> {
    const data = await requestJson<{ requests?: HubTransferRequest[] }>('/api/ecosystem/admin/hub/hub-transfers')
    return data.requests || []
  },
  reviewHubTransfer(id: string, action: 'approve' | 'reject', reason?: string) {
    return requestJson<{ success: boolean }>('/api/ecosystem/admin/hub/hub-transfers', {
      method: 'POST',
      body: JSON.stringify({ id, action, reason: reason || '' }),
    })
  },
  async getHubCustomers(q = ''): Promise<HubCustomerWithSubs[]> {
    const query = q ? `?q=${encodeURIComponent(q)}` : ''
    const data = await requestJson<{ customers?: HubCustomerWithSubs[] }>(`/api/ecosystem/admin/hub/hub-customers${query}`)
    return data.customers || []
  },
  createManualHubSubscription(payload: {
    operationKey: string
    userId: string
    productId: string
    activityId: string
    period: 'monthly' | 'yearly'
    addons: string[]
    renewalSubscriptionId: string | null
    amountReceived: number
  }) {
    return requestJson<{ success: boolean; orderId: string; subscriptionId: string }>(
      '/api/ecosystem/admin/hub/hub-manual-subscriptions',
      { method: 'POST', body: JSON.stringify(payload) }
    )
  },
  async getServiceSubscriptions(): Promise<ServiceSubscriptionRow[]> {
    const data = await requestJson<{ subscriptions?: ServiceSubscriptionRow[] }>(
      '/api/ecosystem/admin/hub/service-subscriptions'
    )
    return data.subscriptions || []
  },
  createServiceSubscription(payload: {
    operation_key: string
    customer_name: string
    phone: string
    hours: number
    start_hour: number
    start_date: string
    months: number
    payment_method: string
    note: string
    payment_received: boolean
    amount_received_piasters: number
  }) {
    return requestJson<{ success: boolean; id: string }>('/api/ecosystem/admin/hub/service-subscriptions', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  },
  cancelServiceSubscription(id: string) {
    return requestJson<{ success: boolean }>('/api/ecosystem/admin/hub/service-subscriptions', {
      method: 'POST',
      body: JSON.stringify({ action: 'cancel', id }),
    })
  },
}

export function buildStorefrontUrl(storeId: string): string {
  return storefrontUrl(storeId)
}
