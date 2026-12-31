import { Store, Product, TrafficStats, CustomerOrder, OrderStatus, StoreOrder, User, Subscription, MerchantDetail, SubscriptionPaymentRequest, EmployeeStoreRenewalRequest, StoreThemeId, MerchantCrmContact, MerchantCrmDeal, MerchantCrmDealsSummary, MerchantCrmStage, MerchantCrmStageLog, MerchantCrmFollowup, MerchantCrmDuplicateSuggestion, StoreStaffAuditLog, StoreStaffEntitlement, StoreStaffMember, StoreStaffPermission, CsvImportCommitResult, CsvImportPreviewResult, StoreSalesReport, BookingAppointment, BookingAuditLog, BookingService, BookingStatus } from '../types';
import type { StorePlanId } from '../../lib/subscription-plans';



function readStoredReferralCode(): string | undefined {
  if (typeof window === 'undefined') return undefined;
  try {
    const val = localStorage.getItem('matjari:ref_code') || '';
    return val.trim() ? val.trim().toUpperCase() : undefined;
  } catch {
    return undefined;
  }
}

export function createStoreApi(API_BASE = '/api/store') {
  return {
    async domainRequest(path: string, method = 'GET', body?: unknown): Promise<any> {
      const res = await fetch(`${API_BASE}/${path}`, { method, cache: 'no-store', headers: { 'Content-Type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'تعذر إتمام طلب الدومين');
      return data;
    },
    async session(): Promise<{ user: User; store: Store | null; subscription: Subscription | null } | null> {
      const res = await fetch(`${API_BASE}/auth/session`, { cache: 'no-store' });
      if (res.status === 401) return null;
      if (!res.ok) throw new Error('تعذر التحقق من تسجيل الدخول');
      return res.json();
    },
    async logout(): Promise<void> {
      const res = await fetch(`${API_BASE}/auth/logout`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
      if (!res.ok) throw new Error('تعذر تسجيل الخروج. حاول مرة أخرى.');
    },
    async logoutHubSession(): Promise<void> {
      const res = await fetch('/api/ecosystem/logout', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
      if (!res.ok) throw new Error('تعذر تسجيل الخروج من دعيدر هب. حاول مرة أخرى.');
    },
    // 1. Authentication
    async login(username: string, password: string, linkIdentity = false): Promise<{
      user: User;
      store: Store | null;
      subscription: Subscription | null;
    }> {
      const res = await fetch(`${API_BASE}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password, link_identity: linkIdentity }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'فشل تسجيل الدخول');
      }
      return {
        user: data.user,
        store: data.store,
        subscription: data.subscription,
      };
    },

    // 1.5. Merchant Self Registration
    async registerMerchant(merchantData: {
      store_name: string;
      activity_type: string;
      whatsapp_number: string;
      currency?: string;
      email: string;
      username?: string;
      password: string;
      theme_id?: StoreThemeId;
      referral_code?: string;
    }): Promise<{
      user: User;
      store: Store | null;
      subscription: Subscription | null;
    }> {
      const res = await fetch(`${API_BASE}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...merchantData,
          referral_code: merchantData.referral_code || readStoredReferralCode(),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'فشل تسجيل حساب المتجر');
      }
      return {
        user: data.user,
        store: data.store,
        subscription: data.subscription,
      };
    },

    // 2. Super Admin: Merchants Management
    async getMerchants(): Promise<MerchantDetail[]> {
      const res = await fetch(`${API_BASE}/admin/merchants`);
      if (!res.ok) throw new Error('فشل جلب قائمة المتاجر');
      const data = await res.json();
      return data.merchants || [];
    },

    async createMerchant(merchantData: {
      store_name: string;
      activity_type: string;
      whatsapp_number: string;
      currency?: string;
      email?: string;
      username: string;
      password: string;
      plan_name?: string;
      duration_months?: number;
      price?: number;
      activate_trial?: boolean;
    }): Promise<MerchantDetail> {
      const res = await fetch(`${API_BASE}/admin/merchants`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(merchantData),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'فشل إنشاء حساب التاجر');
      }
      return data.merchant;
    },

    async toggleMerchantStatus(storeId: string): Promise<number> {
      const res = await fetch(`${API_BASE}/admin/merchants/${storeId}/toggle-status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: '{}',
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'فشل تحديث حالة المتجر');
      }
      return data.is_active;
    },

    async deleteStore(storeId: string): Promise<void> {
      const res = await fetch(`${API_BASE}/admin/merchants/${storeId}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'فشل حذف المتجر');
      }
    },

    async renewSubscription(storeId: string, months: number = 12): Promise<Subscription> {
      const res = await fetch(`${API_BASE}/admin/merchants/${storeId}/renew-subscription`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ months }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'فشل تجديد الاشتراك');
      }
      return data.subscription;
    },

    async getAdminAnalytics(): Promise<{ totalOrders: number; totalProducts: number; monthMap: Record<string, number> }> {
      const res = await fetch(`${API_BASE}/admin/analytics`);
      const data = await res.json();
      if (!res.ok || !data.analytics) throw new Error(data.error || 'تعذر تحميل مؤشرات المتاجر');
      return data.analytics;
    },

    // 3. Store info & settings
    async getStores(): Promise<Store[]> {
      const res = await fetch(`${API_BASE}/stores`);
      if (!res.ok) throw new Error('Failed to fetch stores');
      const data = await res.json();
      return data.stores || [];
    },

    async getStore(storeId?: string): Promise<Store | null> {
      const query = storeId ? `?id=${encodeURIComponent(storeId)}` : '';
      const res = await fetch(`${API_BASE}/store${query}`);
      if (!res.ok) throw new Error('Failed to fetch store');
      const data = await res.json();
      return data.store;
    },

    async checkStoreSlug(slug: string): Promise<{ available: boolean; slug: string; error?: string; error_en?: string }> {
      const res = await fetch(`${API_BASE}/slug-check?slug=${encodeURIComponent(slug)}`, { cache: 'no-store' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'تعذر التحقق من توفر الرابط');
      return data;
    },

    async createStore(storeData: {
      name: string;
      activity_type?: string;
      whatsapp_number?: string;
      slug?: string;
      logo_data?: string;
      theme_id?: StoreThemeId;
      client_request_id?: string;
      referral_code?: string;
    }): Promise<{ store_id?: string; slug?: string; already_exists?: boolean }> {
      const res = await fetch(`${API_BASE}/auth/create-store`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...storeData,
          referral_code: storeData.referral_code || readStoredReferralCode(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'تعذر إنشاء المتجر. تحقق من الاتصال وحاول مرة أخرى.');
      }
      return data;
    },

    async getStoreReferralSummary(lang: 'ar' | 'en' = 'ar') {
      const res = await fetch(`${API_BASE}/referrals/summary?lang=${lang}`, { cache: 'no-store' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) throw new Error(data.error || 'تعذر تحميل بيانات الدعوات');
      return data.summary;
    },

    async updateStoreTheme(themeId: StoreThemeId): Promise<StoreThemeId> {
      const res = await fetch(`${API_BASE}/theme`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ theme_id: themeId }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'تعذر حفظ ثيم المتجر. حاول مرة أخرى.');
      }
      return data.theme_id as StoreThemeId;
    },

  async updateStoreLogo(logoData: string): Promise<string> {
    const res = await fetch(`${API_BASE}/logo`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ logo_data: logoData }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.success) {
      throw new Error(data.error || 'تعذر حفظ شعار المتجر. حاول مرة أخرى.');
    }
    return typeof data.logo_data === 'string' ? data.logo_data : '';
  },

    async activateFreeStore(): Promise<void> {
      const res = await fetch(`${API_BASE}/auth/activate-free`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: '{}',
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) throw new Error(data.error || 'تعذر تفعيل الاشتراك المجاني. حاول مرة أخرى.');
    },

    async publishStoreTrial(consent = true): Promise<{ store: Store; subscription: Subscription; already_active?: boolean }> {
      const res = await fetch(`${API_BASE}/trial/publish`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ consent }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) throw new Error(data.error || 'تعذر نشر المتجر وبدء الفترة التجريبية.');
      return { store: data.store, subscription: data.subscription, already_active: data.already_active };
    },

    async createSubscriptionPaymentRequest(planId: StorePlanId, proof: string, themeId?: StoreThemeId): Promise<{ id: string; status: 'pending'; monthly_total: number; annual_total: number; due_now: number }> {
      const res = await fetch(`${API_BASE}/subscription-requests`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ plan_id: planId, proof, theme_id: themeId }) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) throw new Error(data.error || 'تعذر إرسال طلب الاشتراك');
      return data.request;
    },

    async getKashierConfig(): Promise<{ enabled: boolean; mode: 'test' | 'live'; allowed_methods: string }> {
      const res = await fetch(`${API_BASE}/payments/kashier/config`, { cache: 'no-store' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        return { enabled: false, mode: 'test', allowed_methods: 'card,wallet' };
      }
      return {
        enabled: Boolean(data.enabled),
        mode: data.mode === 'live' ? 'live' : 'test',
        allowed_methods: typeof data.allowed_methods === 'string' ? data.allowed_methods : 'card,wallet',
      };
    },

    async createKashierSession(payload: {
      plan_id: StorePlanId;
      months: number;
      theme_id?: StoreThemeId;
      locale?: 'ar' | 'en';
    }): Promise<{
      orderId: string;
      kashierSessionId: string;
      sessionUrl: string;
      mode: 'test' | 'live';
      amount: number;
      currency: string;
      months: number;
    }> {
      const res = await fetch(`${API_BASE}/payments/kashier/session`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success || typeof data.sessionUrl !== 'string') {
        throw new Error(data.error || 'تعذر إنشاء جلسة الدفع الإلكتروني. حاول مرة أخرى.');
      }
      return {
        orderId: data.orderId,
        kashierSessionId: data.kashierSessionId,
        sessionUrl: data.sessionUrl,
        mode: data.mode === 'live' ? 'live' : 'test',
        amount: Number(data.amount || 0),
        currency: String(data.currency || 'EGP'),
        months: Number(data.months || payload.months || 1),
      };
    },

    async verifyKashierPayment(orderId: string): Promise<{
      status: string;
      activated: boolean;
      already_activated?: boolean;
      subscription_id?: string;
      raw_status?: string;
      mode?: 'test' | 'live';
    }> {
      const res = await fetch(`${API_BASE}/payments/kashier/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ order_id: orderId }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'تعذر التحقق من حالة الدفع الإلكتروني.');
      }
      return {
        status: String(data.status || 'pending'),
        activated: Boolean(data.activated),
        already_activated: Boolean(data.already_activated),
        subscription_id: typeof data.subscription_id === 'string' ? data.subscription_id : undefined,
        raw_status: typeof data.raw_status === 'string' ? data.raw_status : undefined,
        mode: data.mode === 'live' ? 'live' : 'test',
      };
    },

    async getSubscriptionPaymentRequests(): Promise<SubscriptionPaymentRequest[]> {
      const res = await fetch(`${API_BASE}/admin/subscription-requests`, { cache: 'no-store' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) throw new Error(data.error || 'تعذر تحميل طلبات الاشتراك');
      return data.requests || [];
    },

    async getSubscriptionPaymentProof(id: string): Promise<Blob> {
      const res = await fetch(`${API_BASE}/admin/subscription-requests/${encodeURIComponent(id)}/proof`, { cache: 'no-store' });
      if (!res.ok) throw new Error('تعذر تحميل إيصال التحويل');
      return res.blob();
    },

    async reviewSubscriptionPaymentRequest(id: string, status: 'approved' | 'rejected'): Promise<void> {
      const res = await fetch(`${API_BASE}/admin/subscription-requests/${encodeURIComponent(id)}/review`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status }) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) throw new Error(data.error || 'تعذرت مراجعة طلب الاشتراك');
    },

    async getEmployeeStoreRenewalRequests(): Promise<EmployeeStoreRenewalRequest[]> {
      const res = await fetch(`${API_BASE}/admin/employee-renewal-requests`, { cache: 'no-store' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) throw new Error(data.error || 'تعذر تحميل طلبات التجديد');
      return data.requests || [];
    },

    async getEmployeeStoreRenewalProof(id: string): Promise<Blob> {
      const res = await fetch(`${API_BASE}/admin/employee-renewal-requests/${encodeURIComponent(id)}/proof`, { cache: 'no-store' });
      if (!res.ok) throw new Error('تعذر تحميل إيصال التجديد');
      return res.blob();
    },

    async reviewEmployeeStoreRenewalRequest(id: string, status: 'approved' | 'rejected'): Promise<void> {
      const res = await fetch(`${API_BASE}/admin/employee-renewal-requests/${encodeURIComponent(id)}/review`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status }) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) throw new Error(data.error || 'تعذرت مراجعة طلب التجديد');
    },

    async saveStore(storeData: Partial<Store>): Promise<Store> {
      const res = await fetch(`${API_BASE}/store`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(storeData),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save store');
      return data.store;
    },

    // 4. Products for specific store
    async getProducts(storeId?: string): Promise<Product[]> {
      const query = storeId ? `?store_id=${encodeURIComponent(storeId)}` : '';
      const res = await fetch(`${API_BASE}/products${query}`);
      if (!res.ok) throw new Error('Failed to fetch products');
      const data = await res.json();
      return data.products;
    },

    async createProduct(product: Omit<Product, 'id' | 'created_at' | 'updated_at'> & { dedupe?: boolean }): Promise<Product> {
      const res = await fetch(`${API_BASE}/products`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(product),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) throw new Error(data.error || 'تعذر حفظ المنتج. تحقق من بياناته وحاول مرة أخرى.');
      return data.product;
    },

    async updateProduct(id: string, product: Partial<Product>): Promise<Product> {
      const res = await fetch(`${API_BASE}/products/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(product),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) throw new Error(data.error || 'تعذر تعديل المنتج. حاول مرة أخرى.');
      return data.product;
    },

    async deleteProduct(id: string): Promise<void> {
      const res = await fetch(`${API_BASE}/products/${id}`, {
        method: 'DELETE',
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) throw new Error(data.error || 'تعذر حذف المنتج. حاول مرة أخرى.');
    },

    // 5. Orders
    async getOrders(storeId?: string): Promise<StoreOrder[]> {
      const query = storeId ? `?store_id=${encodeURIComponent(storeId)}` : '';
      const res = await fetch(`${API_BASE}/orders${query}`);
      if (!res.ok) throw new Error(res.status === 401 ? 'انتهت الجلسة. سجل دخولك مرة أخرى.' : 'تعذر تحميل الطلبات. حاول مرة أخرى.');
      const data = await res.json();
      return data.orders || [];
    },

    async recordOrder(order: CustomerOrder): Promise<{ orderId: string; total_price?: number; status?: string; is_test?: boolean; deduplicated?: boolean }> {
      const res = await fetch(`${API_BASE}/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(order),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success || typeof data.orderId !== 'string') throw new Error(data.error || 'تعذر تسجيل الطلب. حاول مرة أخرى.');
      return {
        orderId: data.orderId,
        total_price: typeof data.total_price === 'number' ? data.total_price : undefined,
        status: typeof data.status === 'string' ? data.status : undefined,
        is_test: Boolean(data.is_test),
        deduplicated: Boolean(data.deduplicated),
      };
    },

    async trackOrderStatus(orderId: string, storeId: string): Promise<{ orderId: string; status: string; total_price: number; item_count: number; created_at: string; is_test?: boolean }> {
      const query = new URLSearchParams({ id: orderId, store_id: storeId });
      const res = await fetch(`${API_BASE}/orders/track?${query}`, { cache: 'no-store' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success || !data.order) throw new Error(data.error || 'تعذر متابعة حالة الطلب');
      return data.order;
    },

    async updateOrderStatus(orderId: string, storeId: string, status: OrderStatus): Promise<void> {
      const query = new URLSearchParams({ id: orderId, store_id: storeId });
      const res = await fetch(`${API_BASE}/orders?${query}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) throw new Error(data.error || 'تعذر تحديث حالة الطلب. حاول مرة أخرى.');
    },

    // 6. Diagnostic & Traffic
    async getTrafficStats(storeId?: string, range: string = '7days'): Promise<TrafficStats> {
      try {
        const params = new URLSearchParams();
        if (storeId) params.append('store_id', storeId);
        if (range) params.append('range', range);
        const query = params.toString() ? `?${params.toString()}` : '';
        const res = await fetch(`${API_BASE}/stats${query}`);
        if (!res.ok) return { totalVisits: 0, todayVisits: 0, devices: [], recent: [], daily: [] };
        const data = await res.json();
        return data.stats || { totalVisits: 0, todayVisits: 0, devices: [], recent: [], daily: [] };
      } catch {
        return { totalVisits: 0, todayVisits: 0, devices: [], recent: [], daily: [] };
      }
    },

    async recordVisit(referrer?: string, storeId?: string, device?: string): Promise<void> {
      try {
        await fetch(`${API_BASE}/visit`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ referrer, store_id: storeId, device }),
        });
      } catch { }
    },

    async simulateVisit(storeId?: string): Promise<TrafficStats> {
      const res = await fetch(`${API_BASE}/simulate-visit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ store_id: storeId }),
      });
      const data = await res.json();
      return data.stats;
    },

    async simulateOrder(storeId?: string): Promise<any> {
      const res = await fetch(`${API_BASE}/simulate-order`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ store_id: storeId }),
      });
      const data = await res.json();
      return data;
    },

    async resetStats(storeId?: string): Promise<void> {
      await fetch(`${API_BASE}/reset-stats`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ store_id: storeId }),
      });
    },

    async getD1Status(): Promise<any> {
      const res = await fetch(`${API_BASE}/d1-status`);
      return res.json();
    },

    // --- feat/304-product-reviews ---
    // Product Reviews (Task 304)
    async getStoreReviewSummaries(
      storeId: string
    ): Promise<Record<string, { average_rating: number; published_count: number }>> {
      const res = await fetch(`${API_BASE}/stores/${encodeURIComponent(storeId)}/review-summaries`, {
        cache: 'no-store',
      });
      if (!res.ok) return {};
      const data = await res.json().catch(() => ({}));
      return data.summaries || {};
    },

    async getProductReviews(storeId: string, productId: string): Promise<{
      summary: {
        average_rating: number;
        published_count: number;
        distribution: Record<1 | 2 | 3 | 4 | 5, number>;
      };
      reviews: import('../types').PublicProductReview[];
    }> {
      const res = await fetch(
        `${API_BASE}/stores/${encodeURIComponent(storeId)}/products/${encodeURIComponent(productId)}/reviews`,
        { cache: 'no-store' }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'تعذر تحميل التقييمات');
      }
      return {
        summary: data.summary,
        reviews: data.reviews || [],
      };
    },

    async submitProductReview(
      storeId: string,
      productId: string,
      payload: {
        order_id: string;
        customer_phone: string;
        rating: number;
        comment?: string;
      }
    ): Promise<{
      review: import('../types').PublicProductReview;
      summary: {
        average_rating: number;
        published_count: number;
        distribution: Record<1 | 2 | 3 | 4 | 5, number>;
      };
    }> {
      const res = await fetch(
        `${API_BASE}/stores/${encodeURIComponent(storeId)}/products/${encodeURIComponent(productId)}/reviews`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'تعذر إرسال التقييم');
      }
      return {
        review: data.review,
        summary: data.summary,
      };
    },

    async reportProductReview(storeId: string, reviewId: string, reason: string): Promise<void> {
      const res = await fetch(
        `${API_BASE}/stores/${encodeURIComponent(storeId)}/reviews/${encodeURIComponent(reviewId)}/report`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ reason }),
        }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'تعذر إرسال البلاغ');
      }
    },

    async getMerchantReviews(
      storeId: string,
      status: 'all' | 'published' | 'hidden' | 'reported' = 'all'
    ): Promise<{
      stats: {
        total_count: number;
        published_count: number;
        hidden_count: number;
        reported_count: number;
        average_rating: number;
      };
      reviews: import('../types').MerchantProductReview[];
    }> {
      const res = await fetch(
        `${API_BASE}/stores/${encodeURIComponent(storeId)}/reviews?status=${encodeURIComponent(status)}`,
        { cache: 'no-store' }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'تعذر تحميل تقييمات المتجر');
      }
      return {
        stats: data.stats,
        reviews: data.reviews || [],
      };
    },

    async moderateMerchantReview(
      storeId: string,
      reviewId: string,
      payload:
        | { action: 'hide'; reason_category: import('../types').ReviewHideReasonCategory; note: string }
        | { action: 'restore'; note?: string }
        | { action: 'reply'; reply: string }
        | { action: 'dismiss_report'; note?: string }
    ): Promise<{
      review: import('../types').MerchantProductReview;
      product_summary: import('../types').ProductReviewSummary;
    }> {
      const res = await fetch(
        `${API_BASE}/stores/${encodeURIComponent(storeId)}/reviews/${encodeURIComponent(reviewId)}/moderate`,
        {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'تعذر تنفيذ إجراء المراجعة');
      }
      return {
        review: data.review,
        product_summary: data.product_summary,
      };
    },

    async getReviewAuditLogs(
      storeId: string,
      reviewId: string
    ): Promise<import('../types').ReviewAuditLog[]> {
      const res = await fetch(
        `${API_BASE}/stores/${encodeURIComponent(storeId)}/reviews/${encodeURIComponent(reviewId)}/audit`,
        { cache: 'no-store' }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'تعذر تحميل سجل المراجعة');
      }
      return data.logs || [];
    },

    // --- feat/305-merchant-branding ---
    // Merchant Branding Entitlement (Task 305)
    async getStoreBranding(storeId: string): Promise<import('../types').StoreBrandingSettings | null> {
      const res = await fetch(`${API_BASE}/stores/${encodeURIComponent(storeId)}/branding`, {
        cache: 'no-store',
      });
      if (!res.ok) return null;
      const data = await res.json().catch(() => ({}));
      return data.branding || null;
    },

    async updateStoreBranding(
      storeId: string,
      payload: { hide_daidar_branding: boolean; custom_footer_text?: string }
    ): Promise<import('../types').StoreBrandingSettings> {
      const res = await fetch(`${API_BASE}/stores/${encodeURIComponent(storeId)}/branding`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'تعذر حفظ إعدادات العلامة التجارية');
      }
      return data.branding;
    },

    // --- feat/306-merchant-custom-seo ---
    // Store Custom SEO (Task 306)
    async getStoreSeo(storeId: string): Promise<import('../types').StoreSeoBundle | null> {
      const res = await fetch(`${API_BASE}/stores/${encodeURIComponent(storeId)}/seo`, {
        cache: 'no-store',
      });
      if (!res.ok) return null;
      const data = await res.json().catch(() => ({}));
      if (!data.success) return null;
      return {
        base_url: data.base_url,
        seo: data.seo,
        meta_ar: data.meta_ar,
        meta_en: data.meta_en,
        redirects_count: data.redirects_count || 0,
      };
    },

    async updateStoreSeo(
      storeId: string,
      payload: {
        seo_title_ar?: string;
        seo_description_ar?: string;
        seo_title_en?: string;
        seo_description_en?: string;
        og_image_url?: string;
        allow_indexing?: boolean;
        gsc_verification_token?: string;
      }
    ): Promise<import('../types').StoreSeoBundle> {
      const res = await fetch(`${API_BASE}/stores/${encodeURIComponent(storeId)}/seo`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'تعذر حفظ إعدادات محركات البحث');
      }
      return {
        base_url: data.base_url,
        seo: data.seo,
        meta_ar: data.meta_ar,
        meta_en: data.meta_en,
        redirects_count: data.redirects_count || 0,
      };
    },

    // --- feat/272-store-promotions ---
    // Store Promotions & Coupons (Task 272)
    async validateCoupon(
      storeId: string,
      code: string,
      items: Array<{ product_id: string; variant_id?:string; quantity: number }>
    ): Promise<import('../types').CouponValidationResponse> {
      const res = await fetch(`${API_BASE}/stores/${encodeURIComponent(storeId)}/coupons/validate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, items }),
      });
      const data = await res.json().catch(() => ({ valid: false, error: 'تعذر التحقق من الكوبون' }));
      return data;
    },

    async getStoreCoupons(storeId: string): Promise<import('../types').StoreCoupon[]> {
      const res = await fetch(`${API_BASE}/stores/${encodeURIComponent(storeId)}/coupons`, {
        cache: 'no-store',
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) throw new Error(data.error || 'تعذر تحميل الكوبونات');
      return data.coupons || [];
    },

    async createStoreCoupon(
      storeId: string,
      payload: {
        code: string;
        discount_type: 'fixed' | 'percent';
        discount_value: number;
        min_order_amount?: number;
        max_discount_amount?: number | null;
        max_uses?: number | null;
        starts_at?: string | null;
        ends_at?: string | null;
        excluded_product_ids?: string[];
      }
    ): Promise<import('../types').StoreCoupon> {
      const res = await fetch(`${API_BASE}/stores/${encodeURIComponent(storeId)}/coupons`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) throw new Error(data.error || 'تعذر إنشاء الكوبون');
      return data.coupon;
    },

    async toggleStoreCoupon(storeId: string, couponId: string, isActive: boolean): Promise<import('../types').StoreCoupon> {
      const res = await fetch(
        `${API_BASE}/stores/${encodeURIComponent(storeId)}/coupons/${encodeURIComponent(couponId)}`,
        {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ is_active: isActive }),
        }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) throw new Error(data.error || 'تعذر تحديث الكوبون');
      return data.coupon;
    },

    async deleteStoreCoupon(storeId: string, couponId: string): Promise<void> {
      const res = await fetch(
        `${API_BASE}/stores/${encodeURIComponent(storeId)}/coupons/${encodeURIComponent(couponId)}`,
        { method: 'DELETE' }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) throw new Error(data.error || 'تعذر حذف الكوبون');
    },

    // --- feat/308-merchant-api-access ---
    // Merchant REST API Keys & Signed Webhooks (Task 308)
    async getDeveloperKeys(storeId: string): Promise<import('../types').MerchantApiKeyItem[]> {
      const res = await fetch(`${API_BASE}/stores/${encodeURIComponent(storeId)}/developer/keys`, { cache: 'no-store' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) throw new Error(data.error || 'تعذر تحميل مفاتيح API');
      return data.keys || [];
    },

    async createDeveloperKey(
      storeId: string,
      payload: { name: string; scopes: string[]; rate_limit_per_min?: number }
    ): Promise<{ api_key: string; key: import('../types').MerchantApiKeyItem }> {
      const res = await fetch(`${API_BASE}/stores/${encodeURIComponent(storeId)}/developer/keys`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) throw new Error(data.error || 'تعذر إنشاء مفتاح API');
      return { api_key: data.api_key, key: data.key };
    },

    async rotateDeveloperKey(storeId: string, keyId: string): Promise<{ api_key: string }> {
      const res = await fetch(
        `${API_BASE}/stores/${encodeURIComponent(storeId)}/developer/keys/${encodeURIComponent(keyId)}/rotate`,
        { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) throw new Error(data.error || 'تعذر تدوير المفتاح');
      return { api_key: data.api_key };
    },

    async revokeDeveloperKey(storeId: string, keyId: string): Promise<void> {
      const res = await fetch(
        `${API_BASE}/stores/${encodeURIComponent(storeId)}/developer/keys/${encodeURIComponent(keyId)}`,
        { method: 'DELETE' }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) throw new Error(data.error || 'تعذر إلغاء المفتاح');
    },

    async getDeveloperWebhooks(storeId: string): Promise<import('../types').MerchantWebhookItem[]> {
      const res = await fetch(`${API_BASE}/stores/${encodeURIComponent(storeId)}/developer/webhooks`, { cache: 'no-store' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) throw new Error(data.error || 'تعذر تحميل الـ Webhooks');
      return data.webhooks || [];
    },

    async createDeveloperWebhook(
      storeId: string,
      payload: { target_url: string; events: string[] }
    ): Promise<{ signing_secret: string; webhook: import('../types').MerchantWebhookItem }> {
      const res = await fetch(`${API_BASE}/stores/${encodeURIComponent(storeId)}/developer/webhooks`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) throw new Error(data.error || 'تعذر إضافة Webhook');
      return { signing_secret: data.signing_secret, webhook: data.webhook };
    },

    async deleteDeveloperWebhook(storeId: string, webhookId: string): Promise<void> {
      const res = await fetch(
        `${API_BASE}/stores/${encodeURIComponent(storeId)}/developer/webhooks/${encodeURIComponent(webhookId)}`,
        { method: 'DELETE' }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) throw new Error(data.error || 'تعذر حذف Webhook');
    },

    // --- feat/275-abandoned-carts ---
    // Abandoned Carts (Task 275)
    async captureAbandonedCart(
      storeId: string,
      payload: {
        customer_name?: string;
        customer_phone: string;
        consent_contact: boolean;
        items: Array<{ product_id: string; variant_id?:string; quantity: number }>;
      }
    ): Promise<{ cart_id?: string; recovery_token?: string } | null> {
      const res = await fetch(`${API_BASE}/stores/${encodeURIComponent(storeId)}/abandoned-carts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) return null;
      return res.json().catch(() => null);
    },

    async getAbandonedCarts(storeId: string): Promise<{
      stats: import('../types').AbandonedCartStats;
      carts: import('../types').AbandonedCartRecord[];
    }> {
      const res = await fetch(`${API_BASE}/stores/${encodeURIComponent(storeId)}/abandoned-carts`, {
        cache: 'no-store',
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) throw new Error(data.error || 'تعذر تحميل السلات المتروكة');
      return { stats: data.stats, carts: data.carts || [] };
    },

    async sendAbandonedCartReminder(
      storeId: string,
      cartId: string,
      idempotencyKey: string
    ): Promise<{ reminder_count: number; whatsapp_url?: string }> {
      const res = await fetch(
        `${API_BASE}/stores/${encodeURIComponent(storeId)}/abandoned-carts/${encodeURIComponent(cartId)}/remind`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ idempotency_key: idempotencyKey }),
        }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) throw new Error(data.error || 'تعذر إرسال التذكير');
      return { reminder_count: data.reminder_count || 0, whatsapp_url: data.whatsapp_url };
    },

    // --- feat/293-294-merchant-crm ---
    // 7. Merchant D CRM (Tasks 293 + 294)
    async getCrmContacts(storeId: string): Promise<MerchantCrmContact[]> {
      const res = await fetch(`${API_BASE}/stores/${encodeURIComponent(storeId)}/crm/contacts`, { cache: 'no-store' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) throw new Error(data.error || 'تعذر تحميل عملاء النشاط');
      return data.contacts || [];
    },

    async createCrmContact(
      storeId: string,
      payload: {
        full_name: string;
        phone: string;
        email?: string;
        source?: string;
        consent_contact?: boolean;
        assigned_to?: string;
        notes?: string;
        confirm_separate_record?: boolean;
      }
    ): Promise<{ contact?: MerchantCrmContact; duplicate_suggestion?: MerchantCrmDuplicateSuggestion; requires_manual_merge?: boolean; error?: string }> {
      const res = await fetch(`${API_BASE}/stores/${encodeURIComponent(storeId)}/crm/contacts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 409 && data.code === 'DUPLICATE_CONTACT_SUGGESTION') {
        return {
          duplicate_suggestion: data.duplicate_suggestion,
          requires_manual_merge: true,
          error: data.error,
        };
      }
      if (!res.ok || !data.success) throw new Error(data.error || 'تعذر حفظ بيانات العميل');
      return { contact: data.contact };
    },

    async exportCrmContacts(storeId: string): Promise<{ count: number; rows: Array<Record<string, unknown>> }> {
      const res = await fetch(`${API_BASE}/stores/${encodeURIComponent(storeId)}/crm/contacts/export`, { cache: 'no-store' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) throw new Error(data.error || 'ليس لديك صلاحية تصدير بيانات العملاء');
      return { count: Number(data.count || 0), rows: data.rows || [] };
    },

    async getCrmDeals(storeId: string): Promise<{ summary: MerchantCrmDealsSummary; deals: MerchantCrmDeal[] }> {
      const res = await fetch(`${API_BASE}/stores/${encodeURIComponent(storeId)}/crm/deals`, { cache: 'no-store' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) throw new Error(data.error || 'تعذر تحميل مراحل البيع');
      return {
        summary: data.summary || { total_deals: 0, pipeline_expected_value: 0, confirmed_paid_revenue: 0 },
        deals: data.deals || [],
      };
    },

    async createCrmDeal(
      storeId: string,
      payload: {
        contact_id: string;
        title: string;
        stage?: MerchantCrmStage;
        expected_value?: number;
        owner_id?: string;
        next_action?: string;
        due_at?: string | null;
        linked_order_id?: string;
      }
    ): Promise<MerchantCrmDeal> {
      const res = await fetch(`${API_BASE}/stores/${encodeURIComponent(storeId)}/crm/deals`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success || !data.deal) throw new Error(data.error || 'تعذر إنشاء فرصة البيع');
      return data.deal;
    },

    async updateCrmDeal(
      storeId: string,
      dealId: string,
      payload: {
        stage?: MerchantCrmStage;
        owner_id?: string;
        next_action?: string;
        due_at?: string | null;
        loss_reason?: string;
        paid_revenue?: number;
        note?: string;
      }
    ): Promise<{ deal: MerchantCrmDeal; cancelled_reminders: number }> {
      const res = await fetch(`${API_BASE}/stores/${encodeURIComponent(storeId)}/crm/deals/${encodeURIComponent(dealId)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success || !data.deal) throw new Error(data.error || 'تعذر تحديث فرصة البيع');
      return { deal: data.deal, cancelled_reminders: Number(data.cancelled_reminders || 0) };
    },

    async getCrmDealLogs(storeId: string, dealId: string): Promise<MerchantCrmStageLog[]> {
      const res = await fetch(
        `${API_BASE}/stores/${encodeURIComponent(storeId)}/crm/deals/${encodeURIComponent(dealId)}/logs`,
        { cache: 'no-store' }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) throw new Error(data.error || 'تعذر تحميل سجل التغييرات');
      return data.logs || [];
    },

    async getCrmFollowups(storeId: string): Promise<MerchantCrmFollowup[]> {
      const res = await fetch(`${API_BASE}/stores/${encodeURIComponent(storeId)}/crm/followups`, { cache: 'no-store' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) throw new Error(data.error || 'تعذر تحميل مواعيد المتابعة');
      return data.followups || [];
    },

    async createCrmFollowup(
      storeId: string,
      payload: { deal_id: string; title: string; due_at: string; idempotency_key?: string }
    ): Promise<{ followup: MerchantCrmFollowup; deduplicated?: boolean }> {
      const res = await fetch(`${API_BASE}/stores/${encodeURIComponent(storeId)}/crm/followups`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success || !data.followup) throw new Error(data.error || 'تعذر إضافة موعد المتابعة');
      return { followup: data.followup, deduplicated: Boolean(data.deduplicated) };
    },

    // --- feat/163-store-staff-seats ---
    // 7. Store Staff & Seat Limits (Task 163)
    async getStoreStaff(storeId: string): Promise<{
      entitlement: StoreStaffEntitlement;
      staff: StoreStaffMember[];
      audit_logs: StoreStaffAuditLog[];
    }> {
      const res = await fetch(`${API_BASE}/stores/${encodeURIComponent(storeId)}/staff`, { cache: 'no-store' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) throw new Error(data.error || 'تعذر تحميل بيانات موظفي المتجر');
      return {
        entitlement: data.entitlement,
        staff: data.staff || [],
        audit_logs: data.audit_logs || [],
      };
    },

    async createStoreStaff(
      storeId: string,
      payload: { full_name: string; email: string; password: string; permissions: StoreStaffPermission[] }
    ): Promise<StoreStaffMember> {
      const res = await fetch(`${API_BASE}/stores/${encodeURIComponent(storeId)}/staff`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success || !data.staff) throw new Error(data.error || 'تعذر إنشاء حساب الموظف');
      return data.staff;
    },

    async updateStoreStaff(
      storeId: string,
      staffId: string,
      payload: { full_name?: string; permissions?: StoreStaffPermission[]; status?: 'active' | 'disabled' }
    ): Promise<StoreStaffMember> {
      const res = await fetch(
        `${API_BASE}/stores/${encodeURIComponent(storeId)}/staff/${encodeURIComponent(staffId)}`,
        {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success || !data.staff) throw new Error(data.error || 'تعذر تحديث بيانات الموظف');
      return data.staff;
    },

    async removeStoreStaff(storeId: string, staffId: string): Promise<void> {
      const res = await fetch(
        `${API_BASE}/stores/${encodeURIComponent(storeId)}/staff/${encodeURIComponent(staffId)}`,
        { method: 'DELETE' }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) throw new Error(data.error || 'تعذر إزالة الموظف');
    },

    // --- feat/164-product-csv-import ---
    // 7. Product CSV Import (Task 164 - Silver/Gold)
    async previewProductCsvImport(
      storeId: string,
      csvText: string,
      duplicatePolicy: 'skip' | 'reject' = 'skip'
    ): Promise<CsvImportPreviewResult> {
      const res = await fetch(`${API_BASE}/stores/${encodeURIComponent(storeId)}/products/csv-import/preview`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ csv_text: csvText, duplicate_policy: duplicatePolicy }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) throw new Error(data.error || 'تعذرت معاينة ملف CSV');
      return data as CsvImportPreviewResult;
    },

    async commitProductCsvImport(
      storeId: string,
      csvText: string,
      duplicatePolicy: 'skip' | 'reject' = 'skip'
    ): Promise<CsvImportCommitResult> {
      const res = await fetch(`${API_BASE}/stores/${encodeURIComponent(storeId)}/products/csv-import/commit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ csv_text: csvText, duplicate_policy: duplicatePolicy }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) throw new Error(data.error || 'تعذر استيراد المنتجات من CSV');
      return data as CsvImportCommitResult;
    },

    // --- feat/297-d-analytics ---
    async getStoreAnalytics(
      storeId: string,
      params?: { range?: '7d' | '30d' | '90d'; from?: string; to?: string; source?: string }
    ): Promise<any> {
      const qs = new URLSearchParams();
      if (params?.range) qs.set('range', params.range);
      if (params?.from) qs.set('from', params.from);
      if (params?.to) qs.set('to', params.to);
      if (params?.source && params.source !== 'all') qs.set('source', params.source);
      const query = qs.toString() ? `?${qs.toString()}` : '';
      const res = await fetch(`${API_BASE}/stores/${encodeURIComponent(storeId)}/analytics${query}`, { cache: 'no-store' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'تعذر تحميل تحليلات النشاط');
      }
      return data;
    },

    trackStoreAnalyticsEvent(payload: {
      store_id: string;
      event_type: 'store_visit' | 'product_view' | 'add_to_cart' | 'checkout_started';
      product_id?: string;
      utm_source?: string;
      utm_campaign?: string;
      referrer?: string;
      session_id?: string;
    }): void {
      if (!payload.store_id) return;
      fetch(`${API_BASE}/analytics/event`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        keepalive: true,
      }).catch(() => {});
    },

    // --- feat/307-store-pixels ---
    async getStorePixels(storeId: string): Promise<any> {
      const res = await fetch(`${API_BASE}/stores/${encodeURIComponent(storeId)}/pixels`, { cache: 'no-store' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'تعذر تحميل إعدادات البكسل');
      return data.config;
    },

    async updateStorePixels(storeId: string, config: Record<string, unknown>): Promise<any> {
      const res = await fetch(`${API_BASE}/stores/${encodeURIComponent(storeId)}/pixels`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(config),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'تعذر حفظ إعدادات البكسل');
      return data.config;
    },

    async getStorePixelDebugEvents(storeId: string): Promise<any[]> {
      const res = await fetch(`${API_BASE}/stores/${encodeURIComponent(storeId)}/pixels/debug`, { cache: 'no-store' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'تعذر تحميل سجل أحداث التتبع');
      return data.events || [];
    },

    // --- feat/165-166-sales-reports-order-export ---
    // 7. Store Sales Reports & Order CSV Export (Tasks 165-166 - Gold Plan)
    async getStoreSalesReport(
      storeId: string,
      params?: { from?: string; to?: string; status?: string }
    ): Promise<StoreSalesReport> {
      const qs = new URLSearchParams();
      if (params?.from) qs.set('from', params.from);
      if (params?.to) qs.set('to', params.to);
      if (params?.status) qs.set('status', params.status);
      const query = qs.toString() ? `?${qs.toString()}` : '';
      const res = await fetch(`${API_BASE}/stores/${encodeURIComponent(storeId)}/reports/sales${query}`, { cache: 'no-store' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        const err = new Error(data.error || 'تعذر تحميل تقرير المبيعات') as Error & { code?: string };
        err.code = data.code;
        throw err;
      }
      return data as StoreSalesReport;
    },

    async exportStoreOrdersCsv(
      storeId: string,
      params?: { from?: string; to?: string; status?: string; q?: string }
    ): Promise<{ blob: Blob; filename: string }> {
      const qs = new URLSearchParams();
      if (params?.from) qs.set('from', params.from);
      if (params?.to) qs.set('to', params.to);
      if (params?.status) qs.set('status', params.status);
      if (params?.q) qs.set('q', params.q);
      const query = qs.toString() ? `?${qs.toString()}` : '';
      const res = await fetch(`${API_BASE}/stores/${encodeURIComponent(storeId)}/orders/export.csv${query}`, { cache: 'no-store' });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        const err = new Error(data.error || 'تعذر تصدير الطلبات إلى CSV') as Error & { code?: string };
        err.code = data.code;
        throw err;
      }
      const disposition = res.headers.get('Content-Disposition') || '';
      const match = disposition.match(/filename="([^"]+)"/);
      const filename = match?.[1] || `orders-${storeId}.csv`;
      return { blob: await res.blob(), filename };
    },

    // --- feat/295-296-d-booking ---
    // 7. D Booking Services & Appointments (Tasks 295-296)
    async getBookingServices(storeId: string): Promise<{ services: BookingService[]; holidays: Array<{ holiday_date: string; reason: string }> }> {
      const res = await fetch(`${API_BASE}/stores/${encodeURIComponent(storeId)}/booking/services`, { cache: 'no-store' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) throw new Error(data.error || 'تعذر تحميل خدمات الحجز');
      return { services: data.services || [], holidays: data.holidays || [] };
    },

    async createBookingService(
      storeId: string,
      payload: { title: string; duration_minutes: number; buffer_minutes?: number; price?: number; staff_name?: string; branch_name?: string; timezone?: string }
    ): Promise<BookingService> {
      const res = await fetch(`${API_BASE}/stores/${encodeURIComponent(storeId)}/booking/services`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success || !data.service) throw new Error(data.error || 'تعذر إنشاء خدمة الحجز');
      return data.service;
    },

    async getBookingAppointments(storeId: string): Promise<BookingAppointment[]> {
      const res = await fetch(`${API_BASE}/stores/${encodeURIComponent(storeId)}/booking/appointments`, { cache: 'no-store' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) throw new Error(data.error || 'تعذر تحميل الحجوزات');
      return data.appointments || [];
    },

    async updateBookingAppointment(
      storeId: string,
      appointmentId: string,
      payload: { status?: BookingStatus; date?: string; start_time?: string; note?: string }
    ): Promise<BookingAppointment> {
      const res = await fetch(
        `${API_BASE}/stores/${encodeURIComponent(storeId)}/booking/appointments/${encodeURIComponent(appointmentId)}`,
        {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success || !data.appointment) throw new Error(data.error || 'تعذر تحديث الحجز');
      return data.appointment;
    },

    async getBookingAppointmentLogs(storeId: string, appointmentId: string): Promise<BookingAuditLog[]> {
      const res = await fetch(
        `${API_BASE}/stores/${encodeURIComponent(storeId)}/booking/appointments/${encodeURIComponent(appointmentId)}/logs`,
        { cache: 'no-store' }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) throw new Error(data.error || 'تعذر تحميل سجل التغييرات');
      return data.logs || [];
    }
  };
}
export const api = createStoreApi();
