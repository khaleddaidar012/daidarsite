import { storePlanName } from '../../lib/subscription-plans';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  Clock,
  Copy,
  CreditCard,
  Database,
  ExternalLink,
  MessageCircle,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Store,
  Upload,
} from 'lucide-react';
import { api } from '../services/api';
import type { Product, Store as StoreType, StoreThemeId, SubscriptionFeatureKey } from '../types';
import { getStoreThemeMeta, resolveStoreThemeId } from '../../../shared/store-themes';
import { StoreThemePicker } from './StoreThemePicker';

type Props = {
  store: StoreType;
  products?: Product[];
  support: string;
  isArabic: boolean;
  onThemeSaved?: (themeId: StoreThemeId) => void;
  onPaymentActivated?: () => void | Promise<void>;
};

const features: {
  id: SubscriptionFeatureKey;
  name: string;
  price: number;
  period: 'monthly' | 'annual';
  description: string;
  Icon: typeof Store;
}[] = [
  {
    id: 'main_store',
    name: 'المتجر الرئيسي',
    price: 200,
    period: 'monthly',
    description: 'إنشاء وإدارة واجهة متجرك على الإنترنت بدون عمولة على الطلبات',
    Icon: Store,
  },
  {
    id: 'protection_bundle',
    name: 'الحماية والمتابعة',
    price: 100,
    period: 'monthly',
    description: 'نسخ احتياطي لبيانات متجرك وإشعارات تلقائية على هاتفك في إضافة واحدة',
    Icon: Database,
  },
];

const DURATION_OPTIONS = [
  { months: 1, labelAr: 'شهر واحد', labelEn: '1 month' },
  { months: 3, labelAr: '3 شهور', labelEn: '3 months' },
  { months: 6, labelAr: '6 شهور', labelEn: '6 months' },
  { months: 12, labelAr: '12 شهرًا (سنة)', labelEn: '12 months (1 yr)' },
] as const;

const format = (n: number, ar: boolean) => `${n.toLocaleString(ar ? 'ar-EG' : 'en-US')} ج.م`;

export const SubscriptionCheckout: React.FC<Props> = ({
  store,
  products = [],
  support,
  isArabic: ar,
  onThemeSaved,
  onPaymentActivated,
}) => {
  const [selected, setSelected] = useState<SubscriptionFeatureKey[]>(['main_store']);
  const [months, setMonths] = useState<number>(1);
  const [selectedTheme, setSelectedTheme] = useState<StoreThemeId>(() => resolveStoreThemeId(store.theme_id));
  const [showThemePicker, setShowThemePicker] = useState(false);

  // Manual transfer state (hidden unless automatic payment encounters an issue)
  const [proof, setProof] = useState<File | null>(null);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const [copiedPayment, setCopiedPayment] = useState('');

  // Kashier electronic payment state
  const [kashierConfig, setKashierConfig] = useState<{
    loaded: boolean;
    enabled: boolean;
    mode: 'test' | 'live';
    allowed_methods: string;
  }>({ loaded: false, enabled: false, mode: 'test', allowed_methods: 'card,wallet' });
  const [startingOnlinePay, setStartingOnlinePay] = useState(false);
  const [onlinePayFailed, setOnlinePayFailed] = useState(false);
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
        }
      } catch (e) {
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

  useEffect(() => {
    if (checkedReturnRef.current || typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const returnedOrderId = params.get('kashier_order')?.trim();
    if (!returnedOrderId) return;
    checkedReturnRef.current = true;
    const cleanUrl = new URL(window.location.href);
    cleanUrl.searchParams.delete('kashier_order');
    window.history.replaceState({}, '', cleanUrl.toString());
    void verifyKashierOrder(returnedOrderId);
  }, [verifyKashierOrder]);

  const totals = useMemo(
    () =>
      features.reduce(
        (acc, f) =>
          selected.includes(f.id)
            ? {
                ...acc,
                monthly: acc.monthly + (f.period === 'monthly' ? f.price : 0),
                annual: acc.annual + (f.period === 'annual' ? f.price : 0),
              }
            : acc,
        { monthly: 0, annual: 0 }
      ),
    [selected]
  );

  const onlineTotal = totals.monthly * months;
  const chosenThemeMeta = getStoreThemeMeta(selectedTheme);

  // Manual transfer stays strictly hidden while automatic payment works normally;
  // it appears ONLY when Kashier is unavailable, session creation fails, or returned payment did not complete.
  const showManualFallback =
    (kashierConfig.loaded && !kashierConfig.enabled) ||
    onlinePayFailed ||
    Boolean(verifyState && !verifyState.activated);

  async function saveThemeNow(themeId: StoreThemeId) {
    const saved = await api.updateStoreTheme(themeId);
    setSelectedTheme(saved);
    onThemeSaved?.(saved);
  }

  function toggle(id: SubscriptionFeatureKey) {
    if (id === 'main_store') return;
    setSelected((v) => (v.includes(id) ? v.filter((x) => x !== id) : [...v, id]));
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
        features: selected,
        months,
        theme_id: selectedTheme,
        locale: ar ? 'ar' : 'en',
      });
      onThemeSaved?.(selectedTheme);
      window.location.assign(session.sessionUrl);
    } catch (e) {
      setOnlinePayFailed(true);
      setError(
        e instanceof Error
          ? e.message
          : text(
              'تعذر فتح بوابة الدفع الإلكتروني حاليًا. يمكنك المحاولة مرة أخرى أو استخدام التحويل اليدوي بالأسفل.',
              'Could not start online checkout right now. You can retry or use manual transfer below.'
            )
      );
      setStartingOnlinePay(false);
      window.setTimeout(() => {
        manualFallbackRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 120);
    }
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
      await api.createSubscriptionPaymentRequest(selected, dataUrl, selectedTheme);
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

  return (
    <section className="space-y-4" aria-labelledby="subscription-options-title">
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
                    ? text('عملية الدفع قيد التأكيد لدى بوابة الدفع', 'Payment is still pending confirmation')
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
          {/* Unified Simple Checkout Card: Plan + Duration + Instant Online Payment */}
          <div className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 id="subscription-options-title" className="text-lg font-black text-slate-900">
                  {text('تفعيل أو تجديد اشتراك متجرك', 'Activate or renew your store subscription')}
                </h2>
                <p className="mt-1 text-xs sm:text-sm text-slate-500">
                  {text(
                    'اختر الباقة والمدة واضغط «ادفع الآن إلكترونيًا» للتفعيل الفوري في خطوة واحدة.',
                    'Choose your plan and duration, then click Pay Online for instant activation in one step.'
                  )}
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-200 bg-sky-50 px-3 py-1 text-xs font-black text-sky-800">
                <Sparkles className="w-3.5 h-3.5 text-sky-600" />
                {storePlanName(selected, ar)}
              </span>
            </div>

            {/* Step 1: Compact Plan & Add-on Selection */}
            <div className="space-y-2.5">
              {features.map((f) => {
                const isSelected = selected.includes(f.id);
                const isRequired = f.id === 'main_store';
                return (
                  <label
                    key={f.id}
                    className={`flex items-start gap-3 rounded-2xl border p-3.5 sm:p-4 transition ${
                      isSelected ? 'border-sky-300 bg-sky-50/70' : 'border-slate-200 bg-white hover:border-sky-200'
                    } ${isRequired ? 'cursor-default' : 'cursor-pointer'}`}
                  >
                    <input
                      type="checkbox"
                      checked={isSelected}
                      disabled={isRequired || sending || startingOnlinePay}
                      onChange={() => toggle(f.id)}
                      aria-label={f.name}
                      className="mt-1 h-5 w-5 accent-sky-600 disabled:opacity-90"
                    />
                    <f.Icon size={20} className="mt-0.5 shrink-0 text-sky-600" />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <strong className="text-sm font-black text-slate-900">
                            {text(f.name, f.id === 'main_store' ? 'Main store' : 'Protection & alerts')}
                          </strong>
                          {isRequired && (
                            <span className="rounded-full bg-sky-100 px-2 py-0.5 text-[10px] font-black text-sky-800">
                              {text('أساسي', 'Required')}
                            </span>
                          )}
                        </div>
                        <b className="text-sm font-black text-sky-700">
                          {format(f.price, ar)} {text('/ شهريًا', '/ month')}
                        </b>
                      </div>
                      <p className="mt-1 text-xs leading-5 text-slate-500">
                        {text(
                          f.description,
                          f.id === 'main_store'
                            ? 'Create and manage your online storefront with 0% order commission'
                            : 'Backups and automatic phone notifications in one add-on'
                        )}
                      </p>
                    </div>
                  </label>
                );
              })}
            </div>

            {/* Compact Collapsible Theme Bar (doesn't push payment below the fold) */}
            <div className="rounded-2xl border border-slate-200 bg-slate-50/80 px-4 py-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs sm:text-sm text-slate-700">
                  <span className="font-bold text-slate-500">{text('تصميم (ثيم) المتجر المختار:', 'Selected storefront theme:')}</span>{' '}
                  <strong className="font-black text-sky-800">{ar ? chosenThemeMeta.nameAr : chosenThemeMeta.nameEn}</strong>
                </div>
                <button
                  type="button"
                  onClick={() => setShowThemePicker((v) => !v)}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 px-3 py-1.5 text-xs font-black text-slate-700 cursor-pointer"
                >
                  <span>{showThemePicker ? text('إخفاء التصميمات', 'Hide themes') : text('تغيير التصميم', 'Change theme')}</span>
                  <ChevronDown className={`w-3.5 h-3.5 transition-transform ${showThemePicker ? 'rotate-180' : ''}`} />
                </button>
              </div>
              {showThemePicker && (
                <div className="mt-4 pt-4 border-t border-slate-200">
                  <StoreThemePicker
                    value={selectedTheme}
                    savedValue={resolveStoreThemeId(store.theme_id)}
                    onChange={setSelectedTheme}
                    onSave={saveThemeNow}
                    isArabic={ar}
                    store={store}
                    products={products}
                    title={text('اختر تصميم (ثيم) متجرك', 'Choose your store theme')}
                    subtitle={text(
                      'يمكنك معاينة أي تصميم وتغييره في أي وقت من الإعدادات.',
                      'Preview any theme and change it anytime in Settings.'
                    )}
                  />
                </div>
              )}
            </div>

            {/* Step 2: Duration + Instant Kashier Electronic Payment */}
            <div className="rounded-2xl border-2 border-[#0084d6]/30 bg-gradient-to-br from-[#071B33] via-[#0c294b] to-[#08203d] p-5 text-white shadow-lg">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-[#38D5FF]/15 text-[#38D5FF] border border-[#38D5FF]/30">
                    <CreditCard className="w-5 h-5" />
                  </span>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base sm:text-lg font-black">
                        {text('الدفع الإلكتروني الفوري', 'Instant Online Payment')}
                      </h3>
                      <span className="rounded-full bg-emerald-500/20 border border-emerald-400/30 px-2.5 py-0.5 text-[11px] font-black text-emerald-300">
                        {text('تفعيل تلقائي فوري', 'Instant activation')}
                      </span>
                      {kashierConfig.enabled && kashierConfig.mode === 'test' && (
                        <span className="rounded-full bg-amber-400/20 border border-amber-300/40 px-2.5 py-0.5 text-[11px] font-black text-amber-200">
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
              <div className="mt-4">
                <p className="text-xs font-bold text-slate-300 mb-2">{text('اختر مدة الاشتراك:', 'Choose subscription duration:')}</p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {DURATION_OPTIONS.map((opt) => {
                    const activeOpt = months === opt.months;
                    return (
                      <button
                        key={opt.months}
                        type="button"
                        disabled={startingOnlinePay}
                        onClick={() => setMonths(opt.months)}
                        className={`min-h-11 rounded-xl border px-3 py-2 text-xs font-black transition cursor-pointer ${
                          activeOpt
                            ? 'border-[#38D5FF] bg-[#38D5FF]/20 text-white shadow-sm ring-1 ring-[#38D5FF]/50'
                            : 'border-white/15 bg-white/5 text-slate-300 hover:bg-white/10'
                        }`}
                      >
                        <span className="block">{ar ? opt.labelAr : opt.labelEn}</span>
                        <span className="block text-[11px] font-bold text-[#38D5FF] mt-0.5">
                          {format(totals.monthly * opt.months, ar)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {kashierConfig.enabled ? (
                <div className="mt-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-4 border-t border-white/10">
                  <div className="flex items-start gap-2 text-xs text-slate-300">
                    <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <span>
                      {text(
                        'تُضاف المدة المدفوعة بعد انتهاء أي أيام تجريبية متبقية دون خسارة يوم واحد.',
                        'Your paid term starts after any remaining trial days without losing a single day.'
                      )}
                    </span>
                  </div>
                  <button
                    type="button"
                    disabled={startingOnlinePay}
                    onClick={() => void startKashierCheckout()}
                    className="inline-flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-xl bg-gradient-to-l from-[#0084d6] to-[#00a8ff] hover:brightness-110 px-6 py-3 text-sm font-black text-white shadow-lg shadow-sky-500/25 disabled:opacity-60 cursor-pointer"
                  >
                    {startingOnlinePay ? (
                      <>
                        <RefreshCw size={17} className="animate-spin" />
                        <span>{text('جارٍ التوجيه لبوابة الدفع…', 'Redirecting to payment…')}</span>
                      </>
                    ) : (
                      <>
                        <CreditCard size={17} />
                        <span>
                          {text(`ادفع الآن إلكترونيًا — ${format(onlineTotal, ar)}`, `Pay online now — ${format(onlineTotal, ar)}`)}
                        </span>
                        <ExternalLink size={15} />
                      </>
                    )}
                  </button>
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

            {error && (
              <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm font-bold text-rose-700">
                {error}
              </p>
            )}
          </div>

          {/* Manual Transfer Fallback — ONLY rendered when automatic payment fails or is unavailable */}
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
