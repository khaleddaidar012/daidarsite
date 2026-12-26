import { STORE_PLANS, type StorePlanId } from '../../lib/subscription-plans';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  Clock,
  Copy,
  CreditCard,
  ExternalLink,
  MessageCircle,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import { api } from '../services/api';
import type { Product, Store as StoreType, StoreThemeId, Subscription } from '../types';
import { getStoreThemeMeta, resolveStoreThemeId } from '../../../shared/store-themes';
import { StoreThemePicker } from './StoreThemePicker';

type Props = {
  store: StoreType;
  subscription?: Subscription | null;
  products?: Product[];
  support: string;
  isArabic: boolean;
  onThemeSaved?: (themeId: StoreThemeId) => void;
  onPaymentActivated?: () => void | Promise<void>;
};

const DURATION_OPTIONS = [
  { months: 1, labelAr: 'شهر واحد', labelEn: '1 month' },
  { months: 3, labelAr: '3 شهور', labelEn: '3 months' },
  { months: 6, labelAr: '6 شهور', labelEn: '6 months' },
  { months: 12, labelAr: '12 شهرًا (سنة)', labelEn: '12 months (1 yr)' },
] as const;

const format = (n: number, ar: boolean) => new Intl.NumberFormat(ar ? 'ar-EG' : 'en-EG', {
  style: 'currency',
  currency: 'EGP',
  maximumFractionDigits: 0,
}).format(n);

function isKashierOrigin(origin: string): boolean {
  try {
    const u = new URL(origin);
    return u.protocol === 'https:' && (u.hostname === 'kashier.io' || u.hostname.endsWith('.kashier.io'));
  } catch {
    return false;
  }
}

export const SubscriptionCheckout: React.FC<Props> = ({
  store,
  subscription,
  products = [],
  support,
  isArabic: ar,
  onThemeSaved,
  onPaymentActivated,
}) => {
  const [selectedPlan, setSelectedPlan] = useState<StorePlanId>('basic');
  const [months, setMonths] = useState<number>(1);
  const [selectedTheme, setSelectedTheme] = useState<StoreThemeId>(() => resolveStoreThemeId(store.theme_id));
  const [showThemePicker, setShowThemePicker] = useState(false);

  // Manual transfer state (strictly hidden unless automatic payment encounters an issue)
  const [proof, setProof] = useState<File | null>(null);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const [copiedPayment, setCopiedPayment] = useState('');

  // Kashier electronic payment state + Protection Modal
  const [kashierConfig, setKashierConfig] = useState<{
    loaded: boolean;
    enabled: boolean;
    mode: 'test' | 'live';
    allowed_methods: string;
  }>({ loaded: false, enabled: false, mode: 'test', allowed_methods: 'card,wallet' });
  const [startingOnlinePay, setStartingOnlinePay] = useState(false);
  const [onlinePayFailed, setOnlinePayFailed] = useState(false);
  const [activeSession, setActiveSession] = useState<null | {
    orderId: string;
    sessionUrl: string;
    amount: number;
    mode: 'test' | 'live';
  }>(null);
  const [iframeReloadKey, setIframeReloadKey] = useState(0);
  const [iframeLoaded, setIframeLoaded] = useState(false);
  const [verifyingOrderId, setVerifyingOrderId] = useState<string | null>(null);
  const [verifyState, setVerifyState] = useState<
    | null
    | {
        orderId: string;
        status: string;
        activated: boolean;
        mode?: 'test' | 'live';
        error?: string;
      }
  >(null);
  const checkedReturnRef = useRef(false);
  const manualFallbackRef = useRef<HTMLDivElement>(null);

  const text = useCallback((a: string, b: string) => (ar ? a : b), [ar]);

  useEffect(() => {
    setSelectedTheme(resolveStoreThemeId(store.theme_id));
  }, [store.theme_id]);

  useEffect(() => {
    let active = true;
    void api
      .getKashierConfig()
      .then((cfg) => {
        if (active) setKashierConfig({ loaded: true, ...cfg });
      })
      .catch(() => {
        if (active) setKashierConfig((prev) => ({ ...prev, loaded: true }));
      });
    return () => {
      active = false;
    };
  }, []);

  const revealManualFallback = useCallback(() => {
    setOnlinePayFailed(true);
    setActiveSession(null);
    window.setTimeout(() => {
      manualFallbackRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 120);
  }, []);

  const verifyKashierOrder = useCallback(
    async (orderId: string) => {
      setVerifyingOrderId(orderId);
      setError('');
      try {
        const res = await api.verifyKashierPayment(orderId);
        setVerifyState({
          orderId,
          status: res.status,
          activated: res.activated,
          mode: res.mode,
        });
        if (res.activated) {
          setOnlinePayFailed(false);
          await onPaymentActivated?.();
        } else {
          setOnlinePayFailed(true);
        }
      } catch (e) {
        setOnlinePayFailed(true);
        setVerifyState({
          orderId,
          status: 'error',
          activated: false,
          error:
            e instanceof Error
              ? e.message
              : text('تعذر التحقق من عملية الدفع الإلكتروني.', 'Could not verify the electronic payment.'),
        });
      } finally {
        setVerifyingOrderId(null);
      }
    },
    [onPaymentActivated, text]
  );

  // Listen for Kashier postMessage events from our protected checkout iframe
  useEffect(() => {
    if (!activeSession || typeof window === 'undefined') return;
    const onMessage = (event: MessageEvent) => {
      if (!isKashierOrigin(event.origin)) return;
      const msgType = typeof event.data?.message === 'string' ? event.data.message.toLowerCase() : '';
      if (!msgType) return;
      if (msgType === 'success' || msgType === 'merchantstoreredirect') {
        const oid = activeSession.orderId;
        setActiveSession(null);
        void verifyKashierOrder(oid);
      } else if (msgType === 'failure') {
        const oid = activeSession.orderId;
        setActiveSession(null);
        setOnlinePayFailed(true);
        void verifyKashierOrder(oid);
      } else if (msgType === 'closeiframe') {
        const oid = activeSession.orderId;
        setActiveSession(null);
        void verifyKashierOrder(oid);
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [activeSession, verifyKashierOrder]);

  // Handle top-level return redirect (?kashier_order=...)
  useEffect(() => {
    if (checkedReturnRef.current || typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const returnedOrderId = params.get('kashier_order')?.trim();
    if (!returnedOrderId) return;
    checkedReturnRef.current = true;
    const cleanUrl = new URL(window.location.href);
    cleanUrl.searchParams.delete('kashier_order');
    cleanUrl.searchParams.delete('kashier_cancelled');
    window.history.replaceState({}, '', cleanUrl.toString());
    void verifyKashierOrder(returnedOrderId);
  }, [verifyKashierOrder]);

  const totals = useMemo(
    () =>
      ({ monthly: STORE_PLANS[selectedPlan].monthlyPrice, annual: 0 }),
    [selectedPlan]
  );

  const onlineTotal = totals.monthly * months;
  const chosenThemeMeta = getStoreThemeMeta(selectedTheme);

  // Manual transfer stays strictly hidden while automatic payment works normally;
  // it appears ONLY when Kashier is unavailable, session creation fails, user switches from modal shield, or payment did not complete.
  const showManualFallback =
    (kashierConfig.loaded && !kashierConfig.enabled) ||
    onlinePayFailed ||
    Boolean(verifyState && !verifyState.activated);

  async function saveThemeNow(themeId: StoreThemeId) {
    const saved = await api.updateStoreTheme(themeId);
    setSelectedTheme(saved);
    onThemeSaved?.(saved);
  }

  async function copyPayment(id: string, value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedPayment(id);
      window.setTimeout(() => setCopiedPayment(''), 1800);
    } catch {
      setError(text('تعذر النسخ تلقائيًا. يمكنك تحديد الرقم ونسخه.', 'Could not copy automatically. Select and copy the number.'));
    }
  }

  function chooseProof(file: File | undefined) {
    setError('');
    if (!file) {
      setProof(null);
      return;
    }
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setProof(null);
      setError(text('ارفع صورة بصيغة PNG أو JPG أو WEBP.', 'Choose a PNG, JPG, or WEBP image.'));
      return;
    }
    if (file.size > 1024 * 1024) {
      setProof(null);
      setError(text('حجم صورة التحويل يجب ألا يتجاوز 1 ميجابايت.', 'The transfer image must be 1 MB or smaller.'));
      return;
    }
    setProof(file);
  }

  async function startKashierCheckout() {
    if (startingOnlinePay) return;
    setStartingOnlinePay(true);
    setError('');
    try {
      const session = await api.createKashierSession({
        plan_id: selectedPlan,
        months,
        theme_id: selectedTheme,
        locale: ar ? 'ar' : 'en',
      });
      onThemeSaved?.(selectedTheme);
      setIframeLoaded(false);
      setIframeReloadKey((k) => k + 1);
      setActiveSession({
        orderId: session.orderId,
        sessionUrl: session.sessionUrl,
        amount: session.amount,
        mode: session.mode,
      });
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : text(
              'تعذر فتح بوابة الدفع الإلكتروني حاليًا. يمكنك المحاولة مرة أخرى أو استخدام التحويل اليدوي بالأسفل.',
              'Could not start online checkout right now. You can retry or use manual transfer below.'
            )
      );
      revealManualFallback();
    } finally {
      setStartingOnlinePay(false);
    }
  }

  function closeProtectedModal() {
    if (!activeSession) return;
    const oid = activeSession.orderId;
    setActiveSession(null);
    void verifyKashierOrder(oid);
  }

  async function submitProof() {
    if (!proof) {
      setError(text('ارفع صورة إيصال التحويل أولاً.', 'Upload your transfer receipt first.'));
      return;
    }
    setSending(true);
    setError('');
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => (typeof reader.result === 'string' ? resolve(reader.result) : reject(new Error('تعذر قراءة الصورة')));
        reader.onerror = () => reject(new Error('تعذر قراءة الصورة'));
        reader.readAsDataURL(proof);
      });
      await api.createSubscriptionPaymentRequest(selectedPlan, dataUrl, selectedTheme);
      onThemeSaved?.(selectedTheme);
      setSent(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : text('تعذر إرسال طلب الاشتراك. حاول مرة أخرى.', 'Could not submit the request. Try again.'));
    } finally {
      setSending(false);
    }
  }

  const waHref = (() => {
    const url = new URL(support);
    url.searchParams.set(
      'text',
      `مرحباً، أريد الاستفسار عن اشتراك متجر ${store.name} (${store.id}). إجمالي المبلغ عندي ${totals.monthly} جنيه شهرياً.`
    );
    return url.toString();
  })();

  if(subscription?.plan_name==='D_hub' && subscription.status==='active' && Date.parse(subscription.end_date||'')>Date.now()){
    return <section className="rounded-2xl bg-slate-900 p-6 text-white">
      <h2 className="text-xl font-bold">{ar?'متجرك مشمول في اشتراك D_hub':'Your store is included with D_hub'}</h2>
      <p className="mt-2">{ar?'لا تحتاج إلى دفع اشتراك منفصل للمتجر.':'No separate store payment is required.'}</p>
      <a className="mt-4 inline-block rounded-xl bg-cyan-300 px-4 py-2 font-bold text-slate-950" href={ar?'/ar/hub/subscriptions':'/en/hub/subscriptions'}>{ar?'إدارة الاشتراك':'Manage membership'}</a>
    </section>
  }
  return (
    <section className="space-y-4" aria-labelledby="subscription-options-title">
      {/* Protected Kashier Checkout Modal (Shield Layer: never strands customer on a broken Kashier screen) */}
      {activeSession && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={text('بوابة الدفع الإلكتروني الآمنة', 'Secure Online Payment')}
          className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/75 backdrop-blur-sm p-2 sm:p-4 font-cairo"
        >
          <div className="w-full max-w-4xl h-[92dvh] sm:h-[88dvh] rounded-3xl bg-white border border-slate-200 shadow-2xl flex flex-col overflow-hidden">
            {/* Top Shield Bar */}
            <div className="bg-[#071B33] text-white px-4 sm:px-5 py-3.5 flex flex-wrap items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 shrink-0">
                  <ShieldCheck className="w-5 h-5" />
                </span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm sm:text-base font-black truncate">
                      {text('بوابة الدفع الآمنة — كاشير', 'Secure Checkout — Kashier')}
                    </h3>
                    <span className="rounded-full bg-[#38D5FF]/15 border border-[#38D5FF]/35 px-2.5 py-0.5 text-[11px] font-black text-[#38D5FF]">
                      {format(activeSession.amount, ar)}
                    </span>
                    {activeSession.mode === 'test' && (
                      <span className="rounded-full bg-amber-400/20 border border-amber-300/40 px-2 py-0.5 text-[10px] font-black text-amber-200">
                        Test Mode
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setIframeLoaded(false);
                    setIframeReloadKey((k) => k + 1);
                  }}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 hover:bg-white/20 px-3 py-1.5 text-xs font-bold text-white cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">{text('إعادة تحميل البوابة', 'Reload gateway')}</span>
                </button>
                <a
                  href={activeSession.sessionUrl}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-sky-400/40 bg-sky-500/20 hover:bg-sky-500/30 px-3 py-1.5 text-xs font-bold text-sky-100"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">{text('فتح في صفحة كاملة', 'Open full page')}</span>
                </a>
                <button
                  type="button"
                  onClick={closeProtectedModal}
                  aria-label={text('إغلاق نافذة الدفع', 'Close payment window')}
                  className="grid h-9 w-9 place-items-center rounded-xl bg-white/10 hover:bg-rose-500/80 text-white transition cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Embedded Kashier Checkout Frame */}
            <div className="relative flex-1 bg-slate-50 overflow-hidden">
              {!iframeLoaded && (
                <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-white/95">
                  <RefreshCw className="w-8 h-8 animate-spin text-[#0084d6]" />
                  <p className="text-sm font-black text-slate-800">
                    {text('جارٍ تحميل بوابة الدفع الإلكتروني الآمنة…', 'Loading secure payment gateway…')}
                  </p>
                </div>
              )}
              <iframe
                key={iframeReloadKey}
                src={activeSession.sessionUrl}
                title={text('بوابة الدفع الإلكتروني كاشير', 'Kashier Electronic Payment')}
                allow="payment *; clipboard-write"
                onLoad={() => setIframeLoaded(true)}
                className="w-full h-full border-0 bg-white"
              />
            </div>

            {/* Bottom Protection Bar: instant retry or seamless switch to manual fallback if Kashier hiccups */}
            <div className="border-t border-slate-200 bg-slate-50 px-4 sm:px-5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 shrink-0">
              <p className="text-xs font-bold text-slate-600">
                {text(
                  'ظهرت رسالة خطأ أو بطء من البوابة؟ جرّب إعادة التحميل أو استخدم التحويل اليدوي فورًا:',
                  'Seeing a gateway hiccup or error? Reload once or switch to manual transfer immediately:'
                )}
              </p>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setIframeLoaded(false);
                    setIframeReloadKey((k) => k + 1);
                  }}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-sky-200 bg-sky-50 hover:bg-sky-100 px-3 py-1.5 text-xs font-black text-sky-800 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>{text('إعادة المحاولة', 'Retry')}</span>
                </button>
                <button
                  type="button"
                  onClick={revealManualFallback}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-3.5 py-1.5 text-xs font-black text-white cursor-pointer"
                >
                  <span>{text('التحويل اليدوي (فودافون كاش / إنستا باي)', 'Manual transfer fallback')}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Kashier Return Verification Banner */}
      {verifyingOrderId && (
        <div role="status" className="rounded-2xl border border-sky-200 bg-sky-50 p-5 text-sky-950 flex items-center gap-3">
          <RefreshCw className="w-5 h-5 animate-spin text-sky-600 shrink-0" />
          <div>
            <p className="font-black text-sm">
              {text('جارٍ التحقق من عملية الدفع الإلكتروني وتفعيل اشتراكك…', 'Verifying your online payment and activating your subscription…')}
            </p>
            <p className="text-xs text-sky-700 mt-0.5" dir="ltr">
              #{verifyingOrderId}
            </p>
          </div>
        </div>
      )}

      {verifyState && !verifyingOrderId && (
        <div
          role={verifyState.activated ? 'status' : 'alert'}
          className={`rounded-2xl border p-5 ${
            verifyState.activated
              ? 'border-emerald-300 bg-emerald-50 text-emerald-950'
              : 'border-amber-300 bg-amber-50 text-amber-950'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-black">
              {verifyState.activated ? (
                <Check className="text-emerald-600 shrink-0" />
              ) : (
                <Clock className="text-amber-700 shrink-0" />
              )}
              <span>
                {verifyState.activated
                  ? text('تم تأكيد الدفع الإلكتروني وتفعيل اشتراك متجرك بنجاح!', 'Online payment confirmed and your store subscription is now active!')
                  : verifyState.status === 'pending'
                    ? text('لم يكتمل الدفع الإلكتروني بعد أو قيد التأكيد', 'Payment is still pending or not completed yet')
                    : verifyState.status === 'cancelled'
                      ? text('تم إلغاء عملية الدفع الإلكتروني', 'Online payment was cancelled')
                      : verifyState.status === 'expired'
                        ? text('انتهت صلاحية جلسة الدفع الإلكتروني', 'Online payment session expired')
                        : text('لم تكتمل عملية الدفع الإلكتروني', 'Online payment did not complete')}
              </span>
            </div>
            {verifyState.mode === 'test' && (
              <span className="rounded-full border border-amber-300 bg-amber-100 px-2.5 py-0.5 text-[11px] font-black text-amber-900">
                {text('وضع الاختبار · Test Mode', 'Test Mode')}
              </span>
            )}
          </div>
          <p className="mt-2 text-xs sm:text-sm leading-6 opacity-90">
            {verifyState.activated
              ? text(
                  'تم تحديث حالة متجرك تلقائيًا، وأُضيفت المدة المدفوعة بعد أي أيام تجريبية متبقية دون خسارة يوم واحد.',
                  'Your store status has been updated automatically, with your paid term added after any remaining trial days.'
                )
              : verifyState.error ||
                text(
                  'يمكنك إعادة التحقق أو المحاولة مرة أخرى، كما أتحنا لك التحويل اليدوي كبديل بالأسفل.',
                  'You can re-check or retry online payment, or use manual transfer as a fallback below.'
                )}
          </p>
          {!verifyState.activated && (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => void verifyKashierOrder(verifyState.orderId)}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-amber-900 px-4 py-2 text-xs font-black text-white cursor-pointer"
              >
                <RefreshCw size={14} />
                {text('إعادة التحقق من الدفع', 'Re-check payment')}
              </button>
              <button
                type="button"
                onClick={() => manualFallbackRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-amber-300 bg-white px-4 py-2 text-xs font-black text-amber-950 cursor-pointer"
              >
                <ChevronDown size={14} />
                {text('استخدام التحويل اليدوي بالأسفل', 'Use manual transfer below')}
              </button>
            </div>
          )}
        </div>
      )}

      {sent ? (
        <div role="status" className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-emerald-950">
          <div className="flex items-center gap-2 font-black">
            <Check className="text-emerald-600" />
            {text('تم إرسال إيصال التحويل بنجاح', 'Transfer receipt submitted')}
          </div>
          <p className="mt-2 text-sm leading-7">
            {text(
              'وصل إيصال التحويل إلى الإدارة للمراجعة. يتم تفعيل الاشتراك فور تأكيد المبلغ.',
              'Your transfer receipt was sent to the administration for review. Your subscription activates once verified.'
            )}
          </p>
          <a
            href={waHref}
            target="_blank"
            rel="noreferrer"
            className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-bold text-white"
          >
            <MessageCircle size={18} />
            {text('تواصل معنا على واتساب', 'Contact us on WhatsApp')}
          </a>
        </div>
      ) : (
        <>
          {/* Unified Simple Checkout Card: Plan + Duration + Big Instant Online Payment */}
          <div className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 id="subscription-options-title" className="text-lg font-black text-slate-900">
                  {text('تفعيل أو تجديد اشتراك متجرك', 'Activate or renew your store subscription')}
                </h2>
                <p className="mt-1 text-xs sm:text-sm text-slate-500">
                  {text(
                    'اختر الباقة والمدة واضغط على زر الدفع بالأسفل للتفعيل الفوري في خطوة واحدة.',
                    'Choose your plan and duration, then click the pay button below for instant activation.'
                  )}
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-200 bg-sky-50 px-3 py-1 text-xs font-black text-sky-800">
                <Sparkles className="w-3.5 h-3.5 text-sky-600" />
                {ar ? STORE_PLANS[selectedPlan].nameAr : STORE_PLANS[selectedPlan].nameEn}
              </span>
            </div>

            {subscription?.plan_name && (
              <section aria-label={text('بيانات الاشتراك الحالي', 'Current subscription details')} className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-black text-slate-800">{text('اشتراكك المسجل حاليًا', 'Subscription on record')}</h3>
                  <span className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-bold text-slate-600">
                    {subscription.status === 'active' ? text('نشط', 'Active') : subscription.status === 'trial' ? text('تجريبي', 'Trial') : text('غير نشط', 'Not active')}
                  </span>
                </div>
                <p className="mt-2 font-black text-slate-900">{subscription.plan_name}</p>
                <p className="mt-1 text-xs text-slate-600">
                  {text('البداية', 'Starts')}: {subscription.start_date?.slice(0, 10) || '—'} · {text('الانتهاء', 'Ends')}: {subscription.end_date?.slice(0, 10) || '—'}
                </p>
                <p className="mt-2 text-xs leading-5 text-slate-600">{text('اختيار بطاقة أدناه لا يغيّر اشتراكك الحالي. لا يتم التفعيل أو الترقية إلا بعد تأكيد الدفع من الخادم.', 'Choosing a plan below does not change your current subscription. No upgrade is applied until the server confirms payment.')}</p>
              </section>
            )}

            {/* Plan selection is an explicit purchase choice; silver is only highlighted visually. */}
            <div role="radiogroup" aria-label={text('اختر باقة الشراء', 'Choose a plan to purchase')} className="grid gap-3 md:grid-cols-3">
              {(Object.values(STORE_PLANS)).map((plan) => {
                const isSelected = selectedPlan === plan.id;
                const isSilver = plan.id === 'silver';
                return (
                  <label
                    key={plan.id}
                    className={`relative flex min-h-40 cursor-pointer flex-col rounded-2xl border p-4 transition ${
                      isSelected ? 'border-sky-500 bg-sky-50 shadow-md ring-2 ring-sky-200' : isSilver ? 'border-amber-300 bg-gradient-to-b from-amber-50 to-white shadow-sm hover:border-amber-400' : 'border-slate-200 bg-white hover:border-sky-200'
                    }`}
                  >
                    {isSilver && <span className="absolute -top-2.5 end-3 rounded-full bg-amber-500 px-3 py-1 text-[10px] font-black text-white">{text('اختيار مميز', 'Featured')}</span>}
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <strong className="text-base font-black text-slate-900">{ar ? plan.nameAr : plan.nameEn}</strong>
                        <p className="mt-1 text-xs leading-5 text-slate-600">{text(`حتى ${plan.activeProductLimit} منتج نشط · ${plan.nonOwnerStaffLimit} موظف متجر`, `Up to ${plan.activeProductLimit} active products · ${plan.nonOwnerStaffLimit} store staff`)}</p>
                      </div>
                      <input
                        type="radio"
                        checked={isSelected}
                        disabled={sending || startingOnlinePay}
                        onChange={() => setSelectedPlan(plan.id)}
                        name="store-plan"
                        aria-label={ar ? plan.nameAr : plan.nameEn}
                        className="mt-1 h-5 w-5 accent-sky-600 disabled:opacity-90"
                      />
                    </div>
                    <div className="mt-auto pt-4">
                      <b className="text-lg font-black text-sky-800">{format(plan.monthlyPrice, ar)}</b>
                      <span className="ms-1 text-xs font-bold text-slate-500">{text('/ شهريًا', '/ month')}</span>
                    </div>
                  </label>
                );
              })}
            </div>
            <p className="text-[11px] leading-5 text-slate-500">
              {text(
                'الدعم الفني مشمول طوال الاشتراك دون رسوم إضافية أو وعد بخدمة 24/7. لا توجد عمولة على طلبات متجرك؛ الدومين والشحن خارج سعر الباقة.',
                'Technical support is included during the subscription without extra fees or a 24/7 promise. Store orders have no platform commission; domain and shipping costs are separate.'
              )}
            </p>

            {/* Step 2: Duration + Huge Bold Instant Kashier Electronic Payment CTA */}
            <div className="rounded-2xl border-2 border-[#0084d6]/40 bg-gradient-to-br from-[#071B33] via-[#0c294b] to-[#08203d] p-5 sm:p-6 text-white shadow-xl">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-[#38D5FF]/15 text-[#38D5FF] border border-[#38D5FF]/35">
                    <CreditCard className="w-6 h-6" />
                  </span>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base sm:text-xl font-black">
                        {text('الدفع الإلكتروني الفوري', 'Instant Online Payment')}
                      </h3>
                      <span className="rounded-full bg-emerald-500/20 border border-emerald-400/35 px-2.5 py-0.5 text-xs font-black text-emerald-300">
                        {text('تفعيل تلقائي فوري', 'Instant activation')}
                      </span>
                      {kashierConfig.enabled && kashierConfig.mode === 'test' && (
                        <span className="rounded-full bg-amber-400/20 border border-amber-300/40 px-2.5 py-0.5 text-xs font-black text-amber-200">
                          {text('وضع الاختبار · Test Mode', 'Test Mode')}
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs sm:text-sm text-slate-300 leading-6">
                      {text(
                        'بطاقة بنكية (Visa / Mastercard / ميزة) أو محفظة إلكترونية عبر بوابة كاشير الآمنة.',
                        'Bank Card (Visa / Mastercard / Meeza) or Mobile Wallet via Kashier.'
                      )}
                    </p>
                  </div>
                </div>
              </div>

              {/* Duration selector */}
              <div className="mt-5">
                <p className="text-xs font-bold text-slate-300 mb-2">{text('اختر مدة الاشتراك:', 'Choose subscription duration:')}</p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {DURATION_OPTIONS.map((opt) => {
                    const activeOpt = months === opt.months;
                    return (
                      <button
                        key={opt.months}
                        type="button"
                        disabled={startingOnlinePay}
                        onClick={() => setMonths(opt.months)}
                        className={`min-h-12 rounded-xl border px-3 py-2.5 text-xs sm:text-sm font-black transition cursor-pointer ${
                          activeOpt
                            ? 'border-[#38D5FF] bg-[#38D5FF]/20 text-white shadow-md ring-2 ring-[#38D5FF]/50'
                            : 'border-white/15 bg-white/5 text-slate-300 hover:bg-white/10'
                        }`}
                      >
                        <span className="block">{ar ? opt.labelAr : opt.labelEn}</span>
                        <span className="block text-xs font-extrabold text-[#38D5FF] mt-0.5">
                          {format(totals.monthly * opt.months, ar)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <dl aria-label={text('ملخص الاشتراك', 'Subscription summary')} className="mt-5 grid gap-3 rounded-2xl border border-white/15 bg-white/5 p-4 sm:grid-cols-2">
                <div><dt className="text-xs text-slate-300">{text('الباقة', 'Plan')}</dt><dd className="mt-1 font-black">{ar ? STORE_PLANS[selectedPlan].nameAr : STORE_PLANS[selectedPlan].nameEn}</dd></div>
                <div><dt className="text-xs text-slate-300">{text('المدة', 'Duration')}</dt><dd className="mt-1 font-black">{ar ? DURATION_OPTIONS.find((option) => option.months === months)?.labelAr : DURATION_OPTIONS.find((option) => option.months === months)?.labelEn}</dd></div>
                <div><dt className="text-xs text-slate-300">{text('السعر الشهري', 'Monthly price')}</dt><dd className="mt-1 font-black">{format(totals.monthly, ar)}</dd></div>
                <div><dt className="text-xs text-slate-300">{text('الإجمالي المستحق', 'Total due')}</dt><dd className="mt-1 text-xl font-black text-[#38D5FF]">{format(onlineTotal, ar)}</dd></div>
              </dl>

              {kashierConfig.enabled ? (
                <div className="mt-6 pt-5 border-t border-white/15 space-y-3">
                  {/* BIG, UNMISTAKABLE PRIMARY PAYMENT CTA */}
                  <button
                    type="button"
                    disabled={startingOnlinePay}
                    onClick={() => void startKashierCheckout()}
                    className="w-full min-h-[60px] sm:min-h-[64px] rounded-2xl bg-gradient-to-l from-[#0077cc] via-[#0095eb] to-[#12b4ff] hover:brightness-110 active:scale-[0.99] transition-all px-6 py-4 text-base sm:text-xl font-black text-white shadow-2xl shadow-sky-500/35 ring-2 ring-[#38D5FF]/40 flex items-center justify-center gap-3 disabled:opacity-60 cursor-pointer"
                  >
                    {startingOnlinePay ? (
                      <>
                        <RefreshCw className="w-6 h-6 animate-spin shrink-0" />
                        <span>{text('جارٍ فحص البوابة وفتح الدفع الآمن…', 'Verifying gateway & opening secure checkout…')}</span>
                      </>
                    ) : (
                      <>
                        <CreditCard className="w-6 h-6 shrink-0" />
                        <span>
                          {text(`ادفع الآن إلكترونيًا — ${format(onlineTotal, ar)}`, `Pay Online Now — ${format(onlineTotal, ar)}`)}
                        </span>
                        <ShieldCheck className="w-6 h-6 text-emerald-200 shrink-0" />
                      </>
                    )}
                  </button>

                  <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs text-slate-300 text-center">
                    <span className="inline-flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                      {text('دفع مشفر وآمن 100% عبر كاشير', '100% encrypted checkout via Kashier')}
                    </span>
                    <span className="text-white/30">•</span>
                    <span>
                      {text(
                        'تُضاف المدة المدفوعة بعد انتهاء أي أيام تجريبية متبقية دون خسارة يوم واحد',
                        'Paid term starts after any remaining trial days'
                      )}
                    </span>
                  </div>
                </div>
              ) : (
                <div className="mt-4 rounded-xl border border-amber-300/30 bg-amber-500/10 p-3.5 text-xs text-amber-100 leading-6">
                  {kashierConfig.loaded
                    ? text(
                        'بوابة الدفع الإلكتروني غير متاحة مؤقتًا الآن؛ يمكنك إتمام الاشتراك فورًا بالتحويل اليدوي بالأسفل.',
                        'Online payment gateway is temporarily unavailable; please use manual transfer below.'
                      )
                    : text('جارٍ تجهيز بوابة الدفع الإلكتروني…', 'Preparing online payment gateway…')}
                </div>
              )}
            </div>

            {/* Theme choice is optional and kept after the purchase decision steps. */}
            <div className="rounded-2xl border border-slate-200 bg-slate-50/80 px-4 py-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs sm:text-sm text-slate-700">
                  <span className="font-bold text-slate-500">{text('تصميم (ثيم) المتجر المختار:', 'Selected storefront theme:')}</span>{' '}
                  <strong className="font-black text-sky-800">{ar ? chosenThemeMeta.nameAr : chosenThemeMeta.nameEn}</strong>
                </div>
                <button type="button" onClick={() => setShowThemePicker((v) => !v)} className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 px-3 py-1.5 text-xs font-black text-slate-700 cursor-pointer">
                  <span>{showThemePicker ? text('إخفاء التصميمات', 'Hide themes') : text('تغيير التصميم', 'Change theme')}</span>
                  <ChevronDown className={`w-3.5 h-3.5 transition-transform ${showThemePicker ? 'rotate-180' : ''}`} />
                </button>
              </div>
              {showThemePicker && <div className="mt-4 border-t border-slate-200 pt-4"><StoreThemePicker value={selectedTheme} savedValue={resolveStoreThemeId(store.theme_id)} onChange={setSelectedTheme} onSave={saveThemeNow} isArabic={ar} store={store} products={products} title={text('اختر تصميم (ثيم) متجرك', 'Choose your store theme')} subtitle={text('يمكنك معاينة أي تصميم وتغييره في أي وقت من الإعدادات.', 'Preview any theme and change it anytime in Settings.')} /></div>}
            </div>

            {error && (
              <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm font-bold text-rose-700">
                {error}
              </p>
            )}
          </div>

          {/* Manual Transfer Fallback — ONLY rendered when automatic payment fails, is cancelled/unpaid, or gateway is unavailable */}
          {showManualFallback && (
            <div ref={manualFallbackRef} className="space-y-4 scroll-mt-6 animate-fadeIn">
              <section className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-black text-emerald-950">
                    {text('بديل التحويل اليدوي (فودافون كاش / إنستا باي)', 'Manual transfer fallback (Vodafone Cash / InstaPay)')}
                  </h3>
                  <span className="rounded-full bg-white border border-emerald-200 px-3 py-1 text-xs font-black text-emerald-800">
                    {text(`لشهر واحد: ${format(totals.monthly, ar)}`, `1 month: ${format(totals.monthly, ar)}`)}
                  </span>
                </div>
                <p className="mt-1 text-sm text-slate-700">
                  {text(
                    'إذا واجهت أي مشكلة في الدفع الإلكتروني، حوّل قيمة الاشتراك الشهري إلى أحد الرقمين التاليين ثم ارفع صورة الإيصال:',
                    'If you encountered an issue with online payment, transfer the monthly fee to either number below and upload the receipt:'
                  )}
                </p>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  {[
                    { id: 'vodafone', ar: 'فودافون كاش', en: 'Vodafone Cash', number: '01061532875' },
                    { id: 'instapay', ar: 'إنستا باي', en: 'InstaPay', number: '01092912431' },
                  ].map((method) => (
                    <div key={method.id} className="flex items-center justify-between gap-3 rounded-xl border border-emerald-100 bg-white p-4">
                      <div>
                        <p className="text-xs text-slate-500">{text(method.ar, method.en)}</p>
                        <a href={`tel:${method.number}`} dir="ltr" className="mt-1 block text-lg font-black tracking-wide text-slate-900">
                          {method.number}
                        </a>
                      </div>
                      <button
                        type="button"
                        onClick={() => void copyPayment(method.id, method.number)}
                        aria-label={copiedPayment === method.id ? text('تم نسخ الرقم', 'Number copied') : text('نسخ رقم الدفع', 'Copy payment number')}
                        className="inline-flex min-h-10 shrink-0 items-center gap-2 rounded-lg border px-3 text-xs font-bold text-sky-800 cursor-pointer"
                      >
                        {copiedPayment === method.id ? <Check size={16} /> : <Copy size={16} />}
                        {copiedPayment === method.id ? text('تم النسخ', 'Copied') : text('نسخ الرقم', 'Copy number')}
                      </button>
                    </div>
                  ))}
                </div>
              </section>

              <div className="grid gap-4 md:grid-cols-2">
                <div className="rounded-2xl border bg-white p-5">
                  <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-sky-100 text-sky-700 font-black">1</span>
                  <h3 className="mt-3 font-black">{text('أرفق إيصال التحويل', 'Upload your transfer receipt')}</h3>
                  <label className="mt-4 flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 text-sm font-bold text-sky-800">
                    <Upload size={17} />
                    {proof ? proof.name : text('اختار صورة إيصال التحويل', 'Choose transfer receipt image')}
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      className="sr-only"
                      onChange={(e) => chooseProof(e.target.files?.[0])}
                    />
                  </label>
                  <p className="mt-2 text-[11px] text-slate-500">{text('PNG أو JPG أو WEBP — بحد أقصى 1 ميجابايت', 'PNG, JPG, or WEBP — max 1 MB')}</p>
                  <button
                    type="button"
                    onClick={() => void submitProof()}
                    disabled={sending || !proof}
                    className="mt-4 min-h-11 w-full rounded-xl bg-sky-600 px-4 py-3 text-sm font-black text-white disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                  >
                    {sending ? text('جارٍ إرسال الطلب…', 'Sending request…') : text('إرسال الإيصال للمراجعة', 'Send receipt for review')}
                  </button>
                </div>
                <div className="rounded-2xl border border-emerald-200 bg-white p-5">
                  <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 font-black">2</span>
                  <h3 className="mt-3 font-black">{text('تواصل معنا على واتساب', 'Contact us on WhatsApp')}</h3>
                  <p className="mt-2 text-sm leading-6 text-slate-500">
                    {text(
                      'تحتاج مساعدة في إتمام الدفع؟ تواصل معنا مباشرة عبر واتساب.',
                      'Need help completing your payment? Message us directly on WhatsApp.'
                    )}
                  </p>
                  <a
                    href={waHref}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-4 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-bold text-white"
                  >
                    <MessageCircle size={18} />
                    {text('تواصل معنا على واتساب', 'Contact us on WhatsApp')}
                  </a>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </section>
  );
};
