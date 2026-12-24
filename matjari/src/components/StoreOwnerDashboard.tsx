import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Store,
  Product,
  Subscription,
  User,
  OrderStatus,
  StoreOrder,
  StoreThemeId,
} from '../types';
import { api } from '../services/api';
import { OrderDetails } from './OrderDetails';
import { ProductsView } from './ProductsView';
import { SettingsView } from './SettingsView';
import { SubscriptionCheckout } from './SubscriptionCheckout';
import { DomainManager } from './DomainManager';
import { UpgradeBanner } from './UpgradeBanner';
import { StoreThemePicker } from './StoreThemePicker';
import { StoreLogoUploader } from './StoreLogoUploader';
import { PwaInstallButton } from './PwaInstallSheet';
import { StoreQrPrintModal } from './StoreQrPrintModal';
import { StoreReferralCard } from './StoreReferralCard';
import { SalesReportsView } from './SalesReportsView';
import { DEFAULT_STORE_THEME, resolveStoreThemeId } from '../../../shared/store-themes';
import { useLanguage } from '../context/LanguageContext';
import EcosystemPanel from '../../../shared/EcosystemPanel';
import FloatingWhatsAppButton from '../../../shared/FloatingWhatsAppButton';
import { buildDaidarSupportWhatsAppUrl, normalizeWhatsAppPhone } from '../../../shared/whatsapp';
import { storefrontUrl, preferredStorefrontUrl } from '../services/storefront-url';
import { trackMatjariEvent } from '../services/analytics';
import {
  displayStorePlan,
  freeStorePlanName,
  isPaidStoreSubscription,
  isTrialStoreSubscription,
  effectiveStoreStatus,
  parseSubscriptionTimestamp,
  trialStorePlanName,
  TRIAL_DURATION_DAYS,
} from '../../lib/store-status';
import {
  clearStoreDraft,
  normalizeSlugInput,
  readStoreDraft,
  suggestSlugFromStoreName,
  validateStoreSlug,
} from '../../../shared/store-draft';
import {
  Package,
  ShoppingBag,
  Settings,
  ExternalLink,
  Copy,
  Check,
  LogOut,
  RefreshCw,
  Home,
  CreditCard,
  Globe,
  Bell,
  Menu,
  Plus,
  Share2,
  X,
  Phone,
  Eye,
  Headphones,
  Layers,
  Wallet,
  Boxes,
  Download,
  TrendingUp,
  CheckCircle2,
  QrCode,
  User as UserIcon,
  Sparkles,
  Clock,
  ShieldCheck,
  ChevronDown,
} from 'lucide-react';

interface PwaInstallControls {
  isInstalled: boolean;
  isMobile: boolean;
  isOnline: boolean;
  onInstall: () => void;
}

interface Props {
  user: User;
  initialStore: Store | null;
  subscription: Subscription | null;
  initialTab?: Tab;
  onLogout: () => void;
  onPreviewStore: (id: string) => void;
  onBackToHome?: () => void;
  pwaInstall?: PwaInstallControls;
}

type Tab = 'overview' | 'products' | 'orders' | 'reports' | 'settings' | 'subscription' | 'domains';
type SeenOrders = { latestCreatedAt: string | null; idsAtLatest: string[] };

function ordersSnapshot(orders: StoreOrder[]): SeenOrders {
  const latestCreatedAt = orders.reduce<string | null>(
    (latest, order) => (!latest || order.created_at > latest ? order.created_at : latest),
    null
  );
  return {
    latestCreatedAt,
    idsAtLatest: latestCreatedAt
      ? orders.filter((order) => order.created_at === latestCreatedAt).map((order) => order.id)
      : [],
  };
}

const ORDER_STATUS_STYLES: Record<OrderStatus, string> = {
  new: 'bg-sky-100 text-sky-800 border-sky-200',
  contacted: 'bg-indigo-100 text-indigo-800 border-indigo-200',
  preparing: 'bg-amber-100 text-amber-900 border-amber-200',
  shipped: 'bg-violet-100 text-violet-800 border-violet-200',
  delivered: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  cancelled: 'bg-rose-100 text-rose-800 border-rose-200',
};

export const StoreOwnerDashboard: React.FC<Props> = ({
  user,
  initialStore,
  subscription: initialSubscription,
  initialTab = 'overview',
  onLogout,
  onPreviewStore,
  pwaInstall,
}) => {
  const { isArabic: ar, t } = useLanguage();
  const [store, setStore] = useState(initialStore);
  const [subscription, setSubscription] = useState(initialSubscription);
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<StoreOrder[]>([]);
  const [tab, setTab] = useState<Tab>(initialTab);
  const [unreadOrderCount, setUnreadOrderCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savingOrderId, setSavingOrderId] = useState<string | null>(null);
  const [showDomainHelp, setShowDomainHelp] = useState(false);
  const [orderSearch, setOrderSearch] = useState('');
  const [orderFilter, setOrderFilter] = useState<OrderStatus | ''>('');
  const [selectedOrder, setSelectedOrder] = useState<StoreOrder | null>(null);
  const [isMoreOpen, setIsMoreOpen] = useState(false);
  const [isQrModalOpen, setIsQrModalOpen] = useState(false);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [publishModalOpen, setPublishModalOpen] = useState(false);
  const [publishConsent, setPublishConsent] = useState(false);
  const [publishingTrial, setPublishingTrial] = useState(false);
  const [trialNow, setTrialNow] = useState<number>(() => Date.now());
  const [trialStripMinimized, setTrialStripMinimized] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try {
      return sessionStorage.getItem('matjari:trial-strip-minimized') === '1';
    } catch {
      return false;
    }
  });
  const [publishError, setPublishError] = useState('');
  const [autoOpenAddProduct, setAutoOpenAddProduct] = useState(false);
  const [toastMsg, setToastMsg] = useState('');
  const [newStoreTheme, setNewStoreTheme] = useState<StoreThemeId>(DEFAULT_STORE_THEME);
  const [draftName, setDraftName] = useState(() => readStoreDraft()?.name || '');
  const [draftSlug, setDraftSlug] = useState(() => readStoreDraft()?.slug || '');
  const [draftSlugTouched, setDraftSlugTouched] = useState(() => Boolean(readStoreDraft()?.slug));
  const [draftActivity, setDraftActivity] = useState('');
  const [draftWhatsapp, setDraftWhatsapp] = useState('');
  const [draftLogo, setDraftLogo] = useState('');
  const [slugStatus, setSlugStatus] = useState<'idle' | 'checking' | 'available' | 'taken' | 'invalid'>('idle');
  const [slugMessage, setSlugMessage] = useState('');
  const [hasPreviewedStore, setHasPreviewedStore] = useState(false);
  const [setupThemeChosen, setSetupThemeChosen] = useState(false);
  const [setupShared, setSetupShared] = useState(false);
  useEffect(() => {
    if (!store?.id) return;
    try {
      setSetupThemeChosen(localStorage.getItem('matjari:setup:theme:' + store.id) === '1');
      setSetupShared(localStorage.getItem('matjari:setup:shared:' + store.id) === '1');
    } catch {}
  }, [store?.id]);

  function markSetupStep(step: 'theme' | 'shared') {
    if (!store?.id) return;
    if (step === 'theme') setSetupThemeChosen(true);
    else setSetupShared(true);
    try { localStorage.setItem('matjari:setup:' + step + ':' + store.id, '1'); } catch {}
  }
  const createLockRef = useRef(false);
  const createRequestIdRef = useRef<string>(
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `req-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
  );
  const [pendingSettingsTheme, setPendingSettingsTheme] = useState<StoreThemeId>(() =>
    resolveStoreThemeId(initialStore?.theme_id)
  );
  const tabRef = useRef<Tab>(initialTab);
  const upgradeSectionRef = useRef<HTMLDivElement>(null);

  const text = (a: string, b: string) => (ar ? a : b);
  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => setToastMsg((curr) => (curr === msg ? '' : curr)), 2600);
  }, []);

  const syncOrderNotifications = useCallback(
    (nextOrders: StoreOrder[], storeId: string, markAsRead = false) => {
      const key = `matjari:orders-seen:${storeId}`;
      let seen: SeenOrders | null = null;
      try {
        const saved = localStorage.getItem(key);
        if (saved) {
          const parsed = JSON.parse(saved) as Partial<SeenOrders>;
          if (
            (parsed.latestCreatedAt === null || typeof parsed.latestCreatedAt === 'string') &&
            Array.isArray(parsed.idsAtLatest)
          ) {
            seen = {
              latestCreatedAt: parsed.latestCreatedAt,
              idsAtLatest: parsed.idsAtLatest.filter((id): id is string => typeof id === 'string'),
            };
          }
        }
      } catch {
        // ignore
      }
      if (markAsRead || !seen) {
        const snapshot = ordersSnapshot(nextOrders);
        try {
          localStorage.setItem(key, JSON.stringify(snapshot));
        } catch {
          // ignore
        }
        setUnreadOrderCount(0);
        return;
      }
      const unread = nextOrders.filter((order) => {
        if ((order.status === 'completed_via_whatsapp' ? 'new' : order.status) !== 'new') return false;
        if (!seen!.latestCreatedAt) return true;
        return (
          order.created_at > seen!.latestCreatedAt ||
          (order.created_at === seen!.latestCreatedAt && !seen!.idsAtLatest.includes(order.id))
        );
      });
      setUnreadOrderCount(unread.length);
    },
    []
  );

  const markOrdersSeen = useCallback((currentOrders: StoreOrder[], storeId?: string | null) => {
    if (!storeId) return;
    try {
      localStorage.setItem(`matjari:orders-seen:${storeId}`, JSON.stringify(ordersSnapshot(currentOrders)));
    } catch {
      // ignore
    }
    setUnreadOrderCount(0);
  }, []);

  const openTab = useCallback(
    (next: Tab) => {
      tabRef.current = next;
      if (next === 'orders') markOrdersSeen(orders, store?.id);
      if (next === 'subscription' && store?.id) {
        trackMatjariEvent('subscription_started', { storeId: store.id, meta: { locale: ar ? 'ar' : 'en' } });
      }
      setTab(next);
      setIsMoreOpen(false);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [markOrdersSeen, orders, store?.id, ar]
  );

  const goToUpgrade = useCallback(() => {
    openTab('subscription');
    window.setTimeout(() => {
      upgradeSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 80);
  }, [openTab]);

  useEffect(() => {
    if (initialTab && initialTab !== tabRef.current) {
      tabRef.current = initialTab;
      setTab(initialTab);
    }
  }, [initialTab]);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const s = await api.session();
      if (!s) throw Error(ar ? 'انتهت الجلسة. سجل دخولك مرة أخرى.' : 'Your session expired. Sign in again.');
      setStore(s.store);
      setSubscription(s.subscription);
      if (s.store) {
        const [p, o] = await Promise.all([api.getProducts(s.store.id), api.getOrders(s.store.id)]);
        setProducts(p);
        setOrders(o);
        syncOrderNotifications(o, s.store.id, tabRef.current === 'orders');
      } else {
        setProducts([]);
        setOrders([]);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error');
    } finally {
      setLoading(false);
    }
  }, [ar, user.id, syncOrderNotifications]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!store?.id) return;
    const poll = () => {
      if (document.visibilityState === 'hidden' || !navigator.onLine) return;
      void api
        .getOrders(store.id)
        .then((next) => {
          setOrders(next);
          syncOrderNotifications(next, store.id, tabRef.current === 'orders');
        })
        .catch(() => { });
    };
    const refreshSubscription=()=>{if(document.visibilityState==='hidden')return;void api.session().then(session=>{if(session?.store?.id===store.id){setStore(session.store);setSubscription(session.subscription)}}).catch(()=>{})};
    const timer = window.setInterval(()=>{poll();refreshSubscription()}, 30000);
    window.addEventListener('focus',refreshSubscription);
    return () => {window.clearInterval(timer);window.removeEventListener('focus',refreshSubscription)};
  }, [store?.id, syncOrderNotifications]);

  const effectiveStatus = store ? effectiveStoreStatus(user.is_active ?? 1, store.is_active, subscription) : 'awaiting_activation';

  const active = !!store && ['active', 'trial'].includes(effectiveStatus);
  const isDraftPrep = !!store && !store.is_active && subscription?.status === 'awaiting_activation';
  const canManageCatalog = active || isDraftPrep;
  const paidSubscription = subscription
    ? typeof subscription.is_paid === 'boolean'
      ? subscription.is_paid
      : isPaidStoreSubscription(subscription)
    : false;
  const isTrialSub = !!subscription && !paidSubscription && isTrialStoreSubscription(subscription);
  const isTrialActive = !!store && effectiveStatus === 'trial';
  const isTrialExpired = !!store && isTrialSub && effectiveStatus === 'expired';
  const hasActivePaid = !!store && paidSubscription && effectiveStatus === 'active';
  const needsUpgrade = !!store && !hasActivePaid;
  const trialEligible = Boolean(store?.trial_eligible) && !active && !hasActivePaid;
  const remainingDays = subscription?.remaining_days ?? null;
  const remainingHours = subscription?.remaining_hours ?? null;
  const trialWarning = Boolean(subscription?.trial_warning);
  const currentPlanLabel = hasActivePaid
    ? displayStorePlan(subscription, ar)
    : isTrialActive || isTrialExpired
      ? trialStorePlanName(ar)
      : freeStorePlanName(ar);
  const ecosystemStatus = hasActivePaid
    ? 'active'
    : isTrialActive
      ? 'trial'
      : paidSubscription
        ? effectiveStatus
        : store?.is_active === 1
          ? 'free'
          : effectiveStatus;
  const status = !store
    ? text('لا يوجد متجر بعد', 'No store yet')
    : hasActivePaid
      ? text('متجرك فعّال', 'Store active')
      : isTrialActive
        ? text('أنت في الفترة التجريبية', 'Free trial active')
        : isTrialExpired
          ? text('انتهت التجربة المجانية', 'Free trial ended')
          : effectiveStatus === 'expired'
            ? text('الاشتراك منتهي', 'Subscription expired')
            : effectiveStatus === 'suspended'
              ? text('المتجر موقوف', 'Store suspended')
              : effectiveStatus === 'scheduled'
                ? text('الاشتراك لم يبدأ بعد', 'Subscription has not started')
                : isDraftPrep
                  ? text('قيد التجهيز', 'In setup')
                  : !store.is_active
                    ? text('بانتظار التفعيل', 'Pending activation')
                    : freeStorePlanName(ar);

  const formattedTrialEnd = subscription?.end_date ? subscription.end_date.slice(0, 10) : '';
  const trialEndMs = subscription?.end_date ? parseSubscriptionTimestamp(subscription.end_date) : Number.NaN;

  // Live calm countdown ticker for owner only while trial is active
  useEffect(() => {
    if (!isTrialActive || !Number.isFinite(trialEndMs)) return;
    setTrialNow(Date.now());
    const diff = Math.max(0, trialEndMs - Date.now());
    const intervalMs = diff > 0 && diff <= 3600000 ? 15000 : 60000;
    const timer = window.setInterval(() => setTrialNow(Date.now()), intervalMs);
    return () => window.clearInterval(timer);
  }, [isTrialActive, trialEndMs]);

  const liveTrialDiffMs =
    isTrialActive && Number.isFinite(trialEndMs)
      ? Math.max(0, trialEndMs - trialNow)
      : remainingDays !== null
        ? Math.max(0, remainingDays * 86400000)
        : 0;
  const liveTrialDays = Math.floor(liveTrialDiffMs / 86400000);
  const liveTrialHours = Math.floor((liveTrialDiffMs % 86400000) / 3600000);
  const liveTrialMinutes = Math.floor((liveTrialDiffMs % 3600000) / 60000);
  const liveTrialDisplayDays = Math.max(1, Math.ceil(liveTrialDiffMs / 86400000));
  const liveTrialRemainingPct = Math.min(
    100,
    Math.max(4, Math.round((liveTrialDiffMs / (TRIAL_DURATION_DAYS * 86400000)) * 100))
  );
  const trialCountdownLabel = isTrialActive
    ? liveTrialDiffMs <= 0
      ? text('أوشكت التجربة على الانتهاء', 'Trial ending soon')
      : liveTrialDays >= 1
        ? liveTrialHours > 0
          ? text(
              `متبقي ${liveTrialDays.toLocaleString('ar-EG')} يوم و${liveTrialHours.toLocaleString('ar-EG')} ساعة`,
              `${liveTrialDays}d ${liveTrialHours}h left`
            )
          : text(
              `متبقي ${liveTrialDays.toLocaleString('ar-EG')} يومًا`,
              `${liveTrialDays} days left`
            )
        : liveTrialHours >= 1
          ? text(
              `متبقي ${liveTrialHours.toLocaleString('ar-EG')} ساعة و${liveTrialMinutes.toLocaleString('ar-EG')} دقيقة`,
              `${liveTrialHours}h ${liveTrialMinutes}m left`
            )
          : text(
              `متبقي ${Math.max(1, liveTrialMinutes).toLocaleString('ar-EG')} دقيقة`,
              `${Math.max(1, liveTrialMinutes)}m left`
            )
    : '';
  const trialCompactBadge = isTrialActive
    ? liveTrialDiffMs > 0 && liveTrialDiffMs <= 86400000
      ? text(
          `متبقي ${Math.max(1, liveTrialHours || 1).toLocaleString('ar-EG')} ساعة`,
          `${Math.max(1, liveTrialHours || 1)}h left`
        )
      : text(
          `متبقي ${liveTrialDisplayDays.toLocaleString('ar-EG')} يوم`,
          `${liveTrialDisplayDays}d left`
        )
    : '';
  const projectedTrialEnd = new Date(Date.now() + TRIAL_DURATION_DAYS * 86400000).toISOString().slice(0, 10);
  const hasValidWhatsapp = Boolean(store && normalizeWhatsAppPhone(store.whatsapp_number));
  const readyForTrialPublish = Boolean(store && trialEligible && products.length >= 1 && hasValidWhatsapp);

  const [preferredUrl, setPreferredUrl] = useState('');
  useEffect(() => {
    setPreferredUrl('');
    if (store) void preferredStorefrontUrl(store.id).then(setPreferredUrl).catch(()=>setPreferredUrl(''));
  }, [store?.id]);
  const hasDomain = !!preferredUrl && new URL(preferredUrl).hostname !== window.location.hostname;
  const storeUrl = preferredUrl || (store ? storefrontUrl(store.id) : '');
  const support = buildDaidarSupportWhatsAppUrl(
    'مرحباً، أحتاج مساعدة بخصوص متجر ' + (store?.name || user.username) + (store ? ' (' + store.id + ')' : '')
  );

  // Real order metrics
  const newOrdersCount = useMemo(
    () => orders.filter((o) => (o.status === 'completed_via_whatsapp' ? 'new' : o.status) === 'new').length,
    [orders]
  );
  const totalSalesAmount = useMemo(
    () =>
      orders
        .filter((o) => o.status !== 'cancelled')
        .reduce((sum, o) => sum + (Number(o.total_price) || 0), 0),
    [orders]
  );

  const tabs: { id: Tab; label: string; Icon: typeof Home }[] = [
    { id: 'overview', label: text('الرئيسية', 'Overview'), Icon: Home },
    { id: 'products', label: text('المنتجات', 'Products'), Icon: Package },
    { id: 'orders', label: text('الطلبات', 'Orders'), Icon: ShoppingBag },
    { id: 'reports', label: text('تقارير المبيعات', 'Reports'), Icon: TrendingUp },
    { id: 'settings', label: text('بيانات المتجر', 'Store details'), Icon: Settings },
    { id: 'subscription', label: text('الاشتراك والدعم', 'Subscription'), Icon: CreditCard },
    { id: 'domains', label: text('الدومين', 'Domain'), Icon: Globe },
  ];

  const normalizeSearch = (value: string) =>
    value
      .normalize('NFKC')
      .toLocaleLowerCase()
      .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
      .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
      .trim();
  const query = normalizeSearch(orderSearch);
  const phoneQuery = query.replace(/[\s()+-]/g, '');
  const filteredOrders = orders.filter(
    (order) =>
      (!orderFilter || (order.status === 'completed_via_whatsapp' ? 'new' : order.status) === orderFilter) &&
      (!query ||
        normalizeSearch(order.customer_name).includes(query) ||
        normalizeSearch(order.id).includes(query) ||
        (phoneQuery.length > 0 &&
          normalizeSearch(order.customer_phone).replace(/[\s()+-]/g, '').includes(phoneQuery)))
  );

  const orderStatuses: { value: OrderStatus; label: string }[] = [
    { value: 'new', label: t('order_status_new') },
    { value: 'contacted', label: t('order_status_contacted') },
    { value: 'preparing', label: t('order_status_preparing') },
    { value: 'shipped', label: t('order_status_shipped') },
    { value: 'delivered', label: t('order_status_delivered') },
    { value: 'cancelled', label: t('order_status_cancelled') },
  ];

  const getStatusLabel = (st: OrderStatus) =>
    orderStatuses.find((s) => s.value === st)?.label || st;

  async function copy() {
    if (!store) return;
    if (!active) {
      showToast(
        text(
          'متجرك قيد التجهيز — المعاينة متاحة لك الآن، ونسخ الرابط العام يُفعّل بعد النشر.',
          'Your store is not published yet — preview is available to you, and public link copying unlocks after publishing.'
        )
      );
      return;
    }
    try {
      const url=await preferredStorefrontUrl(store.id);setPreferredUrl(url);
      await navigator.clipboard.writeText(url);
      setCopied(true);
      markSetupStep('shared');
      trackMatjariEvent('share_used', { storeId: store.id, meta: { channel: 'copy_link' } });
      showToast(text('تم نسخ رابط المتجر', 'Store link copied'));
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setError(text('تعذر النسخ. انسخ الرابط الظاهر يدوياً.', 'Could not copy. Copy the link manually.'));
    }
  }

  async function shareStore() {
    if (!store) return;
    if (!active) {
      showToast(
        text(
          'متجرك قيد التجهيز — يمكنك معاينته الآن، وتُفعّل المشاركة العامة بعد النشر.',
          'Your store is still in setup — preview it now, and public sharing unlocks once published.'
        )
      );
      return;
    }
    let shareUrl:string;try{shareUrl=await preferredStorefrontUrl(store.id);setPreferredUrl(shareUrl)}catch{setError(text('تعذر تحميل رابط المتجر. حاول مجددًا.','Unable to load the store link. Please retry.'));return}
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: store?.name || text('متجري', 'My Store'),
          text: text(`تسوّق الآن من متجر ${store?.name || ''}`, `Shop now at ${store?.name || 'our store'}`),
          url: shareUrl,
        });
        markSetupStep('shared');
        trackMatjariEvent('share_used', { storeId: store.id, meta: { channel: 'native_share' } });
        return;
      } catch {
        // user cancelled or unsupported — fall through to copy
      }
    }
    await copy();
  }

  useEffect(() => {
    setPendingSettingsTheme(resolveStoreThemeId(store?.theme_id));
  }, [store?.theme_id]);

  // Once a merchant owns a store, clear any leftover pre-signup draft so it never prompts duplicate creation.
  useEffect(() => {
    if (!store?.id) return;
    clearStoreDraft();
    try {
      setHasPreviewedStore(localStorage.getItem(`matjari:previewed:${store.id}`) === '1');
    } catch {
      setHasPreviewedStore(false);
    }
  }, [store?.id]);

  // Live server slug availability check while filling the M07 create-store form.
  useEffect(() => {
    if (store) return;
    const candidate = normalizeSlugInput(draftSlug || suggestSlugFromStoreName(draftName));
    if (!candidate) {
      setSlugStatus('idle');
      setSlugMessage('');
      return;
    }
    const localCheck = validateStoreSlug(candidate);
    if (!localCheck.valid) {
      setSlugStatus('invalid');
      setSlugMessage(ar ? localCheck.errorAr || 'رابط غير صالح' : localCheck.errorEn || 'Invalid link');
      return;
    }
    let cancelled = false;
    setSlugStatus('checking');
    setSlugMessage('');
    const timer = window.setTimeout(() => {
      api
        .checkStoreSlug(localCheck.slug)
        .then((res) => {
          if (cancelled) return;
          if (res.available) {
            setSlugStatus('available');
            setSlugMessage(ar ? 'الرابط متاح لمتجرك' : 'Link is available');
          } else {
            setSlugStatus('taken');
            setSlugMessage(ar ? res.error || 'هذا الرابط مستخدم لمتجر آخر' : res.error_en || 'This link is already taken');
          }
        })
        .catch(() => {
          if (!cancelled) {
            setSlugStatus('idle');
            setSlugMessage('');
          }
        });
    }, 350);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [draftSlug, draftName, store, ar]);

  const handleOwnerPreview = useCallback(
    (storeId: string) => {
      try {
        localStorage.setItem(`matjari:previewed:${storeId}`, '1');
      } catch {
        // ignore
      }
      setHasPreviewedStore(true);
      trackMatjariEvent('store_previewed', { storeId });
      onPreviewStore(storeId);
    },
    [onPreviewStore]
  );

  const handleDraftLogoFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError(text('اختر ملف صورة بصيغة PNG أو JPG أو WebP.', 'Choose a PNG, JPG, or WebP logo file.'));
      return;
    }
    try {
      const bitmap = await createImageBitmap(file);
      const maxDim = 512;
      const scale = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('canvas');
      ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      bitmap.close();
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/webp', 0.82));
      if (!blob || blob.size > 500 * 1024) {
        setError(text('حجم الشعار كبير جدًا؛ اختر صورة أصغر.', 'Logo file is too large; choose a smaller image.'));
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setDraftLogo(reader.result);
          setError('');
        }
      };
      reader.readAsDataURL(blob);
    } catch {
      setError(text('تعذر قراءة الشعار. يمكنك المتابعة بدون شعار وإضافته لاحقًا.', 'Could not read logo. You can continue without one.'));
    }
  };

  async function create(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (createLockRef.current || saving) return;
    const cleanName = draftName.trim();
    if (cleanName.length < 2) {
      setError(text('اكتب اسم المتجر (حرفان على الأقل).', 'Enter your store name (at least 2 characters).'));
      return;
    }
    const rawWhatsapp = draftWhatsapp.trim();
    if (rawWhatsapp && !normalizeWhatsAppPhone(rawWhatsapp)) {
      setError(
        text(
          'رقم الواتساب غير صالح — أدخل رقمًا مصريًا من 11 رقمًا مثل 010xxxxxxxx أو رقمًا دوليًا مثل 2010xxxxxxxx حتى يظهر زر واتساب في متجرك.',
          'Invalid WhatsApp number — enter an 11-digit Egyptian number (010xxxxxxxx) or international number (2010xxxxxxxx).'
        )
      );
      return;
    }
    const desiredSlug = draftSlugTouched ? normalizeSlugInput(draftSlug) : '';
    if (desiredSlug) {
      const slugCheck = validateStoreSlug(desiredSlug);
      if (!slugCheck.valid) {
        setError(ar ? slugCheck.errorAr || 'اسم الرابط غير صالح' : slugCheck.errorEn || 'Invalid store link');
        return;
      }
    }
    createLockRef.current = true;
    setSaving(true);
    setError('');
    try {
      await api.createStore({
        name: cleanName,
        activity_type: draftActivity.trim() || (ar ? 'عام' : 'General'),
        whatsapp_number: rawWhatsapp,
        slug: desiredSlug || undefined,
        logo_data: draftLogo || undefined,
        theme_id: newStoreTheme,
        client_request_id: createRequestIdRef.current,
      });
      clearStoreDraft();
      await load();
      showToast(text('تم إنشاء متجرك وتفعيل الفترة التجريبية المجانية (14 يومًا) تلقائيًا!', 'Store created & 14-day free trial activated automatically!'));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error');
    } finally {
      setSaving(false);
      createLockRef.current = false;
    }
  }

  async function saveStoreTheme(nextTheme: StoreThemeId) {
    const saved = await api.updateStoreTheme(nextTheme);
    markSetupStep('theme');
    setStore((current) => (current ? { ...current, theme_id: saved } : current));
    setPendingSettingsTheme(saved);
  }

  async function changeOrderStatus(orderId: string, nextStatus: OrderStatus) {
    if (!store) return;
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      showToast(text('يلزم اتصال بالإنترنت لتحديث حالة الطلب', 'Internet required to update order status'));
      return;
    }
    setSavingOrderId(orderId);
    setError('');
    try {
      await api.updateOrderStatus(orderId, store.id, nextStatus);
      setOrders((current) => current.map((order) => (order.id === orderId ? { ...order, status: nextStatus } : order)));
      setSelectedOrder((curr) => (curr && curr.id === orderId ? { ...curr, status: nextStatus } : curr));
      showToast(text('تم تحديث حالة الطلب', 'Order status updated'));
    } catch (e) {
      setError(e instanceof Error ? e.message : text('تعذر تحديث حالة الطلب', 'Could not update order status'));
    } finally {
      setSavingOrderId(null);
    }
  }

  async function handlePublishTrial() {
    if (!store || publishingTrial) return;
    if (!publishConsent) {
      setPublishError(text('يرجى تفعيل خانة الموافقة أولًا قبل بدء الفترة التجريبية.', 'Please confirm your consent first.'));
      return;
    }
    setPublishingTrial(true);
    setPublishError('');
    try {
      const res = await api.publishStoreTrial(true);
      setStore(res.store);
      setSubscription(res.subscription);
      setPublishModalOpen(false);
      setPublishConsent(false);
      showToast(text('تم نشر متجرك وبدء التجربة المجانية لمدة 14 يومًا!', 'Your store is live with a 14-day free trial!'));
      await load();
    } catch (err) {
      setPublishError(err instanceof Error ? err.message : text('تعذر نشر المتجر. حاول مرة أخرى.', 'Could not publish store.'));
    } finally {
      setPublishingTrial(false);
    }
  }

  const storeLogo = store?.logo_data || '/matjari/icons/icon-192.png';
  const statusDotColor = hasActivePaid
    ? 'bg-emerald-500'
    : active
      ? 'bg-sky-500'
      : effectiveStatus === 'expired' || effectiveStatus === 'suspended'
        ? 'bg-rose-500'
        : 'bg-amber-500';

  const isMoreTabActive = ['reports', 'settings', 'domains'].includes(tab);

  return (
    <div dir={ar ? 'rtl' : 'ltr'} className="min-h-screen bg-[#f4f8fc] text-slate-900 pb-bottom-nav font-cairo">
      {/* Floating Toast */}
      {toastMsg && (
        <div
          role="status"
          className="fixed bottom-24 lg:bottom-6 inset-x-4 sm:inset-x-auto sm:start-1/2 sm:-translate-x-1/2 z-[65] mx-auto max-w-sm rounded-2xl bg-[#071B33] text-white px-4 py-3 text-xs font-extrabold shadow-2xl border border-sky-400/30 flex items-center justify-center gap-2 animate-sheetUp"
        >
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* ── MOBILE APP HEADER (< lg) ── */}
      <header className="lg:hidden sticky top-0 z-40 border-b border-slate-200/90 bg-white/95 backdrop-blur-md">
        <div className="flex items-center justify-between gap-2 px-3.5 h-[66px]">
          {/* Store Logo & Name */}
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="relative h-10 w-10 rounded-xl bg-[#071B33] border border-slate-200 overflow-hidden shrink-0">
              <img src={storeLogo} alt={store?.name || 'Matjari'} className="h-full w-full object-cover" />
              <span
                className={`absolute bottom-0.5 end-0.5 h-2.5 w-2.5 rounded-full ring-2 ring-white ${statusDotColor}`}
              />
            </div>
            <div className="min-w-0">
              <h1 className="text-sm font-black text-slate-900 truncate leading-tight">
                {store?.name || text('منصة متجري', 'Matjari')}
              </h1>
              <p className="text-[11px] font-bold text-slate-500 truncate mt-0.5 flex items-center gap-1.5">
                <span className="truncate">{isTrialActive ? text('فترة تجريبية', 'Free trial') : status}</span>
                {isTrialActive && trialCompactBadge && (
                  <button
                    type="button"
                    onClick={goToUpgrade}
                    className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-extrabold cursor-pointer ${
                      trialWarning
                        ? 'bg-amber-100 text-amber-900 border border-amber-200'
                        : 'bg-sky-50 text-sky-700 border border-sky-200/80'
                    }`}
                  >
                    {trialCompactBadge}
                  </button>
                )}
              </p>
            </div>
          </div>

          {/* Compact Non-Crowded Actions */}
          <div className="flex items-center gap-1.5 shrink-0">
            {store && (
              <button
                type="button"
                onClick={() => openTab('orders')}
                aria-label={text('إشعارات الطلبات', 'Order notifications')}
                className="relative grid h-11 w-11 place-items-center rounded-xl border border-slate-200 bg-slate-50 text-slate-700 active:scale-95 transition-transform"
              >
                <Bell className="w-[18px] h-[18px]" />
                {(unreadOrderCount > 0 || newOrdersCount > 0) && (
                  <span className="absolute top-1.5 end-1.5 h-2.5 w-2.5 rounded-full bg-emerald-500 ring-2 ring-white" />
                )}
              </button>
            )}

            {store && (
              <button
                type="button"
                onClick={() => onPreviewStore(store.id)}
                aria-label={text('معاينة المتجر', 'Preview store')}
                className="grid h-11 w-11 place-items-center rounded-xl border border-sky-200 bg-sky-50 text-sky-700 active:scale-95 transition-transform"
              >
                <ExternalLink className="w-[18px] h-[18px]" />
              </button>
            )}

            {pwaInstall && !pwaInstall.isInstalled && (
              <PwaInstallButton
                isInstalled={pwaInstall.isInstalled}
                isMobile={true}
                isArabic={ar}
                onClick={pwaInstall.onInstall}
                variant="compact"
              />
            )}

            <button
              type="button"
              onClick={() => setIsMoreOpen(true)}
              aria-label={text('الإعدادات والمزيد', 'Settings & more')}
              className="grid h-11 w-11 place-items-center rounded-xl bg-[#071B33] text-white active:scale-95 transition-transform"
            >
              <UserIcon className="w-[18px] h-[18px]" />
            </button>
          </div>
        </div>
      </header>

      {/* ── DESKTOP HEADER (lg+) ── */}
      <header className="hidden lg:block sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-6 py-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="relative h-12 w-12 rounded-2xl bg-[#071B33] border border-slate-200 overflow-hidden shrink-0 shadow-sm">
              <img src={storeLogo} alt={store?.name || 'Matjari'} className="h-full w-full object-cover" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-extrabold text-sky-600">{text('مساحة صاحب المتجر · منصة متجري', 'Merchant workspace · Matjari')}</p>
              <h1 className="mt-0.5 max-w-lg truncate text-xl font-black text-slate-900">
                {store?.name || text('أهلاً بك في متجري', 'Welcome to Matjari')}
              </h1>
              <p className="text-xs font-medium text-slate-500 flex items-center gap-2">
                <span>{user.username}</span>
                <span>·</span>
                <span className="inline-flex items-center gap-1.5 font-bold text-slate-700">
                  <span className={`h-2 w-2 rounded-full ${statusDotColor}`} />
                  {isTrialActive ? text('تجربة مجانية نشطة', 'Free trial active') : status}
                </span>
                {isTrialActive && trialCountdownLabel && (
                  <button
                    type="button"
                    onClick={goToUpgrade}
                    title={formattedTrialEnd ? text(`تنتهي في ${formattedTrialEnd}`, `Ends on ${formattedTrialEnd}`) : undefined}
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-extrabold cursor-pointer transition-colors ${
                      trialWarning
                        ? 'bg-amber-100 text-amber-900 border border-amber-200 hover:bg-amber-200/70'
                        : 'bg-slate-100 text-slate-700 border border-slate-200 hover:bg-sky-50 hover:text-sky-700 hover:border-sky-200'
                    }`}
                  >
                    <Clock className="w-3 h-3 shrink-0" />
                    <span>{trialCountdownLabel}</span>
                  </button>
                )}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {pwaInstall && !pwaInstall.isInstalled && (
              <PwaInstallButton
                isInstalled={pwaInstall.isInstalled}
                isMobile={false}
                isArabic={ar}
                onClick={pwaInstall.onInstall}
                variant="desktop"
              />
            )}

            <button
              type="button"
              onClick={() => void load()}
              disabled={loading}
              aria-label={text('تحديث البيانات', 'Refresh data')}
              className="min-h-[44px] min-w-[44px] rounded-xl border border-slate-200 bg-white hover:bg-slate-50 p-2.5 disabled:opacity-50 cursor-pointer flex items-center justify-center"
            >
              <RefreshCw size={17} className={loading ? 'animate-spin' : ''} />
            </button>

            {store && (
              <button
                type="button"
                onClick={() => setIsShareModalOpen(true)}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#0084d6] hover:bg-[#0074bd] px-4 py-2.5 text-xs font-extrabold text-white cursor-pointer"
              >
                <Share2 size={15} />
                <span>{text('مشاركة المتجر', 'Share store')}</span>
              </button>
            )}

            <button
              type="button"
              onClick={onLogout}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 px-4 py-2.5 text-xs font-extrabold text-rose-700 cursor-pointer"
            >
              <LogOut size={15} />
              <span>{text('خروج', 'Sign out')}</span>
            </button>
          </div>
        </div>
      </header>

      {/* ── MAIN WORKSPACE CONTENT ── */}
      <main className="mx-auto max-w-6xl space-y-4 sm:space-y-5 px-3.5 sm:px-6 py-4 sm:py-6">
        {/* M11: Owner-Only Calm, Non-Intrusive Live Trial Strip (Never shown to store customers) */}
        {store && isTrialActive && (!trialStripMinimized || trialWarning) && (
          <section
            aria-label={text('حالة الفترة التجريبية', 'Free trial status')}
            className={`rounded-2xl border px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2.5 transition-colors ${
              trialWarning
                ? 'border-amber-200 bg-amber-50/80 text-amber-950'
                : 'border-slate-200/90 bg-white/95 text-slate-700 shadow-2xs'
            }`}
          >
            <div className="flex flex-wrap items-center gap-2 sm:gap-3 min-w-0">
              <span
                className={`inline-flex items-center gap-1.5 text-xs font-extrabold ${
                  trialWarning ? 'text-amber-900' : 'text-slate-700'
                }`}
              >
                <Clock className={`w-3.5 h-3.5 shrink-0 ${trialWarning ? 'text-amber-600' : 'text-sky-600'}`} />
                <span>{text('التجربة المجانية', 'Free trial')}</span>
              </span>

              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-black tabular-nums ${
                  trialWarning
                    ? 'bg-amber-200/80 text-amber-950'
                    : 'bg-sky-50 border border-sky-200/80 text-sky-800'
                }`}
              >
                {trialCountdownLabel}
              </span>

              <div
                aria-hidden="true"
                className="hidden sm:block w-24 h-1.5 rounded-full bg-slate-200/80 overflow-hidden"
              >
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    trialWarning ? 'bg-amber-500' : 'bg-sky-500'
                  }`}
                  style={{ width: `${liveTrialRemainingPct}%` }}
                />
              </div>

              {formattedTrialEnd && (
                <span className="hidden md:inline text-[11px] font-medium text-slate-500">
                  {text(`حتى ${formattedTrialEnd}`, `Ends ${formattedTrialEnd}`)}
                </span>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={goToUpgrade}
                className={`rounded-xl px-3 py-1.5 text-[11.5px] font-extrabold transition-colors cursor-pointer ${
                  trialWarning
                    ? 'bg-amber-600 hover:bg-amber-700 text-white'
                    : 'text-sky-700 hover:bg-sky-50'
                }`}
              >
                {trialWarning ? text('اشترك الآن', 'Subscribe now') : text('الاشتراك', 'Subscription')}
              </button>

              {!trialWarning && (
                <button
                  type="button"
                  onClick={() => {
                    setTrialStripMinimized(true);
                    try {
                      sessionStorage.setItem('matjari:trial-strip-minimized', '1');
                    } catch {
                      // ignore storage restrictions
                    }
                  }}
                  aria-label={text('تصغير شريط التجربة', 'Minimize trial bar')}
                  title={text('إخفاء الشريط (يبقى العدّاد بالأعلى)', 'Hide bar (counter stays in header)')}
                  className="h-7 w-7 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 flex items-center justify-center cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </section>
        )}

        {store && isTrialExpired && (
          <section
            aria-label={text('انتهت التجربة المجانية', 'Free trial ended')}
            className="rounded-3xl border border-rose-200 bg-rose-50/90 p-4 sm:p-5 text-rose-950 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div className="flex items-start gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-rose-200/80 text-rose-800">
                <Clock className="w-5 h-5" />
              </span>
              <div className="space-y-1">
                <strong className="block text-sm sm:text-base font-black">
                  {text('انتهت التجربة المجانية', 'Your 14-day free trial has ended')}
                </strong>
                <p className="text-xs sm:text-sm font-medium text-rose-900">
                  {text(
                    'كل منتجاتك وطلباتك وبياناتك محفوظة بأمان. المتجر لا يستقبل طلبات جديدة حاليًا — اشترك الآن لاستعادة نفس المتجر فورًا.',
                    'All your products and orders are safely preserved. Subscribe now to restore your exact store immediately.'
                  )}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={goToUpgrade}
              className="min-h-[44px] rounded-2xl bg-[#071B33] hover:bg-[#0d2d54] px-5 py-2.5 text-xs sm:text-sm font-black text-white shrink-0 cursor-pointer"
            >
              {text('اشترك واستعد متجرك', 'Subscribe & restore store')}
            </button>
          </section>
        )}

        {store && needsUpgrade && !isTrialActive && !isTrialExpired && !isDraftPrep && (
          <UpgradeBanner
            isArabic={ar}
            onAction={goToUpgrade}
            subtitle={
              effectiveStatus === 'expired'
                ? text(
                  'انتهى اشتراكك المدفوع؛ بياناتك وطلباتك محفوظة. جدّد اشتراكك لاستعادة استقبال الطلبات.',
                  'Your paid subscription expired; your data is preserved. Renew to restore orders.'
                )
                : text(
                  'متجرك يعمل حاليًا على الباقة المجانية. اشترك لترقية الحساب وتفعيل المزايا.',
                  'Your store is on the Free Plan. Subscribe to upgrade your account.'
                )
            }
            actionLabel={text('الاشتراك والترقية', 'Subscribe & upgrade')}
          />
        )}

        {/* Error Alert */}
        {error && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-xs sm:text-sm font-bold text-rose-800"
          >
            <span>{error}</span>
            <div className="flex items-center gap-3">
              <button type="button" onClick={() => void load()} className="underline font-black">
                {text('إعادة المحاولة', 'Retry')}
              </button>
              <a href="/?view=merchant_login" className="underline">
                {text('تسجيل الدخول', 'Sign in')}
              </a>
            </div>
          </div>
        )}

        {/* Skeleton Loading State */}
        {loading && !store && (
          <div className="space-y-4 animate-pulse" role="status" aria-label={text('جارٍ التحميل', 'Loading')}>
            <div className="h-28 rounded-3xl bg-white border border-slate-200" />
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="h-24 rounded-2xl bg-white border border-slate-200" />
              ))}
            </div>
            <div className="h-44 rounded-3xl bg-white border border-slate-200" />
          </div>
        )}

        {/* Onboarding: Create First Store (M07 — short form with slug check, optional logo, retry-safe) */}
        {!loading && !store && (
          <section className="mx-auto max-w-3xl rounded-3xl border border-slate-200 bg-white p-5 sm:p-7 shadow-sm">
            <h2 className="text-lg sm:text-xl font-black text-slate-900">
              {text('أكمل بيانات متجرك', 'Finish setting up your store')}
            </h2>
            <p className="mt-1.5 text-sm leading-7 text-slate-500">
              {text(
                'اكتب اسم المتجر ونوع نشاطك. تقدر تضيف الشعار وتختار التصميم بعد الإنشاء.',
                'Enter your store name and business activity. You can add a logo and choose a theme later.'
              )}
            </p>
            <form onSubmit={create} className="mt-5 space-y-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block text-sm font-extrabold text-slate-800">
                  {text('اسم المتجر', 'Store name')} <span className="text-rose-500">*</span>
                  <input
                    name="name"
                    required
                    maxLength={160}
                    value={draftName}
                    onChange={(e) => {
                      const next = e.target.value;
                      setDraftName(next);
                      if (!draftSlugTouched) setDraftSlug(suggestSlugFromStoreName(next));
                    }}
                    placeholder={text('مثال: متجر النخبة', 'e.g. Al-Nokhba Store')}
                    className="mt-2 min-h-[46px] w-full rounded-xl border border-slate-300 px-3.5 text-base sm:text-sm font-medium"
                  />
                </label>
                <label className="block text-sm font-extrabold text-slate-800">
                  {text('نوع النشاط', 'Business activity')}
                  <input
                    name="activity_type"
                    maxLength={100}
                    value={draftActivity}
                    onChange={(e) => setDraftActivity(e.target.value)}
                    placeholder={text('ملابس، عطور، إلكترونيات...', 'Fashion, Perfumes, Electronics...')}
                    className="mt-2 min-h-[46px] w-full rounded-xl border border-slate-300 px-3.5 text-base sm:text-sm font-medium"
                  />
                </label>
              </div>

              <details className="rounded-xl border border-slate-200 p-3">
                <summary className="cursor-pointer font-bold">{text('تخصيص رابط أو شعار المتجر اختياريًا', 'Customize your store link or logo')}</summary>
              {/* Editable Readable Slug + Live Server Availability */}
              <div className="mt-3">
                <label className="block text-sm font-extrabold text-slate-800">
                  {text('رابط متجرك المقترح (قابل للتعديل)', 'Store link (editable)')}
                </label>
                <div dir="ltr" className="mt-2 flex items-center rounded-xl border border-slate-300 bg-slate-50 overflow-hidden focus-within:border-[#0084d6] focus-within:ring-2 focus-within:ring-sky-100">
                  <span className="px-3 py-3 text-xs font-mono font-bold text-slate-500 bg-slate-100 border-r border-slate-200 select-none">
                    /s/
                  </span>
                  <input
                    name="slug"
                    type="text"
                    maxLength={48}
                    value={draftSlug}
                    onChange={(e) => {
                      setDraftSlugTouched(true);
                      setDraftSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 48));
                    }}
                    placeholder="my-store"
                    className="min-w-0 flex-1 min-h-[46px] px-3 bg-white text-sm font-mono font-bold text-slate-900 outline-none"
                  />
                </div>
                {slugStatus !== 'idle' && (
                  <p
                    role="status"
                    className={`mt-1.5 text-xs font-bold ${
                      slugStatus === 'available'
                        ? 'text-emerald-700'
                        : slugStatus === 'checking'
                          ? 'text-slate-500'
                          : 'text-rose-600'
                    }`}
                  >
                    {slugStatus === 'checking' ? text('جارٍ التحقق من توفر الرابط…', 'Checking link availability…') : slugMessage}
                  </p>
                )}
              </div>

              {/* Optional Store Logo with Name-Initial Fallback */}
              <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="h-12 w-12 rounded-2xl bg-[#071B33] text-white font-black text-lg flex items-center justify-center overflow-hidden shrink-0">
                    {draftLogo ? (
                      <img src={draftLogo} alt={draftName || 'Logo'} className="h-full w-full object-cover" />
                    ) : (
                      (draftName.trim().charAt(0) || (ar ? 'م' : 'M')).toUpperCase()
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-black text-slate-800">
                      {text('شعار المتجر (اختياري)', 'Store logo (optional)')}
                    </div>
                    <p className="text-[11px] font-semibold text-slate-500">
                      {text('يمكنك الرفع الآن أو تركه وسنستخدم حرفًا أنيقًا من اسم المتجر.', 'Upload now or skip to use a clean initial badge.')}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    id="create-store-logo-input"
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={handleDraftLogoFile}
                    className="hidden"
                  />
                  <label
                    htmlFor="create-store-logo-input"
                    className="px-3.5 py-2 rounded-xl border border-sky-200 bg-white hover:bg-sky-50 text-xs font-black text-sky-700 cursor-pointer"
                  >
                    {draftLogo ? text('تغيير الشعار', 'Change logo') : text('رفع شعار', 'Upload logo')}
                  </label>
                  {draftLogo && (
                    <button
                      type="button"
                      onClick={() => setDraftLogo('')}
                      className="px-2.5 py-2 rounded-xl text-xs font-bold text-rose-600 hover:bg-rose-50 cursor-pointer"
                    >
                      {text('إزالة', 'Remove')}
                    </button>
                  )}
                </div>
              </div>

              <StoreThemePicker
                compact
                value={newStoreTheme}
                onChange={setNewStoreTheme}
                isArabic={ar}
                title={text('اختر تصميم (ثيم) المتجر', 'Choose your store theme')}
                subtitle={text(
                  'عاين أي ثيم قبل الإنشاء، ويمكنك تغييره لاحقًا من الإعدادات.',
                  'Preview any theme now; you can switch anytime from Settings.'
                )}
              />
              </details>
              <label className="block text-sm font-extrabold text-slate-800">
                {text('رقم واتساب للطلبات (اختياري)', 'WhatsApp number for orders (optional)')}
                <input
                  name="whatsapp_number"
                  dir="ltr"
                  type="tel"
                  value={draftWhatsapp}
                  onChange={(e) => setDraftWhatsapp(e.target.value)}
                  placeholder="01012345678"
                  className="mt-2 min-h-[46px] w-full rounded-xl border border-slate-300 px-3.5 text-base sm:text-sm font-mono"
                />
              </label>

              <button
                disabled={saving || (draftSlugTouched && (slugStatus === 'taken' || slugStatus === 'invalid'))}
                className="w-full min-h-[50px] rounded-2xl bg-[#0084d6] hover:bg-[#0074bd] p-3 font-black text-white disabled:opacity-50 cursor-pointer"
              >
                {saving ? text('جارٍ إنشاء متجرك…', 'Creating your store…') : text('إنشاء متجري', 'Create my store')}
              </button>
            </form>
          </section>
        )}

        {/* ── ACTIVE WORKSPACE TABS ── */}
        {store && (
          <>
            {/* Desktop Horizontal Tabs (hidden on mobile where Bottom Nav is used) */}
            <nav
              aria-label={text('أقسام المتجر', 'Store sections')}
              className="hidden lg:flex flex-wrap gap-1.5 rounded-2xl border border-slate-200 bg-white p-2 shadow-sm"
            >
              {tabs.map(({ id, label, Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => openTab(id)}
                  aria-current={tab === id ? 'page' : undefined}
                  className={`inline-flex min-h-[44px] items-center gap-2 rounded-xl px-4 py-2 text-sm font-extrabold transition-all cursor-pointer ${tab === id
                    ? 'bg-[#071B33] text-white shadow-sm'
                    : 'text-slate-600 hover:bg-slate-100'
                    }`}
                >
                  <Icon size={17} />
                  <span>{label}</span>
                  {id === 'orders' && unreadOrderCount > 0 && (
                    <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-emerald-500 px-1.5 py-0.5 text-[10px] font-black text-white">
                      {unreadOrderCount > 99 ? '99+' : unreadOrderCount.toLocaleString(ar ? 'ar-EG' : 'en-US')}
                    </span>
                  )}
                </button>
              ))}
            </nav>

            {/* Pending Store Notice (only for non-trial-expired states) */}
            {!active && !isTrialExpired && (
              <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs sm:text-sm leading-relaxed text-amber-900 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <strong className="block font-black mb-1">{status}</strong>
                  <p>
                    {isDraftPrep && trialEligible
                      ? text(
                        'متجرك الآن في وضع التجهيز: أضف أول منتج وراجع رقم الواتساب، ثم اضغط «نشر المتجر وبدء التجربة (14 يومًا مجانًا)».',
                        'Your store is in setup mode: add your first product and verify WhatsApp, then click "Publish & start 14-day free trial".'
                      )
                      : !store.is_active
                        ? text(
                          'تقدر تعاين متجرك وتراجع بياناته. لاستكمال التفعيل، افتح «الاشتراك والدعم» وأرسل طلب التفعيل.',
                          'Preview your store while activation is pending. Open Subscription to activate.'
                        )
                        : text(
                          'بياناتك وطلباتك محفوظة. افتح «الاشتراك والدعم» لإرسال طلب التجديد.',
                          'Your data is safe. Open Subscription to renew.'
                        )}
                  </p>
                </div>
                {trialEligible && (
                  <button
                    type="button"
                    onClick={() => {
                      if (!readyForTrialPublish) {
                        if (products.length === 0) {
                          setAutoOpenAddProduct(true);
                          openTab('products');
                        } else {
                          openTab('settings');
                        }
                        return;
                      }
                      setPublishError('');
                      setPublishConsent(false);
                      setPublishModalOpen(true);
                    }}
                    className="min-h-[44px] rounded-2xl bg-[#0084d6] hover:bg-[#0070b8] px-4 py-2.5 text-xs sm:text-sm font-black text-white shadow-sm inline-flex items-center justify-center gap-2 shrink-0 cursor-pointer"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>{text('نشر المتجر وبدء التجربة (14 يومًا مجانًا)', 'Publish & start 14-day free trial')}</span>
                  </button>
                )}
              </div>
            )}

            {/* ── TAB 1: MOBILE-FIRST DASHBOARD OVERVIEW ── */}
            {tab === 'overview' && (
              <div className="space-y-4 sm:space-y-5 animate-fadeIn">
                {/* Welcome & Store Status Hero Card */}
                <section className="rounded-3xl bg-gradient-to-br from-[#071B33] via-[#0d2d54] to-[#103C68] text-white p-5 sm:p-6 shadow-lg relative overflow-hidden">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -top-12 -end-12 h-40 w-40 rounded-full bg-[#38D5FF]/20 blur-2xl"
                  />
                  <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <p className="text-xs font-extrabold text-[#7dd3fc]">
                        {text(`أهلاً بك، ${user.username}`, `Welcome back, ${user.username}`)}
                      </p>
                      <h2 className="text-xl sm:text-2xl font-black mt-1 leading-snug break-words">
                        {store.name}
                      </h2>
                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 border border-white/20 px-3 py-1 text-xs font-extrabold">
                          <span className={`h-2 w-2 rounded-full ${statusDotColor}`} />
                          {status}
                        </span>
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0099DC]/25 border border-[#38D5FF]/35 px-3 py-1 text-xs font-extrabold text-[#d8f3ff]">
                          <CreditCard className="w-3.5 h-3.5" />
                          {currentPlanLabel}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => setIsShareModalOpen(true)}
                        className="inline-flex min-h-[44px] items-center gap-2 rounded-2xl bg-[#0099DC] hover:bg-[#14a9ea] px-4 py-2.5 text-xs font-black text-white shadow-md active:scale-95 transition-all cursor-pointer"
                      >
                        <Share2 className="w-4 h-4" />
                        <span>{text('مشاركة المتجر', 'Share store')}</span>
                      </button>
                    </div>
                  </div>
                </section>

                {/* M08: Empty Store First-Product & Data-Driven Readiness Checklist (shown before KPIs / install prompts) */}
                {!loading && (products.length === 0 || !active || !setupThemeChosen || !store.logo_data || !hasValidWhatsapp || !setupShared || !hasPreviewedStore) && (
                  <section
                    aria-label={text('تجهيز متجرك لأول طلب', 'Store launch checklist')}
                    className="rounded-3xl border border-sky-200 bg-white p-5 sm:p-6 shadow-sm space-y-4"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div>
                        <span className="inline-block rounded-full bg-sky-50 border border-sky-200 px-3 py-1 text-[11px] font-black text-[#0084d6]">
                          {text('مبروك! متجرك أصبح جاهزًا للتجهيز.', 'Your store is ready to set up!')}
                        </span>
                        <h3 className="mt-2 text-base sm:text-lg font-black text-[#071B33]">
                          {products.length === 0
                            ? active
                              ? text('متجرك فعّال، خلّيه جاهز لأول طلب', 'Your store is active — get it ready for your first order')
                              : text('متجرك قيد التجهيز، أكمل الخطوات ليصبح جاهزًا للبيع', 'Your store is in setup — complete these steps to get ready')
                            : text('استكمل جاهزية متجرك', 'Complete your store readiness')}
                        </h3>
                        <p className="mt-1 text-xs sm:text-sm text-slate-600 font-medium">
                          {active
                            ? text('أضف أول منتج بصورة وسعر واضح ليتمكن عملاؤك من التصفح والطلب فورًا.', 'Add your first product with a clear photo and price so customers can order.')
                            : text('تفعيل الاشتراك منفصل عن تجهيز المنتجات — يمكنك مراجعة بياناتك ومعاينة المتجر ثم التفعيل.', 'Activation is separate from catalog readiness — verify your details, preview your store, then activate.')}
                        </p>
                      </div>

                      {products.length === 0 ? (
                        <button
                          type="button"
                          onClick={() => {
                            if (canManageCatalog) {
                              setAutoOpenAddProduct(true);
                              openTab('products');
                            } else {
                              openTab('subscription');
                            }
                          }}
                          className="min-h-[48px] px-5 py-3 rounded-2xl bg-[#0084d6] hover:bg-[#0074bd] text-white text-xs sm:text-sm font-black shadow-md flex items-center justify-center gap-2 shrink-0 cursor-pointer"
                        >
                          <Plus className="w-4 h-4" />
                          <span>{canManageCatalog ? text('أضف أول منتج', 'Add first product') : text('استكمال تفعيل المتجر', 'Activate store')}</span>
                        </button>
                      ) : trialEligible ? (
                        <button
                          type="button"
                          onClick={() => {
                            if (!hasValidWhatsapp) {
                              openTab('settings');
                              return;
                            }
                            setPublishError('');
                            setPublishConsent(false);
                            setPublishModalOpen(true);
                          }}
                          className="min-h-[48px] px-5 py-3 rounded-2xl bg-[#0084d6] hover:bg-[#0074bd] text-white text-xs sm:text-sm font-black shadow-md flex items-center justify-center gap-2 shrink-0 cursor-pointer"
                        >
                          <Sparkles className="w-4 h-4" />
                          <span>{text('نشر المتجر وبدء التجربة (14 يومًا مجانًا)', 'Publish & start 14-day trial')}</span>
                        </button>
                      ) : null}
                    </div>

                    <progress className="mb-3 h-2 w-full accent-sky-600"
                      aria-label={text('تقدم تجهيز المتجر', 'Store setup progress')}
                      value={[products.length > 0, setupThemeChosen, Boolean(store.logo_data), hasValidWhatsapp, active, setupShared].filter(Boolean).length}
                      max={6}
                    />
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                      {[
                        {
                          done: products.length > 0,
                          label: text('إضافة أول منتج', 'Add first product'),
                          onClick: () => {
                            if (canManageCatalog) {
                              setAutoOpenAddProduct(true);
                              openTab('products');
                            } else {
                              openTab('subscription');
                            }
                          },
                        },
                        {
                          done: setupThemeChosen,
                          label: text('اختيار التصميم', 'Choose a theme'),
                          onClick: () => openTab('settings'),
                        },
                        {
                          done: Boolean(store.logo_data),
                          label: text('الشعار (اختياري)', 'Logo (optional)'),
                          onClick: () => openTab('settings'),
                        },
                        {
                          done: hasValidWhatsapp,
                          label: text('تجهيز استقبال الطلبات', 'Set up orders'),
                          onClick: () => openTab('settings'),
                        },
                        {
                          done: active,
                          label: trialEligible
                            ? text('نشر المتجر وبدء التجربة (14 يومًا)', 'Publish & start 14-day trial')
                            : text('نشر وتفعيل المتجر', 'Publish & activate store'),
                          onClick: () => {
                            if (trialEligible && readyForTrialPublish) {
                              setPublishError('');
                              setPublishConsent(false);
                              setPublishModalOpen(true);
                            } else {
                              openTab('subscription');
                            }
                          },
                        },
                        {
                          done: setupShared,
                          label: text('مشاركة رابط المتجر', 'Share store link'),
                          onClick: () => setIsShareModalOpen(true),
                        },
                      ].map((step) => (
                        <button
                          key={step.label}
                          type="button"
                          onClick={step.onClick}
                          className={`rounded-2xl border p-3 text-start flex items-center gap-2.5 transition-colors cursor-pointer ${
                            step.done
                              ? 'border-emerald-200 bg-emerald-50/70 text-emerald-900'
                              : 'border-slate-200 bg-slate-50/70 hover:border-sky-300 text-slate-800'
                          }`}
                        >
                          <span
                            className={`grid h-6 w-6 shrink-0 place-items-center rounded-full text-xs font-black ${
                              step.done ? 'bg-emerald-600 text-white' : 'bg-white border border-slate-300 text-slate-400'
                            }`}
                          >
                            {step.done ? <Check className="w-3.5 h-3.5" /> : '•'}
                          </span>
                          <span className="text-xs font-extrabold leading-snug">{step.label}</span>
                        </button>
                      ))}
                    </div>
                  </section>
                )}

                {/* Mobile 2-Column / Desktop 4-Column KPI Grid (Hidden when completely empty 0 products & 0 orders per M08) */}
                {(products.length > 0 || orders.length > 0) && (
                <section aria-label={text('إحصائيات المتجر', 'Store statistics')} className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                  <button
                    type="button"
                    onClick={() => openTab('products')}
                    className="rounded-2xl border border-slate-200/90 bg-white p-4 text-start shadow-sm hover:border-sky-300 active:scale-[0.98] transition-all cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-500">{text('المنتجات', 'Products')}</span>
                      <span className="grid h-8 w-8 place-items-center rounded-xl bg-sky-50 text-sky-600">
                        <Package className="w-4 h-4" />
                      </span>
                    </div>
                    <strong className="mt-2.5 block text-2xl font-black text-slate-900">
                      {loading ? '—' : products.length.toLocaleString(ar ? 'ar-EG' : 'en-US')}
                    </strong>
                  </button>

                  <button
                    type="button"
                    onClick={() => openTab('orders')}
                    className="rounded-2xl border border-slate-200/90 bg-white p-4 text-start shadow-sm hover:border-sky-300 active:scale-[0.98] transition-all cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-500">{text('إجمالي الطلبات', 'Total orders')}</span>
                      <span className="grid h-8 w-8 place-items-center rounded-xl bg-indigo-50 text-indigo-600">
                        <ShoppingBag className="w-4 h-4" />
                      </span>
                    </div>
                    <strong className="mt-2.5 block text-2xl font-black text-slate-900">
                      {loading ? '—' : orders.length.toLocaleString(ar ? 'ar-EG' : 'en-US')}
                    </strong>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setOrderFilter('new');
                      openTab('orders');
                    }}
                    className="rounded-2xl border border-slate-200/90 bg-white p-4 text-start shadow-sm hover:border-emerald-300 active:scale-[0.98] transition-all cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-500">{text('طلبات جديدة', 'New orders')}</span>
                      <span className="grid h-8 w-8 place-items-center rounded-xl bg-emerald-50 text-emerald-600">
                        <Bell className="w-4 h-4" />
                      </span>
                    </div>
                    <strong className="mt-2.5 block text-2xl font-black text-emerald-700">
                      {loading ? '—' : newOrdersCount.toLocaleString(ar ? 'ar-EG' : 'en-US')}
                    </strong>
                  </button>

                  <button
                    type="button"
                    onClick={() => openTab('orders')}
                    className="rounded-2xl border border-slate-200/90 bg-white p-4 text-start shadow-sm hover:border-sky-300 active:scale-[0.98] transition-all cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-500">{text('قيمة الطلبات', 'Orders value')}</span>
                      <span className="grid h-8 w-8 place-items-center rounded-xl bg-amber-50 text-amber-600">
                        <TrendingUp className="w-4 h-4" />
                      </span>
                    </div>
                    <strong className="mt-2.5 block text-lg sm:text-xl font-black text-slate-900 truncate">
                      {loading
                        ? '—'
                        : `${totalSalesAmount.toLocaleString(ar ? 'ar-EG' : 'en-US')} ${store.currency}`}
                    </strong>
                    <span className="block text-[10.5px] font-semibold text-slate-400 mt-0.5">
                      {text('بدون الطلبات الملغاة', 'Excluding cancelled')}
                    </span>
                  </button>
                </section>
                )}

                {/* M12 Focused Quick Actions (No duplicate Copy/Preview/QR cards — consolidated in Share modal) */}
                <section className="rounded-3xl border border-slate-200/90 bg-white p-4 sm:p-6 shadow-sm">
                  <h3 className="text-sm sm:text-base font-black text-slate-900 mb-3.5">
                    {text('إجراءات سريعة', 'Quick actions')}
                  </h3>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setAutoOpenAddProduct(true);
                        openTab('products');
                      }}
                      className="min-h-[56px] rounded-2xl border border-sky-200 bg-sky-50/80 hover:bg-sky-100 p-3 text-start flex items-center gap-2.5 active:scale-[0.98] transition-all cursor-pointer"
                    >
                      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#0084d6] text-white">
                        <Plus className="w-5 h-5" />
                      </span>
                      <span className="text-xs sm:text-sm font-black text-sky-950 leading-snug">
                        {text('إضافة منتج', 'Add product')}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => openTab('orders')}
                      className="min-h-[56px] rounded-2xl border border-slate-200 bg-slate-50 hover:bg-slate-100 p-3 text-start flex items-center gap-2.5 active:scale-[0.98] transition-all cursor-pointer"
                    >
                      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white border border-slate-200 text-indigo-600">
                        <ShoppingBag className="w-5 h-5" />
                      </span>
                      <span className="text-xs sm:text-sm font-black text-slate-900 leading-snug">
                        {text('متابعة الطلبات', 'Track orders')}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setIsShareModalOpen(true)}
                      className="min-h-[56px] rounded-2xl border border-sky-200 bg-sky-50/60 hover:bg-sky-100 p-3 text-start flex items-center gap-2.5 active:scale-[0.98] transition-all cursor-pointer"
                    >
                      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white border border-sky-200 text-[#0084d6]">
                        <Share2 className="w-5 h-5" />
                      </span>
                      <span className="text-xs sm:text-sm font-black text-slate-900 leading-snug">
                        {text('مشاركة المتجر و QR', 'Share & QR')}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => openTab('settings')}
                      className="min-h-[56px] rounded-2xl border border-slate-200 bg-slate-50 hover:bg-slate-100 p-3 text-start flex items-center gap-2.5 active:scale-[0.98] transition-all cursor-pointer"
                    >
                      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white border border-slate-200 text-slate-700">
                        <Settings className="w-5 h-5" />
                      </span>
                      <span className="text-xs sm:text-sm font-black text-slate-900 leading-snug">
                        {text('بيانات المتجر', 'Store details')}
                      </span>
                    </button>
                  </div>
                </section>

                {/* M12 Honest Onboarding & Support Card */}
                <section className="rounded-3xl border border-slate-200/90 bg-white p-4 sm:p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-emerald-50 text-emerald-700 border border-emerald-200/70">
                      <Headphones className="w-5 h-5" />
                    </span>
                    <div>
                      <h3 className="text-sm font-black text-slate-900">
                        {text('تحتاج مساعدة في تجهيز متجرك؟', 'Need help setting up your store?')}
                      </h3>
                      <p className="mt-0.5 text-xs text-slate-600 font-medium leading-relaxed">
                        {text(
                          'فريق دعيدر يساعدك في تجهيز أول 5 منتجات ومراجعة إعدادات استقبال الطلبات عبر واتساب الدعم.',
                          'Daidar team can help you set up your first 5 products and review your order flow on WhatsApp.'
                        )}
                      </p>
                    </div>
                  </div>
                  <a
                    href={support}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[42px] rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 px-4 py-2 text-xs font-black text-emerald-800 inline-flex items-center justify-center gap-1.5 shrink-0"
                  >
                    <span>{text('تواصل مع الدعم عبر واتساب', 'Chat on WhatsApp')}</span>
                  </a>
                </section>
              </div>
            )}

            {/* ── TAB 2: PRODUCTS (Available in both active and M09 draft-prep state) ── */}
            {tab === 'products' &&
              (canManageCatalog ? (
                <ProductsView
                  products={products}
                  store={store}
                  subscription={subscription}
                  onRefresh={load}
                  autoOpenAdd={autoOpenAddProduct}
                  onAutoOpenHandled={() => setAutoOpenAddProduct(false)}
                  isOnline={pwaInstall?.isOnline ?? true}
                  storeActive={active}
                  onPreviewStore={() => handleOwnerPreview(store.id)}
                  onCopyStoreLink={() => void copy()}
                />
              ) : (
                <div className="rounded-3xl border border-slate-200 bg-white p-6 text-sm font-bold text-slate-700">
                  {text('تعديل المنتجات متاح بعد تجديد الاشتراك، بينما يمكنك مراجعة الطلبات السابقة في أي وقت.', 'Product editing requires an active subscription; past orders remain viewable.')}
                </div>
              ))}

            {/* ── TAB 3: MOBILE-FIRST ORDERS MANAGEMENT ── */}
            {tab === 'orders' && (
              <section className="space-y-4 animate-fadeIn">
                <div className="rounded-3xl border border-slate-200/90 bg-white p-4 sm:p-6 shadow-sm space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="text-lg sm:text-xl font-black text-slate-900">
                        {text('إدارة طلبات المتجر', 'Store Orders')}
                      </h2>
                      <p role="status" className="text-xs font-medium text-slate-500 mt-0.5">
                        {text('عرض', 'Showing')} {filteredOrders.length} {text('من', 'of')} {orders.length}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={async () => {
                          if (!store) return;
                          try {
                            const { blob, filename } = await api.exportStoreOrdersCsv(store.id, {
                              status: orderFilter || undefined,
                              q: orderSearch.trim() || undefined,
                            });
                            const url = URL.createObjectURL(blob);
                            const a = document.createElement('a');
                            a.href = url;
                            a.download = filename;
                            a.click();
                            URL.revokeObjectURL(url);
                            showToast(text('تم تصدير الطلبات بنجاح.', 'Orders CSV exported.'));
                          } catch (e: any) {
                            if (e?.code === 'GOLD_PLAN_REQUIRED') {
                              showToast(text('تصدير الطلبات CSV متاح للباقة الذهبية (Gold) فقط.', 'Order CSV export requires Gold plan.'));
                              goToUpgrade();
                            } else {
                              setError(e instanceof Error ? e.message : text('تعذر تصدير الطلبات', 'Could not export orders'));
                            }
                          }
                        }}
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-sky-200 bg-sky-50 hover:bg-sky-100 px-3 text-xs font-extrabold text-sky-900 cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>{text('تصدير CSV', 'Export CSV')}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void load()}
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-extrabold text-slate-700 cursor-pointer"
                      >
                        <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                        <span>{text('تحديث', 'Refresh')}</span>
                      </button>
                    </div>
                  </div>

                  {/* Search Input */}
                  <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2">
                    <input
                      type="search"
                      value={orderSearch}
                      onChange={(e) => setOrderSearch(e.target.value)}
                      placeholder={text('ابحث باسم العميل، رقم التليفون، أو رقم الطلب…', 'Search customer, phone, or order ID…')}
                      className="w-full min-h-[36px] bg-transparent text-base sm:text-sm font-medium focus:outline-none"
                    />
                    {(orderSearch || orderFilter) && (
                      <button
                        type="button"
                        onClick={() => {
                          setOrderSearch('');
                          setOrderFilter('');
                        }}
                        className="shrink-0 text-xs font-bold text-rose-600 px-2"
                      >
                        {text('مسح', 'Clear')}
                      </button>
                    )}
                  </div>

                  {/* Horizontal Scrollable Order Status Filter Pills */}
                  <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
                    <button
                      type="button"
                      onClick={() => setOrderFilter('')}
                      className={`shrink-0 min-h-[38px] rounded-full px-3.5 text-xs font-extrabold border transition-colors cursor-pointer ${orderFilter === ''
                        ? 'bg-[#071B33] text-white border-[#071B33]'
                        : 'bg-white text-slate-600 border-slate-200'
                        }`}
                    >
                      {text('كل الحالات', 'All')}
                    </button>
                    {orderStatuses.map((st) => (
                      <button
                        key={st.value}
                        type="button"
                        onClick={() => setOrderFilter(st.value)}
                        className={`shrink-0 min-h-[38px] rounded-full px-3.5 text-xs font-extrabold border transition-colors cursor-pointer ${orderFilter === st.value
                          ? 'bg-[#0084d6] text-white border-[#0084d6]'
                          : 'bg-white text-slate-600 border-slate-200'
                          }`}
                      >
                        {st.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Order Cards */}
                {!orders.length ? (
                  <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center">
                    <ShoppingBag className="w-10 h-10 mx-auto text-slate-300 mb-3" />
                    <p className="text-sm font-bold text-slate-600">{text('لا توجد طلبات مسجلة بعد.', 'No recorded orders yet.')}</p>
                  </div>
                ) : !filteredOrders.length ? (
                  <div className="rounded-3xl border border-slate-200 bg-white p-8 text-center text-sm font-bold text-slate-500">
                    {text('لا توجد طلبات مطابقة للبحث.', 'No orders match your filters.')}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                    {filteredOrders.map((o) => {
                      const orderStatus: OrderStatus =
                        o.status === 'completed_via_whatsapp' ? 'new' : o.status;
                      const badgeCls = ORDER_STATUS_STYLES[orderStatus] || ORDER_STATUS_STYLES.new;
                      const dateStr = (() => {
                        try {
                          return new Date(o.created_at.replace(' ', 'T') + 'Z').toLocaleDateString(
                            ar ? 'ar-EG' : 'en-US',
                            { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }
                          );
                        } catch {
                          return o.created_at;
                        }
                      })();

                      return (
                        <article
                          key={o.id}
                          className="rounded-3xl border border-slate-200/90 bg-white p-4 sm:p-5 shadow-sm space-y-3.5 flex flex-col justify-between"
                        >
                          <div className="space-y-3">
                            {/* Top Row: ID + Date + Status Badge */}
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <span dir="ltr" className="block text-[11px] font-mono font-bold text-slate-400 truncate">
                                  #{o.id.slice(-10)}
                                </span>
                                <h3 className="text-base font-black text-slate-900 mt-0.5 truncate">
                                  {o.customer_name}
                                </h3>
                              </div>
                              <span
                                className={`shrink-0 rounded-full border px-3 py-1 text-[11px] font-black ${badgeCls}`}
                              >
                                {getStatusLabel(orderStatus)}
                              </span>
                            </div>

                            {/* Value, Phone, Date */}
                            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-slate-50 border border-slate-100 px-3.5 py-2.5">
                              <div>
                                <span className="block text-[10.5px] font-bold text-slate-400">
                                  {text('قيمة الطلب', 'Order value')}
                                </span>
                                <strong className="text-base font-black text-[#0084d6]">
                                  {Number(o.total_price).toLocaleString(ar ? 'ar-EG' : 'en-US')} {store.currency}
                                </strong>
                              </div>
                              <div className="text-end">
                                <a
                                  dir="ltr"
                                  href={'tel:' + o.customer_phone}
                                  className="inline-flex items-center gap-1 text-xs font-extrabold text-sky-700 hover:underline"
                                >
                                  <Phone className="w-3.5 h-3.5" />
                                  {o.customer_phone}
                                </a>
                                <span className="block text-[10.5px] text-slate-400 mt-0.5">{dateStr}</span>
                              </div>
                            </div>

                            <p className="text-[11px] font-medium text-slate-500">
                              {text('طريقة الطلب: طلب مباشر عبر المتجر (حالة الدفع غير مؤكدة إلكترونيًا)', 'Direct storefront order (payment unverified online)')}
                            </p>
                          </div>

                          {/* Status Selector + Details Button */}
                          <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center gap-2">
                            <select
                              aria-label={`${t('order_status_label')} ${o.id}`}
                              value={orderStatus}
                              disabled={savingOrderId === o.id}
                              onChange={(e) => void changeOrderStatus(o.id, e.target.value as OrderStatus)}
                              className="flex-1 min-w-[140px] min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 text-xs font-extrabold text-slate-800 disabled:opacity-60"
                            >
                              {orderStatuses.map((st) => (
                                <option key={st.value} value={st.value}>
                                  {st.label}
                                </option>
                              ))}
                            </select>

                            <button
                              type="button"
                              onClick={() => setSelectedOrder(o)}
                              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-[#071B33] hover:bg-[#103C68] px-4 text-xs font-black text-white active:scale-95 transition-all cursor-pointer"
                            >
                              <Eye className="w-4 h-4 text-[#38D5FF]" />
                              <span>{text('عرض التفاصيل', 'Details')}</span>
                            </button>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </section>
            )}

            {/* ── TAB 4: SETTINGS (Editable in both active and M09 draft-prep state; EcosystemPanel moved here per M12) ── */}
            {tab === 'settings' && (
              <div className="space-y-5">
                {canManageCatalog ? (
                  <SettingsView store={store} products={products} onRefresh={load} />
                ) : (
                  <div className="space-y-5">
                    <section className="rounded-3xl border border-slate-200 bg-white p-5 space-y-4">
                      <div>
                        <h2 className="font-black text-slate-900">{text('بيانات المتجر', 'Store details')}</h2>
                        <p className="mt-2 break-words text-sm text-slate-600">
                          {store.name} · {store.activity_type} · <span dir="ltr">{store.whatsapp_number}</span>
                        </p>
                        {!normalizeWhatsAppPhone(store.whatsapp_number) && (
                          <p className="mt-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-bold text-amber-900">
                            {text(
                              'تنبيه: رقم الواتساب المحفوظ غير صالح لرابط واتساب، لذلك لن يظهر زر واتساب المتجر حتى يتم تصحيحه.',
                              'Notice: Saved WhatsApp number is invalid; the store WhatsApp button stays hidden until fixed.'
                            )}
                          </p>
                        )}
                      </div>
                      <StoreLogoUploader
                        logoData={store.logo_data || ''}
                        storeName={store.name}
                        isArabic={ar}
                        onSaved={(nextLogo) => setStore((current) => (current ? { ...current, logo_data: nextLogo } : current))}
                      />
                    </section>
                    <StoreThemePicker
                      value={pendingSettingsTheme}
                      savedValue={resolveStoreThemeId(store.theme_id)}
                      onChange={setPendingSettingsTheme}
                      onSave={saveStoreTheme}
                      isArabic={ar}
                      store={store}
                      products={products}
                      title={text('تصميم (ثيم) واجهة المتجر', 'Storefront Theme')}
                    />
                  </div>
                )}
                <EcosystemPanel
                  system="store"
                  ar={ar}
                  storePlan={{ id: store.id, name: currentPlanLabel, status: ecosystemStatus }}
                />
              </div>
            )}

            {/* ── TAB 5: SUBSCRIPTION ── */}
            {tab === 'subscription' && (
              <section className="space-y-4 animate-fadeIn">
                <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-lg font-black text-slate-900">{text('حالة اشتراك المتجر', 'Store subscription status')}</h2>
                    {isTrialActive && trialCountdownLabel && (
                      <span className="rounded-full bg-sky-50 border border-sky-200 px-3 py-1 text-xs font-black text-[#0084d6]">
                        {trialCountdownLabel}
                      </span>
                    )}
                  </div>
                  <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
                    <div className="rounded-2xl bg-slate-50 p-3.5">
                      <dt className="text-xs font-bold text-slate-500">{text('الخطة الحالية', 'Current plan')}</dt>
                      <dd className="mt-1 font-black text-slate-900">{currentPlanLabel}</dd>
                    </div>
                    <div className="rounded-2xl bg-slate-50 p-3.5">
                      <dt className="text-xs font-bold text-slate-500">{text('الحالة', 'Status')}</dt>
                      <dd className="mt-1 font-black text-slate-900">{status}</dd>
                    </div>
                    <div className="rounded-2xl bg-slate-50 p-3.5">
                      <dt className="text-xs font-bold text-slate-500">{text('البداية', 'Starts')}</dt>
                      <dd dir="ltr" className="mt-1 font-black font-mono text-slate-900">
                        {(paidSubscription || isTrialSub) && subscription?.start_date ? subscription.start_date.slice(0, 10) : '—'}
                      </dd>
                    </div>
                    <div className="rounded-2xl bg-slate-50 p-3.5">
                      <dt className="text-xs font-bold text-slate-500">{text('الانتهاء', 'Expires')}</dt>
                      <dd dir="ltr" className="mt-1 font-black font-mono text-slate-900">
                        {(paidSubscription || isTrialSub) && subscription?.end_date ? subscription.end_date.slice(0, 10) : '—'}
                      </dd>
                    </div>
                  </dl>
                  {trialEligible && (
                    <div className="mt-4 rounded-2xl border border-sky-200 bg-sky-50/70 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <p className="text-xs sm:text-sm font-bold text-slate-700">
                        {text(
                          'يمكنك بدء فترة تجريبية مجانية لمدة 14 يومًا بدون دفع مقدم بعد إضافة أول منتج.',
                          'You can start a 14-day free trial with no upfront payment once your first product is added.'
                        )}
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          if (!readyForTrialPublish) {
                            setAutoOpenAddProduct(true);
                            openTab('products');
                            return;
                          }
                          setPublishError('');
                          setPublishConsent(false);
                          setPublishModalOpen(true);
                        }}
                        className="min-h-[42px] rounded-xl bg-[#0084d6] hover:bg-[#0070b8] px-4 py-2 text-xs font-black text-white shrink-0 cursor-pointer"
                      >
                        {text('نشر المتجر وبدء التجربة (14 يومًا)', 'Publish & start 14-day trial')}
                      </button>
                    </div>
                  )}

                  {/* Clear scroll-down guidance & compact Domain shortcut */}
                  <div className="mt-4 pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                    <button
                      type="button"
                      onClick={() => upgradeSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
                      className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-2xl bg-[#0084d6] hover:bg-[#0070b8] px-4 py-2.5 text-xs sm:text-sm font-black text-white shadow-sm cursor-pointer"
                    >
                      <ChevronDown className="w-4 h-4 animate-bounce" />
                      <span>{text('انزل للأسفل لاختيار الباقة والدفع الإلكتروني', 'Scroll down to choose a plan & pay online')}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => openTab('domains')}
                      className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-2xl border border-sky-200 bg-sky-50 hover:bg-sky-100 px-4 py-2.5 text-xs sm:text-sm font-black text-sky-800 cursor-pointer"
                    >
                      <Globe className="w-4 h-4" />
                      <span>
                        {hasDomain
                          ? text('تغيير أو شراء دومين آخر', 'Change or buy another domain')
                          : text('شراء أو ربط دومين خاص للمتجر', 'Buy or connect a custom domain')}
                      </span>
                    </button>
                  </div>
                </div>

                <div ref={upgradeSectionRef} id="subscription-upgrade-section" className="scroll-mt-6 space-y-6">
                  <StoreReferralCard onSubscriptionUpdated={load} />
                  <SubscriptionCheckout
                    store={store}
                    subscription={subscription}
                    products={products}
                    support={support}
                    isArabic={ar}
                    onThemeSaved={(nextTheme) => setStore((current) => (current ? { ...current, theme_id: nextTheme } : current))}
                    onPaymentActivated={load}
                  />
                </div>
              </section>
            )}

            {/* ── TAB 6: DOMAINS ── */}
            {tab === 'domains' && <DomainManager allowNewRequest={hasDomain} />}

            {/* ── TAB 7: GOLD SALES REPORTS & CSV EXPORT (Tasks 165-166) ── */}
            {tab === 'reports' && store && (
              <SalesReportsView
                storeId={store.id}
                isArabic={ar}
                onUpgrade={goToUpgrade}
                onToast={showToast}
              />
            )}
          </>
        )}
      </main>

      {/* ── ORDER DETAIL BOTTOM SHEET (Mobile) / MODAL (Desktop) ── */}
      {selectedOrder && store && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setSelectedOrder(null)}
          className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center bg-slate-950/65 backdrop-blur-sm p-0 sm:p-4 font-cairo"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-xl max-h-[92dvh] rounded-t-3xl sm:rounded-3xl bg-white border border-slate-200 shadow-2xl flex flex-col overflow-hidden animate-sheetUp"
          >
            <div className="sm:hidden flex justify-center pt-2.5 pb-0.5 shrink-0">
              <span className="h-1.5 w-12 rounded-full bg-slate-300" />
            </div>

            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-3 shrink-0">
              <div className="min-w-0">
                <h3 className="text-base sm:text-lg font-black text-slate-900 truncate">
                  {text('تفاصيل الطلب', 'Order details')} · {selectedOrder.customer_name}
                </h3>
                <a
                  dir="ltr"
                  href={'tel:' + selectedOrder.customer_phone}
                  className="inline-flex items-center gap-1.5 text-xs font-extrabold text-sky-700 mt-0.5"
                >
                  <Phone className="w-3.5 h-3.5" />
                  {selectedOrder.customer_phone}
                </a>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                aria-label={text('إغلاق', 'Close')}
                className="h-10 w-10 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              <div className="flex items-center justify-between rounded-2xl bg-sky-50 border border-sky-200/80 px-4 py-3">
                <span className="text-xs font-extrabold text-sky-900">{text('إجمالي الطلب', 'Order total')}</span>
                <strong className="text-xl font-black text-[#0084d6]">
                  {Number(selectedOrder.total_price).toLocaleString(ar ? 'ar-EG' : 'en-US')} {store.currency}
                </strong>
              </div>

              <div>
                <label className="block text-xs font-extrabold text-slate-600 mb-1.5">
                  {text('تغيير حالة الطلب', 'Update order status')}
                </label>
                <select
                  value={selectedOrder.status === 'completed_via_whatsapp' ? 'new' : selectedOrder.status}
                  disabled={savingOrderId === selectedOrder.id}
                  onChange={(e) => void changeOrderStatus(selectedOrder.id, e.target.value as OrderStatus)}
                  className="w-full min-h-[46px] rounded-xl border border-slate-300 bg-white px-3.5 text-sm font-extrabold text-slate-900"
                >
                  {orderStatuses.map((st) => (
                    <option key={st.value} value={st.value}>
                      {st.label}
                    </option>
                  ))}
                </select>
              </div>

              <OrderDetails order={selectedOrder} currency={store.currency} arabic={ar} />
            </div>

            <div className="px-5 py-3.5 border-t border-slate-100 bg-white pb-safe shrink-0">
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="w-full min-h-[46px] rounded-2xl bg-[#071B33] text-white text-sm font-black"
              >
                {text('إغلاق', 'Close')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── MOBILE «المزيد» BOTTOM SHEET ── */}
      {isMoreOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={text('المزيد والإعدادات', 'More & Settings')}
          onClick={() => setIsMoreOpen(false)}
          className="lg:hidden fixed inset-0 z-[70] flex items-end justify-center bg-slate-950/60 backdrop-blur-sm font-cairo"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-h-[88dvh] rounded-t-3xl bg-white border-t border-slate-200 shadow-2xl flex flex-col overflow-hidden animate-sheetUp pb-safe"
          >
            <div className="flex justify-center pt-3 pb-1 shrink-0">
              <span className="h-1.5 w-12 rounded-full bg-slate-300" />
            </div>

            <div className="px-5 py-3 border-b border-slate-100 flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <img src={storeLogo} alt={store?.name || 'Matjari'} className="h-10 w-10 rounded-xl object-cover border border-slate-200 shrink-0" />
                <div className="min-w-0">
                  <div className="text-sm font-black text-slate-900 truncate">{store?.name || user.username}</div>
                  <div className="text-xs font-bold text-slate-500 truncate">{user.username} · {currentPlanLabel}</div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsMoreOpen(false)}
                aria-label={text('إغلاق', 'Close')}
                className="h-10 w-10 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-1.5">
              {store && (
                <>
                  <button
                    type="button"
                    onClick={() => openTab('reports')}
                    className="w-full min-h-[50px] rounded-2xl px-4 py-3 flex items-center gap-3 text-start hover:bg-slate-50 active:bg-slate-100"
                  >
                    <span className="grid h-10 w-10 place-items-center rounded-xl bg-amber-50 text-amber-700 shrink-0">
                      <TrendingUp className="w-5 h-5" />
                    </span>
                    <div className="flex-1 min-w-0">
                      <span className="block text-sm font-black text-slate-900">{text('تقارير المبيعات وتصدير الطلبات', 'Sales reports & CSV export')}</span>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => openTab('settings')}
                    className="w-full min-h-[50px] rounded-2xl px-4 py-3 flex items-center gap-3 text-start hover:bg-slate-50 active:bg-slate-100"
                  >
                    <span className="grid h-10 w-10 place-items-center rounded-xl bg-sky-50 text-sky-700 shrink-0">
                      <Settings className="w-5 h-5" />
                    </span>
                    <div className="flex-1 min-w-0">
                      <span className="block text-sm font-black text-slate-900">{text('بيانات المتجر والثيم', 'Store details & theme')}</span>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => openTab('domains')}
                    className="w-full min-h-[50px] rounded-2xl px-4 py-3 flex items-center gap-3 text-start hover:bg-slate-50 active:bg-slate-100"
                  >
                    <span className="grid h-10 w-10 place-items-center rounded-xl bg-indigo-50 text-indigo-700 shrink-0">
                      <Globe className="w-5 h-5" />
                    </span>
                    <div className="flex-1 min-w-0">
                      <span className="block text-sm font-black text-slate-900">{text('إدارة الدومين', 'Domain management')}</span>
                    </div>
                  </button>
                </>
              )}

              <a
                href={`/${ar ? 'ar' : 'en'}/hub`}
                className="w-full min-h-[50px] rounded-2xl px-4 py-3 flex items-center gap-3 text-start hover:bg-slate-50"
              >
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#071B33] text-[#38D5FF] shrink-0">
                  <Layers className="w-5 h-5" />
                </span>
                <div className="flex-1 min-w-0">
                  <span className="block text-sm font-black text-slate-900">{text('حساب دعيدر الموحد', 'Daidar Unified Account')}</span>
                  <span className="block text-[11px] text-slate-500">{text('الانتقال إلى منظومة دعيدر هب', 'Open Daidar Hub')}</span>
                </div>
              </a>

              <a
                href={support}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full min-h-[50px] rounded-2xl px-4 py-3 flex items-center gap-3 text-start hover:bg-slate-50"
              >
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-50 text-emerald-700 shrink-0">
                  <Headphones className="w-5 h-5" />
                </span>
                <span className="text-sm font-black text-slate-900">{text('الدعم الفني', 'Technical support')}</span>
              </a>

              {pwaInstall && !pwaInstall.isInstalled && (
                <button
                  type="button"
                  onClick={() => {
                    setIsMoreOpen(false);
                    pwaInstall.onInstall();
                  }}
                  className="btn-gold-install w-full min-h-[50px] rounded-2xl px-4 py-3 flex items-center gap-3 text-start cursor-pointer"
                >
                  <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#1f1500]/15 text-[#1f1500] shrink-0">
                    <Download className="w-5 h-5 gold-icon-bob" />
                  </span>
                  <span className="text-sm font-black text-[#1f1500]">
                    {text('إضافة إلى الشاشة الرئيسية', 'Add to Home Screen')}
                  </span>
                </button>
              )}

              <div className="pt-2 border-t border-slate-100 mt-2">
                <button
                  type="button"
                  onClick={() => {
                    setIsMoreOpen(false);
                    onLogout();
                  }}
                  className="w-full min-h-[50px] rounded-2xl px-4 py-3 flex items-center gap-3 text-start text-rose-700 hover:bg-rose-50"
                >
                  <span className="grid h-10 w-10 place-items-center rounded-xl bg-rose-100 text-rose-700 shrink-0">
                    <LogOut className="w-5 h-5" />
                  </span>
                  <span className="text-sm font-black">{text('تسجيل الخروج', 'Sign out')}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── FIXED MOBILE BOTTOM NAVIGATION (Safe Area Ready) ── */}
      {store && (
        <nav
          aria-label={text('التنقل السريع للوحة الإدارة', 'Mobile admin navigation')}
          className="lg:hidden fixed bottom-0 inset-x-0 z-50 border-t border-slate-200/90 bg-white/95 backdrop-blur-lg shadow-[0_-8px_28px_rgba(7,27,51,0.08)]"
          style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
        >
          <div className="grid grid-cols-5 h-[66px] max-w-lg mx-auto px-1">
            {[
              { id: 'overview' as const, label: text('الرئيسية', 'Home'), Icon: Home },
              { id: 'products' as const, label: text('المنتجات', 'Products'), Icon: Package },
              { id: 'orders' as const, label: text('الطلبات', 'Orders'), Icon: ShoppingBag, badge: unreadOrderCount || newOrdersCount },
              { id: 'subscription' as const, label: text('الاشتراك', 'Plan'), Icon: CreditCard },
            ].map(({ id, label, Icon, badge }) => {
              const isCurrent = tab === id && !isMoreOpen;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => openTab(id)}
                  aria-current={isCurrent ? 'page' : undefined}
                  className={`relative flex flex-col items-center justify-center gap-1 rounded-xl transition-all active:scale-95 ${isCurrent ? 'text-[#0084d6]' : 'text-slate-500'
                    }`}
                >
                  {isCurrent && (
                    <span className="absolute top-0 inset-x-3 h-[3px] rounded-b-full bg-[#0084d6]" />
                  )}
                  <span className="relative">
                    <Icon className="w-[21px] h-[21px]" strokeWidth={isCurrent ? 2.4 : 2} />
                    {typeof badge === 'number' && badge > 0 && (
                      <span className="absolute -top-1.5 -end-2.5 min-w-[18px] h-[18px] px-1 rounded-full bg-emerald-500 text-white text-[10px] font-black flex items-center justify-center shadow-sm">
                        {badge > 99 ? '99+' : badge}
                      </span>
                    )}
                  </span>
                  <span className={`text-[10.5px] leading-none ${isCurrent ? 'font-black' : 'font-bold'}`}>
                    {label}
                  </span>
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => setIsMoreOpen(true)}
              aria-expanded={isMoreOpen}
              className={`relative flex flex-col items-center justify-center gap-1 rounded-xl transition-all active:scale-95 ${isMoreOpen || isMoreTabActive ? 'text-[#0084d6]' : 'text-slate-500'
                }`}
            >
              {(isMoreOpen || isMoreTabActive) && (
                <span className="absolute top-0 inset-x-3 h-[3px] rounded-b-full bg-[#0084d6]" />
              )}
              <Menu className="w-[21px] h-[21px]" strokeWidth={isMoreOpen || isMoreTabActive ? 2.4 : 2} />
              <span className={`text-[10.5px] leading-none ${isMoreOpen || isMoreTabActive ? 'font-black' : 'font-bold'}`}>
                {text('المزيد', 'More')}
              </span>
            </button>
          </div>
        </nav>
      )}

      {/* M12 Unified Share Store Modal (Preview / Copy / Share / QR / Custom Domain in ONE place) */}
      {isShareModalOpen && store && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={text('مشاركة المتجر', 'Share store')}
          onClick={() => setIsShareModalOpen(false)}
          className="fixed inset-0 z-[72] flex items-end sm:items-center justify-center bg-slate-950/65 backdrop-blur-sm p-0 sm:p-4 font-cairo"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-white border border-slate-200 shadow-2xl p-5 sm:p-6 space-y-4 animate-sheetUp"
          >
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3 className="text-base sm:text-lg font-black text-[#071B33]">{text('مشاركة المتجر', 'Share your store')}</h3>
                <p className="text-xs font-semibold text-slate-500 mt-0.5">
                  {active
                    ? text('انسخ رابط متجرك أو شاركه مع عملائك أو اطبع رمز QR.', 'Copy your link, share it with customers, or print a QR code.')
                    : text('متجرك قيد التجهيز — المعاينة متاحة لك الآن، والمشاركة العامة تُفعّل فور النشر.', 'Your store is in setup — preview is open to you, and public sharing unlocks after publishing.')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsShareModalOpen(false)}
                aria-label={text('إغلاق', 'Close')}
                className="h-9 w-9 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center shrink-0 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-2xl bg-slate-50 border border-slate-200 px-3.5 py-3">
              <span className="block text-[11px] font-bold text-slate-500 mb-1">
                {text('الرابط المباشر للمتجر', 'Direct store link')}
              </span>
              <p dir="ltr" className="break-all font-mono text-xs font-bold text-sky-800">
                {storeUrl}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setIsShareModalOpen(false);
                  handleOwnerPreview(store.id);
                }}
                className="min-h-[46px] rounded-2xl border border-sky-200 bg-sky-50 hover:bg-sky-100 px-3 py-2.5 text-xs font-black text-sky-900 flex items-center justify-center gap-2 cursor-pointer"
              >
                <ExternalLink className="w-4 h-4" />
                <span>{text('معاينة المتجر', 'Preview store')}</span>
              </button>

              <button
                type="button"
                onClick={() => void copy()}
                disabled={!active}
                className="min-h-[46px] rounded-2xl bg-[#0084d6] hover:bg-[#0070b8] disabled:opacity-50 px-3 py-2.5 text-xs font-black text-white flex items-center justify-center gap-2 cursor-pointer disabled:cursor-not-allowed"
              >
                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                <span>{copied ? text('تم النسخ!', 'Copied!') : text('نسخ الرابط', 'Copy link')}</span>
              </button>

              <button
                type="button"
                onClick={() => void shareStore()}
                disabled={!active}
                className="min-h-[46px] rounded-2xl border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-50 px-3 py-2.5 text-xs font-black text-slate-800 flex items-center justify-center gap-2 cursor-pointer disabled:cursor-not-allowed"
              >
                <Share2 className="w-4 h-4 text-violet-600" />
                <span>{text('مشاركة مباشرة', 'Native share')}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setIsShareModalOpen(false);
                  setIsQrModalOpen(true);
                }}
                className="min-h-[46px] rounded-2xl border border-slate-200 bg-white hover:bg-slate-50 px-3 py-2.5 text-xs font-black text-slate-800 flex items-center justify-center gap-2 cursor-pointer"
              >
                <QrCode className="w-4 h-4 text-[#0084d6]" />
                <span>{text('طباعة QR', 'Print QR')}</span>
              </button>
            </div>

            {!hasDomain && (
              <div className="pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    setIsShareModalOpen(false);
                    openTab('domains');
                  }}
                  className="w-full min-h-[42px] rounded-xl border border-sky-200 bg-sky-50/70 hover:bg-sky-100 text-xs font-black text-sky-800 flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Globe className="w-4 h-4" />
                  <span>{text('ربط دومين خاص لمتجرك', 'Connect a custom domain')}</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* M09 Self-Serve 14-Day Trial Explicit Consent Modal */}
      {publishModalOpen && store && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={text('نشر المتجر وبدء التجربة المجانية', 'Publish store & start free trial')}
          onClick={() => !publishingTrial && setPublishModalOpen(false)}
          className="fixed inset-0 z-[75] flex items-end sm:items-center justify-center bg-slate-950/70 backdrop-blur-sm p-0 sm:p-4 font-cairo"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl bg-white border border-slate-200 shadow-2xl p-5 sm:p-6 space-y-4 animate-sheetUp"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-[#0084d6] text-white">
                  <Sparkles className="w-5 h-5" />
                </span>
                <div>
                  <h3 className="text-base sm:text-lg font-black text-[#071B33]">
                    {text('نشر المتجر وبدء التجربة المجانية', 'Publish store & start 14-day trial')}
                  </h3>
                  <p className="text-xs font-semibold text-slate-500">
                    {text('14 يومًا مجانًا · بدون دفع مقدم · بدون تجديد تلقائي', '14 days free · No upfront payment · No auto-charge')}
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={publishingTrial}
                onClick={() => setPublishModalOpen(false)}
                className="h-9 w-9 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center shrink-0 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-2xl border border-sky-200 bg-sky-50/70 p-4 space-y-2 text-xs sm:text-sm text-slate-700">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-600">{text('مدة التجربة:', 'Trial duration:')}</span>
                <strong className="font-black text-[#071B33]">{text('14 يومًا كاملة مجانًا', '14 full days free')}</strong>
              </div>
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-600">{text('تاريخ انتهاء التجربة:', 'Trial ends on:')}</span>
                <strong dir="ltr" className="font-mono font-black text-[#071B33]">{projectedTrialEnd}</strong>
              </div>
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-600">{text('الاشتراك بعد التجربة:', 'After trial:')}</span>
                <strong className="font-black text-[#0084d6]">{text('200 ج.م / شهريًا (الباقة الأساسية)', '200 EGP / mo (Basic Plan)')}</strong>
              </div>
              <p className="pt-2 border-t border-sky-200/80 text-xs leading-relaxed text-slate-600">
                <ShieldCheck className="w-4 h-4 inline-block text-emerald-600 me-1" />
                {text(
                  'لا يُطلب أي دفع مقدم ولا يتم خصم أي مبلغ تلقائيًا عند انتهاء التجربة. تفاصيل التجربة تظهر لك وحدك ولا تظهر لعملائك.',
                  'No upfront payment and no automatic charges when the trial ends. Trial details are strictly private to you.'
                )}
              </p>
            </div>

            {publishError && (
              <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-bold text-rose-700">
                {publishError}
              </div>
            )}

            <label className="flex items-start gap-2.5 rounded-2xl border border-slate-200 bg-slate-50 p-3.5 cursor-pointer">
              <input
                type="checkbox"
                checked={publishConsent}
                onChange={(e) => setPublishConsent(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-[#0084d6] focus:ring-[#0084d6]"
              />
              <span className="text-xs font-bold text-slate-800 leading-relaxed">
                {text(
                  'أؤكد رغبتي في نشر متجري للعملاء وبدء الفترة التجريبية المجانية لمدة 14 يومًا الآن.',
                  'I confirm I want to publish my store to customers and start my 14-day free trial now.'
                )}
              </span>
            </label>

            <div className="flex items-center justify-end gap-2.5 pt-1">
              <button
                type="button"
                disabled={publishingTrial}
                onClick={() => setPublishModalOpen(false)}
                className="min-h-[44px] rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-black text-slate-700 cursor-pointer"
              >
                {text('لاحقًا', 'Later')}
              </button>
              <button
                type="button"
                disabled={publishingTrial || !publishConsent}
                onClick={() => void handlePublishTrial()}
                className="min-h-[44px] rounded-xl bg-[#0084d6] hover:bg-[#0070b8] disabled:opacity-50 px-5 py-2 text-xs sm:text-sm font-black text-white shadow-sm cursor-pointer"
              >
                {publishingTrial ? text('جارٍ النشر…', 'Publishing…') : text('تأكيد النشر وبدء التجربة', 'Confirm & start trial')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Store QR Code Print & A4 PDF Preview Modal */}
      {store && (
        <StoreQrPrintModal
          open={isQrModalOpen}
          onClose={() => setIsQrModalOpen(false)}
          store={store}
          storeUrl={storeUrl}
          hasCustomDomain={hasDomain}
          isArabic={ar}
          onToast={showToast}
        />
      )}

      {/* Floating Support WhatsApp Button — lifted cleanly above Mobile Bottom Navigation */}
      <FloatingWhatsAppButton
        scope="hub"
        ar={ar}
        href={support}
        offsetBottom={Boolean(store)}
        tooltip={text('تواصل مع دعم دعيدر', 'Contact Daidar support')}
        label={text('تواصل مع دعم دعيدر على واتساب', 'Contact Daidar support on WhatsApp')}
      />
    </div>
  );
};
