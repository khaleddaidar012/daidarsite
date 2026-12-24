import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  BarChart3,
  Info,
  Loader2,
  RefreshCw,
  TrendingUp,
} from 'lucide-react';
import { api } from '../services/api';
import { ANALYTICS_TRAFFIC_SOURCES } from '../../../shared/analytics-dictionary';

interface StoreAnalyticsResponse {
  store_id: string;
  store_name: string;
  currency: string;
  timezone: string;
  period: {
    from: string;
    to: string;
    previous_from: string;
    previous_to: string;
    span_days: number;
    source_filter: string;
  };
  accounting_disclaimer: {
    is_net_profit: boolean;
    ar: string;
    en: string;
  };
  metrics: {
    gross_orders_amount: number;
    cancelled_or_returned_amount: number;
    net_collected_revenue: number;
    orders_count: number;
    delivered_count: number;
    cancelled_count: number;
    average_order_value: number;
    visits: number;
    conversion_rate: number | null;
    ad_spend_amount: number | null;
  };
  comparison: {
    gross_orders_delta_pct: number | null;
    collected_revenue_delta_pct: number | null;
    orders_delta_pct: number | null;
    visits_delta_pct: number | null;
  };
  funnel: Array<{
    stage: string;
    label_ar: string;
    label_en: string;
    count: number;
  }>;
  sources: Array<{
    source: string;
    visits: number;
    orders: number;
    delivered_orders: number;
    collected_revenue: number;
    conversion_rate: number | null;
  }>;
  top_products: Array<{
    id: string;
    name: string;
    views: number;
    units_sold: number;
    collected_revenue: number;
  }>;
}

const SOURCE_LABELS: Record<string, { ar: string; en: string }> = {
  all: { ar: 'كل المصادر', en: 'All Sources' },
  direct: { ar: 'مباشر', en: 'Direct' },
  facebook: { ar: 'فيسبوك', en: 'Facebook' },
  instagram: { ar: 'إنستجرام', en: 'Instagram' },
  tiktok: { ar: 'تيك توك', en: 'TikTok' },
  google: { ar: 'جوجل', en: 'Google' },
  whatsapp: { ar: 'واتساب', en: 'WhatsApp' },
  referral: { ar: 'إحالة', en: 'Referral' },
  other: { ar: 'مصدر آخر', en: 'Other' },
};

function DeltaBadge({ value, ar }: { value: number | null; ar: boolean }) {
  if (value === null) {
    return (
      <span className="text-[11px] font-semibold text-slate-400">
        {ar ? 'لا توجد فترة مقارنة سابقة' : 'No prior baseline'}
      </span>
    );
  }
  const positive = value >= 0;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold ${
        positive
          ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
          : 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
      }`}
    >
      {positive ? <TrendingUp className="w-3 h-3" /> : <TrendingUp className="w-3 h-3 -scale-y-100" />}
      <span dir="ltr">{positive ? `+${value}%` : `${value}%`}</span>
    </span>
  );
}

export const DAnalyticsView: React.FC<{ storeId: string; isArabic: boolean }> = ({
  storeId,
  isArabic: ar,
}) => {
  const text = useCallback((a: string, e: string) => (ar ? a : e), [ar]);
  const [range, setRange] = useState<'7d' | '30d' | '90d'>('30d');
  const [source, setSource] = useState<string>('all');
  const [data, setData] = useState<StoreAnalyticsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.getStoreAnalytics(storeId, { range, source });
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : text('تعذر تحميل التحليلات.', 'Failed to load analytics.'));
    } finally {
      setLoading(false);
    }
  }, [storeId, range, source, text]);

  useEffect(() => {
    void load();
  }, [load]);

  const fmtMoney = (n: number, currency: string) =>
    `${Number(n || 0).toLocaleString(ar ? 'ar-EG' : 'en-US')} ${currency}`;

  const maxFunnel = Math.max(1, ...(data?.funnel || []).map((f) => f.count));

  return (
    <div className="space-y-5">
      {/* Header & Filters */}
      <div className="rounded-2xl border border-slate-200 dark:border-[#1E3A5F] bg-white dark:bg-[#0D1E33] p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-[#081525] dark:text-white flex items-center gap-2">
              <BarChart3 className="w-6 h-6 text-[#08BCD4]" />
              <span>{text('تحليلات النشاط والمصادر (D Analytics)', 'Business & Traffic Analytics (D Analytics)')}</span>
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
              {text(
                'أرقام متجرك الحقيقية مع فصل واضح بين الطلبات والملغي وصافي التحصيل الفعلي ومقارنة الفترة السابقة.',
                'First-party store performance separating gross orders, cancellations, and net collected revenue with period comparison.'
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={() => void load()}
            disabled={loading}
            className="min-h-[42px] inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-[#1E3A5F] bg-slate-50 dark:bg-[#132945] hover:border-[#08BCD4] px-4 text-sm font-semibold text-[#081525] dark:text-slate-100 cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            <span>{text('تحديث', 'Refresh')}</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100 dark:border-[#1E3A5F]">
          {/* Period Pills */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
              {text('الفترة:', 'Period:')}
            </span>
            {(['7d', '30d', '90d'] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRange(r)}
                className={`min-h-[36px] rounded-full px-3.5 text-xs font-bold border transition-colors cursor-pointer ${
                  range === r
                    ? 'bg-[#081525] dark:bg-[#08BCD4] text-white dark:text-[#081525] border-[#081525] dark:border-[#08BCD4]'
                    : 'bg-white dark:bg-[#081525] text-slate-700 dark:text-slate-200 border-slate-200 dark:border-[#1E3A5F]'
                }`}
              >
                {r === '7d' ? text('آخر 7 أيام', 'Last 7 days') : r === '30d' ? text('آخر 30 يومًا', 'Last 30 days') : text('آخر 90 يومًا', 'Last 90 days')}
              </button>
            ))}
          </div>

          {/* Traffic Source Filter */}
          <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-600 dark:text-slate-300">
            <span>{text('مصدر الزيارة:', 'Source:')}</span>
            <select
              value={source}
              onChange={(e) => setSource(e.target.value)}
              className="h-9 rounded-xl border border-slate-200 dark:border-[#1E3A5F] bg-[#F5F8FA] dark:bg-[#081525] px-3 text-xs font-semibold text-[#081525] dark:text-white"
            >
              <option value="all">{text('كل المصادر', 'All Sources')}</option>
              {ANALYTICS_TRAFFIC_SOURCES.map((src) => (
                <option key={src} value={src}>
                  {ar ? SOURCE_LABELS[src]?.ar || src : SOURCE_LABELS[src]?.en || src}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      {error && (
        <div role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 dark:bg-rose-950/30 p-4 flex items-center gap-2.5 text-sm font-semibold text-rose-800 dark:text-rose-200">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading && !data ? (
        <div className="flex items-center justify-center py-12 text-slate-500">
          <Loader2 className="w-6 h-6 animate-spin" />
        </div>
      ) : data ? (
        <>
          {/* Accounting Disclaimer (Task 297: Never call revenue "profit"!) */}
          <div className="rounded-xl border border-cyan-200/80 dark:border-[#08BCD4]/30 bg-cyan-50/60 dark:bg-[#08BCD4]/10 px-4 py-2.5 flex items-start gap-2 text-xs text-[#066C7F] dark:text-[#4DD8E8]">
            <Info className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{ar ? data.accounting_disclaimer.ar : data.accounting_disclaimer.en}</span>
          </div>

          {/* 4 Primary KPI Cards (Orders vs Collected Revenue vs Cancelled vs Conversion) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <article className="rounded-2xl border border-emerald-200 dark:border-emerald-800/70 bg-white dark:bg-[#0D1E33] p-5 space-y-2 shadow-xs">
              <p className="text-xs font-bold text-slate-500 dark:text-slate-400">
                {text('صافي التحصيل الفعلي (بعد المرتجع)', 'Net Collected Revenue')}
              </p>
              <p className="text-2xl font-extrabold text-emerald-700 dark:text-emerald-400">
                {fmtMoney(data.metrics.net_collected_revenue, data.currency)}
              </p>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-slate-500">
                  {data.metrics.delivered_count} {text('طلب مسلّم', 'delivered')}
                </span>
                <DeltaBadge value={data.comparison.collected_revenue_delta_pct} ar={ar} />
              </div>
            </article>

            <article className="rounded-2xl border border-slate-200 dark:border-[#1E3A5F] bg-white dark:bg-[#0D1E33] p-5 space-y-2 shadow-xs">
              <p className="text-xs font-bold text-slate-500 dark:text-slate-400">
                {text('إجمالي قيمة الطلبات', 'Gross Orders Value')}
              </p>
              <p className="text-2xl font-extrabold text-[#081525] dark:text-white">
                {fmtMoney(data.metrics.gross_orders_amount, data.currency)}
              </p>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-slate-500">
                  {data.metrics.orders_count} {text('طلب نشط', 'orders')}
                </span>
                <DeltaBadge value={data.comparison.gross_orders_delta_pct} ar={ar} />
              </div>
            </article>

            <article className="rounded-2xl border border-rose-200/80 dark:border-rose-800/60 bg-white dark:bg-[#0D1E33] p-5 space-y-2 shadow-xs">
              <p className="text-xs font-bold text-slate-500 dark:text-slate-400">
                {text('الطلبات الملغاة والمرتجعة', 'Cancelled / Returned')}
              </p>
              <p className="text-2xl font-extrabold text-rose-600 dark:text-rose-400">
                {fmtMoney(data.metrics.cancelled_or_returned_amount, data.currency)}
              </p>
              <span className="block text-xs text-slate-500">
                {data.metrics.cancelled_count} {text('طلب ملغي/مرتجع', 'cancelled')}
              </span>
            </article>

            <article className="rounded-2xl border border-slate-200 dark:border-[#1E3A5F] bg-white dark:bg-[#0D1E33] p-5 space-y-2 shadow-xs">
              <p className="text-xs font-bold text-slate-500 dark:text-slate-400">
                {text('الزيارات ومعدل التحويل', 'Visits & Conversion Rate')}
              </p>
              <p className="text-2xl font-extrabold text-[#081525] dark:text-white">
                {data.metrics.conversion_rate !== null ? `${data.metrics.conversion_rate}%` : '—'}
              </p>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-slate-500">
                  {data.metrics.visits} {text('زيارة', 'visits')}
                </span>
                <DeltaBadge value={data.comparison.visits_delta_pct} ar={ar} />
              </div>
            </article>
          </div>

          {/* Funnel & Sources Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Conversion Funnel */}
            <section className="rounded-2xl border border-slate-200 dark:border-[#1E3A5F] bg-white dark:bg-[#0D1E33] p-5 space-y-4 shadow-xs">
              <h3 className="text-base font-bold text-[#081525] dark:text-white">
                {text('مسار تحويل الزوار إلى طلبات', 'Storefront Conversion Funnel')}
              </h3>
              <div className="space-y-3">
                {data.funnel.map((step) => {
                  const pct = Math.min(100, Math.round((step.count / maxFunnel) * 100));
                  return (
                    <div key={step.stage} className="space-y-1">
                      <div className="flex items-center justify-between text-xs font-semibold">
                        <span className="text-slate-700 dark:text-slate-200">
                          {ar ? step.label_ar : step.label_en}
                        </span>
                        <span className="font-bold text-[#081525] dark:text-white">{step.count}</span>
                      </div>
                      <div className="h-2.5 w-full rounded-full bg-slate-100 dark:bg-[#081525] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#08BCD4] transition-all duration-300"
                          style={{ width: `${step.count > 0 ? Math.max(4, pct) : 0}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Traffic Sources Table */}
            <section className="rounded-2xl border border-slate-200 dark:border-[#1E3A5F] bg-white dark:bg-[#0D1E33] p-5 space-y-4 shadow-xs">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-base font-bold text-[#081525] dark:text-white">
                  {text('الأداء حسب مصدر الزيارة', 'Performance by Traffic Source')}
                </h3>
                <span className="text-xs text-slate-500">
                  {data.period.from} → {data.period.to}
                </span>
              </div>

              {data.sources.length === 0 ? (
                <p className="text-sm text-slate-500 dark:text-slate-400 py-6 text-center">
                  {text('لا توجد بيانات مصادر مسجّلة خلال هذه الفترة بعد.', 'No traffic source records in this period yet.')}
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs sm:text-sm">
                    <thead>
                      <tr className="border-b border-slate-100 dark:border-[#1E3A5F] text-slate-500 dark:text-slate-400 text-start">
                        <th className="py-2 text-start font-semibold">{text('المصدر', 'Source')}</th>
                        <th className="py-2 text-start font-semibold">{text('الزيارات', 'Visits')}</th>
                        <th className="py-2 text-start font-semibold">{text('الطلبات', 'Orders')}</th>
                        <th className="py-2 text-start font-semibold">{text('التحصيل', 'Collected')}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-[#1E3A5F]">
                      {data.sources.map((row) => (
                        <tr key={row.source}>
                          <td className="py-2.5 font-bold text-[#081525] dark:text-white">
                            {ar ? SOURCE_LABELS[row.source]?.ar || row.source : SOURCE_LABELS[row.source]?.en || row.source}
                          </td>
                          <td className="py-2.5 text-slate-600 dark:text-slate-300">{row.visits}</td>
                          <td className="py-2.5 text-slate-600 dark:text-slate-300">{row.orders}</td>
                          <td className="py-2.5 font-bold text-emerald-700 dark:text-emerald-400">
                            {fmtMoney(row.collected_revenue, data.currency)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </div>
        </>
      ) : null}
    </div>
  );
};
