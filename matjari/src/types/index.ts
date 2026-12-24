import type { StoreThemeId } from '../../../shared/store-themes';
import type { ProductBadgeId } from '../../../shared/product-badges';
export type { StoreThemeId, ProductBadgeId };

export type UserRole = 'super_admin' | 'merchant';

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

export interface Product {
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
}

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
