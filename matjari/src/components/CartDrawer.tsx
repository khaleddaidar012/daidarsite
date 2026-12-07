import React, { useRef, useState } from 'react';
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
} from 'lucide-react';
import { CartItem, Store } from '../types';
import { api } from '../services/api';
import confetti from 'canvas-confetti';
import { useLanguage } from '../context/LanguageContext';
import { buildStoreWhatsAppUrl, normalizeWhatsAppPhone } from '../../../shared/whatsapp';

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
  onStartStore?: () => void;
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
  onStartStore,
}) => {
  const { t, isArabic } = useLanguage();
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerAddress, setCustomerAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [isOrderConfirmed, setIsOrderConfirmed] = useState(false);
  const [confirmedTotal, setConfirmedTotal] = useState(0);
  const [whatsappUrl, setWhatsappUrl] = useState('');
  const submitLockRef = useRef(false);

  if (!isOpen) return null;

  const currency = store?.currency || (isArabic ? 'ج.م' : 'EGP');
  const totalCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const totalPrice = cart.reduce((sum, item) => sum + item.product.price * item.quantity, 0);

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

      // 1. Record the order in Cloudflare D1 — confirm server response BEFORE showing success!
      await api.recordOrder({
        store_id: store?.id,
        customer_name: customerName.trim(),
        customer_phone: customerPhone.trim(),
        customer_address: customerAddress.trim(),
        notes: notes.trim(),
        items: cart,
        total_price: totalPrice,
      });

      // 2. Prepare optional manual WhatsApp confirmation message
      const storeName = store?.name || (isArabic ? 'متجري' : 'My Store');
      const itemsList = cart.map((item) => `• ${item.product.name} (عدد ${item.quantity})`).join('\n');

      const whatsappMessage = isArabic
        ? `طلب جديد من ${storeName}:\n\n` +
          `${itemsList}\n\n` +
          `الإجمالي: ${totalPrice} ${currency}\n` +
          `الاسم: ${customerName.trim()}\n` +
          `الهاتف: ${customerPhone.trim()}` +
          (customerAddress.trim() ? `\nالعنوان: ${customerAddress.trim()}` : '') +
          (notes.trim() ? `\nملاحظة: ${notes.trim()}` : '')
        : `New order from ${storeName}:\n\n` +
          `${itemsList}\n\n` +
          `Total: ${totalPrice} ${currency}\n` +
          `Name: ${customerName.trim()}\n` +
          `Phone: ${customerPhone.trim()}` +
          (customerAddress.trim() ? `\nAddress: ${customerAddress.trim()}` : '') +
          (notes.trim() ? `\nNote: ${notes.trim()}` : '');

      const nextWhatsappUrl = buildStoreWhatsAppUrl(store?.whatsapp_number, whatsappMessage) || '';

      setConfirmedTotal(totalPrice);
      setWhatsappUrl(nextWhatsappUrl);
      setIsOrderConfirmed(true);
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

  const handleFinish = () => {
    setIsOrderConfirmed(false);
    setWhatsappUrl('');
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t('shopping_cart')}
      dir={isArabic ? 'rtl' : 'ltr'}
      className="fixed inset-0 z-[70] overflow-hidden font-cairo"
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
        <div className="w-full sm:w-[440px] max-h-[93dvh] sm:max-h-none sm:h-full rounded-t-3xl sm:rounded-none bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 shadow-2xl flex flex-col justify-between overflow-hidden animate-sheetUp border-t sm:border-t-0 sm:border-x border-slate-200 dark:border-slate-800">
          {/* Mobile grab handle */}
          <div className="sm:hidden flex justify-center pt-2.5 pb-0.5 bg-[#f0f7ff] dark:bg-slate-800 shrink-0">
            <span className="h-1.5 w-12 rounded-full bg-slate-300 dark:bg-slate-600" />
          </div>

          {/* Header */}
          <div className="px-4 sm:px-5 py-3.5 sm:py-4 border-b border-slate-200/70 dark:border-slate-800 flex items-center justify-between bg-[#f0f7ff] dark:bg-slate-800 shrink-0">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-2xl bg-[#0084d6] text-white flex items-center justify-center shadow-sm">
                <ShoppingBag className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-black text-[#0e1f38] dark:text-white text-base leading-tight">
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
              aria-label={isArabic ? 'إغلاق السلة' : 'Close cart'}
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

                <div className="p-4 rounded-2xl bg-[#f0f7ff] dark:bg-slate-800 border border-sky-200 dark:border-slate-700 text-xs sm:text-sm text-slate-800 dark:text-slate-200 text-start space-y-1.5">
                  <div className="font-black text-[#0084d6]">{t('order_summary_label')}</div>
                  <div>
                    • {t('store_label')} {store?.name || (isArabic ? 'المتجر' : 'Store')}
                  </div>
                  <div>
                    • {t('total_label')} {confirmedTotal.toLocaleString(isArabic ? 'ar-EG' : 'en-US')} {currency}
                  </div>
                  {!(demoMode || store?.is_demo) && normalizeWhatsAppPhone(store?.whatsapp_number) && (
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
                      key={item.product.id}
                      className="flex items-center gap-3 p-3 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-800/80 shadow-sm"
                    >
                      <img
                        src={item.product.image_data}
                        alt={item.product.name}
                        className="w-16 h-16 rounded-xl object-cover bg-slate-100 dark:bg-slate-800 shrink-0"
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
                              onClick={() => onUpdateQuantity(item.product.id, -1)}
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
                              onClick={() => onUpdateQuantity(item.product.id, 1)}
                              className="w-8 h-8 rounded-lg bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-200 flex items-center justify-center shadow-sm active:scale-95 cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <button
                            type="button"
                            onClick={() => onRemoveItem(item.product.id)}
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

                {/* Shipping Clarity Row */}
                <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700 px-3.5 py-2.5 flex items-center gap-2.5 text-xs text-slate-600 dark:text-slate-300 font-bold">
                  <Truck className="w-4 h-4 text-sky-600 shrink-0" />
                  <span>
                    {isArabic
                      ? 'تكلفة الشحن تُحدَّد وتُؤكَّد مباشرة مع صاحب المتجر حسب عنوانك.'
                      : 'Shipping cost is confirmed directly with the store based on your address.'}
                  </span>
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
                      {t('customer_address')}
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
                  {totalPrice.toLocaleString(isArabic ? 'ar-EG' : 'en-US')}{' '}
                  <span className="text-xs font-bold text-slate-500 dark:text-slate-300">{currency}</span>
                </span>
              </div>

              <button
                type="submit"
                form="checkout-form"
                disabled={isSubmitting || (!(demoMode || store?.is_demo) && !isOnline)}
                className="w-full min-h-[50px] py-3.5 px-4 rounded-2xl bg-[#0084d6] hover:bg-[#0074bd] active:scale-[0.99] text-white font-black text-sm shadow-lg shadow-sky-600/25 transition-all flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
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
