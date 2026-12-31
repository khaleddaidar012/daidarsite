import { useEffect, useState, useRef } from 'react'
import {
  ArrowDownLeft,
  ArrowUpRight,
  Box,
  Wallet,
  History,
  Plus,
  Minus,
  Store,
  ScanLine,
  Users,
  Truck,
  PackagePlus,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react'
import type { InventoryItem } from './FlowInventory'
import ui from './accounts.module.css'

type Party = { id: string; name: string; balance: number }
type Entry = {
  seq: number
  ref: string
  kind: string
  cash: number
  due: number
  balance: number
  created_at: string
  memo: string
}
type Book = {
  balance: number
  incoming: number
  outgoing: number
  customers: Party[]
  suppliers: Party[]
  rows: Entry[]
  more: boolean
}
type Props = {
  id: string
  base: string
  items: InventoryItem[]
  t: (ar: string, en: string) => string
  busy: boolean
  api: (path: string, payload: object) => Promise<Book>
  reload: () => Promise<void>
}
const sum = (list: Party[]) => list.reduce((n, p) => n + p.balance, 0)
const format = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 })
const stamp = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Africa/Cairo',
  day: '2-digit',
  month: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
})
export default function Accounts({
  id,
  base,
  items,
  t,
  busy,
  api,
  reload,
}: Props) {
  const [book, setBook] = useState<Book>()
  const [problem, setProblem] = useState('')
  const [saving, setSaving] = useState(false)
  const [view, setView] = useState('')
  const [kind, setKind] = useState('')
  const [party, choose] = useState('')
  const [variant, select] = useState('')
  const [qty, count] = useState('')
  const [cost, price] = useState('')
  const [notice, setNotice] = useState('')
  const retry = useRef({ payload: '', ref: '' })
  const latest = useRef(0)
  const editor = useRef<HTMLElement>(null)
  useEffect(() => {
    if (view && window.matchMedia('(max-width: 640px)').matches)
      editor.current?.scrollIntoView({ block: 'start' })
  }, [view, kind])
  const disabled = busy || saving
  const vendor = view === 'suppliers',
    people = vendor ? book?.suppliers : book?.customers
  const account = view === 'customers' || vendor
  const buying = kind === 'purchase',
    creating = kind === 'customer' || kind === 'supplier'
  const item = items.find((i) => i.variant === variant)
  const quantity = Math.round(Number(qty) * 1000),
    unitCost = Math.round(Number(cost) * 100),
    total = Math.round((quantity * unitCost) / 1000)
  const request = (data: object) =>
    api('hub/flow-pos', { action: 'accounts', id, ...data })
  const error = (e: unknown) =>
    e instanceof Error && e.message === 'balance_conflict'
      ? t(
          'راجع الرصيد المتاح والمبلغ المستحق ثم أعد المحاولة.',
          'Check available funds and outstanding debt.',
        )
      : e instanceof Error && e.message === 'book_setup'
        ? t(
            'سجل الحسابات في انتظار تجهيز قاعدة البيانات.',
            'Accounts database setup pending.',
          )
        : t(
            'تعذّر إتمام العملية. راجع البيانات والاتصال.',
            'Unable to complete. Check details and connection.',
          )
  async function read(before?: number) {
    const version = ++latest.current
    setProblem('')
    try {
      const data = await request({ before })
      if (latest.current !== version) return
      if (before)
        setBook((prev) =>
          prev
            ? { ...prev, rows: [...prev.rows, ...data.rows], more: data.more }
            : data,
        )
      else setBook(data)
    } catch (e) {
      if (version === latest.current) setProblem(error(e))
    }
  }
  useEffect(() => {
    void read()
    return () => {
      latest.current++
    }
  }, [items])
  function show(section: string, action = '', person = '') {
    setView(section)
    setKind(action)
    choose(person)
    setNotice('')
    setProblem('')
    select('')
    count('')
    price('')
  }
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (disabled) return
    const form = new FormData(e.currentTarget)
    const data = {
      kind,
      amount: Math.round(Number(form.get('amount')) * 100),
      note: String(form.get('note') || '').trim(),
      party,
      variant,
      qty: quantity,
      cost: unitCost,
    }
    const payload = JSON.stringify(data)
    if (retry.current.payload !== payload)
      retry.current = { payload, ref: 'book-' + crypto.randomUUID() }
    setSaving(true)
    setProblem('')
    try {
      await request({ ...data, ref: retry.current.ref })
      retry.current.payload = ''
      show(view)
      setNotice(t('تم الحفظ', 'Saved'))
      await read()
      if (buying)
        await reload().catch(() =>
          setProblem(
            t(
              'تم التوريد. حدّث الصفحة لرؤية الرصيد الجديد.',
              'Purchase saved. Refresh to see stock.',
            ),
          ),
        )
    } catch (e) {
      setProblem(error(e))
    } finally {
      setSaving(false)
    }
  }
  const money = (n: number, sign = false) => (
    <span className={sign ? (n > 0 ? ui.in : n < 0 ? ui.out : '') : ''}>
      <bdi dir="ltr">
        {sign && n > 0 ? '+' : ''}
        {format.format(n === 0 ? 0 : n / 100)}
      </bdi>{' '}
      <small>{t('ج.م', 'EGP')}</small>
    </span>
  )
  const actions: Record<string, string> = {
    deposit: t('إضافة أموال', 'Add funds'),
    expense: t('تسجيل مصروف', 'Expense'),
    supplier: t('إضافة مورد', 'New supplier'),
    customer: t('إضافة عميل', 'New customer'),
    pay: t('سداد', 'Pay'),
    receive: t('تحصيل', 'Collect'),
    payable: t('تسجيل دين علينا', 'New payable'),
    receivable: t('تسجيل دين لينا', 'New receivable'),
    purchase: t('توريد بضاعة', 'Receive stock'),
    web: t('تحصيل طلب المتجر', 'Order collected'),
    pos: t('بيع من الكاشير', 'POS sale'),
    web_return: t('مرتجع متجر', 'Store refund'),
    pos_return: t('مرتجع كاشير', 'POS refund'),
  }
  const cards = [
    {
      label: t('المتاح لدينا', 'Available funds'),
      action: t('إدارة الخزينة', 'Treasury'),
      amount: book?.balance,
      icon: Wallet,
      key: 'cash',
    },
    {
      label: t('ديون لينا', 'Receivables'),
      action: t('حسابات العملاء', 'Customers'),
      amount: book && sum(book.customers),
      icon: ArrowDownLeft,
      key: 'customers',
    },
    {
      label: t('ديون علينا', 'Payables'),
      action: t('حسابات الموردين', 'Suppliers'),
      amount: book && -sum(book.suppliers),
      icon: ArrowUpRight,
      key: 'suppliers',
    },
    {
      label: t('إجمالي المخزون', 'Total inventory'),
      action: t('إدارة المخزون', 'Manage inventory'),
      amount: items.reduce((n, i) => n + i.stockValue, 0),
      icon: Box,
      key: 'inventory',
    },
  ]
  const Arrow = t('ar', 'en') === 'ar' ? ChevronLeft : ChevronRight
  const cash = t('الخزينة', 'Treasury')
  const sources: Record<string, [string, typeof Store]> = {
    web: [t('متجري', 'Store'), Store],
    pos: [t('الكاشير', 'POS'), ScanLine],
    customer: [t('العملاء', 'Customers'), Users],
    supplier: [t('الموردون', 'Suppliers'), Truck],
    deposit: [cash, Wallet],
    expense: [t('المصروفات', 'Expenses'), Wallet],
    purchase: [t('المشتريات', 'Purchases'), PackagePlus],
  }
  const buttons = (kinds: string[], who = '') =>
    kinds.map((k) => (
      <button
        type="button"
        disabled={disabled}
        key={k}
        onClick={() => show(view, k, who)}
      >
        {actions[k]}
      </button>
    ))
  return (
    <div className={ui.root}>
      <div className={ui.cards}>
        {cards.map(({ key, label, amount, icon: Icon, action }, i) => {
          const inner = (
            <>
              <div>
                <i>
                  <Icon size={18} />
                </i>
                {label}
              </div>
              <strong>
                {amount === undefined ? '—' : money(amount, i === 1 || i === 2)}
              </strong>
              <footer>
                {action}
                <Arrow size={15} />
              </footer>
            </>
          )
          return i === 3 ? (
            <a
              key={key}
              href={base + '?tab=inventory'}
              title={t('قيمة المخزون بالتكلفة', 'Inventory at cost')}
            >
              {inner}
            </a>
          ) : (
            <button
              key={key}
              disabled={!book || disabled}
              aria-pressed={view === key}
              onClick={() => show(view === key ? '' : key)}
            >
              {inner}
            </button>
          )
        })}
      </div>
      <div className={ui.buttons}>
        <button
          disabled={disabled || !book}
          onClick={() => show('cash', 'deposit')}
        >
          <Plus size={16} />
          {actions.deposit}
        </button>
        <button
          disabled={disabled || !book}
          onClick={() => show('cash', 'expense')}
        >
          <Minus size={16} />
          {actions.expense}
        </button>
        <button
          disabled={disabled || !book}
          onClick={() =>
            show('suppliers', book?.suppliers.length ? 'purchase' : 'supplier')
          }
        >
          <PackagePlus size={16} />
          {actions.purchase}
        </button>
      </div>
      {problem && (
        <p role="alert" className={ui.out}>
          {problem}
        </p>
      )}
      {notice && (
        <p role="status" className={ui.in}>
          {notice}
        </p>
      )}
      {view && book && (
        <section ref={editor} className={ui.box}>
          <header>
            <h2>{cards.find((c) => c.key === view)?.action}</h2>
            <button disabled={disabled} onClick={() => show('')}>
              {t('إغلاق', 'Close')}
            </button>
          </header>
          {!kind && (
            <div className={ui.body}>
              <div className={ui.buttons}>
                {buttons(
                  account
                    ? [vendor ? 'supplier' : 'customer']
                    : ['deposit', 'expense'],
                )}
              </div>
              {account &&
                people?.map((p) => (
                  <div key={p.id} className={ui.person}>
                    <b>
                      {p.name} · {money(vendor ? -p.balance : p.balance, true)}
                    </b>
                    <div className={ui.buttons}>
                      {buttons(
                        [
                          ...(vendor ? ['purchase'] : []),
                          vendor ? 'payable' : 'receivable',
                          ...(p.balance ? [vendor ? 'pay' : 'receive'] : []),
                        ],
                        p.id,
                      )}
                    </div>
                  </div>
                ))}
            </div>
          )}
          {kind && (
            <form key={kind} onSubmit={submit} className={ui.body}>
              <h3>
                {actions[kind]}{' '}
                {party && !buying
                  ? ' · ' + people?.find((p) => p.id === party)?.name
                  : ''}
              </h3>
              {buying && (
                <>
                  <label>
                    {t('المورد', 'Supplier')}
                    <select
                      required
                      value={party}
                      onChange={(e) => choose(e.target.value)}
                    >
                      <option value="">
                        {t('اختر المورد', 'Choose supplier')}
                      </option>
                      {people?.map((p) => (
                        <option value={p.id} key={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    {t('الصنف', 'Product')}
                    <select
                      aria-label={t('الصنف', 'Product')}
                      required
                      value={variant}
                      onChange={(e) => select(e.target.value)}
                    >
                      <option value="">{t('اختر الصنف', 'Choose item')}</option>
                      {items.map((i) => (
                        <option value={i.variant} key={i.variant}>
                          {i.name} {i.label} · {i.barcode}
                        </option>
                      ))}
                    </select>
                  </label>
                  {!items.length && (
                    <a href={base + '?tab=inventory'}>
                      {t('أضف صنفًا أولًا', 'Add an item first')}
                    </a>
                  )}
                  <label>
                    {t('الكمية', 'Quantity')}
                    <input
                      required
                      type="number"
                      inputMode="decimal"
                      value={qty}
                      min={(item?.step || 1) / 1000}
                      step={(item?.step || 1) / 1000}
                      onChange={(e) => count(e.target.value)}
                    />
                  </label>
                  <label>
                    {t('تكلفة الوحدة', 'Unit cost')}
                    <input
                      required
                      type="number"
                      inputMode="decimal"
                      value={cost}
                      min="0.01"
                      step="0.01"
                      onChange={(e) => price(e.target.value)}
                    />
                  </label>
                  <b>
                    {t('الإجمالي', 'Total')} {money(total)}
                  </b>
                </>
              )}
              {!creating && (
                <label>
                  {buying
                    ? t('المدفوع الآن (صفر للآجل)', 'Paid now (0 for credit)')
                    : t('المبلغ بالجنيه', 'Amount in EGP')}
                  <input
                    required
                    type="number"
                    name="amount"
                    inputMode="decimal"
                    step=".01"
                    min={buying ? 0 : 0.01}
                    max={buying ? total / 100 : undefined}
                  />
                </label>
              )}
              <label>
                {creating ? t('الاسم', 'Name') : t('البيان', 'Note')}
                <input
                  name="note"
                  maxLength={120}
                  required={creating || kind === 'expense'}
                  pattern=".*\S.*"
                />
              </label>
              <div className={ui.buttons}>
                <button disabled={disabled} type="submit">
                  {t('حفظ', 'Save')}
                </button>
                <button
                  disabled={disabled}
                  type="button"
                  onClick={() => show(view)}
                >
                  {t('إلغاء', 'Cancel')}
                </button>
              </div>
            </form>
          )}
        </section>
      )}
      <section className={ui.box}>
        <header>
          <h2>
            <History size={19} />
            {t('سجل الحركات', 'Transactions')}
          </h2>
          {book && (
            <div className={ui.today}>
              {t('اليوم', 'Today')}{' '}
              <span>
                {t('داخل', 'In')} {money(book.incoming, true)}
              </span>
              <span>
                {t('خارج', 'Out')} {money(-book.outgoing, true)}
              </span>
            </div>
          )}
        </header>
        <div className={ui.labels}>
          <span>{t('الحركة والوقت', 'Activity & time')}</span>
          <span>{t('المصدر', 'Source')}</span>
          <span>{t('داخل / خارج', 'Cash flow')}</span>
          <span>{t('المتاح بعدها', 'Balance after')}</span>
        </div>
        {book?.rows.map((r) => {
          const [source, Icon] =
            sources[r.kind.split('_')[0]] ||
            sources[
              ['receive', 'receivable'].includes(r.kind)
                ? 'customer'
                : 'supplier'
            ]
          return (
            <details key={r.seq} className={ui.row}>
              <summary>
                <div>
                  <b>{actions[r.kind]}</b>
                  <small>
                    {stamp.format(
                      new Date(r.created_at.replace(' ', 'T') + 'Z'),
                    )}{' '}
                    · #{r.seq}
                  </small>
                </div>
                <span className={ui.source}>
                  <Icon size={14} />
                  {source}
                </span>
                <b>{r.cash ? money(r.cash, true) : t('آجل', 'Credit')}</b>
                <div>
                  <span className={ui.after}>
                    {t('المتاح بعدها', 'Balance after')}{' '}
                  </span>
                  {money(r.balance)}
                </div>
              </summary>
              <div>
                {r.memo}{' '}
                {r.due !== 0 && (
                  <b>
                    {' '}
                    · {t('تغيّر الدين', 'Debt change')} {money(r.due)}
                  </b>
                )}{' '}
                <small dir="ltr">{r.ref}</small>
              </div>
            </details>
          )
        })}
        {book && !book.rows.length && (
          <p className={ui.body}>
            {t(
              'لا توجد حركات مسجلة لهذا الفرع.',
              'No entries for this branch.',
            )}
          </p>
        )}
        {book?.more && (
          <button
            className={ui.more}
            onClick={() => read(book.rows[book.rows.length - 1].seq)}
          >
            {t('عرض حركات أقدم', 'Older transactions')}
          </button>
        )}
      </section>
    </div>
  )
}
