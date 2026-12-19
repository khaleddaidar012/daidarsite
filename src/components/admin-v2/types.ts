import type { FunnelRange } from '../../../shared/funnel-analytics'
export type { FunnelRange } from '../../../shared/funnel-analytics'

export const ADMIN_TABS = [
  'overview',
  'analytics',
  'customers',
  'stores',
  'domains',
  'systems',
  'releases',
  'licenses',
  'services',
  'subscriptions',
  'payments',
  'requests',
  'pricing',
  'partners',
  'settings',
  'audit-logs',
] as const

export type AdminTab = (typeof ADMIN_TABS)[number]

export const ADMIN_SUBROUTES = ADMIN_TABS.filter((tab): tab is Exclude<AdminTab, 'overview'> => tab !== 'overview')

export function normalizeAdminTab(raw?: string | null): AdminTab {
  if (!raw || raw === 'home' || raw === 'dashboard') return 'overview'
  if (raw === 'audit') return 'audit-logs'
  return (ADMIN_TABS as readonly string[]).includes(raw) ? (raw as AdminTab) : 'overview'
}

export type AdminLocale = 'ar' | 'en'

export interface AdminUserAccount {
  user: {
    id: string
    name: string
    email: string
    platform_admin?: boolean
  }
  entitlements?: Array<{
    system: string
    resource_id: string
    status: string
    plan: string
    expires_at?: number | null
  }>
}

export interface WorkspaceCounts {
  customers: number
  stores: number
  systems: number
  pending: number
  active: number
  expired: number
}

export interface UnifiedCustomerRow {
  id: string
  email: string
  name: string
  active: number
  created_at: number
  linked_systems?: string[]
  store_count?: number
  entitlement_count?: number
}

export interface LegacyStoreCustomerRow {
  id: string
  username: string
  email: string | null
  store_id: string | null
  is_active: number
  created_at: string
  linked: boolean
}

export interface LegacyHubCustomerRow {
  id: string
  email: string
  name: string
  active: number
  created_at: number
  linked: boolean
}

export interface WorkspaceStoreRow {
  id: string
  name: string
  activity_type: string
  whatsapp_number: string
  is_active: number
  created_at: string
  plan_name: string | null
  sub_status: string | null
  end_date: string | null
}

export interface WorkspaceRequestRow {
  id: string
  order_number: string
  status: string
  created_at: number
  email: string
  name: string
  snapshot?: Record<string, any> | string
}

export interface AuditRow {
  id?: string
  actor: string
  action: string
  entity: string
  detail: string
  created_at: number
  source?: 'ecosystem' | 'hub'
}

export interface ServiceLinkRow {
  id: string
  system: string
  resource_id: string
  user_id: string
  status: string
  plan: string
  updated_at?: number
}

export interface StorePaymentRequestRow {
  id: string
  store_id: string
  user_id?: string
  features_json?: string
  monthly_total?: number
  annual_total?: number
  due_now: number
  status: 'pending' | 'approved' | 'rejected'
  created_at: string
  reviewed_at?: string | null
  store_name: string
  username: string
}

export interface EmployeeRenewalRequestRow {
  id: string
  store_id: string
  employee_name: string
  employee_email: string
  months: number
  proof_mime?: string
  source_payment_request_id?: string | null
  source_payment_status?: 'pending' | 'approved' | 'rejected' | null
  source_payment_due_now?: number | null
  status: 'pending' | 'approved' | 'rejected'
  created_at: string
  reviewed_at?: string | null
  store_name: string
  username?: string
}

export interface WorkspacePayload {
  page: number
  page_size: number
  counts: WorkspaceCounts
  customers: UnifiedCustomerRow[]
  store_customers: LegacyStoreCustomerRow[]
  hub_customers: LegacyHubCustomerRow[]
  stores: WorkspaceStoreRow[]
  requests: WorkspaceRequestRow[]
  audit: AuditRow[]
  links: ServiceLinkRow[]
  store_requests: StorePaymentRequestRow[]
}

export interface CustomerOverviewPayload {
  user?: { id: string; name: string; email: string }
  services: Array<{
    id: string
    kind: string
    name: string
    plan: string
    status: string
    payment_status?: string
    starts_at?: number | string | null
    expires_at?: number | string | null
    url?: string
  }>
  orders: Array<{
    id: string
    order_number?: string
    title?: string
    kind?: string
    status: string
    total?: number | null
    created_at?: number | string
  }>
  unavailable?: string[]
}

export interface StoreMerchantDetail {
  store: {
    id: string
    name: string
    activity_type: string
    whatsapp_number: string
    currency?: string
    bio?: string
    facebook_url?: string
    logo_data?: string
    is_active: number
    effective_status?: string
    is_paid_subscription?: boolean
    needs_upgrade?: boolean
    plan_name?: string
    trial_eligible?: boolean
    is_deleted?: boolean
    deleted_at?: string | null
    retention_until?: string | null
    delete_reason?: string | null
    theme_id?: string
    created_at?: string
    updated_at?: string
  }
  user: {
    id: string
    username: string
    email?: string
    role: string
    store_id?: string | null
    is_active: number
    created_at?: string
  }
  subscription: {
    id: string
    store_id: string
    plan_name: string
    status: string
    start_date: string | null
    end_date: string | null
    price: number
    is_paid?: boolean
    is_trial?: boolean
    trial_source?: string
    remaining_days?: number | null
    remaining_hours?: number | null
    plan_tier?: 'free' | 'trial' | 'paid'
    notes?: string
    created_at?: string
  }
  productCount?: number
  effective_status?: string
  is_deleted?: boolean
  deleted_at?: string | null
  retention_until?: string | null
  delete_reason?: string | null
  trial_eligible?: boolean
}

export interface StoreAnalyticsPayload {
  totalOrders: number
  totalProducts: number
  monthMap: Record<string, number>
}

export interface StoreFunnelStage {
  event: string
  label_ar: string
  label_en: string
  authoritative: 'client' | 'server'
  count: number
  denominator: number
  conversion_pct: number | null
  dropoff_pct: number | null
  comparison_warning?: boolean
}

export interface StoreFunnelPayload {
  range: FunnelRange
  growth?: import('./views/GrowthDashboard').GrowthData | null
  include_test: boolean
  denominator_definition: string
  stages: StoreFunnelStage[]
  utm_campaigns: Array<{
    utm_source: string
    utm_medium?: string
    utm_campaign: string
    events: number
    stores_created: number
    paid_activated: number
  }>
  excluded: {
    internal: number
    demo: number
    test: number
  }
  window?: { from: string; to: string; timezone: string; rolling_hours: number | null; chart_from: string; granularity: 'hour' | 'day' }
  totals?: { events: number; ui_events: number; server_events: number; previous_events: number | null; stores_created: number; first_real_orders: number; paid_activated: number }
  timeline?: Array<{ at: string; events: number; stores_created: number; paid_activated: number }>
  recent_events?: Array<{ event_name: string; source: string; created_at: string }>
}

export interface DomainRequestRow {
  id: string
  store_id: string
  domain: string
  store_name?: string
  status: string
  total_piasters: number
  quote_expires: number
  note?: string
  registration_usd?: string
  usd_egp?: number
  margin_egp?: number
  renewal_estimate_piasters?: number
  created_at?: number | string
}

export interface DomainSettingsPayload {
  connected?: boolean
  routing?: boolean
  project?: string
  settings: {
    usd_egp: number
    margin_egp: number
    rate_date: string
  }
}

export interface HubProduct {
  id: string
  nameAr: string
  nameEn?: string
  descriptionAr?: string
  available: boolean
  status?: string
}

export interface HubActivity {
  id: string
  nameAr: string
  nameEn?: string
}

export interface HubModule {
  id: string
  nameAr: string
  nameEn?: string
  descriptionAr?: string
  essential: boolean
  availableFor: string[]
  requires: string[]
  conflicts: string[]
  monthlyPrice: number | null
  yearlyPrice: number | null
  priceStatus: 'approved' | 'draft' | string
}

export interface HubCatalog {
  products: HubProduct[]
  activities: HubActivity[]
  modules: HubModule[]
  billing: {
    monthly: number
    yearly: number
    currency: string
  }
  commercialEnabled: boolean
}

export interface HubRelease {
  id: string
  version: string
  filename: string
  published: number
  created_at: number
}

export interface HubOrder {
  id: string
  order_number: string
  user_id: string
  email: string
  name: string
  status: string
  snapshot: Record<string, any>
  created_at: number
  updated_at?: number
  reviewed_at?: number | null
  proof_requested_at?: number | null
  rejection_reason?: string | null
  admin_note?: string | null
}

export interface HubTransferRequest {
  id: string
  subscription_id: string
  user_id: string
  email: string
  name: string
  reason: string
  status: string
  subscription_status: string
  created_at: number
  decided_at?: number | null
}

export interface HubCustomerWithSubs {
  id: string
  email: string
  name: string
  subscriptions: Array<{
    id: string
    user_id: string
    product_id: string
    status: string
    snapshot: Record<string, any>
    starts_at: number | null
    expires_at: number | null
    created_at: number
  }>
}

export interface ServiceSubscriptionRow {
  id: string
  customer_name: string
  phone: string
  hours: number
  start_hour: number
  end_hour: number
  start_date: string
  end_date: string
  months: number
  monthly_price_piasters: number
  total_piasters: number
  payment_method: string
  payment_status: string
  status: string
  note?: string
  created_by?: string
  created_at: number
}

export interface EntitlementRow {
  system: string
  resource_id: string
  user_id: string
  status: string
  plan: string
  starts_at?: number | null
  expires_at?: number | null
  updated_at?: number
}

export interface ToastItem {
  id: string
  type: 'success' | 'error' | 'info' | 'warning'
  title: string
  description?: string
}

export interface PendingNotifications {
  signatures?: Record<string, string>
  storePayments: number
  employeeRenewals: number
  domainRequests: number
  hubOrders: number
  deviceTransfers: number
  expiringStores: number
  total: number
}
