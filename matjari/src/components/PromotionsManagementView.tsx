import React, { useCallback, useEffect, useState } from 'react';
import { Plus, Copy, Check, Trash2, Loader2, RefreshCw, Sparkles, CheckCircle2 } from 'lucide-react';
import { api } from '../services/api';
import type { StoreCoupon } from '../types';

interface Props {
  storeId: string;
  currency: string;
  isArabic: boolean;
}

export const PromotionsManagementView: React.FC<Props> = ({ storeId, currency, isArabic }) => {
  const [coupons, setCoupons] = useState<StoreCoupon[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  // Create form
  const [code, setCode] = useState('');
  const [discountType, setDiscountType] = useState<'percent' | 'fixed'>('percent');
  const [discountValue, setDiscountValue] = useState('15');
  const [minOrder, setMinOrder] = useState('');
  const [maxCap, setMaxCap] = useState('');
  const [maxUses, setMaxUses] = useState('');
  const [startsAt, setStartsAt] = useState('');
  const [endsAt, setEndsAt] = useState('');

  const loadCoupons = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const rows = await api.getStoreCoupons(storeId);
      setCoupons(rows);
    } catch (err) {
      setError(err instanceof Error ? err.message : isArabic ? 'تعذر تحميل الكوبونات' : 'Failed to load coupons');
    } finally {
      setLoading(false);
    }
  }, [storeId, isArabic]);

  useEffect(() => {
    loadCoupons();
  }, [loadCoupons]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      await api.createStoreCoupon(storeId, {
        code: code.trim().toUpperCase(),
        discount_type: discountType,
        discount_value: Number(discountValue),
        min_order_amount: minOrder ? Number(minOrder) : 0,
        max_discount_amount: discountType === 'percent' && maxCap ? Number(maxCap) : null,
        max_uses: maxUses ? Number(maxUses) : null,
        starts_at: startsAt || null,
        ends_at: endsAt || null,
      });
      setCode('');
      setMinOrder('');
      setMaxCap('');
      setMaxUses('');
      setStartsAt('');
      setEndsAt('');
      setNotice(isArabic ? 'تم إنشاء كوبون الخصم بنجاح.' : 'Coupon created successfully.');
      await loadCoupons();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error');
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (coupon: StoreCoupon) => {
    setError(null);
    try {
      await api.toggleStoreCoupon(storeId, coupon.id, coupon.is_active !== 1);
      await loadCoupons();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error');
    }
  };

  const handleDelete = async (coupon: StoreCoupon) => {
    setError(null);
    try {
      await api.deleteStoreCoupon(storeId, coupon.id);
      await loadCoupons();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error');
    }
  };

  const copyCode = (c: string) => {
    navigator.clipboard?.writeText(c).catch(() => {});
    setCopiedCode(c);
    setTimeout(() => setCopiedCode(null), 1500);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-black text-[#081525]">
            {isArabic ? 'العروض وكوبونات الخصم' : 'Promotions & Discount Coupons'}
          </h2>
          <p className="text-xs text-slate-600 mt-0.5">
            {isArabic
              ? 'أنشئ كوبونات خصم حقيقية بنسبة مئوية أو مبلغ ثابت مع حد أدنى وسقف وعدد استخدامات مضبوط على الخادم.'
              : 'Create server-validated fixed or percentage coupons with minimum order, caps, expiry, and atomic usage limits.'}
          </p>
        </div>

        <button
          type="button"
          onClick={loadCoupons}
          className="min-h-[40px] px-3.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>{isArabic ? 'تحديث' : 'Refresh'}</span>
        </button>
      </div>

      {/* Create Coupon Card */}
      <form onSubmit={handleCreate} className="rounded-3xl border border-slate-200 bg-white p-5 space-y-4 shadow-sm">
        <div className="flex items-center gap-2 text-sm font-black text-[#081525]">
          <Sparkles className="w-4 h-4 text-[#067A8E]" />
          <span>{isArabic ? 'إنشاء كوبون خصم جديد' : 'Create a new coupon'}</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="block text-xs font-bold text-slate-800 mb-1">
              {isArabic ? 'كود الكوبون' : 'Coupon code'}
            </label>
            <input
              type="text"
              required
              dir="ltr"
              maxLength={32}
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="WELCOME15"
              className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 text-xs font-mono font-bold uppercase"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-800 mb-1">
              {isArabic ? 'نوع الخصم' : 'Discount type'}
            </label>
            <select
              value={discountType}
              onChange={(e) => setDiscountType(e.target.value as 'percent' | 'fixed')}
              className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 text-xs font-semibold"
            >
              <option value="percent">{isArabic ? 'نسبة مئوية (%)' : 'Percentage (%)'}</option>
              <option value="fixed">{isArabic ? `مبلغ ثابت (${currency})` : `Fixed amount (${currency})`}</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-800 mb-1">
              {discountType === 'percent'
                ? isArabic ? 'نسبة الخصم (%)' : 'Discount (%)'
                : isArabic ? `قيمة الخصم (${currency})` : `Amount (${currency})`}
            </label>
            <input
              type="number"
              required
              min="1"
              max={discountType === 'percent' ? '100' : undefined}
              step="any"
              dir="ltr"
              value={discountValue}
              onChange={(e) => setDiscountValue(e.target.value)}
              className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 text-xs font-mono"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-800 mb-1">
              {isArabic ? `الحد الأدنى للطلب (${currency})` : `Min order (${currency})`}
            </label>
            <input
              type="number"
              min="0"
              step="any"
              dir="ltr"
              value={minOrder}
              onChange={(e) => setMinOrder(e.target.value)}
              placeholder="0"
              className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 text-xs font-mono"
            />
          </div>

          {discountType === 'percent' && (
            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1">
                {isArabic ? `سقف الخصم (${currency} اختياري)` : `Max discount cap (${currency})`}
              </label>
              <input
                type="number"
                min="1"
                step="any"
                dir="ltr"
                value={maxCap}
                onChange={(e) => setMaxCap(e.target.value)}
                placeholder={isArabic ? 'بدون سقف' : 'No cap'}
                className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 text-xs font-mono"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-800 mb-1">
              {isArabic ? 'الحد الأقصى للاستخدام' : 'Max total uses'}
            </label>
            <input
              type="number"
              min="1"
              dir="ltr"
              value={maxUses}
              onChange={(e) => setMaxUses(e.target.value)}
              placeholder={isArabic ? 'غير محدود' : 'Unlimited'}
              className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 text-xs font-mono"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-800 mb-1">
              {isArabic ? 'تاريخ البداية (اختياري)' : 'Start date (optional)'}
            </label>
            <input
              type="date"
              dir="ltr"
              value={startsAt}
              onChange={(e) => setStartsAt(e.target.value)}
              className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 text-xs"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-800 mb-1">
              {isArabic ? 'تاريخ الانتهاء (اختياري)' : 'End date (optional)'}
            </label>
            <input
              type="date"
              dir="ltr"
              value={endsAt}
              onChange={(e) => setEndsAt(e.target.value)}
              className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 text-xs"
            />
          </div>
        </div>

        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 text-rose-700 px-3 py-2 text-xs font-bold">
            {error}
          </div>
        )}

        {notice && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-800 px-3 py-2 text-xs font-bold flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{notice}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={saving}
          className="min-h-[44px] px-5 rounded-xl bg-[#08BCD4] hover:bg-[#4DD8E8] text-[#081525] font-extrabold text-xs inline-flex items-center gap-2 disabled:opacity-60 cursor-pointer"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
          <span>{isArabic ? 'حفظ وتفعيل الكوبون' : 'Create & activate coupon'}</span>
        </button>
      </form>

      {/* Coupons List */}
      {loading ? (
        <div className="py-10 flex items-center justify-center gap-2 text-xs text-slate-500">
          <Loader2 className="w-4 h-4 animate-spin" />
          <span>{isArabic ? 'جارٍ تحميل الكوبونات...' : 'Loading coupons...'}</span>
        </div>
      ) : coupons.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-xs text-slate-500">
          {isArabic ? 'لم تُنشئ أي كوبونات خصم بعد.' : 'No discount coupons created yet.'}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {coupons.map((cpn) => (
            <div key={cpn.id} className="rounded-2xl border border-slate-200 bg-white p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span dir="ltr" className="font-mono text-sm font-black text-[#081525] bg-slate-100 px-2.5 py-1 rounded-lg">
                    {cpn.code}
                  </span>
                  <button
                    type="button"
                    onClick={() => copyCode(cpn.code)}
                    className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600 cursor-pointer"
                    title={isArabic ? 'نسخ الكود' : 'Copy code'}
                  >
                    {copiedCode === cpn.code ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>

                <span
                  className={`text-[11px] font-extrabold px-2.5 py-0.5 rounded-full ${
                    cpn.is_active === 1 ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-700'
                  }`}
                >
                  {cpn.is_active === 1 ? (isArabic ? 'فعّال' : 'Active') : (isArabic ? 'متوقف' : 'Paused')}
                </span>
              </div>

              <div className="text-xs text-slate-700 font-semibold flex flex-wrap items-center gap-x-3 gap-y-1">
                <span>
                  {cpn.discount_type === 'percent'
                    ? `${cpn.discount_value}%`
                    : `${cpn.discount_value} ${currency}`}
                  {cpn.max_discount_amount ? ` (${isArabic ? 'سقف' : 'cap'} ${cpn.max_discount_amount})` : ''}
                </span>
                {cpn.min_order_amount > 0 && (
                  <span>
                    {isArabic ? `حد أدنى ${cpn.min_order_amount} ${currency}` : `Min ${cpn.min_order_amount} ${currency}`}
                  </span>
                )}
                <span>
                  {isArabic ? 'الاستخدام:' : 'Uses:'} {cpn.uses_count}
                  {cpn.max_uses ? ` / ${cpn.max_uses}` : ''}
                </span>
              </div>

              {(cpn.starts_at || cpn.ends_at) && (
                <div className="text-[11px] text-slate-500">
                  {cpn.starts_at ? `${isArabic ? 'من' : 'From'} ${cpn.starts_at} ` : ''}
                  {cpn.ends_at ? `${isArabic ? 'حتى' : 'Until'} ${cpn.ends_at}` : ''}
                </div>
              )}

              <div className="pt-1 flex items-center justify-between gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => handleToggle(cpn)}
                  className="min-h-[34px] px-3 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  {cpn.is_active === 1
                    ? isArabic ? 'إيقاف مؤقت' : 'Pause'
                    : isArabic ? 'إعادة التفعيل' : 'Activate'}
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(cpn)}
                  className="min-h-[34px] px-2.5 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{isArabic ? 'حذف' : 'Delete'}</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
