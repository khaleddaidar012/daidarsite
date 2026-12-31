import type { StoreThemeId } from '../../../shared/store-themes';
import type { ProductBadgeId } from '../../../shared/product-badges';
export type { StoreThemeId, ProductBadgeId };

export type UserRole = 'super_admin' | 'merchant' | 'store_staff';

export interface User {
  id: string;
  username: string;
  email?: string;
  password?: string;
  role: UserRole;
  store_id?: string | null;
  is_active: number;
  created_at?: string;
}

export type SubscriptionStatus = 'active' | 'trial' | 'awaiting_activation' | 'scheduled' | 'unsubscribed' | 'expired' | 'suspended' | 'cancelled';

export interface Subscription {
  id: string;
  store_id: string;
  plan_name: string;
  status: SubscriptionStatus;
  start_date: string | null;
  end_date: string | null;
  price: number;
  is_paid?: boolean;
  is_trial?: boolean;
  trial_source?: string;
  plan_tier?: 'free' | 'trial' | 'paid';
  remaining_days?: number | null;
  remaining_hours?: number | null;
  trial_expired?: boolean;
  trial_warning?: boolean;
  notes?: string;
  created_at?: string;
  updated_at?: string;
}

export type SubscriptionFeatureKey = 'main_store' | 'protection_bundle' | 'custom_domain' | 'backups' | 'whatsapp_management' | 'phone_notifications';
export type SubscriptionPaymentStatus = 'pending' | 'approved' | 'rejected';
export interface SubscriptionPaymentRequest {
  id: string;
  store_id: string;
  user_id: string;
  features_json: string;
  monthly_total: number;
  annual_total: number;
  due_now: number;
  status: SubscriptionPaymentStatus;
  created_at: string;
  reviewed_at?: string | null;
  store_name: string;
  username: string;
}

export interface EmployeeStoreRenewalRequest {
  id: string;
  store_id: string;
  employee_name: string;
  employee_email: string;
  months: number;
  proof_mime: string;
  source_payment_request_id?: string | null;
  source_payment_status?: 'pending' | 'approved' | 'rejected' | null;
  source_payment_due_now?: number | null;
  status: 'pending' | 'approved' | 'rejected';
  created_at: string;
  reviewed_at?: string | null;
  store_name: string;
  username?: string;
}

export interface Store {
  id: string;
  name: string;
  activity_type: string;
  whatsapp_number: string;
  currency: string;
  bio: string;
  facebook_url: string;
  logo_data?: string;
  hero_enabled?: 0 | 1;
  hero_title?: string;
  hero_product_id?: string | null;
  is_active: number;
  is_demo?: boolean;
  effective_status?: string;
  is_paid_subscription?: boolean;
  needs_upgrade?: boolean;
  plan_name?: string;
  trial_eligible?: boolean;
  is_deleted?: boolean;
  deleted_at?: string | null;
  retention_until?: string | null;
  theme_id?: StoreThemeId;
  created_at?: string;
  updated_at?: string;
}

export interface MerchantDetail {
  store: Store;
  user: User;
  subscription: Subscription;
  productCount?: number;
  effective_status?: string;
}

export const cartKey = (p:Product) => p.variant_id ? JSON.stringify([p.id,p.variant_id]) : p.id;
export interface Product {
  variant_id?: string;
  variants?: {id:string;name:string;price:number;inStock:boolean}[];
  id: string;
  store_id: string;
  name: string;
  description: string;
  price: number;
  category: string;
  image_data: string; // Primary image (mirrors images[0] || '') in Cloudflare D1
  images?: string[]; // Ordered gallery up to plan limit (default 3)
  is_available: number; // 1 or 0
  badge?: ProductBadgeId | null;
  badge_date?: string | null;
  effective_badge?: ProductBadgeId | null;
  created_at?: string;
  updated_at?: string;
}

export interface TrafficStats {
  totalVisits: number;
  todayVisits: number;
  yesterdayVisits?: number;
  growthRate?: number;
  devices: Array<{ device: string; count: number; percentage?: number }>;
  recent: Array<{ id: string; visited_at: string; device: string; referrer: string; page: string }>;
  daily: Array<{
    day: string;
    count: number;
    date?: string;
    active?: boolean;
    dayNumber?: string;
    shortDate?: string;
    fullFormatted?: string;
  }>;
  rangeVisits?: number;
  dailyAverage?: number;
  peakDay?: { count: number; fullFormatted?: string; date?: string; day?: string };
  ordersSummary?: {
    total_orders: number;
    total_revenue: number;
  };
  productsSummary?: {
    total_products: number;
    available_products: number;
  };
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export type OrderStatus = 'new' | 'contacted' | 'preparing' | 'shipped' | 'delivered' | 'cancelled';

export interface StoreOrder {
  id: string;
  store_id: string;
  customer_name: string;
  customer_phone: string;
  customer_address?: string;
  items_json: string;
  notes?: string;
  total_price: number;
  status: OrderStatus | 'completed_via_whatsapp';
  created_at: string;
}

export interface CustomerOrder {
  store_id?: string;
  customer_name: string;
  customer_phone: string;
  customer_address?: string;
  notes?: string;
  items: CartItem[];
  total_price: number;
  client_request_id?: string;
  is_test?: boolean;
  utm?: Record<string, string>;
  coupon_code?: string;
  recovery_token?: string;
}


// --- feat/304-product-reviews ---
export type ReviewHideReasonCategory = 'spam' | 'abusive' | 'unrelated' | 'privacy' | 'fraud';

export interface ProductReviewSummary {
  average_rating: number;
  published_count: number;
  distribution?: Record<1 | 2 | 3 | 4 | 5, number>;
}

export interface PublicProductReview {
  id: string;
  product_id: string;
  rating: number;
  comment: string;
  reviewer_label: string;
  verified_purchase: true;
  merchant_reply: string;
  merchant_replied_at: string | null;
  created_at: string;
}

export interface MerchantProductReview extends PublicProductReview {
  store_id: string;
  product_name?: string;
  status: 'published' | 'hidden';
  is_reported: number;
  report_reason: string;
  hide_reason_category: string;
  hide_reason_note: string;
  updated_at?: string;
}

export interface ReviewAuditLog {
  id: string;
  review_id: string;
  actor_id: string;
  actor_role: string;
  action: string;
  reason_category: string;
  note: string;
  created_at: string;
}

// --- feat/305-merchant-branding ---
export interface StoreBrandingSettings {
  eligible: boolean;
  hide_daidar_branding_requested: boolean;
  hide_daidar_branding_effective: boolean;
  fallback_active: boolean;
  custom_footer_text: string;
  plan_id: 'basic' | 'silver' | 'gold' | null;
}

// --- feat/306-merchant-custom-seo ---
export interface StoreSeoSettings {
  store_id: string;
  seo_title_ar: string;
  seo_description_ar: string;
  seo_title_en: string;
  seo_description_en: string;
  og_image_url: string;
  allow_indexing: number;
  gsc_verification_token: string;
  updated_at?: string;
}

export interface StoreSeoBundle {
  base_url: string;
  seo: StoreSeoSettings;
  meta_ar: {
    title: string;
    description: string;
    canonical: string;
    robots: string;
    json_ld: Record<string, unknown>;
  };
  meta_en: {
    title: string;
    description: string;
    canonical: string;
    robots: string;
    json_ld: Record<string, unknown>;
  };
  redirects_count: number;
}

// --- feat/272-store-promotions ---
export interface StoreCoupon {
  id: string;
  store_id: string;
  code: string;
  discount_type: 'fixed' | 'percent';
  discount_value: number;
  min_order_amount: number;
  max_discount_amount: number | null;
  max_uses: number | null;
  uses_count: number;
  starts_at: string | null;
  ends_at: string | null;
  excluded_product_ids_json: string;
  is_active: number;
  created_at?: string;
}

export interface CouponValidationResponse {
  valid: boolean;
  error?: string;
  code?: string;
  subtotal: number;
  eligible_subtotal: number;
  discount_amount: number;
  final_total: number;
}

// --- feat/308-merchant-api-access ---
export interface MerchantApiKeyItem {
  id: string;
  name: string;
  key_prefix: string;
  scopes: string[];
  rate_limit_per_min: number;
  last_used_at: string | null;
  revoked_at: string | null;
  created_at: string;
}

export interface MerchantWebhookItem {
  id: string;
  target_url: string;
  events: string[];
  is_active: number;
  failure_count: number;
  last_status_code: number | null;
  last_error: string;
  created_at: string;
}

// --- feat/275-abandoned-carts ---
export interface AbandonedCartRecord {
  id: string;
  customer_name: string;
  customer_phone: string;
  consent_contact: boolean;
  opted_out: boolean;
  items: Array<{ product_id: string; name: string; price: number; quantity: number }>;
  snapshot_total: number;
  status: 'open' | 'recovered' | 'opted_out' | 'expired';
  reminder_count: number;
  max_reminders: number;
  last_reminder_at: string | null;
  recovered_order_id: string | null;
  recovery_source: '' | 'reminder_click' | 'organic';
  recovery_token: string;
  reminder_eligible: boolean;
  reminder_block_reason: string;
  updated_at: string;
}

export interface AbandonedCartStats {
  total_carts: number;
  eligible_for_reminder: number;
  recovered_via_reminder: number;
  recovered_organic: number;
  opted_out_count: number;
  attribution_window_days: number;
}

// --- feat/293-294-merchant-crm ---
export interface MerchantCrmContact {
  id: string;
  store_id: string;
  full_name: string;
  phone: string;
  phone_normalized: string;
  email: string;
  source: string;
  consent_contact: number;
  assigned_to: string;
  notes: string;
  created_at: string;
}

export type MerchantCrmStage = 'lead' | 'contacted' | 'qualified' | 'proposal' | 'won' | 'lost';

export interface MerchantCrmDeal {
  id: string;
  store_id: string;
  contact_id: string;
  contact_name?: string;
  contact_phone?: string;
  contact_consent?: number;
  linked_order_id?: string | null;
  title: string;
  stage: MerchantCrmStage;
  expected_value: number;
  paid_revenue: number;
  owner_id: string;
  next_action: string;
  due_at: string | null;
  loss_reason: string;
  closed_at: string | null;
  created_at: string;
}

export interface MerchantCrmDealsSummary {
  total_deals: number;
  pipeline_expected_value: number;
  confirmed_paid_revenue: number;
}

export interface MerchantCrmStageLog {
  id: string;
  store_id: string;
  deal_id: string;
  event_type: string;
  from_value: string;
  to_value: string;
  actor_id: string;
  note: string;
  created_at: string;
}

export interface MerchantCrmFollowup {
  id: string;
  store_id: string;
  deal_id: string;
  contact_id: string;
  owner_id: string;
  title: string;
  due_at: string;
  status: 'pending' | 'completed' | 'cancelled' | string;
  idempotency_key?: string | null;
  created_at: string;
}

export interface MerchantCrmDuplicateSuggestion {
  existing_contact_id: string;
  full_name: string;
  phone: string;
  source: string;
}

// --- feat/163-store-staff-seats ---
export type StoreStaffPermission =
  | 'orders:view'
  | 'orders:manage'
  | 'products:view'
  | 'products:manage'
  | 'crm:view'
  | 'crm:export'
  | 'settings:view';

export interface StoreStaffMember {
  id: string;
  store_id: string;
  user_id: string;
  full_name: string;
  email: string;
  permissions: StoreStaffPermission[];
  status: 'active' | 'disabled' | 'removed';
  seat_slot: number | null;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface StoreStaffEntitlement {
  plan_id: string;
  plan_name_ar: string;
  plan_name_en: string;
  seat_limit: number;
  is_paid_active: boolean;
  active_seats: number;
  remaining_seats: number;
  owner_excluded_from_seats: boolean;
}

export interface StoreStaffAuditLog {
  id: string;
  staff_id: string;
  action: string;
  actor_id: string;
  details: Record<string, unknown>;
  created_at: string;
}

// --- feat/164-product-csv-import ---
export interface CsvImportPreviewRow {
  row_number: number;
  status: 'valid' | 'duplicate_skipped' | 'error';
  errors: string[];
  data: {
    name: string;
    price: number;
    category: string;
    description: string;
    is_available: 0 | 1;
  };
}

export interface CsvImportPreviewResult {
  plan_id: string;
  can_commit: boolean;
  active_product_limit: number;
  current_active_products: number;
  remaining_active_quota: number;
  summary: {
    total_rows: number;
    valid_rows: number;
    duplicate_rows: number;
    error_rows: number;
  };
  rows: CsvImportPreviewRow[];
}

export interface CsvImportCommitResult {
  import_id: string;
  imported_count: number;
  skipped_duplicates_count: number;
  rejected_count: number;
  created_product_ids: string[];
}

// --- feat/165-166-sales-reports-order-export ---
export interface StoreSalesReport {
  plan_id: string;
  currency: string;
  range: {
    from: string;
    to: string;
    timezone: string;
    status: string;
  };
  methodology: {
    timezone: string;
    included_in_gross_sales: string[];
    included_in_delivered_revenue: string[];
    excluded_from_sales: string[];
  };
  metrics: {
    total_orders: number;
    non_cancelled_orders: number;
    delivered_orders: number;
    cancelled_orders: number;
    gross_sales: number;
    delivered_revenue: number;
    cancelled_value: number;
    average_order_value: number;
    total_items_sold: number;
  };
  status_breakdown: Record<OrderStatus, { count: number; total_value: number }>;
  daily_series: Array<{
    date: string;
    orders_count: number;
    gross_sales: number;
    delivered_revenue: number;
    cancelled_count: number;
  }>;
  top_products: Array<{
    product_id: string;
    name: string;
    units_sold: number;
    revenue: number;
  }>;
}

// --- feat/295-296-d-booking ---
export type BookingStatus = 'pending' | 'confirmed' | 'cancelled' | 'attended' | 'no_show';

export interface BookingService {
  id: string;
  store_id: string;
  title: string;
  description: string;
  duration_minutes: number;
  buffer_minutes: number;
  price: number;
  staff_name: string;
  branch_name: string;
  timezone: string;
  is_active: number;
}

export interface BookingAppointment {
  id: string;
  store_id: string;
  service_id: string;
  service_title?: string;
  staff_name: string;
  branch_name: string;
  timezone: string;
  slot_date: string;
  start_time_local: string;
  end_time_local: string;
  start_utc_ms: number;
  end_utc_ms: number;
  customer_name: string;
  customer_phone: string;
  notes: string;
  status: BookingStatus;
  crm_linked_contact_id?: string | null;
  created_at: string;
}

export interface BookingAuditLog {
  id: string;
  appointment_id: string;
  action: string;
  from_status: string;
  to_status: string;
  actor_type: string;
  note: string;
  created_at: string;
}
