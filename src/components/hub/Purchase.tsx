import { useEffect, useRef, useState, type ReactNode } from 'react'
import {
  Plus,
  Trash2,
  ChevronDown,
  ReceiptText,
  ScanBarcode,
} from 'lucide-react'
import type { InventoryItem } from './FlowInventory'
import ui from './accounts.module.css'
import css from './purchase.module.css'

type Supplier = { id: string; name: string; balance: number }
type Row = { variant: string; qty: string; cost: string; key: number }
type Invoice = {
  seq: number
  number: string
  note: string
  created_at: string
  paid: number
  due: number
  lines: {
    name: string
    label: string
    barcode: string | null
    qty: number
    cost: number
  }[]
}
export type PurchasePage = { invoices: Invoice[]; more: boolean }
type Common = {
  party: string
  disabled: boolean
  t: (ar: string, en: string) => string
  money: (amount: number, sign?: boolean) => ReactNode
}
const fresh = (key: number, variant = ''): Row => ({
  key,
  variant,
  qty: '1',
  cost: '',
})
const minor = (value: string) => Math.round(Number(value) * 100)
const lineValue = (qty: number, cost: number) => Math.round((qty * cost) / 1000)
const nameOf = (item: {
  name: string
  label: string
  barcode: string | null
}) => [item.name, item.label, item.barcode].filter(Boolean).join(' · ')
const date = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Africa/Cairo',
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
})

export function PurchaseForm({
  suppliers,
  party,
  choose,
  items,
  balance,
  base,
  disabled,
  t,
  money,
  save,
  problem,
  close,
}: Common & {
  suppliers: Supplier[]
  choose: (value: string) => void
  items: InventoryItem[]
  balance: number
  base: string
  save: (data: object) => Promise<void>
  problem: string
  close: () => void
}) {
  const [rows, setRows] = useState<Row[]>([fresh(0)])
  const [paid, setPaid] = useState('')
  const [search, setSearch] = useState('')
  const next = useRef(1)
  const lines = rows.map((row) => ({
    variant: row.variant,
    qty: Math.round(Number(row.qty) * 1000),
    cost: minor(row.cost),
  }))
  const total = lines.reduce((sum, l) => sum + lineValue(l.qty, l.cost), 0)
  const cash = minor(paid)
  const due = total - cash
  const issue =
    cash > total
      ? t(
          'المدفوع أكبر من إجمالي الفاتورة.',
          'Payment exceeds the invoice total.',
        )
      : cash > balance
        ? t(
            'المبلغ أكبر من المتاح في الخزينة. قلّل المدفوع أو سجّل الفاتورة آجل.',
            'Not enough funds. Reduce payment or record on credit.',
          )
        : ''
  const used = new Set(rows.map((x) => x.variant))
  function change(key: number, patch: Partial<Row>) {
    setRows((list) => list.map((r) => (r.key === key ? { ...r, ...patch } : r)))
  }
  const query = search.trim().toLowerCase()
  const hits = query
    ? items
        .filter((i) => nameOf(i).toLowerCase().includes(query))
        .sort(
          (a, b) =>
            Number(b.barcode === search.trim()) -
            Number(a.barcode === search.trim()),
        )
        .slice(0, 6)
    : []
  const canAdd = rows.length < 50 && rows.length < items.length
  function add(item: InventoryItem) {
    if (used.has(item.variant)) return
    const empty = rows.find((x) => !x.variant)
    if (empty) change(empty.key, { variant: item.variant })
    else if (canAdd) setRows([...rows, fresh(next.current++, item.variant)])
    setSearch('')
  }
  return (
    <form
      className={ui.body}
      onSubmit={(event) => {
        event.preventDefault()
        if (disabled || issue || !total) return
        const data = new FormData(event.currentTarget)
        void save({
          kind: 'purchase',
          party,
          lines,
          number: String(data.get('number') || '').trim(),
          note: String(data.get('note') || '').trim(),
          amount: cash,
        })
      }}
    >
      <fieldset className={css.form} disabled={disabled}>
        <div className={css.head}>
          <h3>
            <ReceiptText size={19} />
            {t('فاتورة شراء جديدة', 'New purchase invoice')}
          </h3>
          <small>
            {t('المتاح في الخزينة', 'Available funds')} {money(balance)}
          </small>
        </div>
        <div className={css.pair}>
          <label>
            {t('المورد', 'Supplier')}
            <select
              required
              value={party}
              onChange={(e) => choose(e.target.value)}
            >
              <option value="">{t('اختر المورد', 'Choose supplier')}</option>
              {suppliers.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            {t('رقم فاتورة المورد', 'Supplier invoice no.')}
            <input
              name="number"
              placeholder={t('اختياري', 'Optional')}
              maxLength={60}
            />
          </label>
        </div>
        {!items.length ? (
          <a href={base + '?tab=products'}>
            {t('أضف صنفًا أولًا', 'Add an item first')}
          </a>
        ) : (
          <>
            <div className={css.search}>
              <ScanBarcode size={19} />
              <input
                type="search"
                aria-label={t('بحث سريع', 'Quick search')}
                placeholder={t(
                  'اسم الصنف أو الباركود',
                  'Product name or barcode',
                )}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    if (hits.length === 1 || hits[0]?.barcode === search.trim())
                      add(hits[0])
                  }
                }}
              />
              {query && (
                <div>
                  {hits.length ? (
                    hits.map((i) => (
                      <button
                        disabled={
                          used.has(i.variant) || (!canAdd && !used.has(''))
                        }
                        key={i.variant}
                        type="button"
                        onClick={() => add(i)}
                      >
                        {nameOf(i)}{' '}
                        {used.has(i.variant) ? (
                          t(' · مضاف', ' · Added')
                        ) : (
                          <Plus size={16} />
                        )}
                      </button>
                    ))
                  ) : (
                    <small>{t('لا توجد نتائج', 'No matches')}</small>
                  )}
                </div>
              )}
            </div>
            {rows.map((r, index) => {
              const item = items.find((i) => i.variant === r.variant)
              const step = (item?.step || 1) / 1000
              const value = lineValue(lines[index].qty, lines[index].cost)
              return (
                <div className={css.line} key={r.key}>
                  <label>
                    {t('الصنف', 'Product')} {index + 1}
                    <select
                      required
                      value={r.variant}
                      onChange={(e) =>
                        change(r.key, {
                          variant: e.target.value,
                          cost: '',
                          qty: '1',
                        })
                      }
                    >
                      <option value="">{t('اختر الصنف', 'Choose item')}</option>
                      {items.map((i) => (
                        <option
                          key={i.variant}
                          value={i.variant}
                          disabled={
                            r.variant !== i.variant && used.has(i.variant)
                          }
                        >
                          {nameOf(i)}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    {t('الكمية', 'Quantity')}
                    <input
                      required
                      type="number"
                      inputMode="decimal"
                      min={step}
                      step={step}
                      max={1e9}
                      value={r.qty}
                      onChange={(e) => change(r.key, { qty: e.target.value })}
                    />
                  </label>
                  <label>
                    {t('تكلفة الوحدة', 'Unit cost')}
                    <input
                      required
                      type="number"
                      inputMode="decimal"
                      placeholder="0.00"
                      min=".01"
                      step=".01"
                      max={1e10}
                      value={r.cost}
                      onChange={(e) => change(r.key, { cost: e.target.value })}
                    />
                  </label>
                  <div>
                    <strong>{money(value)}</strong>
                    {rows.length > 1 && (
                      <button
                        type="button"
                        aria-label={
                          t('حذف الصنف ', 'Remove line ') + (index + 1)
                        }
                        onClick={() =>
                          setRows(rows.filter((x) => x.key !== r.key))
                        }
                      >
                        <Trash2 size={17} />
                      </button>
                    )}
                  </div>
                </div>
              )
            })}
            {canAdd && (
              <button
                type="button"
                className={css.add}
                onClick={() => setRows([...rows, fresh(next.current++)])}
              >
                <Plus size={17} />
                {t('إضافة صنف آخر', 'Add another item')}
              </button>
            )}
            {rows.length === 50 && (
              <small>
                {t(
                  'الحد الأقصى للفاتورة ٥٠ صنفًا.',
                  'Up to 50 items per invoice.',
                )}
              </small>
            )}
            <div className={css.pair}>
              <div>
                <label>
                  {t('المدفوع الآن', 'Paid now')}
                  <input
                    type="number"
                    inputMode="decimal"
                    required
                    min="0"
                    step="0.01"
                    value={paid}
                    onChange={(e) => setPaid(e.target.value)}
                    placeholder="0.00"
                  />
                </label>
                <span className={css.shortcuts}>
                  <button
                    type="button"
                    onClick={() => setPaid(String(total / 100))}
                  >
                    {t('دفع كامل', 'Full payment')}
                  </button>
                  <button type="button" onClick={() => setPaid('0')}>
                    {t('آجل', 'On credit')}
                  </button>
                </span>
              </div>
              <label>
                {t('ملاحظات', 'Notes')}
                <input
                  name="note"
                  maxLength={120}
                  placeholder={t('اختياري', 'Optional')}
                />
              </label>
            </div>
            <div className={css.summary}>
              <div>
                {t('إجمالي الفاتورة', 'Invoice total')}
                <strong>{money(total)}</strong>
              </div>
              <div>
                {t('المدفوع', 'Paid')}
                <b>{money(cash)}</b>
              </div>
              <div>
                {t('المتبقي للمورد', 'On credit')}
                <b>{money(Math.max(0, due))}</b>
              </div>
            </div>
            {(issue || problem) && (
              <p role="alert" className={ui.out}>
                {issue || problem}
              </p>
            )}
            <div className={ui.buttons}>
              <button type="submit" disabled={disabled || !!issue || !total}>
                {t('حفظ وتوريد', 'Save & receive')}
              </button>
              <button type="button" onClick={close}>
                {t('إلغاء', 'Cancel')}
              </button>
            </div>
          </>
        )}
      </fieldset>
    </form>
  )
}

export function PurchaseHistory({
  party,
  supplier,
  request,
  t,
  money,
  buy,
  back,
  disabled,
}: Common & {
  supplier?: Supplier
  request: (data: object) => Promise<PurchasePage>
  buy: () => void
  back: () => void
}) {
  const [rows, setRows] = useState<Invoice[]>([])
  const [more, setMore] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const version = useRef(0)
  async function read(before?: number) {
    const n = ++version.current
    setLoading(true)
    setError(false)
    try {
      const page = await request({ kind: 'purchases', party, before })
      if (n !== version.current) return
      setRows((r) => (before ? [...r, ...page.invoices] : page.invoices))
      setMore(page.more)
    } catch {
      if (n === version.current) setError(true)
    } finally {
      if (n === version.current) setLoading(false)
    }
  }
  useEffect(() => {
    void read()
    return () => {
      version.current++
    }
  }, [party])
  return (
    <div className={ui.body}>
      <div className={css.head}>
        <h3>
          {t('سجل المشتريات', 'Purchase history')} · {supplier?.name}
        </h3>
        {supplier && (
          <b>
            {t('الرصيد المستحق حاليًا', 'Current payable')}{' '}
            {money(-supplier.balance, true)}
          </b>
        )}
      </div>
      <div className={ui.buttons}>
        <button type="button" disabled={disabled} onClick={buy}>
          <Plus size={16} />
          {t('فاتورة شراء', 'Purchase invoice')}
        </button>
        <button type="button" disabled={disabled} onClick={back}>
          {t('كل الموردين', 'All suppliers')}
        </button>
      </div>
      {rows.map((r) => (
        <details key={r.seq} className={css.invoice}>
          <summary>
            <div>
              <b>
                {t('فاتورة', 'Invoice')} <bdi>#{r.number || r.seq}</bdi>
              </b>
              <small dir="ltr">
                {date.format(new Date(r.created_at.replace(' ', 'T') + 'Z'))}
              </small>
            </div>
            <div>
              <strong>{money(r.paid + r.due)}</strong>
              <small>
                {t('عدد الأصناف', 'Items')} {r.lines.length}
              </small>
            </div>
            <ChevronDown size={17} />
          </summary>
          {r.lines.map((line, i) => (
            <div className={css.detail} key={i}>
              <div>
                <b>{nameOf(line)}</b>
                <small>
                  <bdi dir="ltr">
                    {line.qty / 1000} × {money(line.cost)}
                  </bdi>
                </small>
              </div>
              <b>{money(lineValue(line.qty, line.cost))}</b>
            </div>
          ))}
          <div className={css.detail}>
            <span>
              {t('المدفوع وقت الشراء', 'Paid at purchase')} {money(r.paid)}
            </span>
            <span>
              {t('الآجل وقت الشراء', 'Credit at purchase')} {money(r.due)}
            </span>
          </div>
          {r.note && <p className={css.detail}>{r.note}</p>}
        </details>
      ))}
      {loading ? (
        <p role="status">{t('جاري تحميل الفواتير…', 'Loading invoices…')}</p>
      ) : error ? (
        <button
          type="button"
          className={ui.more}
          onClick={() => void read(rows[rows.length - 1]?.seq)}
        >
          {t(
            'تعذر عرض الفواتير. إعادة المحاولة',
            'Unable to load invoices. Retry',
          )}
        </button>
      ) : !rows.length ? (
        <p>
          {t(
            'لم تسجّل فواتير شراء لهذا المورد في الفرع الحالي.',
            'No invoices for this supplier in this branch.',
          )}
        </p>
      ) : (
        more && (
          <button
            className={ui.more}
            type="button"
            onClick={() => void read(rows[rows.length - 1]?.seq)}
          >
            {t('عرض فواتير أقدم', 'Older invoices')}
          </button>
        )
      )}
    </div>
  )
}
