import React, { useCallback, useEffect, useState } from 'react';
import { ShoppingBag, RefreshCw, MessageCircle, ShieldCheck, AlertCircle, Loader2, Clock } from 'lucide-react';
import { api } from '../services/api';
import type { AbandonedCartRecord, AbandonedCartStats } from '../types';

interface Props {
  storeId: string;
  currency: string;
  isArabic: boolean;
}

export const AbandonedCartsView: React.FC<Props> = ({ storeId, currency, isArabic }) => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [carts, setCarts] = useState<AbandonedCartRecord[]>([]);
  const [stats, setStats] = useState<AbandonedCartStats>({
    total_carts: 0,
    eligible_for_reminder: 0,
    recovered_via_reminder: 0,
    recovered_organic: 0,
    opted_out_count: 0,
    attribution_window_days: 7,
  });
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.getAbandonedCarts(storeId);
      setCarts(res.carts);
      setStats(res.stats);
    } catch (err) {
      setError(err instanceof Error ? err.message : isArabic ? 'تعذر تحميل السلات المتروكة' : 'Failed to load abandoned carts');
    } finally {
      setLoading(false);
    }
  }, [storeId, isArabic]);

  useEffect(() => {
    load();
  }, [load]);

  const handleRemind = async (cart: AbandonedCartRecord) => {
    setBusyId(cart.id);
    setError(null);
    try {
      const idem = `${cart.id}-rem-${cart.reminder_count + 1}`;
      const res = await api.sendAbandonedCartReminder(storeId, cart.id, idem);
      if (res.whatsapp_url) {
        window.open(res.whatsapp_url, '_blank', 'noopener,noreferrer');
      }
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-black text-[#081525]">
            {isArabic ? 'استرجاع السلات المتروكة' : 'Abandoned Cart Recovery'}
          </h2>
          <p className="text-xs text-slate-600 mt-0.5">
            {isArabic
              ? 'متابعة سلات مشتري المتجر فقط (منفصلة عن تجارب التجار) بموافقة تواصل صريحة وإيقاف تلقائي بعد الطلب أو سحب الموافقة.'
              : 'Buyer abandoned carts with explicit contact consent, automatic stop on purchase or opt-out, and live price re-check on recovery.'}
          </p>
        </div>

        <button
          type="button"
          onClick={load}
          className="min-h-[40px] px-3.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>{isArabic ? 'تحديث' : 'Refresh'}</span>
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="text-xs font-semibold text-slate-500">
            {isArabic ? 'مؤهلة للتذكير الآن' : 'Eligible for reminder'}
          </div>
          <div className="mt-1.5 text-2xl font-black text-[#067A8E]">{stats.eligible_for_reminder}</div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="text-xs font-semibold text-slate-500">
            {isArabic ? 'مستعادة عبر التذكير' : 'Recovered via reminder'}
          </div>
          <div className="mt-1.5 text-2xl font-black text-emerald-600">{stats.recovered_via_reminder}</div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="text-xs font-semibold text-slate-500">
            {isArabic ? 'شراء طبيعي (Organic)' : 'Organic recovery'}
          </div>
          <div className="mt-1.5 text-2xl font-black text-[#081525]">{stats.recovered_organic}</div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="text-xs font-semibold text-slate-500">
            {isArabic ? 'ملغي الاشتراك' : 'Opted out'}
          </div>
          <div className="mt-1.5 text-2xl font-black text-slate-500">{stats.opted_out_count}</div>
        </div>
      </div>

      {/* Attribution Window Explanation */}
      <div className="rounded-2xl border border-cyan-200 bg-cyan-50/70 px-4 py-3 text-xs text-[#081525] flex items-start gap-2.5">
        <ShieldCheck className="w-4 h-4 text-[#067A8E] shrink-0 mt-0.5" />
        <span>
          {isArabic
            ? `نافذة الإسناد: يُحسب الطلب كـ«مستعاد عبر التذكير» فقط إذا نقر المشتري على رابط الاستعادة خلال ${stats.attribution_window_days} أيام من التذكير، وإلا يُسجّل كـ«شراء طبيعي». عند استعادة الرابط يُعاد فحص السعر والتوافر حيًا من قاعدة البيانات.`
            : `Attribution window: an order counts as "Recovered via reminder" only if the buyer clicked the recovery link within ${stats.attribution_window_days} days; otherwise it is logged as Organic.`}
        </span>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 text-rose-700 px-3.5 py-2.5 text-xs font-bold flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="py-12 flex items-center justify-center gap-2 text-xs text-slate-500">
          <Loader2 className="w-4 h-4 animate-spin" />
          <span>{isArabic ? 'جارٍ تحميل السلات المتروكة...' : 'Loading abandoned carts...'}</span>
        </div>
      ) : carts.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center space-y-1.5">
          <ShoppingBag className="w-8 h-8 text-slate-300 mx-auto" />
          <p className="text-sm font-bold text-slate-700">
            {isArabic ? 'لا توجد سلات متروكة مسجّلة حاليًا' : 'No abandoned carts recorded yet'}
          </p>
          <p className="text-xs text-slate-500">
            {isArabic
              ? 'تُحفظ السلة تلقائيًا عند إدخال المشتري لرقمه مع الموافقة على التذكير داخل سلة المتجر.'
              : 'Carts appear here when buyers enter their phone and opt into reminders in the cart.'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {carts.map((cart) => (
            <div key={cart.id} className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <strong className="text-sm font-black text-[#081525]">{cart.customer_name}</strong>
                    <span dir="ltr" className="text-xs font-mono text-slate-600">{cart.customer_phone}</span>
                    <span
                      className={`text-[11px] font-extrabold px-2.5 py-0.5 rounded-full ${
                        cart.status === 'recovered'
                          ? 'bg-emerald-100 text-emerald-800'
                          : cart.opted_out
                          ? 'bg-slate-200 text-slate-700'
                          : cart.reminder_eligible
                          ? 'bg-cyan-100 text-[#067A8E]'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {cart.status === 'recovered'
                        ? cart.recovery_source === 'reminder_click'
                          ? isArabic ? 'مستعادة عبر التذكير' : 'Recovered (Reminder)'
                          : isArabic ? 'شراء طبيعي' : 'Recovered (Organic)'
                        : cart.opted_out
                        ? isArabic ? 'سحب الموافقة' : 'Opted out'
                        : cart.reminder_eligible
                        ? isArabic ? 'مؤهلة للتذكير' : 'Eligible'
                        : isArabic ? 'بانتظار المهلة / غير مؤهلة' : 'Not eligible'}
                    </span>
                  </div>

                  <div className="text-xs text-slate-600 flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span>
                      {isArabic ? 'قيمة السلة:' : 'Snapshot total:'}{' '}
                      <strong>{cart.snapshot_total} {currency}</strong>
                    </span>
                    <span>
                      {isArabic ? 'المنتجات:' : 'Items:'} {cart.items.length}
                    </span>
                    <span>
                      {isArabic ? 'التذكيرات:' : 'Reminders:'} {cart.reminder_count} / {cart.max_reminders}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                      <Clock className="w-3 h-3" /> {cart.updated_at}
                    </span>
                  </div>
                </div>

                {cart.reminder_eligible ? (
                  <button
                    type="button"
                    disabled={busyId === cart.id}
                    onClick={() => handleRemind(cart)}
                    className="min-h-[38px] px-3.5 rounded-xl bg-[#25d366] hover:bg-[#1ebe5b] text-white text-xs font-extrabold inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>{isArabic ? 'تذكير واتساب آمن' : 'WhatsApp reminder'}</span>
                  </button>
                ) : (
                  cart.reminder_block_reason && (
                    <span className="text-[11px] font-semibold text-slate-500 max-w-xs">
                      {cart.reminder_block_reason}
                    </span>
                  )
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
