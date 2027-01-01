'use client'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import {
  ArrowUpLeft,
  ChevronRight,
  History,
  Plus,
  Table2,
  Warehouse,
} from 'lucide-react'
import { Inventory, type Adjustment, type InventoryItem } from './FlowInventory'

type T = (ar: string, en: string) => string
type Person = { id: string; name: string; balance: number }
type Row = InventoryItem & { warehouseId: string; lastCost: number }
type Data = {
  locations: { id: string; name: string }[]
  items: Row[]
  customers: Person[]
  suppliers: Person[]
  history: (Adjustment & {
    id: string
    warehouse: string
    warehouseId: string
    notes: string
    kind: string
    operation_id: string
  })[]
}
type Props = Omit<
  React.ComponentProps<typeof Inventory>,
  'items' | 'history' | 'warehouse' | 'move'
> & {
  id: string
  ledger: string
  branch: string
  source: InventoryItem[]
  children: ReactNode
  api: (url: string, body: object) => Promise<any>
  reload: () => Promise<void>
}
const panel =
  'rounded-2xl border border-slate-200 bg-white p-4 dark:bg-slate-900 dark:border-slate-700'
const btn =
  'inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-semibold disabled:opacity-50 hover:border-cyan-500 dark:border-slate-700'
const primary = btn + ' bg-cyan-400 text-slate-950 border-transparent'
const field =
  'mt-1 w-full min-w-0 rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-base dark:bg-slate-900 dark:border-slate-600'
const active =
  btn + ' bg-slate-950 text-white dark:bg-cyan-950 dark:text-cyan-200'
const fmt = (n: number) =>
  n.toLocaleString('en-US', { maximumFractionDigits: 3 })
const total = (rows: Row[]) => rows.reduce((n, r) => n + r.stockValue, 0)
const title = (r: Row) => [r.name, r.label].filter(Boolean).join(' · ')
type Intent = {
  w: string
  p: string
  mode: 'in' | 'customer' | 'supplier' | 'internal' | 'new'
}
export function Warehouses(props: Props) {
  const { id, t, branch, ledger, api, reload, source, children, ...inventory } =
    props
  const [view, setView] = useState<'all' | 'cards' | 'detail'>('all')
  const [selected, setSelected] = useState('')
  const [dialog, setDialog] = useState<Intent>()
  const [data, setData] = useState<Data>()
  const [failed, setFailed] = useState(false)
  const [notice, setNotice] = useState('')
  const [refresh, update] = useState(0)
  useEffect(() => {
    let valid = true
    setFailed(false)
    api('hub/flow-pos', { id, action: 'warehouses' })
      .then((r) => {
        if (valid) setData(r)
      })
      .catch(() => {
        if (valid) setFailed(true)
      })
    return () => {
      valid = false
    }
  }, [id, source, api, refresh])
  const money = (n: number) => fmt(n / 100) + t(' ج.م', ' EGP')
  if (failed)
    return (
      <div className={panel} role="alert">
        {t(
          'تعذر تحميل المخازن. راجع اتصالك وصلاحية الحسابات.',
          'Unable to load warehouses. Check access and connection.',
        )}{' '}
        <button className={btn} onClick={() => update((v) => v + 1)}>
          {t('إعادة المحاولة', 'Retry')}
        </button>
      </div>
    )
  if (!data)
    return (
      <div className={panel} role="status">
        {t('جارٍ تحميل المخازن…', 'Loading warehouses…')}
      </div>
    )
  const detail =
    view === 'detail'
      ? data.locations.find((l) => l.id === selected)
      : undefined
  const rows = data.items.filter((i) => !detail || i.warehouseId === detail.id)
  const log = data.history
    .filter((h) => !detail || h.warehouseId === detail.id)
    .slice(0, 20)
  const start = (mode: Intent['mode'], item?: InventoryItem) =>
    setDialog({
      mode,
      w: item?.warehouseId || detail?.id || ledger,
      p: item?.variant || '',
    })
  const list = () => setView('cards')
  return (
    <>
      <div
        className="flex flex-wrap items-center justify-between gap-3"
        data-warehouses={view}
      >
        <div className="inline-grid grid-cols-2 rounded-xl border bg-white p-1 dark:bg-slate-900 max-sm:w-full">
          <button
            aria-pressed={view === 'all'}
            className={view === 'all' ? active : btn + ' border-transparent'}
            onClick={() => setView('all')}
          >
            <Table2 size={17} />
            {t('عرض الكل', 'View all')}
          </button>
          <button
            aria-pressed={view !== 'all'}
            className={view !== 'all' ? active : btn + ' border-transparent'}
            onClick={list}
          >
            <Warehouse size={17} />
            {t('عرض المخازن', 'Warehouses')}
          </button>
        </div>
        {detail && (
          <div>
            <button
              onClick={list}
              className="text-sm text-cyan-700 dark:text-cyan-300"
            >
              <ChevronRight className="inline" size={16} />
              {t('رجوع للمخازن', 'Back to warehouses')}
            </button>
            <h2 className="break-all text-xl font-bold">{detail.name}</h2>
          </div>
        )}
      </div>
      {notice && (
        <p
          className="rounded-xl bg-emerald-50 p-3 text-emerald-900"
          role="status"
        >
          {notice}
        </p>
      )}
      <div
        className={panel + ' flex flex-wrap items-center justify-between gap-3'}
      >
        <div>
          {t('إجمالي المخزون', 'Total inventory')}{' '}
          <strong className="text-xl">
            <bdi>{money(total(rows))}</bdi>
          </strong>{' '}
          <small>{t('بالتكلفة', 'at cost')}</small>
        </div>
        {view === 'cards' ? (
          <button className={primary} onClick={() => start('new')}>
            <Plus size={16} />
            {t('إضافة مخزن', 'Add warehouse')}
          </button>
        ) : (
          <div className="flex flex-wrap gap-2">
            <button
              className={btn}
              onClick={() => start('in')}
              disabled={!data.items.length}
            >
              <Plus size={16} />
              {t('إضافة رصيد', 'Add stock')}
            </button>
            <button
              className={primary}
              onClick={() => start('customer')}
              disabled={!rows.some((r) => r.available > 0)}
            >
              <ArrowUpLeft size={16} />
              {t('سحب بضاعة', 'Withdraw stock')}
            </button>
          </div>
        )}
      </div>
      {view === 'cards' ? (
        <section>
          <h2 className="mb-4 font-bold">
            {t('المخازن', 'Warehouses')} · {data.locations.length}
          </h2>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {data.locations.map((loc) => {
              const items = data.items
                .filter((i) => i.warehouseId === loc.id)
                .sort((a, b) => b.onHand - a.onHand)
              return (
                <article
                  className={panel + ' flex min-w-0 flex-col gap-3'}
                  key={loc.id}
                >
                  <header className="flex flex-wrap items-center gap-2">
                    <Warehouse
                      className="rounded-xl bg-cyan-50 p-2 text-cyan-800"
                      size={39}
                    />
                    <h3 className="break-all font-bold">{loc.name}</h3>
                    <span className="ms-auto rounded-lg bg-cyan-50 px-2 py-1 text-xs text-cyan-900">
                      {items.length} {t('صنف', 'SKUs')}
                    </span>
                  </header>
                  <div className="border-y py-3">
                    <small>
                      {t('قيمة المخزون بالتكلفة', 'Inventory at cost')}
                    </small>
                    <b className="block text-xl">{money(total(items))}</b>
                    <small>
                      {items.filter((r) => r.available <= r.threshold).length}{' '}
                      {t('بحاجة لمراجعة', 'need attention')}
                    </small>
                  </div>
                  <b>{t('أكبر الكميات', 'Top quantities')}</b>
                  {items.slice(0, 3).map((r) => (
                    <div key={r.variant}>
                      <div className="flex justify-between gap-2 text-sm">
                        <span className="break-all">{title(r)}</span>
                        <bdi>{fmt(r.onHand / 1000)}</bdi>
                      </div>
                      <div className="mt-1 h-1.5 rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-cyan-500"
                          style={{
                            width:
                              Math.max(
                                0,
                                (100 * r.onHand) / Math.max(1, items[0].onHand),
                              ) + '%',
                          }}
                        />
                      </div>
                    </div>
                  ))}
                  {!items.length && (
                    <p>
                      {t(
                        'المخزن فارغ. افتحه لإضافة أول رصيد.',
                        'Open this empty warehouse to add stock.',
                      )}
                    </p>
                  )}
                  <button
                    className={active + ' mt-auto'}
                    onClick={() => {
                      setSelected(loc.id)
                      setView('detail')
                    }}
                  >
                    {t('إدارة المخزن', 'Manage warehouse')}
                  </button>
                </article>
              )
            })}
          </div>
        </section>
      ) : (
        <>
          {(!detail || detail.id === ledger) && children}
          <Inventory
            {...inventory}
            key={detail?.id || 'all'}
            t={t}
            items={rows}
            history={[]}
            warehouse={detail?.name || t('كل المخازن', 'All warehouses')}
            move={(i) => start(i.available ? 'customer' : 'in', i)}
          />
          <section className={panel}>
            <h3 className="mb-3 flex items-center gap-2 font-bold">
              <History size={17} />
              {t('آخر الحركات', 'Latest movements')}
            </h3>
            {!log.length && <p>{t('لا توجد حركات بعد', 'No movements yet')}</p>}
            {log.map((h) => {
              const delta = h.after_milli - h.before_milli
              return (
                <div
                  key={h.id}
                  className="grid grid-cols-2 items-center gap-2 border-t py-3 text-sm sm:grid-cols-4"
                >
                  <span className="break-words">
                    <b>
                      {h.name} {h.label}
                    </b>
                    <small className="block">{h.warehouse}</small>
                  </span>
                  <bdi
                    className={
                      delta > 0
                        ? 'text-emerald-700 dark:text-emerald-300'
                        : 'text-rose-600 dark:text-rose-300'
                    }
                  >
                    {delta > 0 ? '+' : ''}
                    {fmt(delta / 1000)}
                  </bdi>
                  <span className="break-words">
                    {h.reason}
                    <small className="block">{h.notes}</small>
                  </span>
                  <span>
                    <bdi>
                      {new Date(
                        h.created_at.replace(' ', 'T') + 'Z',
                      ).toLocaleString('en-GB', {
                        timeZone: 'Africa/Cairo',
                        dateStyle: 'short',
                        timeStyle: 'short',
                      })}
                    </bdi>
                    <small className="block">#{h.operation_id.slice(-8)}</small>
                  </span>
                </div>
              )
            })}
          </section>
        </>
      )}
      {dialog && (
        <Move
          data={data}
          t={t}
          branch={branch}
          intent={dialog}
          locked={!!detail}
          close={() => setDialog(undefined)}
          submit={async (payload, w) => {
            await api('hub/flow-pos', { ...payload, id })
            setDialog(undefined)
            setNotice(
              w
                ? t('تم تسجيل الحركة', 'Movement saved') +
                    ' #' +
                    String(payload.ref).slice(-8)
                : t('تم إنشاء المخزن', 'Warehouse created'),
            )
            setSelected(w)
            setView(w ? 'detail' : 'cards')
            update((v) => v + 1)
            void reload().catch(() => setFailed(true))
          }}
        />
      )}
    </>
  )
}

function Move({
  data,
  t,
  branch,
  intent,
  locked,
  submit,
  close,
}: {
  data: Data
  t: T
  branch: string
  intent: Intent
  locked: boolean
  submit: (b: Record<string, unknown>, w: string) => Promise<void>
  close: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = dialog.current!
    el.showModal()
    return () => el.close()
  }, [])
  const [w, location] = useState(intent.w),
    [p, product] = useState(intent.p),
    [mode, choose] = useState(intent.mode)
  const [qty, quantity] = useState('1'),
    [price, rate] = useState(''),
    [paid, cash] = useState('0'),
    [name, type] = useState('')
  const [review, confirm] = useState(false),
    [error, fail] = useState(''),
    [busy, wait] = useState(false),
    [create, allow] = useState(false)
  const retry = useRef({ payload: '', ref: '' }),
    guard = useRef(false)
  const adding = mode === 'in',
    newPlace = mode === 'new',
    financial = mode === 'customer' || mode === 'supplier',
    vendor = mode === 'supplier'
  const rows = data.items.filter((i) => i.warehouseId === w)
  const choices = adding
    ? [...new Map(data.items.map((i) => [i.variant, i])).values()]
    : rows
  const selected = choices.find((r) => r.variant === p) || choices[0]
  const row = rows.find((r) => r.variant === selected?.variant)
  const basis = row || selected
  const cost = basis?.onHand
    ? Math.round((basis.stockValue * 1000) / basis.onHand)
    : (basis?.lastCost ?? 0)
  const unit =
    price === ''
      ? mode === 'customer'
        ? selected?.price || 0
        : cost
      : Math.round(Number(price) * 100)
  const q = Math.round(Number(qty) * 1000),
    due = Math.round((q * unit) / 1000),
    received = financial ? Math.round(Number(paid) * 100) : 0
  const parties = vendor ? data.suppliers : data.customers
  const clean = name.trim().replace(/\s+/g, ' ')
  const matches = parties.filter(
    (i) => i.name.toLowerCase() === clean.toLowerCase(),
  )
  const [partyId, identify] = useState('')
  const person =
    matches.length === 1 ? matches[0] : matches.find((x) => x.id === partyId)
  const balance = (person?.balance || 0) * (vendor ? -1 : 1)
  const money = (n: number) => fmt(n / 100) + t(' ج.م', ' EGP')
  const dueText = (n: number) =>
    n === 0
      ? t('متوازن', 'Settled')
      : (n > 0 ? t('لنا ', 'Owed to us ') : t('علينا ', 'We owe ')) +
        money(Math.abs(n))
  const onHand = row?.available ?? 0
  const valid =
    selected &&
    q > 0 &&
    q % selected.step === 0 &&
    (adding || q <= onHand) &&
    (!financial ||
      (!!clean &&
        !!(person || (!matches.length && create)) &&
        unit > 0 &&
        received <= due))
  function change(k: Intent['mode']) {
    choose(k)
    type('')
    allow(false)
    rate('')
    cash('0')
    fail('')
  }
  async function save() {
    if (guard.current) return
    if (!newPlace && !review) {
      if (!valid) return
      confirm(true)
      dialog.current?.scrollTo(0, 0)
      return
    }
    const request = newPlace
      ? { action: 'createWarehouse', name: clean }
      : {
          action: 'moveStock',
          warehouseId: w,
          variant: selected.variant,
          kind: mode,
          qty: q,
          price: unit,
          paid: received,
          revision: row?.revision ?? 0,
          ...(financial
            ? {
                name: person?.name || clean,
                party: person?.id || '',
                create: !person,
                balance: person?.balance || 0,
              }
            : {}),
        }
    const payload = JSON.stringify(request)
    if (payload !== retry.current.payload)
      retry.current = { payload, ref: 'wh-' + crypto.randomUUID() }
    guard.current = true
    wait(true)
    fail('')
    try {
      await submit({ ...request, ref: retry.current.ref }, newPlace ? '' : w)
    } catch (e) {
      fail(
        e instanceof Error && e.message === 'duplicate_warehouse'
          ? t('اسم المخزن موجود بالفعل.', 'Warehouse name exists.')
          : t(
              'لم نتأكد من الحفظ. أعد المحاولة بنفس البيانات أو حدّث المخزون وراجع الرصيد.',
              'Save not confirmed. Retry without changes or refresh and review stock.',
            ),
      )
    } finally {
      guard.current = false
      wait(false)
    }
  }
  const label = newPlace
    ? t('إضافة مخزن', 'New warehouse')
    : review
      ? t('مراجعة الحركة', 'Review movement')
      : t('حركة مخزون', 'Stock movement')
  const summary = [
    [t('المخزن', 'Warehouse'), data.locations.find((l) => l.id === w)?.name],
    [t('الصنف', 'Item'), selected && title(selected)],
    [t('الكمية', 'Quantity'), fmt(q / 1000)],
    [
      t('المتاح بعدها', 'Available after'),
      fmt((onHand + (adding ? q : -q)) / 1000),
    ],
    ...(financial
      ? [
          [
            person ? t('الحساب', 'Account') : t('حساب جديد', 'New account'),
            clean,
          ],
          [t('الإجمالي', 'Total'), money(due)],
          [t('المستلم', 'Received'), money(received)],
          [t('الرصيد قبل الحركة', 'Before'), dueText(balance)],
          [t('الرصيد بعد الحركة', 'After'), dueText(balance + due - received)],
        ]
      : []),
  ]
  return (
    <dialog
      ref={dialog}
      aria-label={label}
      onCancel={(e) => {
        e.preventDefault()
        if (!busy) close()
      }}
      className="m-auto max-h-[92dvh] w-[min(94vw,510px)] overflow-auto rounded-2xl bg-white p-4 text-slate-950 shadow-xl backdrop:bg-slate-950/40 backdrop:backdrop-blur-sm sm:p-6 dark:bg-slate-900 dark:text-white"
    >
      <form
        className="grid gap-3 text-sm"
        onSubmit={(e) => {
          e.preventDefault()
          void save()
        }}
      >
        <header className="flex items-center justify-between">
          <h2 className="text-xl font-bold">{label}</h2>
          <button type="button" className={btn} disabled={busy} onClick={close}>
            {t('إغلاق', 'Close')}
          </button>
        </header>
        {newPlace ? (
          <label>
            {t('اسم المخزن', 'Warehouse name')}
            <input
              required
              maxLength={80}
              className={field}
              value={name}
              onChange={(e) => type(e.target.value)}
            />
          </label>
        ) : review ? (
          <div>
            {summary.map(([k, v]) => (
              <div key={k} className="flex justify-between gap-3 border-b py-3">
                <span>{k}</span>
                <strong className="break-all">{v}</strong>
              </div>
            ))}
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                className={adding ? btn : active}
                onClick={() => change('customer')}
              >
                {t('سحب بضاعة', 'Withdraw')}
              </button>
              <button
                type="button"
                className={adding ? active : btn}
                onClick={() => change('in')}
              >
                {t('إضافة رصيد', 'Add stock')}
              </button>
            </div>
            <label>
              {t('المخزن', 'Warehouse')}
              <select
                className={field}
                disabled={locked}
                value={w}
                onChange={(e) => {
                  location(e.target.value)
                  product('')
                  rate('')
                }}
              >
                {data.locations.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              {t('الصنف', 'Item')}
              <select
                value={selected?.variant || ''}
                required
                className={field}
                onChange={(e) => {
                  product(e.target.value)
                  rate('')
                }}
              >
                {choices.map((i) => (
                  <option key={i.variant} value={i.variant}>
                    {title(i)} {i.barcode}
                  </option>
                ))}
              </select>
            </label>
            <div className="rounded-xl bg-slate-100 p-3 dark:bg-slate-800">
              {t('المتاح', 'Available')} {fmt(onHand / 1000)} ·{' '}
              {t('المحجوز', 'Reserved')} {fmt((row?.reserved || 0) / 1000)} ·{' '}
              {t('التكلفة', 'Cost')} {money(cost)}
            </div>
            {!adding && (
              <label>
                {t('نوع العملية', 'Operation')}
                <select
                  className={field}
                  value={mode}
                  onChange={(e) => change(e.target.value as Intent['mode'])}
                >
                  <option value="customer">
                    {t('توريد لعميل', 'Customer delivery')}
                  </option>
                  <option value="supplier">
                    {t('مرتجع لمورد', 'Supplier return')}
                  </option>
                  <option value="internal">
                    {t('سحب داخلي', 'Internal use')}
                  </option>
                </select>
              </label>
            )}
            <div className="grid grid-cols-2 gap-3">
              <label>
                {t('الكمية', 'Quantity')}
                <input
                  required
                  type="number"
                  className={field}
                  min={(selected?.step || 1) / 1000}
                  max={adding ? 1e9 : onHand / 1000}
                  step={(selected?.step || 1) / 1000}
                  value={qty}
                  onChange={(e) => quantity(e.target.value)}
                />
              </label>
              {mode !== 'internal' && (
                <label>
                  {adding
                    ? t('تكلفة الوحدة', 'Unit cost')
                    : t('سعر الوحدة', 'Unit price')}
                  <input
                    type="number"
                    required
                    className={field}
                    min={financial ? 0.01 : 0}
                    step="0.01"
                    value={price === '' ? unit / 100 : price}
                    onChange={(e) => rate(e.target.value)}
                  />
                </label>
              )}
            </div>
            {!adding && q > onHand && (
              <p className="text-rose-600">
                {t(
                  'الكمية أكبر من المتاح للسحب.',
                  'Not enough available stock.',
                )}
              </p>
            )}
            {financial && (
              <>
                <label>
                  {vendor
                    ? t('اسم المورد', 'Supplier')
                    : t('اسم العميل', 'Customer')}
                  <input
                    className={field}
                    list="wh-parties"
                    required
                    maxLength={80}
                    autoComplete="off"
                    value={name}
                    onChange={(e) => {
                      type(e.target.value)
                      allow(false)
                      identify('')
                    }}
                  />
                </label>
                <datalist id="wh-parties">
                  {parties.map((i) => (
                    <option key={i.id} value={i.name} />
                  ))}
                </datalist>
                {matches.length > 1 && (
                  <select
                    required
                    aria-label={t('اختيار الحساب', 'Choose account')}
                    className={field}
                    value={partyId}
                    onChange={(e) => identify(e.target.value)}
                  >
                    <option value="">
                      {t('حدد الحساب', 'Choose account')}
                    </option>
                    {matches.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name} · {m.id.slice(-8)} · {money(m.balance)}
                      </option>
                    ))}
                  </select>
                )}
                {clean && !matches.length && (
                  <label>
                    <input
                      type="checkbox"
                      checked={create}
                      onChange={(e) => allow(e.target.checked)}
                    />{' '}
                    {vendor
                      ? t(
                          'المورد مش موجود. أضيفه للحسابات؟',
                          'Add this new supplier?',
                        )
                      : t(
                          'العميل مش موجود. أضيفه للحسابات؟',
                          'Add this new customer?',
                        )}
                  </label>
                )}
                {person && (
                  <p>
                    {t('حساب موجود', 'Existing account')} · {dueText(balance)}
                  </p>
                )}
                <label>
                  {t('المبلغ المستلم', 'Amount received')}
                  <input
                    className={field}
                    required
                    type="number"
                    min="0"
                    max={due / 100}
                    step="0.01"
                    value={paid}
                    onChange={(e) => cash(e.target.value)}
                  />
                </label>
                <strong>
                  {t('الإجمالي', 'Total')} {money(due)} ·{' '}
                  {t('المتبقي', 'Remaining')} {money(due - received)}
                </strong>
              </>
            )}
          </>
        )}
        <div className="rounded-xl bg-cyan-50 p-3 text-cyan-950">
          {newPlace
            ? t('المخزن الجديد هيبدأ برصيد صفر.', 'New warehouses start empty.')
            : financial
              ? t('دفتر الحسابات · ', 'Account ledger · ') + branch
              : t(
                  'حركة مخزون فقط، بدون قيد مالي.',
                  'Stock only. No financial entry.',
                )}
        </div>
        {error && (
          <p role="alert" className="text-rose-600">
            {error}
          </p>
        )}
        <div className="flex gap-2">
          <button
            disabled={busy || (newPlace ? !clean : !valid)}
            className={primary + ' grow'}
          >
            {newPlace
              ? t('إنشاء المخزن', 'Create warehouse')
              : review
                ? t('تأكيد الحركة', 'Confirm movement')
                : t('مراجعة الحركة', 'Review movement')}
          </button>
          <button
            type="button"
            disabled={busy}
            className={btn}
            onClick={() => (review ? confirm(false) : close())}
          >
            {t('رجوع', 'Back')}
          </button>
        </div>
      </form>
    </dialog>
  )
}
