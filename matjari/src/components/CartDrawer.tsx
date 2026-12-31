import { cartKey } from '../types';
import React, { useEffect, useRef, useState } from 'react';
import {
  X,
  Trash2,
  Plus,
  Minus,
  ShoppingBag,
  MessageSquare,
  CheckCircle,
  ArrowLeft,
  ArrowRight,
  AlertCircle,
  WifiOff,
  Truck,
  Copy,
  Check,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { CartItem, Store } from '../types';
import { api } from '../services/api';
import confetti from 'canvas-confetti';
import { useLanguage } from '../context/LanguageContext';
import { useStoreDialog } from '../hooks/useStoreDialog';
import { resolveStoreThemeId } from '../../../shared/store-themes';
import { buildStoreWhatsAppUrl, normalizeWhatsAppPhone } from '../../../shared/whatsapp';
import { readStoredUtm } from '../../../shared/utm';

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  cart: CartItem[];
  onUpdateQuantity: (productId: string, delta: number) => void;
  onRemoveItem: (productId: string) => void;
  onClearCart: () => void;
  store: Store | null;
  isOnline?: boolean;
  demoMode?: boolean;
  isStoreOwner?: boolean;
  onStartStore?: () => void;
}

function makeOrderRequestKey() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `ordreq-${crypto.randomUUID().slice(0, 16)}`;
  }
  return `ordreq-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  isOpen,
  onClose,
  cart,
  onUpdateQuantity,
  onRemoveItem,
  onClearCart,
  store,
  isOnline = true,
  demoMode = false,
  isStoreOwner = false,
  onStartStore,
}) => {
  const { t, isArabic } = useLanguage();
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerAddress, setCustomerAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [consentReminder, setConsentReminder] = useState(false);
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<{ code: string; discount_amount: number; final_total: number } | null>(null);
  const [couponError, setCouponError] = useState<string | null>(null);
  const [couponChecking, setCouponChecking] = useState(false);
  const [isOwnerTestMode, setIsOwnerTestMode] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [isOrderConfirmed, setIsOrderConfirmed] = useState(false);
  const [confirmedOrderId, setConfirmedOrderId] = useState('');
  const [confirmedIsTest, setConfirmedIsTest] = useState(false);
  const [confirmedTotal, setConfirmedTotal] = useState(0);
  const [trackedStatus, setTrackedStatus] = useState('');
  const [trackingBusy, setTrackingBusy] = useState(false);
  const [orderIdCopied, setOrderIdCopied] = useState(false);
  const [whatsappUrl, setWhatsappUrl] = useState('');
  const submitLockRef = useRef(false);
  const clientRequestIdRef = useRef<string>(makeOrderRequestKey());

  const cartSignature = cart.map((i) => `${cartKey(i.product)}:${i.quantity}`).join('|');
  useEffect(() => {
    clientRequestIdRef.current = makeOrderRequestKey();
  }, [cartSignature, isOwnerTestMode]);

  useEffect(() => {
    if (isStoreOwner && !demoMode) {
      setIsOwnerTestMode(true);
    } else {
      setIsOwnerTestMode(false);
    }
  }, [isStoreOwner, demoMode]);

  const dialogRef = useStoreDialog(isOpen, () => { if (!submitLockRef.current) onClose(); });
  if (!isOpen) return null;

  const currency = store?.currency || (isArabic ? 'ج.م' : 'EGP');
  const totalCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const totalPrice = cart.reduce((sum, item) => sum + item.product.price * item.quantity, 0);

  // Capture abandoned cart only when buyer explicitly opts in & enters a valid phone (Task 275)
  useEffect(() => {
    if (!consentReminder || !store?.id || demoMode || store?.is_demo || !cart.length || isOrderConfirmed) return;
    const digits = customerPhone.replace(/[^\d]/g, '');
    if (digits.length < 7) return;
    const timer = setTimeout(() => {
      api
        .captureAbandonedCart(store.id, {
          customer_name: customerName.trim(),
          customer_phone: customerPhone.trim(),
          consent_contact: true,
          items: cart.map((item) => ({ product_id: item.product.id, variant_id:item.product.variant_id, quantity: item.quantity })),
        })
        .catch(() => {});
    }, 1500);
    return () => clearTimeout(timer);
  }, [consentReminder, customerName, customerPhone, cart, store?.id, store?.is_demo, demoMode, isOrderConfirmed]);
  const effectiveDiscount = appliedCoupon ? Math.min(appliedCoupon.discount_amount, totalPrice) : 0;
  const effectiveTotal = Math.max(0, totalPrice - effectiveDiscount);

  const handleApplyCoupon = async () => {
    const clean = couponInput.trim().toUpperCase();
    if (!clean || !store?.id || demoMode || store?.is_demo) return;
    setCouponChecking(true);
    setCouponError(null);
    try {
      const res = await api.validateCoupon(
        store.id,
        clean,
        cart.map((item) => ({ product_id: item.product.id, variant_id:item.product.variant_id, quantity: item.quantity }))
      );
      if (!res.valid) {
        setAppliedCoupon(null);
        setCouponError(res.error || (isArabic ? 'كود الخصم غير صالح' : 'Invalid coupon code'));
      } else {
        setAppliedCoupon({
          code: res.code || clean,
          discount_amount: res.discount_amount,
          final_total: res.final_total,
        });
        setCouponError(null);
      }
    } catch {
      setAppliedCoupon(null);
      setCouponError(isArabic ? 'تعذر التحقق من الكوبون' : 'Could not validate coupon');
    } finally {
      setCouponChecking(false);
    }
  };

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    // Strict double-submit lock
    if (submitLockRef.current || isSubmitting) return;

    if (cart.length === 0) {
      setError(isArabic ? 'سلة المشتريات فارغة' : 'Your cart is empty');
      return;
    }

    // Demo mode: never send a real order, payment, WhatsApp message, or network request.
    if (demoMode || store?.is_demo) {
      setError('');
      setConfirmedTotal(totalPrice);
      setWhatsappUrl('');
      setIsOrderConfirmed(true);
      onClearCart();
      return;
    }

    if (!isOnline || (typeof navigator !== 'undefined' && !navigator.onLine)) {
      setError(
        isArabic
          ? 'لا يوجد اتصال بالإنترنت حاليًا. لم يتم إرسال الطلب — يرجى إعادة المحاولة فور عودة الاتصال.'
          : 'You are offline. Order was not sent — please retry once connected.'
      );
      return;
    }

    if (!customerName.trim()) {
      setError(isArabic ? 'يرجى كتابة اسم العميل بالكامل' : 'Please enter your full name');
      return;
    }
    if (!customerPhone.trim() || customerPhone.replace(/\D/g, '').length < 8) {
      setError(isArabic ? 'يرجى كتابة رقم هاتف صحيح للتواصل' : 'Please enter a valid phone number');
      return;
    }

    try {
      submitLockRef.current = true;
      setIsSubmitting(true);
      setError('');

      // 1. Record the order in Cloudflare D1 with server-enforced idempotency — confirm server response BEFORE showing success!
      const isTest = Boolean(isStoreOwner && isOwnerTestMode && !demoMode && !store?.is_demo);
      const orderRes = await api.recordOrder({
        store_id: store?.id,
        customer_name: customerName.trim(),
        customer_phone: customerPhone.trim(),
        customer_address: customerAddress.trim(),
        notes: notes.trim(),
        coupon_code: appliedCoupon?.code,
        items: cart,
        total_price: effectiveTotal,
        client_request_id: clientRequestIdRef.current,
        is_test: isTest,
        utm: readStoredUtm(),
      });

      const serverTotal = typeof orderRes.total_price === 'number' ? orderRes.total_price : totalPrice;

      // 2. Prepare optional manual WhatsApp confirmation message (ONLY for real buyer orders, never isolated test orders)
      let nextWhatsappUrl = '';
      if (!isTest) {
        const storeName = store?.name || (isArabic ? 'متجري' : 'My Store');
        const itemsList = cart.map((item) => `• ${item.product.name} (عدد ${item.quantity})`).join('\n');

        const whatsappMessage = isArabic
          ? `طلب جديد #${orderRes.orderId} من ${storeName}:\n\n` +
            `${itemsList}\n\n` +
            `الإجمالي: ${serverTotal} ${currency}\n` +
            `الاسم: ${customerName.trim()}\n` +
            `الهاتف: ${customerPhone.trim()}` +
            (customerAddress.trim() ? `\nالعنوان: ${customerAddress.trim()}` : '') +
            (notes.trim() ? `\nملاحظة: ${notes.trim()}` : '')
          : `New order #${orderRes.orderId} from ${storeName}:\n\n` +
            `${itemsList}\n\n` +
            `Total: ${serverTotal} ${currency}\n` +
            `Name: ${customerName.trim()}\n` +
            `Phone: ${customerPhone.trim()}` +
            (customerAddress.trim() ? `\nAddress: ${customerAddress.trim()}` : '') +
            (notes.trim() ? `\nNote: ${notes.trim()}` : '');

        nextWhatsappUrl = buildStoreWhatsAppUrl(store?.whatsapp_number, whatsappMessage) || '';
      }

      setConfirmedOrderId(orderRes.orderId);
      setConfirmedIsTest(Boolean(orderRes.is_test || isTest));
      setTrackedStatus(orderRes.status || (isTest ? 'test' : 'new'));
      setConfirmedTotal(serverTotal);
      setWhatsappUrl(nextWhatsappUrl);
      setIsOrderConfirmed(true);
      clientRequestIdRef.current = makeOrderRequestKey();
      onClearCart();

      try {
        confetti({ particleCount: 75, spread: 65, origin: { y: 0.65 } });
      } catch {
        // ignore if reduced motion / canvas unavailable
      }
    } catch (err: any) {
      setError(
        err.message ||
          (isArabic
            ? 'تعذر إرسال الطلب للخادم. لم يتم تأكيد الشراء — بياناتك محفوظة، حاول مرة أخرى.'
            : 'Could not reach the server to confirm your order. Please try again.')
      );
    } finally {
      setIsSubmitting(false);
      submitLockRef.current = false;
    }
  };

  const handleRefreshTrack = async () => {
    if (!confirmedOrderId || !store?.id || trackingBusy) return;
    setTrackingBusy(true);
    try {
      const res = await api.trackOrderStatus(confirmedOrderId, store.id);
      setTrackedStatus(res.status);
    } catch {
      // keep previous status cleanly
    } finally {
      setTrackingBusy(false);
    }
  };

  const handleCopyOrderId = async () => {
    if (!confirmedOrderId) return;
    try {
      await navigator.clipboard.writeText(confirmedOrderId);
      setOrderIdCopied(true);
      setTimeout(() => setOrderIdCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  const statusLabelMap: Record<string, string> = isArabic
    ? {
        new: 'طلب جديد — بانتظار تأكيد المتجر',
        contacted: 'تم التواصل معك',
        preparing: 'جاري تجهيز الطلب',
        shipped: 'تم الشحن',
        delivered: 'تم التسليم',
        cancelled: 'ملغي',
        test: 'طلب اختبار معزول (لم يُحتسب في المبيعات)',
      }
    : {
        new: 'New — awaiting store confirmation',
        contacted: 'Store contacted you',
        preparing: 'Preparing order',
        shipped: 'Shipped',
        delivered: 'Delivered',
        cancelled: 'Cancelled',
        test: 'Isolated test order (excluded from reports)',
      };

  const handleFinish = () => {
    setIsOrderConfirmed(false);
    setConfirmedOrderId('');
    setConfirmedIsTest(false);
    setTrackedStatus('');
    setWhatsappUrl('');
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="store-cart-title"
      data-storefront-cart
      data-storefront-ui-theme={resolveStoreThemeId(store?.theme_id)}
      ref={dialogRef}
      aria-label={t('shopping_cart')}
      dir={isArabic ? 'rtl' : 'ltr'}
      className={'fixed inset-0 z-[70] overflow-hidden font-cairo' + (store?.theme_id === 'tech' ? ' dark' : '')}
    >
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-slate-950/65 backdrop-blur-sm transition-opacity"
        onClick={() => !isSubmitting && onClose()}
      />

      {/* Mobile Bottom Sheet / Desktop Side Drawer */}
      <div
        className={`fixed inset-x-0 bottom-0 sm:inset-y-0 ${
          isArabic ? 'sm:left-0 sm:right-auto' : 'sm:right-0 sm:left-auto'
        } flex justify-center sm:justify-end`}
      >
        <div className="store-cart-panel w-full sm:w-[440px] max-h-[93dvh] sm:max-h-none sm:h-full rounded-t-3xl sm:rounded-none bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 shadow-2xl flex flex-col justify-between overflow-hidden animate-sheetUp border-t sm:border-t-0 sm:border-x border-slate-200 dark:border-slate-800">
          {/* Mobile grab handle */}
          <div className="sm:hidden flex justify-center pt-2.5 pb-0.5 bg-[#f0f7ff] dark:bg-slate-800 shrink-0">
            <span className="h-1.5 w-12 rounded-full bg-slate-300 dark:bg-slate-600" />
          </div>

          {/* Header */}
          <div className="store-cart-header px-4 sm:px-5 py-3.5 sm:py-4 border-b border-slate-200/70 dark:border-slate-800 flex items-center justify-between bg-[#f0f7ff] dark:bg-slate-800 shrink-0">
            <div className="flex items-center gap-2.5">
              <div className="store-cart-icon w-10 h-10 rounded-2xl bg-[#0084d6] text-white flex items-center justify-center shadow-sm">
                <ShoppingBag className="w-5 h-5" />
              </div>
              <div>
                <h3 id="store-cart-title" className="font-black text-[#0e1f38] dark:text-white text-base leading-tight">
                  {t('shopping_cart')}
                </h3>
                <span className="text-xs text-slate-500 dark:text-slate-400 font-bold">
                  {totalCount.toLocaleString(isArabic ? 'ar-EG' : 'en-US')}{' '}
                  {totalCount === 1 ? t('cart_item_singular') : t('cart_items_count')}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              data-store-dialog-close aria-label={isArabic ? 'إغلاق السلة' : 'Close cart'}
              className="w-10 h-10 rounded-full bg-white dark:bg-slate-700 text-slate-600 dark:text-slate-200 hover:text-slate-900 flex items-center justify-center shadow-sm cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Scrollable Body */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-5">
            {!isOnline && !isOrderConfirmed && (
              <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-extrabold flex items-center gap-2">
                <WifiOff className="w-4 h-4 shrink-0" />
                <span>
                  {isArabic
                    ? 'جهازك غير متصل بالإنترنت — يتطلب إتمام الطلب اتصالاً بالشبكة.'
                    : 'You are offline — placing an order requires an internet connection.'}
                </span>
              </div>
            )}

            {isOrderConfirmed ? (
              /* Server-Confirmed Order Success or Local Demo Simulation */
              <div className="py-6 sm:py-10 text-center space-y-4">
                <div className="w-16 h-16 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 rounded-full flex items-center justify-center mx-auto shadow-md border border-emerald-200">
                  <CheckCircle className="w-9 h-9" />
                </div>
                <h4 className="text-xl font-black text-[#0e1f38] dark:text-white">
                  {demoMode || store?.is_demo
                    ? isArabic
                      ? 'تمت تجربة السلة بنجاح (محاكاة تجريبية)'
                      : 'Demo checkout simulated'
                    : t('order_success')}
                </h4>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 max-w-xs mx-auto leading-relaxed font-medium">
                  {demoMode || store?.is_demo
                    ? isArabic
                      ? 'هذا متجر تجريبي للعرض فقط — لم يتم إرسال أي طلب حقيقي للخادم أو خصم مخزون أو بدء دفع.'
                      : 'This is a showcase demo store — no real order was created, no inventory was deducted, and no payment was started.'
                    : t('order_success_desc')}
                </p>

                <div className="p-4 rounded-2xl bg-[#f0f7ff] dark:bg-slate-800 border border-sky-200 dark:border-slate-700 text-xs sm:text-sm text-slate-800 dark:text-slate-200 text-start space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-black text-[#0084d6]">
                      {confirmedIsTest
                        ? isArabic
                          ? 'ملخص طلب الاختبار المعزول'
                          : 'Isolated Test Order Summary'
                        : t('order_summary_label')}
                    </span>
                    {confirmedOrderId && (
                      <button
                        type="button"
                        onClick={() => void handleCopyOrderId()}
                        className="inline-flex items-center gap-1 rounded-lg bg-white dark:bg-slate-900 border border-sky-200 dark:border-slate-700 px-2 py-1 text-[11px] font-mono font-bold text-sky-800 dark:text-sky-300 cursor-pointer"
                      >
                        {orderIdCopied ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                        <span dir="ltr">{confirmedOrderId}</span>
                      </button>
                    )}
                  </div>
                  <div>
                    • {t('store_label')} {store?.name || (isArabic ? 'المتجر' : 'Store')}
                  </div>
                  <div>
                    • {t('total_label')} {confirmedTotal.toLocaleString(isArabic ? 'ar-EG' : 'en-US')} {currency}
                  </div>
                  {confirmedOrderId && !(demoMode || store?.is_demo) && (
                    <div className="pt-2 border-t border-sky-200/70 dark:border-slate-700 flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
                        {isArabic ? 'حالة المتابعة:' : 'Tracking status:'}{' '}
                        <strong className="text-[#0084d6]">{statusLabelMap[trackedStatus] || trackedStatus}</strong>
                      </span>
                      <button
                        type="button"
                        disabled={trackingBusy}
                        onClick={() => void handleRefreshTrack()}
                        className="inline-flex items-center gap-1 rounded-lg border border-sky-200 bg-white dark:bg-slate-900 px-2.5 py-1 text-[11px] font-black text-sky-700 cursor-pointer disabled:opacity-50"
                      >
                        <RefreshCw className={`w-3 h-3 ${trackingBusy ? 'animate-spin' : ''}`} />
                        <span>{isArabic ? 'تحديث الحالة' : 'Refresh'}</span>
                      </button>
                    </div>
                  )}
                  {!(demoMode || store?.is_demo) && !confirmedIsTest && normalizeWhatsAppPhone(store?.whatsapp_number) && (
                    <div dir="ltr" className="text-start font-mono text-xs">
                      • WhatsApp: +{normalizeWhatsAppPhone(store?.whatsapp_number)}
                    </div>
                  )}
                </div>

                <div className="pt-3 flex flex-col gap-2.5">
                  {(demoMode || store?.is_demo) && onStartStore ? (
                    <button
                      type="button"
                      onClick={() => {
                        handleFinish();
                        onStartStore();
                      }}
                      className="w-full min-h-[48px] py-3 rounded-2xl bg-[#0084d6] hover:bg-[#0074bd] text-white font-black text-sm flex items-center justify-center gap-2 shadow-lg transition-all cursor-pointer"
                    >
                      <span>{isArabic ? 'ابدأ تجهيز متجرك الحقيقي' : 'Start setting up your store'}</span>
                    </button>
                  ) : (
                    whatsappUrl && (
                      <button
                        type="button"
                        onClick={() => window.open(whatsappUrl, '_blank', 'noopener,noreferrer')}
                        className="w-full min-h-[48px] py-3 rounded-2xl bg-[#25D366] hover:bg-[#1ebe5b] text-white font-black text-sm flex items-center justify-center gap-2 shadow-lg transition-all cursor-pointer"
                      >
                        <MessageSquare className="w-4 h-4" />
                        <span>{t('whatsapp_btn_label')}</span>
                      </button>
                    )
                  )}

                  <button
                    type="button"
                    onClick={handleFinish}
                    className="w-full min-h-[46px] py-3 rounded-2xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 font-extrabold text-sm transition-colors cursor-pointer"
                  >
                    {t('back_to_store')}
                  </button>
                </div>
              </div>
            ) : cart.length === 0 ? (
              /* Empty Cart State */
              <div className="py-14 text-center space-y-3">
                <div className="w-16 h-16 bg-[#f7fafe] dark:bg-slate-800 rounded-full flex items-center justify-center mx-auto text-slate-400">
                  <ShoppingBag className="w-8 h-8" />
                </div>
                <h4 className="text-base font-black text-slate-800 dark:text-slate-200">{t('empty_cart')}</h4>
                <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-xs mx-auto leading-relaxed">
                  {t('empty_cart_desc')}
                </p>
                <button
                  type="button"
                  onClick={onClose}
                  className="mt-2 inline-flex min-h-[44px] items-center justify-center rounded-2xl bg-[#0084d6] px-6 text-xs font-black text-white cursor-pointer"
                >
                  {isArabic ? 'تصفح المنتجات' : 'Browse products'}
                </button>
              </div>
            ) : (
              /* Cart Items + Compact Mobile-Friendly Checkout Form */
              <div className="space-y-5">
                {/* Items */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between text-xs font-extrabold text-slate-500 dark:text-slate-400">
                    <span>{t('selected_products')}</span>
                    <button
                      type="button"
                      onClick={onClearCart}
                      className="min-h-[36px] text-rose-600 hover:text-rose-700 flex items-center gap-1 font-bold cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{t('clear_cart')}</span>
                    </button>
                  </div>

                  {cart.map((item) => (
                    <div
                      key={cartKey(item.product)}
                      className="flex items-center gap-3 p-3 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-800/80 shadow-sm"
                    >
                      <img
                        src={item.product.image_data}
                        alt={item.product.name}
                        className="store-cart-image w-16 h-16 rounded-xl object-cover bg-slate-100 dark:bg-slate-800 shrink-0"
                      />

                      <div className="flex-1 min-w-0">
                        <h4 className="font-black text-[#0e1f38] dark:text-white text-xs sm:text-sm line-clamp-1">
                          {item.product.name}
                        </h4>
                        <span className="text-xs font-black text-[#0084d6] block mt-0.5">
                          {Number(item.product.price).toLocaleString(isArabic ? 'ar-EG' : 'en-US')} {currency}
                        </span>

                        <div className="mt-2 flex items-center justify-between gap-2">
                          {/* Touch-Friendly Quantity Controls */}
                          <div className="inline-flex items-center gap-1.5 bg-[#f4f8fc] dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl p-0.5">
                            <button
                              type="button"
                              aria-label={isArabic ? 'تقليل الكمية' : 'Decrease'}
                              onClick={() => onUpdateQuantity(cartKey(item.product), -1)}
                              className="w-8 h-8 rounded-lg bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-200 flex items-center justify-center shadow-sm active:scale-95 cursor-pointer"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="min-w-[24px] text-center text-xs font-black text-slate-900 dark:text-white">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              aria-label={isArabic ? 'زيادة الكمية' : 'Increase'}
                              onClick={() => onUpdateQuantity(cartKey(item.product), 1)}
                              className="w-8 h-8 rounded-lg bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-200 flex items-center justify-center shadow-sm active:scale-95 cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <button
                            type="button"
                            onClick={() => onRemoveItem(cartKey(item.product))}
                            className="w-8 h-8 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 flex items-center justify-center cursor-pointer"
                            aria-label={t('delete')}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* M14: Isolated Owner Test Order Mode Toggle (Owner-only, never affects real orders/revenue/WhatsApp) */}
                {isStoreOwner && !(demoMode || store?.is_demo) && (
                  <label className="flex items-start justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50/80 dark:border-amber-900/50 dark:bg-amber-950/30 px-3.5 py-3 cursor-pointer">
                    <div className="flex items-start gap-2">
                      <ShieldCheck className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                      <div className="text-xs">
                        <strong className="block font-black text-amber-950 dark:text-amber-200">
                          {isArabic ? 'طلب اختبار معزول للمالك' : 'Isolated Owner Test Order'}
                        </strong>
                        <span className="text-amber-800 dark:text-amber-300 font-medium">
                          {isArabic
                            ? 'يتحقق من خطوة الطلب دون خصم مخزون أو إدخاله في المبيعات أو فتح واتساب عملاء.'
                            : 'Tests checkout cleanly without affecting revenue, reports, or customer WhatsApp.'}
                        </span>
                      </div>
                    </div>
                    <input
                      type="checkbox"
                      checked={isOwnerTestMode}
                      onChange={(e) => setIsOwnerTestMode(e.target.checked)}
                      className="mt-1 h-4 w-4 rounded border-amber-400 text-[#0084d6]"
                    />
                  </label>
                )}

                {/* Shipping & Order Summary Clarity Box */}
                <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700 p-3.5 space-y-2 text-xs text-slate-600 dark:text-slate-300 font-bold">
                  <div className="flex items-center justify-between">
                    <span>{isArabic ? 'قيمة المنتجات:' : 'Products subtotal:'}</span>
                    <span className="font-black text-slate-900 dark:text-white">
                      {totalPrice.toLocaleString(isArabic ? 'ar-EG' : 'en-US')} {currency}
                    </span>
                  </div>
                  {!(demoMode || store?.is_demo) && (
                    <div className="space-y-1.5 pt-1">
                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          dir="ltr"
                          value={couponInput}
                          onChange={(e) => {
                            setCouponInput(e.target.value.toUpperCase());
                            setCouponError(null);
                          }}
                          placeholder={isArabic ? 'كود الخصم (اختياري)' : 'Promo code'}
                          className="flex-1 min-h-[38px] px-3 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-xs font-mono font-bold uppercase"
                        />
                        {appliedCoupon ? (
                          <button
                            type="button"
                            onClick={() => {
                              setAppliedCoupon(null);
                              setCouponInput('');
                              setCouponError(null);
                            }}
                            className="min-h-[38px] px-3 rounded-xl border border-rose-200 bg-rose-50 text-rose-700 text-xs font-bold cursor-pointer"
                          >
                            {isArabic ? 'إزالة' : 'Remove'}
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={couponChecking || couponInput.trim().length < 3}
                            onClick={() => void handleApplyCoupon()}
                            className="min-h-[38px] px-3.5 rounded-xl bg-[#081525] text-white text-xs font-bold disabled:opacity-50 cursor-pointer"
                          >
                            {couponChecking ? '...' : isArabic ? 'تطبيق' : 'Apply'}
                          </button>
                        )}
                      </div>
                      {couponError && <p className="text-[11px] text-rose-600 font-bold">{couponError}</p>}
                    </div>
                  )}
                  <div className="flex items-center justify-between">
                    <span>
                      {appliedCoupon
                        ? isArabic
                          ? `الخصم (${appliedCoupon.code}):`
                          : `Discount (${appliedCoupon.code}):`
                        : isArabic
                        ? 'الخصم:'
                        : 'Discounts:'}
                    </span>
                    <span className={effectiveDiscount > 0 ? 'text-emerald-600 font-black' : ''}>
                      {effectiveDiscount > 0 ? `- ${effectiveDiscount.toLocaleString(isArabic ? 'ar-EG' : 'en-US')}` : '0'} {currency}
                    </span>
                  </div>
                  <div className="flex items-start gap-2 pt-1.5 border-t border-slate-200/70 dark:border-slate-700">
                    <Truck className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
                    <span>
                      {isArabic
                        ? 'الشحن يُحدَّد ويُؤكَّد مع صاحب المتجر حسب العنوان. لا يوجد دفع إلكتروني تلقائي.'
                        : 'Shipping is confirmed directly with the store. No automatic online payment is charged.'}
                    </span>
                  </div>
                </div>

                {(demoMode || store?.is_demo) && (
                  <div className="rounded-2xl bg-sky-50 dark:bg-sky-950/50 border border-sky-200 dark:border-sky-800 px-3.5 py-3 text-xs text-[#0e1f38] dark:text-sky-100 font-bold leading-relaxed">
                    {isArabic
                      ? 'سلة تجريبية للمعاينة فقط: يمكنك تعديل الكميات ومحاكاة إتمام الطلب بحرية — لا يتم إرسال طلب حقيقي أو بدء دفع أو خصم مخزون.'
                      : 'Demo cart preview only: test quantities and simulate checkout freely — no real order, payment, or stock change occurs.'}
                  </div>
                )}

                {/* Customer Checkout Form (16px font on mobile to prevent iOS zoom) */}
                <form
                  id="checkout-form"
                  onSubmit={handleCheckout}
                  className="space-y-3.5 pt-3 border-t border-slate-100 dark:border-slate-800"
                >
                  <h4 className="text-sm font-black text-[#0e1f38] dark:text-white">
                    {demoMode || store?.is_demo
                      ? isArabic
                        ? 'بيانات تجريبية (اختيارية في وضع العرض)'
                        : 'Sample checkout fields (optional in demo)'
                      : t('checkout_info')}
                  </h4>

                  {error && (
                    <div
                      role="alert"
                      className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 text-xs font-bold flex items-start gap-2"
                    >
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{error}</span>
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-extrabold text-[#0e1f38] dark:text-slate-200 mb-1">
                      {t('customer_name')} {!(demoMode || store?.is_demo) && <span className="text-rose-500">*</span>}
                    </label>
                    <input
                      type="text"
                      autoComplete="name"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder={t('customer_name_placeholder')}
                      className="w-full min-h-[46px] px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:border-[#0084d6] focus:ring-2 focus:ring-sky-100 text-base sm:text-sm font-medium"
                      required={!(demoMode || store?.is_demo)}
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-extrabold text-[#0e1f38] dark:text-slate-200 mb-1">
                      {t('customer_phone')} {!(demoMode || store?.is_demo) && <span className="text-rose-500">*</span>}
                    </label>
                    <input
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel"
                      dir="ltr"
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder={t('phone_placeholder')}
                      className="w-full min-h-[46px] px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:border-[#0084d6] focus:ring-2 focus:ring-sky-100 text-base sm:text-sm font-mono text-start"
                      required={!(demoMode || store?.is_demo)}
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-extrabold text-[#0e1f38] dark:text-slate-200 mb-1">
                      {t('customer_address')}{' '}
                      <span className="text-[11px] font-semibold text-slate-400">
                        ({isArabic ? 'اختياري — عند الحاجة للتوصيل' : 'Optional — for delivery only'})
                      </span>
                    </label>
                    <input
                      type="text"
                      autoComplete="street-address"
                      value={customerAddress}
                      onChange={(e) => setCustomerAddress(e.target.value)}
                      placeholder={t('address_placeholder')}
                      className="w-full min-h-[46px] px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:border-[#0084d6] focus:ring-2 focus:ring-sky-100 text-base sm:text-sm font-medium"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-extrabold text-[#0e1f38] dark:text-slate-200 mb-1">
                      {t('order_notes')}
                    </label>
                    <textarea
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      rows={2}
                      placeholder={t('notes_placeholder')}
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:border-[#0084d6] focus:ring-2 focus:ring-sky-100 text-base sm:text-sm font-medium resize-none"
                    />
                  </div>
                  {!(demoMode || store?.is_demo) && (
                    <label className="flex items-start gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/50 px-3 py-2.5 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={consentReminder}
                        onChange={(e) => setConsentReminder(e.target.checked)}
                        className="mt-0.5 accent-[#08BCD4] cursor-pointer"
                      />
                      <span>
                        {isArabic
                          ? 'أوافق على حفظ السلة وإرسال تذكير واتساب واحد فقط إن لم أكمل الطلب (يمكن الإلغاء في أي وقت).'
                          : 'I consent to saving this cart for a reminder if I do not complete checkout (opt out anytime).'}
                      </span>
                    </label>
                  )}
                </form>
              </div>
            )}
          </div>

          {/* Sticky Bottom Checkout Bar */}
          {!isOrderConfirmed && cart.length > 0 && (
            <div className="p-4 sm:p-5 border-t border-slate-200/80 dark:border-slate-800 bg-[#f7fafe] dark:bg-slate-800/95 space-y-3 shrink-0 pb-safe">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold text-slate-500 dark:text-slate-300">
                  {t('total_price')}:
                </span>
                <span className="text-xl font-black text-[#0084d6] dark:text-sky-400">
                  {effectiveTotal.toLocaleString(isArabic ? 'ar-EG' : 'en-US')}{' '}
                  <span className="text-xs font-bold text-slate-500 dark:text-slate-300">{currency}</span>
                </span>
              </div>

              <button
                type="submit"
                form="checkout-form"
                disabled={isSubmitting || (!(demoMode || store?.is_demo) && !isOnline)}
                className="store-cart-checkout w-full min-h-[50px] py-3.5 px-4 rounded-2xl bg-[#0084d6] hover:bg-[#0074bd] active:scale-[0.99] text-white font-black text-sm shadow-lg shadow-sky-600/25 transition-all flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
              >
                {isSubmitting ? (
                  <>
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>{isArabic ? 'جارٍ تسجيل الطلب…' : 'Submitting order…'}</span>
                  </>
                ) : (
                  <>
                    <MessageSquare className="w-4 h-4 fill-white" />
                    <span>
                      {demoMode || store?.is_demo
                        ? isArabic
                          ? 'جرّب إتمام الطلب (محاكاة بدون إرسال)'
                          : 'Simulate demo checkout (no order sent)'
                        : t('confirm_whatsapp_btn')}
                    </span>
                    {isArabic ? <ArrowLeft className="w-4 h-4 mr-1" /> : <ArrowRight className="w-4 h-4 ml-1" />}
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
