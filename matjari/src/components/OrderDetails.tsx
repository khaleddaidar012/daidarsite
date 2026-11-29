import type { StoreOrder } from '../types';
import { MapPin, FileText, Package, Clock } from 'lucide-react';

export function OrderDetails({
  order,
  currency,
  arabic,
}: {
  order: StoreOrder;
  currency: string;
  arabic: boolean;
}) {
  let items: { product?: { name?: string; price?: number; image_data?: string }; quantity?: number }[] = [];
  try {
    const parsed = JSON.parse(order.items_json);
    if (Array.isArray(parsed)) items = parsed.filter((item) => item && typeof item === 'object');
  } catch {
    items = [];
  }

  const text = (ar: string, en: string) => (arabic ? ar : en);
  const money = (value: number) => `${value.toLocaleString(arabic ? 'ar-EG' : 'en-US')} ${currency}`;
  const formattedDate = (() => {
    try {
      return new Date(order.created_at.replace(' ', 'T') + 'Z').toLocaleString(arabic ? 'ar-EG' : 'en-US', {
        dateStyle: 'medium',
        timeStyle: 'short',
      });
    } catch {
      return order.created_at;
    }
  })();

  return (
    <div className="w-full min-w-0 space-y-4">
      {/* Meta Row */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200/70 dark:border-slate-700 px-3.5 py-2.5 text-xs text-slate-600 dark:text-slate-300">
        <span dir="ltr" className="font-mono font-bold text-slate-800 dark:text-slate-100 break-all">
          #{order.id}
        </span>
        <span className="inline-flex items-center gap-1.5 font-medium">
          <Clock className="w-3.5 h-3.5 text-sky-600 shrink-0" />
          <time>{formattedDate}</time>
        </span>
      </div>

      {/* Mobile Stacked Product Cards (< sm) */}
      <div className="sm:hidden space-y-2.5">
        <div className="text-xs font-extrabold text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
          <Package className="w-3.5 h-3.5 text-sky-600" />
          <span>{text('المنتجات المطلوبة', 'Ordered items')}</span>
        </div>
        {items.length ? (
          items.map((item, index) => {
            const price = Number(item.product?.price) || 0;
            const quantity = Number(item.quantity) || 0;
            const lineTotal = Math.round(price * quantity * 100) / 100;
            return (
              <div
                key={index}
                className="rounded-2xl border border-slate-200/80 dark:border-slate-700 bg-white dark:bg-slate-800/70 p-3 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="font-extrabold text-sm text-slate-900 dark:text-white leading-snug break-words">
                    {item.product?.name || text('منتج غير محدد', 'Unknown product')}
                  </p>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    {text('الكمية:', 'Qty:')} <strong className="text-slate-800 dark:text-slate-200">{quantity}</strong> ·{' '}
                    {money(price)}
                  </p>
                </div>
                <strong className="shrink-0 text-sm font-black text-sky-700 dark:text-sky-400 whitespace-nowrap">
                  {money(lineTotal)}
                </strong>
              </div>
            );
          })
        ) : (
          <p className="rounded-xl bg-slate-50 dark:bg-slate-800 p-3.5 text-xs text-slate-500">
            {text('تفاصيل المنتجات غير متاحة لهذا الطلب.', 'Item details are unavailable for this order.')}
          </p>
        )}
      </div>

      {/* Desktop Table (sm+) */}
      <div className="hidden sm:block overflow-x-auto rounded-2xl border border-slate-200/80 dark:border-slate-700">
        <table className="w-full text-start text-sm">
          <thead className="bg-slate-50 dark:bg-slate-800 text-xs text-slate-500 dark:text-slate-400">
            <tr>
              <th className="p-3 text-start">{text('المنتج', 'Product')}</th>
              <th className="p-3 text-center">{text('الكمية', 'Quantity')}</th>
              <th className="p-3 text-center">{text('سعر الوحدة', 'Unit price')}</th>
              <th className="p-3 text-center">{text('الإجمالي', 'Total')}</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item, index) => {
              const price = Number(item.product?.price) || 0;
              const quantity = Number(item.quantity) || 0;
              return (
                <tr key={index} className="border-t border-slate-100 dark:border-slate-800">
                  <td className="p-3 font-bold text-slate-900 dark:text-white">
                    {item.product?.name || text('منتج غير محدد', 'Unknown product')}
                  </td>
                  <td className="p-3 text-center">{quantity}</td>
                  <td className="p-3 text-center whitespace-nowrap">{money(price)}</td>
                  <td className="p-3 text-center font-black text-sky-700 dark:text-sky-400 whitespace-nowrap">
                    {money(Math.round(price * quantity * 100) / 100)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {!items.length && (
          <p className="p-3.5 text-sm text-slate-500">
            {text('تفاصيل المنتجات غير متاحة لهذا الطلب.', 'Item details are unavailable for this order.')}
          </p>
        )}
      </div>

      {/* Address & Notes */}
      <dl className="grid gap-3 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700 p-4 text-sm sm:grid-cols-2">
        <div>
          <dt className="mb-1 flex items-center gap-1.5 text-xs font-bold text-slate-500 dark:text-slate-400">
            <MapPin className="w-3.5 h-3.5 text-sky-600 shrink-0" />
            <span>{text('عنوان التوصيل', 'Delivery address')}</span>
          </dt>
          <dd className="whitespace-pre-wrap break-words font-medium text-slate-800 dark:text-slate-100">
            {order.customer_address || text('لم يحدده العميل', 'Not provided')}
          </dd>
        </div>
        <div>
          <dt className="mb-1 flex items-center gap-1.5 text-xs font-bold text-slate-500 dark:text-slate-400">
            <FileText className="w-3.5 h-3.5 text-sky-600 shrink-0" />
            <span>{text('ملاحظات العميل', 'Customer notes')}</span>
          </dt>
          <dd className="whitespace-pre-wrap break-words font-medium text-slate-800 dark:text-slate-100">
            {order.notes || text('لا توجد ملاحظات', 'No notes')}
          </dd>
        </div>
      </dl>
    </div>
  );
}
