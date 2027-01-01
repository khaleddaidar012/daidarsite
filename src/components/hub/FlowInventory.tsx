import { useState, useEffect } from 'react'
import { Warehouse, ChevronDown, AlertTriangle } from 'lucide-react'

export type InventoryItem = {
  price: number
  profit: number | null
  pricingId: string | null
  isDefault: number
  stockValue: number
  variant: string
  name: string
  label: string
  barcode: string
  warehouse: string
  warehouseId?: string
  unit: string
  revision: number
  step: number
  available: number
  onHand: number
  reserved: number
  threshold: number
}
export type Adjustment = {
  name: string
  label: string
  created_at: string
  before_milli: number
  after_milli: number
  reason: string
}
const field =
  'block mt-1 w-full min-w-0 rounded-xl border border-slate-300 bg-transparent px-3 py-2.5 dark:border-slate-600'
const status = (i: InventoryItem) =>
  i.available <= 0 ? 'out' : i.available <= i.threshold ? 'low' : 'ok'
export function Inventory({
  version,
  items,
  history,
  t,
  save,
  busy,
  error,
  notice,
  warehouse,
  move,
}: {
  move?: (item: InventoryItem) => void
  version: number
  items: InventoryItem[]
  history: Adjustment[]
  t: (a: string, b: string) => string
  save: (b: Record<string, unknown>) => Promise<void>
  busy: boolean
  error: string
  notice: string
  warehouse: string
}) {
  const [filter, select] = useState('all'),
    [query, search] = useState(''),
    [limit, more] = useState(30)
  useEffect(() => {
    pick(undefined)
    review(false)
  }, [version])
  const [selected, pick] = useState<InventoryItem>()
  const [amount, setAmount] = useState(''),
    [threshold, setThreshold] = useState('')
  const [salePrice, setSalePrice] = useState('')
  const [target, setTarget] = useState('')
  const price = Math.round(Number(salePrice) * 100)
  const profit = target === '' ? null : Math.round(Number(target) * 100)
  const money = (value: number) => (value / 100).toFixed(2) + t(' ج.م', ' EGP')
  const [reason, explain] = useState(''),
    [confirm, review] = useState(false)
  const labels = {
    all: t('كل الأصناف', 'All items'),
    out: t('نفد', 'Out of stock'),
    low: t('قارب النفاد', 'Low stock'),
    ok: t('متوفر', 'In stock'),
  }
  const totals = { all: items.length, out: 0, low: 0, ok: 0 }
  items.forEach((i) => totals[status(i)]++)
  const visible = items.filter(
    (i) =>
      (filter === 'all' || filter === status(i)) &&
      [i.name, i.label, i.barcode, i.warehouse]
        .join(' ')
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  )
  const alerts = totals.low + totals.out
  const i = selected,
    qty = Math.round(Number(amount) * 1000),
    delta = qty - (i?.onHand || 0)
  function edit(item?: InventoryItem) {
    pick(item)
    setSalePrice(item ? String(item.price / 100) : '')
    setTarget(item?.profit == null ? '' : String(item.profit / 100))
    setAmount('')
    setThreshold(item ? String(item.threshold / 1000) : '')
    explain('')
    review(false)
  }
  const fresh =
    i &&
    items.find(
      (x) => x.variant === i.variant && x.warehouseId === i.warehouseId,
    )
  const stale =
    i &&
    (!fresh ||
      fresh.revision !== i.revision ||
      fresh.threshold !== i.threshold ||
      fresh.price !== i.price ||
      fresh.pricingId !== i.pricingId)
  return (
    <details
      open
      className="group scroll-mt-20 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900"
    >
      <summary className="flex cursor-pointer list-none flex-wrap items-center gap-3 font-bold [&::-webkit-details-marker]:hidden">
        <Warehouse size={20} className="text-cyan-600" />
        {t('المخازن والجرد', 'Inventory & counts')}
        <span className="text-sm font-normal">
          {warehouse} · {items.length}
        </span>
        {alerts > 0 && (
          <span className="flex items-center gap-1 rounded-full bg-amber-100 px-3 py-1 text-xs text-amber-900">
            <AlertTriangle size={14} />
            {t('تنبيهات النواقص', 'Stock alerts')} · {alerts}
          </span>
        )}
        <ChevronDown size={16} className="ms-auto group-open:rotate-180" />
      </summary>
      <div className="mt-3 space-y-3 sm:mt-5 sm:space-y-4">
        <div className="grid grid-cols-4 gap-1 sm:gap-2">
          {(['all', 'ok', 'low', 'out'] as const).map((k) => (
            <button
              key={k}
              aria-pressed={filter === k}
              onClick={() => {
                select(k)
                more(30)
              }}
              className={
                'rounded-xl border px-0.5 py-2 text-center text-[11px] sm:p-3 sm:text-start sm:text-sm ' +
                (filter === k
                  ? 'border-cyan-500 bg-cyan-50 text-slate-950'
                  : 'dark:border-slate-700')
              }
            >
              {labels[k]}
              <strong className="mt-1 block text-lg sm:text-xl">
                {totals[k]}
              </strong>
            </button>
          ))}
        </div>
        <input
          className={field}
          type="search"
          aria-label={t('بحث المخزون', 'Search stock')}
          placeholder={t(
            'بحث المخزن بالاسم أو الباركود',
            'Search inventory or scan barcode',
          )}
          value={query}
          onChange={(e) => {
            search(e.target.value)
            more(30)
          }}
        />
        {i && (
          <div className="space-y-3 rounded-xl border border-cyan-500 p-4">
            <div className="flex justify-between gap-2">
              <strong>
                {i.name} {i.label} · {i.warehouse}
              </strong>
              <button onClick={() => edit()}>{t('إغلاق', 'Close')}</button>
            </div>
            {error && <p className="text-red-600">{error}</p>}
            {stale ? (
              <button className="underline" onClick={() => edit(fresh)}>
                {t(
                  'تغيّرت بيانات الصنف. عرض القيم الجديدة',
                  'Data changed. Show latest values',
                )}
              </button>
            ) : (
              <>
                <form
                  className="space-y-3 rounded-xl bg-slate-50 p-3 dark:bg-slate-800"
                  onSubmit={(e) => {
                    e.preventDefault()
                    void save({
                      action: 'pricing',
                      warehouseId: i.warehouseId,
                      variant: i.variant,
                      revision: i.revision,
                      previous: i.price,
                      pricingId: i.pricingId,
                      price,
                      profit,
                    })
                  }}
                >
                  <div className="grid gap-3 sm:grid-cols-2">
                    <label className="min-w-0 font-bold">
                      {t('سعر البيع (ج.م)', 'Selling price (EGP)')}
                      <input
                        className={field}
                        type="number"
                        required
                        inputMode="decimal"
                        min="0.01"
                        step="0.01"
                        max="10000000000"
                        value={salePrice}
                        onChange={(e) => setSalePrice(e.target.value)}
                      />
                    </label>
                    <label className="min-w-0 font-bold">
                      {t(
                        'الربح المستهدف للوحدة (ج.م)',
                        'Target profit per unit (EGP)',
                      )}
                      <input
                        className={field}
                        type="number"
                        inputMode="decimal"
                        min="0"
                        step="0.01"
                        max="10000000000"
                        placeholder={t('اختياري', 'Optional')}
                        value={target}
                        onChange={(e) => setTarget(e.target.value)}
                      />
                    </label>
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <p className="min-w-0 text-xs leading-5 text-slate-600 sm:flex-1 dark:text-slate-300">
                      {i.isDefault
                        ? t(
                            'السعر الأساسي يتحدّث في متجري والكاشير وكل متغير بدون سعر خاص.',
                            'Updates the store, cashier and options using the base price.',
                          )
                        : t(
                            'يتحدّث سعر المتغير ده في متجري والكاشير.',
                            'Updates this option in the store and cashier.',
                          )}{' '}
                      {t(
                        'الربح اختياري ولا يغيّر التكلفة أو الأرباح الفعلية.',
                        'Optional target only. Costs and actual profits stay unchanged.',
                      )}
                    </p>
                    <button
                      className="min-h-11 w-full rounded-xl bg-cyan-400 px-4 py-2 font-bold text-slate-950 disabled:opacity-50 sm:w-auto"
                      disabled={
                        busy ||
                        (price === i.price && profit === (i.profit ?? null))
                      }
                    >
                      {t('حفظ السعر والربح', 'Save price and target')}
                    </button>
                  </div>
                </form>
                <form
                  className="flex flex-wrap items-end gap-2"
                  onSubmit={(e) => {
                    e.preventDefault()
                    void save({
                      action: 'threshold',
                      warehouseId: i.warehouseId,
                      variant: i.variant,
                      revision: i.revision,
                      previous: i.threshold,
                      qty: Math.round(Number(threshold) * 1000),
                    })
                  }}
                >
                  <label className="min-w-0 grow">
                    {t(
                      'حد تنبيه المتاح لهذا الصنف في كل الفروع',
                      'Available stock alert across all branches',
                    )}
                    <input
                      type="number"
                      className={field}
                      min="0"
                      max="1000000000"
                      step={i.step / 1000}
                      required
                      value={threshold}
                      onChange={(e) => setThreshold(e.target.value)}
                    />
                  </label>
                  <button
                    disabled={busy || Number(threshold) * 1000 === i.threshold}
                    className="rounded-xl border px-4 py-2.5 disabled:opacity-50"
                  >
                    {t('حفظ حد التنبيه', 'Save threshold')}
                  </button>
                </form>
                <form
                  className="space-y-3 border-t pt-3"
                  onSubmit={(e) => {
                    e.preventDefault()
                    if (!confirm) return review(true)
                    void save({
                      action: 'count',
                      warehouseId: i.warehouseId,
                      variant: i.variant,
                      revision: i.revision,
                      qty,
                      reason,
                    })
                  }}
                >
                  <p>
                    {t('الموجود', 'On hand')} {i.onHand / 1000} ·{' '}
                    {t('المحجوز', 'Reserved')} {i.reserved / 1000}
                  </p>
                  <div className="grid gap-2 sm:grid-cols-2">
                    <label>
                      {t(
                        'الكمية الفعلية شاملة المحجوز',
                        'Actual count including reservations',
                      )}
                      <input
                        className={field}
                        type="number"
                        min={i.reserved / 1000}
                        max="1000000000"
                        step={i.step / 1000}
                        required
                        value={amount}
                        onChange={(e) => {
                          review(false)
                          setAmount(e.target.value)
                        }}
                      />
                    </label>
                    <label>
                      {t('سبب فرق الجرد', 'Adjustment reason')}
                      <input
                        className={field}
                        required
                        maxLength={200}
                        value={reason}
                        onChange={(e) => {
                          review(false)
                          explain(e.target.value)
                        }}
                      />
                    </label>
                  </div>
                  {amount && (
                    <p className="font-bold">
                      {t('فرق الجرد', 'Difference')}{' '}
                      <bdi>
                        {delta > 0 ? '+' : ''}
                        {delta / 1000}
                      </bdi>{' '}
                      · {t('المتاح بعد التسوية', 'Available after adjustment')}{' '}
                      {(qty - i.reserved) / 1000}
                    </p>
                  )}
                  {confirm && (
                    <p>
                      {t(
                        'هيتغيّر رصيد المخزن في فلو ومتجري ويتسجل الفرق في سجل الجرد.',
                        'Changes stock in Flow and Store and records an adjustment.',
                      )}
                    </p>
                  )}
                  <button
                    className="rounded-xl bg-cyan-400 px-4 py-2.5 font-bold text-slate-950 disabled:opacity-50"
                    disabled={busy || !delta || !reason.trim() || !amount}
                  >
                    {confirm
                      ? t('تأكيد تسوية المخزون', 'Confirm adjustment')
                      : t('مراجعة الجرد', 'Review count')}
                  </button>
                </form>
              </>
            )}
          </div>
        )}
        {notice && (
          <p role="status" className="text-emerald-700 dark:text-emerald-300">
            {notice}
          </p>
        )}
        {!visible.length && (
          <p>{t('لا توجد أصناف مطابقة في المخزن', 'No matching items')}</p>
        )}
        {visible.slice(0, limit).map((item) => (
          <div
            className="grid grid-cols-4 items-center gap-2 rounded-xl border p-3 sm:flex sm:flex-wrap sm:gap-3 dark:border-slate-700"
            key={JSON.stringify([item.warehouseId, item.variant])}
          >
            <div className="col-span-4 min-w-0 flex-1 break-words sm:min-w-36">
              <strong>
                {item.name} {item.label}
                <span className="ms-2 inline-flex items-center gap-1 rounded-lg bg-cyan-50 px-2 py-1 text-xs font-medium text-cyan-900">
                  <Warehouse size={13} />
                  {item.warehouse}
                </span>
              </strong>
              <small className="block">
                {item.barcode} · {item.unit}
              </small>
              <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs">
                <span>
                  {t('سعر البيع', 'Selling price')}{' '}
                  <strong className="text-sm text-cyan-800 dark:text-cyan-300">
                    <bdi>{money(item.price)}</bdi>
                  </strong>
                </span>
                {item.profit != null && (
                  <span>
                    {t('الربح المستهدف', 'Target profit')}{' '}
                    <bdi className="font-bold">{money(item.profit)}</bdi>
                  </span>
                )}
              </div>
            </div>
            {[
              [t('الموجود', 'On hand'), item.onHand],
              [t('المحجوز', 'Reserved'), item.reserved],
              [t('المتاح', 'Available'), item.available],
              [t('حد التنبيه', 'Threshold'), item.threshold],
            ].map(([k, v]) => (
              <div
                key={k}
                className="rounded-lg bg-slate-50 py-2 text-center text-[11px] sm:min-w-14 sm:bg-transparent sm:text-xs dark:bg-slate-800"
              >
                {k}
                <b className="block text-base">{Number(v) / 1000}</b>
              </div>
            ))}
            <span
              className={
                'col-span-2 text-center rounded-lg px-2 py-1 text-xs ' +
                {
                  ok: 'bg-emerald-50 text-emerald-800',
                  out: 'bg-red-50 text-red-800',
                  low: 'bg-amber-50 text-amber-800',
                }[status(item)]
              }
            >
              {labels[status(item)]}
            </span>
            {move && (
              <button
                className="col-span-2 min-h-11 rounded-xl border px-3 text-sm"
                disabled={busy}
                onClick={() => move(item)}
              >
                {t('حركة', 'Move')}
              </button>
            )}
            <button
              disabled={busy}
              className="col-span-2 min-h-11 rounded-xl border border-cyan-200 bg-cyan-50 px-2 py-2 text-xs font-bold text-cyan-950 sm:px-3 sm:text-sm"
              onClick={(e) => {
                edit(item)
                e.currentTarget
                  .closest('details')
                  ?.scrollIntoView({ block: 'start' })
              }}
            >
              {t('تعديل الكمية والسعر', 'Edit stock & price')}
            </button>
          </div>
        ))}
        {visible.length > limit && (
          <button onClick={() => more(limit + 30)}>
            {t('عرض المزيد', 'Load more')}
          </button>
        )}
        {!move && (
          <>
            <h3 className="font-bold">
              {t('آخر تسويات الجرد', 'Recent adjustments')}
            </h3>
            {!history.length && (
              <small>{t('لم تُسجّل تسويات بعد', 'No adjustments yet')}</small>
            )}
            {history.map((r, k) => (
              <div
                key={k}
                className="flex flex-wrap justify-between gap-2 border-t py-2 text-sm"
              >
                <b>
                  {r.name} {r.label}
                </b>
                <bdi dir="ltr">
                  {r.before_milli / 1000} → {r.after_milli / 1000}
                </bdi>
                <span className="break-all">{r.reason}</span>
                <bdi>
                  {new Date(
                    r.created_at.replace(' ', 'T') + 'Z',
                  ).toLocaleString('en-GB', { timeZone: 'Africa/Cairo' })}
                </bdi>
              </div>
            ))}
          </>
        )}
      </div>
    </details>
  )
}
