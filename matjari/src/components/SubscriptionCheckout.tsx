import { storePlanName } from '../../lib/subscription-plans';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Clock,
  Copy,
  CreditCard,
  Database,
  ExternalLink,
  MessageCircle,
  RefreshCw,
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
    description: 'إنشاء وإدارة واجهة متجرك على الإنترنت',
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
  const [review, setReview] = useState(false);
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
      setError(
        e instanceof Error
          ? e.message
          : text('تعذر فتح صفحة الدفع الإلكتروني. حاول مرة أخرى أو استخدم التحويل اليدوي.', 'Could not start online checkout. Try again or use manual transfer.')
      );
      setStartingOnlinePay(false);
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
      `مرحباً، أريد الاستفسار عن اشتراك متجر ${store.name} (${store.id}). إجمالي المبلغ عندي ${totals.monthly} جنيه شهرياً${totals.annual ? ` و${totals.annual} جنيه سنوياً للدومين` : ''}.`
    );
    return url.toString();
  })();

  const row = (f: (typeof features)[number]) => (
    <div
      key={f.id}
      className={`flex items-start gap-3 rounded-2xl border p-4 transition ${
        selected.includes(f.id) ? 'border-sky-300 bg-sky-50/70' : 'border-slate-200 bg-white'
      } ${f.id === 'main_store' ? 'cursor-not-allowed' : 'cursor-pointer hover:border-sky-200'}`}
    >
      <input
        type="checkbox"
        checked={selected.includes(f.id)}
        disabled={f.id === 'main_store' || sending || sent || startingOnlinePay}
        onChange={() => toggle(f.id)}
        aria-label={f.name}
        className="mt-1 h-5 w-5 accent-sky-600 disabled:opacity-90"
      />
      <f.Icon size={20} className="mt-0.5 shrink-0 text-sky-600" />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <strong className="text-sm">
            {text(
              f.name,
              f.id === 'main_store'
                ? 'Main store'
                : f.id === 'custom_domain'
                  ? 'Custom store domain'
                  : f.id === 'protection_bundle'
                    ? 'Protection & alerts'
                    : 'Automatic phone notifications'
            )}
          </strong>
          <b className="text-sm text-sky-700">
            {format(f.price, ar)} {text(f.period === 'monthly' ? 'شهرياً' : 'سنوياً', f.period === 'monthly' ? '/ month' : '/ year')}
          </b>
        </div>
        <p className="mt-1 text-xs leading-6 text-slate-500">
          {text(
            f.description,
            f.id === 'main_store'
              ? 'Create and manage your online storefront'
              : f.id === 'custom_domain'
                ? 'Use a custom domain for your store'
                : f.id === 'protection_bundle'
                  ? 'Backups and automatic phone notifications in one add-on'
                  : 'Automatic alerts on your phone'
          )}
        </p>
      </div>
    </div>
  );

  return (
    <section className="space-y-5" aria-labelledby="subscription-options-title">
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
                  'يمكنك إعادة التحقق إذا أتممت الدفع للتو، أو إعادة المحاولة أو استخدام التحويل اليدوي أدناه.',
                  'You can re-check if you just finished paying, try again, or use manual transfer below.'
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
                onClick={() => {
                  setVerifyState(null);
                  setReview(true);
                }}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-amber-300 bg-white px-4 py-2 text-xs font-black text-amber-950 cursor-pointer"
              >
                {text('العودة لخيارات الدفع', 'Back to payment options')}
              </button>
            </div>
          )}
        </div>
      )}

      {sent ? (
        <div role="status" className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-emerald-950">
          <div className="flex items-center gap-2 font-black">
            <Check className="text-emerald-600" />
            {text('تم إرسال طلب الاشتراك بنجاح', 'Subscription request submitted')}
          </div>
          <p className="mt-2 text-sm leading-7">
            {text(
              'وصل إيصال التحويل إلى الإدارة للمراجعة. لا يتم تفعيل الاشتراك إلا بعد تأكيد المبلغ.',
              'Your transfer receipt was sent to the administration for review. The subscription activates after payment is verified.'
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
      ) : null}

      {!review && !sent && (
        <div className="space-y-5">
          <StoreThemePicker
            value={selectedTheme}
            savedValue={resolveStoreThemeId(store.theme_id)}
            onChange={setSelectedTheme}
            onSave={saveThemeNow}
            isArabic={ar}
            store={store}
            products={products}
            title={text('1. اختر تصميم (ثيم) متجرك', '1. Choose your store theme')}
            subtitle={text(
              'اختَر شكل متجرك أثناء الاشتراك وعاينه مباشرة، ويمكنك تغييره لاحقًا في أي وقت من الإعدادات.',
              'Pick your storefront look while subscribing and preview it live. You can change it anytime in Settings.'
            )}
          />
          <div className="rounded-2xl border bg-white p-5 sm:p-6">
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                <h2 id="subscription-options-title" className="font-black">
                  {storePlanName(selected, ar)}
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  {text('المتجر الرئيسي أساسي، واختار أي إضافات تحتاجها.', 'The main store is required. Choose any extras you need.')}
                </p>
              </div>
              <Sparkles className="shrink-0 text-sky-600" />
            </div>

            <div className="space-y-3">
              {features.map(row)}
              {['إدارة المخزون', 'إدارة الحسابات المالية'].map((name, index) => (
                <div key={name} className="flex items-start gap-3 rounded-2xl border border-dashed bg-slate-50 p-4 text-slate-500">
                  <input type="checkbox" disabled className="mt-1 h-5 w-5" />
                  <div className="flex-1">
                    <strong className="text-sm">{text(name, index === 0 ? 'Inventory management' : 'Financial accounts')}</strong>
                    <span className="ms-2 rounded-full bg-slate-200 px-2 py-1 text-[10px] font-bold">{text('قريبًا', 'Coming soon')}</span>
                    <p className="mt-1 text-xs">{text('غير متاح للاشتراك أو التحصيل حاليًا', 'Not available for subscription or payment yet')}</p>
                  </div>
                  <b className="text-sm">
                    {format(100, ar)} {text('شهريًا', '/ month')}
                  </b>
                </div>
              ))}
              <div className="flex items-start gap-3 rounded-2xl border border-sky-200 bg-sky-50/50 p-4 text-sky-950">
                <CreditCard size={20} className="mt-0.5 shrink-0 text-sky-600" />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <strong className="text-sm">{text('الدفع الإلكتروني الفوري لاشتراكك متاح الآن', 'Instant online subscription payment available')}</strong>
                    <span className="rounded-full bg-sky-100 border border-sky-200 px-2 py-0.5 text-[10px] font-black text-sky-800">
                      {text('كارت / محفظة إلكترونية', 'Card / Wallet')}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-600">
                    {text(
                      'يمكنك الدفع إلكترونيًا عبر بوابة كاشير (بطاقة بنكية أو محفظة إلكترونية) مع تفعيل فوري وتلقائي، أو بالتحويل اليدوي عبر فودافون كاش وإنستا باي.',
                      'Pay online via Kashier (bank card or e-wallet) for instant automatic activation, or use manual transfer via Vodafone Cash / InstaPay.'
                    )}
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t pt-4">
              <div>
                <p className="text-xs text-slate-500">
                  {text('المتكرر شهرياً', 'Monthly recurring')}: <b className="text-slate-900">{format(totals.monthly, ar)}</b>
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {text('ثيم المتجر المختار', 'Selected store theme')}:{' '}
                  <b className="text-sky-700">{ar ? chosenThemeMeta.nameAr : chosenThemeMeta.nameEn}</b>
                </p>
                {totals.annual > 0 && (
                  <p className="mt-1 text-xs text-slate-500">
                    {text('الدومين سنوياً', 'Domain yearly')}: <b className="text-slate-900">{format(totals.annual, ar)}</b>
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => {
                  setError('');
                  setReview(true);
                }}
                className="min-h-11 rounded-xl bg-sky-600 hover:bg-sky-700 px-5 py-3 text-sm font-black text-white shadow-lg shadow-sky-600/20 cursor-pointer"
              >
                {text('تم — متابعة للدفع', 'Done — proceed to payment')}
              </button>
            </div>
          </div>
        </div>
      )}

      {review && !sent && (
        <div className="space-y-4">
          {/* Summary Card */}
          <div className="rounded-2xl border border-sky-200 bg-white p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-black">{storePlanName(selected, ar)}</h2>
                <p className="mt-1 text-sm text-slate-500">
                  {store.name} · {text('الثيم', 'Theme')}:{' '}
                  <b className="text-sky-700">{ar ? chosenThemeMeta.nameAr : chosenThemeMeta.nameEn}</b>
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setReview(false);
                  setError('');
                }}
                className="text-sm font-bold text-sky-700 underline cursor-pointer"
              >
                {text('تعديل الاختيارات', 'Edit choices')}
              </button>
            </div>
            <ul className="mt-4 space-y-2 border-y py-4 text-sm">
              {features
                .filter((f) => selected.includes(f.id))
                .map((f) => (
                  <li key={f.id} className="flex justify-between gap-3">
                    <span>
                      {text(
                        f.name,
                        f.id === 'main_store'
                          ? 'Main store'
                          : f.id === 'custom_domain'
                            ? 'Custom store domain'
                            : f.id === 'protection_bundle'
                              ? 'Protection & alerts'
                              : 'Automatic phone notifications'
                      )}
                    </span>
                    <b>
                      {format(f.price, ar)} {text(f.period === 'monthly' ? 'شهرياً' : 'سنوياً', f.period === 'monthly' ? '/ month' : '/ year')}
                    </b>
                  </li>
                ))}
            </ul>
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              <div className="rounded-xl bg-slate-50 p-3">
                <span className="text-xs text-slate-500">{text('سعر الشهر الواحد', 'Per month')}</span>
                <b className="mt-1 block">{format(totals.monthly, ar)}</b>
              </div>
              <div className="rounded-xl bg-slate-50 p-3">
                <span className="text-xs text-slate-500">{text('مدة الاشتراك الإلكتروني', 'Online billing term')}</span>
                <b className="mt-1 block">
                  {DURATION_OPTIONS.find((d) => d.months === months)?.[ar ? 'labelAr' : 'labelEn']}
                </b>
              </div>
              <div className="rounded-xl bg-sky-50 p-3">
                <span className="text-xs font-bold text-sky-700">{text('الإجمالي المستحق', 'Total due')}</span>
                <b className="mt-1 block text-lg text-sky-800">{format(onlineTotal, ar)}</b>
              </div>
            </div>
          </div>

          {/* Primary Option 1: Kashier Instant Electronic Payment */}
          <section className="rounded-2xl border-2 border-[#0084d6]/30 bg-gradient-to-br from-[#071B33] via-[#0c294b] to-[#08203d] p-5 sm:p-6 text-white shadow-lg">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-[#38D5FF]/15 text-[#38D5FF] border border-[#38D5FF]/30">
                  <CreditCard className="w-5 h-5" />
                </span>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base sm:text-lg font-black">
                      {text('الدفع الإلكتروني الفوري (كاشير)', 'Instant Online Payment (Kashier)')}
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
                      'ادفع بأمان بالبطاقة البنكية (Visa / Mastercard / ميزة) أو بالمحفظة الإلكترونية، ويُفعّل اشتراك متجرك فورًا دون انتظار مراجعة يدوية.',
                      'Pay securely via Bank Card (Visa / Mastercard / Meeza) or Mobile Wallet. Your subscription activates automatically right away.'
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
                          ? 'border-[#38D5FF] bg-[#38D5FF]/15 text-white shadow-sm'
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
                <p className="text-xs text-slate-300">
                  {text(
                    'إذا كنت في الفترة التجريبية (14 يومًا)، تبدأ مدتك المدفوعة بعد انتهاء الأيام المتبقية بالكامل.',
                    'If you are in your 14-day trial, your paid term starts after your remaining trial days end.'
                  )}
                </p>
                <button
                  type="button"
                  disabled={startingOnlinePay}
                  onClick={() => void startKashierCheckout()}
                  className="inline-flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-xl bg-gradient-to-l from-[#0084d6] to-[#00a8ff] hover:brightness-110 px-6 py-3 text-sm font-black text-white shadow-lg shadow-sky-500/25 disabled:opacity-60 cursor-pointer"
                >
                  {startingOnlinePay ? (
                    <>
                      <RefreshCw size={17} className="animate-spin" />
                      <span>{text('جارٍ التوجيه لبوابة كاشير…', 'Redirecting to Kashier…')}</span>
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
                      'بوابة الدفع الإلكتروني جاهزة برمجيًا وبانتظار إدخال مفاتيح كاشير (Test / Live) في إعدادات Cloudflare. يمكنك إتمام الاشتراك الآن بالتحويل اليدوي أدناه.',
                      'Online payment is wired and awaiting Kashier API keys in Cloudflare settings. You can subscribe immediately via manual transfer below.'
                    )
                  : text('جارٍ التحقق من حالة بوابة الدفع الإلكتروني…', 'Checking online payment gateway availability…')}
              </div>
            )}
          </section>

          {/* Fallback Option 2: Manual Vodafone Cash / InstaPay Transfer */}
          <section className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-black">
                {text('أو الدفع بالتحويل اليدوي (فودافون كاش / إنستا باي)', 'Or pay via manual transfer (Vodafone Cash / InstaPay)')}
              </h3>
              <span className="rounded-full bg-white border border-emerald-200 px-3 py-1 text-xs font-black text-emerald-800">
                {text(`لشهر واحد: ${format(totals.monthly, ar)}`, `1 month: ${format(totals.monthly, ar)}`)}
              </span>
            </div>
            <p className="mt-1 text-sm text-slate-600">
              {text(
                'حوّل قيمة الاشتراك الشهري إلى أي رقم من التالي، ثم أرفق صورة الإيصال للمراجعة والتفعيل.',
                'Transfer the monthly subscription amount to either number, then upload your receipt for review.'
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
            <p className="mt-3 text-xs text-slate-500">
              {text(
                'يظهر طلبك للإدارة بعد إرسال صورة التحويل، وتتم مراجعة الدفع يدويًا.',
                'Your request appears to the admin after you submit the receipt. Payment is reviewed manually.'
              )}
            </p>
          </section>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-2xl border bg-white p-5">
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-sky-100 text-sky-700">1</span>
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
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">2</span>
              <h3 className="mt-3 font-black">{text('تواصل معنا على واتساب', 'Contact us on WhatsApp')}</h3>
              <p className="mt-2 text-sm leading-6 text-slate-500">
                {text(
                  'للاستفسار عن التحويل أو الاشتراك، تواصل معنا مباشرة. هذا الخيار لا يرسل إيصالاً ولا يؤكد الدفع.',
                  'Ask us about the transfer or subscription. This option does not submit a receipt or verify payment.'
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

          {error && (
            <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
              {error}
            </p>
          )}
        </div>
      )}
    </section>
  );
};
