import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  Download,
  Loader2,
  RefreshCw,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { api } from '../services/api';
import type { OrderStatus, StoreSalesReport } from '../types';
import { DAnalyticsView } from './DAnalyticsView';
import { StorePixelsView } from './StorePixelsView';

interface Props {
  storeId: string;
  isArabic: boolean;
  onUpgrade: () => void;
  onToast?: (msg: string) => void;
}

const STATUS_LABELS: Record<OrderStatus, { ar: string; en: string }> = {
  new: { ar: 'جديد', en: 'New' },
  contacted: { ar: 'تم التواصل', en: 'Contacted' },
  preparing: { ar: 'قيد التجهيز', en: 'Preparing' },
  shipped: { ar: 'تم الشحن', en: 'Shipped' },
  delivered: { ar: 'تم التسليم', en: 'Delivered' },
  cancelled: { ar: 'ملغي', en: 'Cancelled' },
};

function defaultDateRange() {
  const now = Date.now();
  const to = new Date(now).toISOString().slice(0, 10);
  const from = new Date(now - 29 * 86400000).toISOString().slice(0, 10);
  return { from, to };
}

export const SalesReportsView: React.FC<Props> = ({ storeId, isArabic: ar, onUpgrade, onToast }) => {
  const text = useCallback((a: string, e: string) => (ar ? a : e), [ar]);
  const initial = defaultDateRange();

  const [workspaceMode, setWorkspaceMode] = useState<'analytics' | 'pixels' | 'sales_reports'>('analytics');
  const [fromDate, setFromDate] = useState(initial.from);
  const [toDate, setToDate] = useState(initial.to);
  const [statusFilter, setStatusFilter] = useState<OrderStatus | ''>('');
  const [report, setReport] = useState<StoreSalesReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [upgradeRequired, setUpgradeRequired] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    setUpgradeRequired(false);
    try {
      const data = await api.getStoreSalesReport(storeId, {
        from: fromDate,
        to: toDate,
        status: statusFilter || undefined,
      });
      setReport(data);
    } catch (e: any) {
      if (e?.code === 'GOLD_PLAN_REQUIRED') {
        setUpgradeRequired(true);
        setReport(null);
      } else {
        setError(e instanceof Error ? e.message : text('تعذر تحميل تقرير المبيعات', 'Could not load sales report'));
      }
    } finally {
      setLoading(false);
    }
  }, [storeId, fromDate, toDate, statusFilter, text]);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleExportCsv() {
    setExporting(true);
    setError('');
    try {
      const { blob, filename } = await api.exportStoreOrdersCsv(storeId, {
        from: fromDate,
        to: toDate,
        status: statusFilter || undefined,
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(url);
      onToast?.(text('تم تحميل ملف تصدير الطلبات CSV بنجاح.', 'Orders CSV exported successfully.'));
    } catch (e) {
      setError(e instanceof Error ? e.message : text('تعذر تصدير الطلبات', 'Could not export orders'));
    } finally {
      setExporting(false);
    }
  }

  return (
    <section className="space-y-5 font-cairo">
      {/* Unified Sub-Navigation: D Analytics (All Plans) + Gold Sales Reports & CSV Export */}
      <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200 dark:border-[#1E3A5F] bg-white dark:bg-[#0D1E33] p-2 shadow-xs w-fit">
        <button
          type="button"
          onClick={() => setWorkspaceMode('analytics')}
          className={`min-h-[40px] rounded-xl px-4 text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
            workspaceMode === 'analytics'
              ? 'bg-[#081525] dark:bg-[#08BCD4] text-white dark:text-[#081525]'
              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-[#132945]'
          }`}
        >
          {text('تحليلات النشاط والمصادر (D Analytics)', 'Business Analytics (D Analytics)')}
        </button>
        <button
          type="button"
          onClick={() => setWorkspaceMode('pixels')}
          className={`min-h-[40px] rounded-xl px-4 text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
            workspaceMode === 'pixels'
              ? 'bg-[#081525] dark:bg-[#08BCD4] text-white dark:text-[#081525]'
              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-[#132945]'
          }`}
        >
          {text('البكسل والتتبع (Pixels & CAPI)', 'Pixels & Tracking (Meta/GA4/TikTok)')}
        </button>
        <button
          type="button"
          onClick={() => setWorkspaceMode('sales_reports')}
          className={`min-h-[40px] rounded-xl px-4 text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
            workspaceMode === 'sales_reports'
              ? 'bg-[#081525] dark:bg-[#08BCD4] text-white dark:text-[#081525]'
              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-[#132945]'
          }`}
        >
          {text('تقارير المبيعات وتصدير CSV (الذهبية)', 'Sales Reports & CSV Export (Gold)')}
        </button>
      </div>

      {workspaceMode === 'analytics' ? (
        <DAnalyticsView storeId={storeId} isArabic={ar} />
      ) : workspaceMode === 'pixels' ? (
        <StorePixelsView storeId={storeId} isArabic={ar} />
      ) : (
      <>
      {/* Header & Filters */}
      <div className="rounded-2xl border border-slate-200 dark:border-[#1E3A5F] bg-white dark:bg-[#0D1E33] p-5 sm:p-6 shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="min-w-0">
            <h2 className="text-xl sm:text-2xl font-bold text-[#081525] dark:text-white">
              {text('تقارير مبيعات المتجر', 'Store Sales Reports')}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
              {text(
                'بحسب توقيت القاهرة · تُستبعد الطلبات الملغاة والاختبارية تلقائيًا من صافي المبيعات.',
                'Calculated in Cairo time · Cancelled and test orders are automatically excluded.'
              )}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void load()}
              disabled={loading}
              className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-[#1E3A5F] bg-slate-50 dark:bg-[#132945] hover:bg-slate-100 dark:hover:bg-[#1A3558] px-3.5 py-2 text-sm font-semibold text-[#081525] dark:text-slate-100 cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              <span>{text('تحديث', 'Refresh')}</span>
            </button>
            {!upgradeRequired && (
              <button
                type="button"
                disabled={exporting || loading}
                onClick={() => void handleExportCsv()}
                className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl bg-[#08BCD4] hover:bg-[#4DD8E8] disabled:opacity-50 px-4 py-2 text-sm font-bold text-[#081525] shadow-xs cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>{exporting ? text('جارٍ التصدير…', 'Exporting…') : text('تصدير الطلبات CSV', 'Export Orders CSV')}</span>
              </button>
            )}
          </div>
        </div>

        {/* Date & Status Filter Bar */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-3 border-t border-slate-100 dark:border-[#1E3A5F]">
          <label className="text-sm font-semibold text-slate-700 dark:text-slate-200 space-y-1.5">
            <span>{text('من تاريخ', 'From date')}</span>
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-[#1E3A5F] bg-[#F5F8FA] dark:bg-[#132945] px-3 text-sm font-semibold text-[#081525] dark:text-white"
            />
          </label>
          <label className="text-sm font-semibold text-slate-700 dark:text-slate-200 space-y-1.5">
            <span>{text('إلى تاريخ', 'To date')}</span>
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-[#1E3A5F] bg-[#F5F8FA] dark:bg-[#132945] px-3 text-sm font-semibold text-[#081525] dark:text-white"
            />
          </label>
          <label className="text-sm font-semibold text-slate-700 dark:text-slate-200 space-y-1.5">
            <span>{text('حالة الطلب', 'Order status')}</span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as OrderStatus | '')}
              className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-[#1E3A5F] bg-[#F5F8FA] dark:bg-[#132945] px-3 text-sm font-semibold text-[#081525] dark:text-white"
            >
              <option value="">{text('كل الحالات', 'All statuses')}</option>
              {(Object.keys(STATUS_LABELS) as OrderStatus[]).map((st) => (
                <option key={st} value={st}>
                  {ar ? STATUS_LABELS[st].ar : STATUS_LABELS[st].en}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      {/* Gold Upgrade Gate */}
      {upgradeRequired && (
        <div className="rounded-3xl border border-amber-200 bg-amber-50/70 p-6 sm:p-8 text-center space-y-3">
          <Sparkles className="w-9 h-9 mx-auto text-amber-600" />
          <h3 className="text-base sm:text-lg font-black text-[#071B33]">
            {text('تقارير المبيعات وتصدير الطلبات CSV متاحة في الباقة الذهبية (Gold)', 'Sales Reports & Order CSV Export require the Gold Plan')}
          </h3>
          <p className="text-xs sm:text-sm text-slate-600 max-w-xl mx-auto leading-relaxed">
            {text(
              'احصل على تحليل يومي لصافي المبيعات والإيرادات المسلمة وأفضل المنتجات مبيعًا، مع تصدير فوري ومصفّى لطلباتك بصيغة CSV متوافقة مع Excel.',
              'Unlock daily revenue analytics, top-selling products, average order value, and filtered UTF-8 CSV exports for Excel.'
            )}
          </p>
          <button
            type="button"
            onClick={onUpgrade}
            className="min-h-[44px] inline-flex items-center gap-2 rounded-2xl bg-[#071B33] hover:bg-slate-800 px-5 py-2.5 text-xs sm:text-sm font-black text-white cursor-pointer"
          >
            <Sparkles className="w-4 h-4 text-[#38D5FF]" />
            <span>{text('الترقية إلى الباقة الذهبية', 'Upgrade to Gold Plan')}</span>
          </button>
        </div>
      )}

      {error && (
        <div role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs sm:text-sm font-bold text-rose-800 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading && (
        <div className="rounded-3xl border border-slate-200 bg-white p-10 text-center text-slate-500 flex flex-col items-center justify-center gap-2">
          <Loader2 className="w-6 h-6 animate-spin text-[#0084d6]" />
          <span className="text-xs font-bold">{text('جارٍ احتساب تقرير المبيعات…', 'Calculating sales report…')}</span>
        </div>
      )}

      {!loading && !upgradeRequired && report && (
        <>
          {/* KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div className="rounded-2xl border border-sky-200 bg-white p-4 shadow-xs">
              <span className="text-[11px] font-bold text-slate-500">
                {text('إجمالي المبيعات (بدون الملغي)', 'Gross Sales (excl. cancelled)')}
              </span>
              <p className="mt-1 text-2xl font-black text-[#0084d6]">
                {report.metrics.gross_sales.toLocaleString()} <span className="text-xs font-bold">{report.currency}</span>
              </p>
              <span className="text-[11px] text-slate-500">
                {text(`${report.metrics.non_cancelled_orders} طلب فعّال`, `${report.metrics.non_cancelled_orders} active orders`)}
              </span>
            </div>

            <div className="rounded-2xl border border-emerald-200 bg-white p-4 shadow-xs">
              <span className="text-[11px] font-bold text-slate-500">
                {text('إيراد الطلبات المسلّمة', 'Delivered Revenue')}
              </span>
              <p className="mt-1 text-2xl font-black text-emerald-700">
                {report.metrics.delivered_revenue.toLocaleString()} <span className="text-xs font-bold">{report.currency}</span>
              </p>
              <span className="text-[11px] text-slate-500">
                {text(`${report.metrics.delivered_orders} طلب مُسلّم`, `${report.metrics.delivered_orders} delivered`)}
              </span>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
              <span className="text-[11px] font-bold text-slate-500">
                {text('متوسط قيمة الطلب (AOV)', 'Average Order Value')}
              </span>
              <p className="mt-1 text-2xl font-black text-[#071B33]">
                {report.metrics.average_order_value.toLocaleString()} <span className="text-xs font-bold">{report.currency}</span>
              </p>
              <span className="text-[11px] text-slate-500">
                {text(`${report.metrics.total_items_sold} قطعة مباعة`, `${report.metrics.total_items_sold} units sold`)}
              </span>
            </div>

            <div className="rounded-2xl border border-rose-200 bg-white p-4 shadow-xs">
              <span className="text-[11px] font-bold text-slate-500">
                {text('الطلبات الملغاة (مستبعدة)', 'Cancelled Orders (excluded)')}
              </span>
              <p className="mt-1 text-2xl font-black text-rose-700">
                {report.metrics.cancelled_orders}
              </p>
              <span className="text-[11px] text-rose-700/80">
                {report.metrics.cancelled_value.toLocaleString()} {report.currency}
              </span>
            </div>
          </div>

          {report.metrics.total_orders === 0 ? (
            <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center space-y-2">
              <TrendingUp className="w-8 h-8 mx-auto text-slate-300" />
              <p className="text-sm font-black text-slate-700">
                {text('لا توجد طلبات في النطاق الزمني المحدد', 'No orders in the selected date range')}
              </p>
              <p className="text-xs text-slate-500">
                {text('جرّب توسيع نطاق التواريخ أو تغيير فلتر الحالة.', 'Try expanding the date range or clearing the status filter.')}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Top Products */}
              <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
                <h3 className="text-sm font-black text-[#071B33]">
                  {text('أفضل المنتجات مبيعًا في الفترة', 'Top Products in Period')}
                </h3>
                {report.top_products.length === 0 ? (
                  <p className="text-xs text-slate-500">{text('لا توجد مبيعات منتجات مؤكدة في هذه الفترة.', 'No product sales in this period.')}</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs text-start">
                      <thead className="bg-slate-50 text-slate-600 font-black">
                        <tr>
                          <th className="p-2.5">{text('المنتج', 'Product')}</th>
                          <th className="p-2.5">{text('القطع', 'Units')}</th>
                          <th className="p-2.5">{text('الإيراد', 'Revenue')}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {report.top_products.map((p) => (
                          <tr key={p.product_id || p.name}>
                            <td className="p-2.5 font-bold text-slate-900">{p.name}</td>
                            <td className="p-2.5 font-mono font-bold">{p.units_sold}</td>
                            <td className="p-2.5 font-mono font-black text-[#0084d6]">
                              {p.revenue.toLocaleString()} {report.currency}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Daily Breakdown */}
              <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
                <h3 className="text-sm font-black text-[#071B33]">
                  {text('التفصيل اليومي (توقيت القاهرة)', 'Daily Breakdown (Cairo Time)')}
                </h3>
                <div className="overflow-x-auto max-h-72">
                  <table className="w-full text-xs text-start">
                    <thead className="bg-slate-50 text-slate-600 font-black">
                      <tr>
                        <th className="p-2.5">{text('التاريخ', 'Date')}</th>
                        <th className="p-2.5">{text('الطلبات', 'Orders')}</th>
                        <th className="p-2.5">{text('المبيعات', 'Sales')}</th>
                        <th className="p-2.5">{text('المسلّم', 'Delivered')}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {report.daily_series.map((d) => (
                        <tr key={d.date}>
                          <td dir="ltr" className="p-2.5 font-mono font-bold text-slate-700">{d.date}</td>
                          <td className="p-2.5 font-mono font-bold">{d.orders_count}</td>
                          <td className="p-2.5 font-mono font-black text-[#0084d6]">{d.gross_sales.toLocaleString()}</td>
                          <td className="p-2.5 font-mono font-black text-emerald-700">{d.delivered_revenue.toLocaleString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </>
      )}
      </>
      )}
    </section>
  );
};
