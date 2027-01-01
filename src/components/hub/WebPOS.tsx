'use client'
import {
  ShiftManager,
  PaperSettings,
  Ticket,
  type Settings,
} from './FlowSettings'
import { Inventory, type InventoryItem, type Adjustment } from './FlowInventory'
import { useState, useEffect, useRef } from 'react'
import SaleHistory from './SaleHistory'
import {
  ShoppingCart,
  Boxes,
  Package,
  Settings2,
  Barcode,
  Plus,
  Minus,
  RefreshCw,
  Store,
  ReceiptText,
  PackagePlus,
} from 'lucide-react'
import dynamic from 'next/dynamic'
import Accounts from './Accounts'
import FlowProducts from './FlowProducts'
import FlowConnections from './FlowConnections'

const BarcodeLabels = dynamic(() => import('./BarcodeLabels'), { ssr: false })

type Link = {
  id: string
  branch: string
  store_id: string
  warehouse_id: string | null
  closed_at: number | null
}
type Stock = InventoryItem & {
  variant: string
  name: string
  label: string
  barcode: string
  step: number
  available: number
  price: number
}
type Line = { variant: string; qty: number; price: number }
export type Receipt = {
  reference: string
  lines: string
  subtotal: number
  discount: number
  paid: number
  created_at: string
  method: string
}
type Till = Settings & {
  max: number
  shift?: {
    plan_id: string | null
    plan_name: string | null
    id: string
    closed_at: string | null
    balance: number
  }
  items: Stock[]
  adjustments: Adjustment[]
  last?: Receipt
}
type Sale = {
  action: 'checkout'
  print?: boolean
  id: string
  shift: string
  lines: Line[]
  reference: string
  method: 'cash'
  discount: number
  paid: number
}
async function api(path: string, body?: object) {
  const r = await fetch('/api/' + path, {
    method: body ? 'POST' : 'GET',
    headers: { 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
    cache: 'no-store',
  })
  const data = await r.json()
  if (!r.ok) throw Error(data.error || 'failed')
  return data
}
const fetchHistory = (body: object) => api('hub/flow-pos', body)
const field =
  'min-w-0 w-full rounded-xl border border-slate-300 bg-transparent px-3 py-3 dark:border-slate-600'
const card =
  'rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:bg-slate-900 dark:border-slate-700'
const primary =
  'inline-flex justify-center items-center gap-2 rounded-xl bg-cyan-400 px-5 py-3 font-bold text-slate-950 hover:bg-cyan-300 disabled:opacity-50'
export default function WebPOS({
  ar,
  tab,
  store,
}: {
  ar: boolean
  tab?: string
  store?: string
}) {
  const base = '/' + (ar ? 'ar' : 'en') + '/hub/systems'
  const fromStore = tab === 'store-stock' || tab === 'store-products'
  const screen =
    tab === 'store-stock'
      ? 'inventory'
      : tab === 'store-products'
        ? 'products'
        : tab || 'overview'
  const t = (a: string, b: string) => (ar ? a : b)
  const money = (x: number) => (x / 100).toFixed(2) + t(' ج.م', ' EGP')
  const [links, setLinks] = useState<Link[]>([]),
    [id, select] = useState('')
  const [warehouses, setWarehouses] = useState<
    { id: string; name: string; store_id: string }[]
  >([])
  const [till, setTill] = useState<Till>(),
    [choices, setChoices] = useState<
      { id: string; name: string; price: number }[]
    >([])
  const [busy, setBusy] = useState(true),
    [ready, setReady] = useState(false),
    [error, setError] = useState(''),
    [info, setInfo] = useState('')
  const [cart, setCart] = useState<Line[]>([]),
    [q, search] = useState(''),
    [cash, setCash] = useState(''),
    [pending, setPending] = useState<Sale>()
  const [receipt, setReceipt] = useState<Receipt>(),
    [adding, setAdding] = useState(false),
    [closing, setClosing] = useState(false)
  const [newItem, setNewItem] = useState(false)
  const [barcode, setBarcode] = useState('')
  const [printJob, setPrintJob] = useState<Receipt>()
  const [historyVersion, refreshHistory] = useState(0)
  const scanner = useRef<HTMLInputElement>(null)
  const selling = useRef(false)
  const cashKeys = useRef({ last: 0, count: 0 })
  const [choice, choose] = useState('')
  const [width, setWidth] = useState(58)
  const printKey = 'flow-paper-' + id
  useEffect(() => {
    try {
      const n = Number(localStorage.getItem(printKey))
      setWidth(Number.isInteger(n) && n >= 40 && n <= 112 ? n : 58)
    } catch {
      setWidth(58)
    }
  }, [printKey])
  const [panel, setPanel] = useState('')
  const [stockVersion, updateStock] = useState(0)
  const branch = links.find((l) => l.id === id)
  const open = till?.shift && !till.shift.closed_at
  const canSell = !!open || till?.plans.length === 0
  const plan = till?.plans.find(
    (p) => p.id === (open ? till?.shift?.plan_id : choice),
  )
  const shiftMessages: Record<string, string> = {
    inventory_reserved: t(
      'الكمية أقل من المحجوز للطلبات',
      'Count is below reservations',
    ),
    inventory_changed: t(
      'بيانات الصنف اتغيّرت. حدّث الفرع وراجع القيم.',
      'Item changed. Refresh and review the values.',
    ),
    pricing_invalid: t(
      'راجع سعر البيع والربح المستهدف.',
      'Check the price and profit target.',
    ),
    inventory_invalid: t(
      'راجع الكمية ووحدة الصنف والسبب',
      'Check quantity, unit and reason',
    ),
    inventory_same: t('لا يوجد فرق جرد', 'No count difference'),
    shift_invalid: t(
      'راجع الاسم والمواعيد. لازم وقت البداية والنهاية يكونوا مختلفين.',
      'Check the name and times. Start and end must differ.',
    ),
    shift_hours: t(
      'خارج موعد الوردية. راجع الجدول وأقفل أي وردية منتهية.',
      'Outside shift hours. Close any expired shift.',
    ),
    shift_password: t(
      'كلمة مرور الوردية غير صحيحة.',
      'Incorrect shift password.',
    ),
    shift_select: t('اختار وردية من الجدول.', 'Select a shift.'),
    shift_wait: t(
      'انتظر دقيقة قبل إعادة المحاولة.',
      'Try again in one minute.',
    ),
    shift_length: t(
      'اكتب كلمة مرور من ٦ أحرف على الأقل للحماية.',
      'Use at least six characters for protection.',
    ),
    shift_changed: t(
      'حدّث الجدول. لا يمكن تغيير الوردية المفتوحة نفسها.',
      'Refresh and close any open shift before editing.',
    ),
    shift_overlap: t(
      'الاسم مكرر أو المواعيد متداخلة.',
      'Duplicate name or overlapping hours.',
    ),
    already_open: t(
      'الوردية مفتوحة بالفعل. حدّث البيانات.',
      'Shift already open. Refresh.',
    ),
  }
  const [rebate, setRebate] = useState('')
  const [percent, setPercent] = useState(false)
  const subtotal = cart.reduce(
    (a, l) => a + Math.round((l.qty * l.price) / 1000),
    0,
  )
  const limit = till?.max || 0
  const units = Math.round(Number(rebate) * 100)
  const discount = percent ? Math.floor((subtotal * units) / 10000) : units
  const invalidDiscount =
    !Number.isSafeInteger(units) ||
    units < 0 ||
    (percent && units > limit * 100) ||
    discount * 100 > subtotal * limit
  const total = subtotal - (invalidDiscount ? 0 : discount)
  const paid = cash ? Math.round(Number(cash) * 100) : total
  async function run(fn: () => Promise<void>) {
    setBusy(true)
    setError('')
    setInfo('')
    try {
      await fn()
    } catch (e) {
      const msg = e instanceof Error ? e.message : ''
      if (Object.hasOwn(shiftMessages, msg)) {
        setError(shiftMessages[msg])
        return
      }
      setError(
        msg === 'discount_denied'
          ? t(
              'تغيّرت صلاحية الخصم. راجع الفاتورة وأعد المحاولة.',
              'Discount permission changed. Review the sale.',
            )
          : msg === 'conflict'
            ? t(
                'راجع الباركود والرصيد ثم حدّث البيانات.',
                'Check barcode and stock, then refresh.',
              )
            : msg === 'price_changed' || msg === 'flow_stock_unavailable'
              ? t(
                  'تغير السعر أو الرصيد. حدّث الأصناف وأعد الاختيار.',
                  'Price or stock changed. Refresh and reselect.',
                )
              : msg === 'disabled'
                ? t('تتبّع المخزون معطل في المتجر.', 'Stock tracking disabled.')
                : t(
                    'تعذّر إتمام العملية. راجع الاتصال وحدّث البيانات.',
                    'Could not complete. Check your connection and refresh.',
                  ),
      )
    } finally {
      setBusy(false)
    }
  }
  async function load(next = id, expectedRevision?: string) {
    const data = await api('hub/flow-connections')
    const list: Link[] = data.history.filter((x: Link) => !x.closed_at)
    const link =
      list.find((x) => x.id === next) ||
      list.find((x) => x.store_id === store) ||
      list[0]
    setLinks(list)
    setWarehouses(data.warehouses)
    select(link?.id || '')
    setReady(true)
    if (link?.id !== id) {
      setRebate('')
      setCash('')
      setCart([])
      setReceipt(undefined)
      setClosing(false)
      setAdding(false)
      search('')
      setBarcode('')
      setTill(undefined)
    }
    if (!link?.warehouse_id) return
    const saved = sessionStorage.getItem('sale-' + link.id)
    setPending(saved ? JSON.parse(saved) : undefined)
    const state = await api('hub/flow-pos', { action: 'state', id: link.id })
    if (expectedRevision && state.revision !== expectedRevision)
      throw Error('shift_changed')
    setTill(state)
    choose(
      state.plans.find((p: Settings['plans'][number]) => p.available)?.id ||
        state.plans[0]?.id ||
        '',
    )
    const options = await api('hub/flow-setup', {
      action: 'choices',
      id: link.id,
    })
    setChoices(options.choices)
  }
  useEffect(() => {
    if (tab)
      void run(() =>
        load(
          fromStore &&
            store &&
            branch?.store_id !== store &&
            !cart.length &&
            !pending
            ? ''
            : id,
        ),
      )
  }, [tab])
  function adjust(item: Stock, delta: number) {
    const qty = (cart.find((l) => l.variant === item.variant)?.qty || 0) + delta
    if (qty > item.available)
      return setError(t('الكمية أكبر من المتاح', 'Insufficient stock'))
    setError('')
    setReceipt(undefined)
    if (qty <= 0 && cart.length === 1) {
      setRebate('')
      setCash('')
    }
    setCart([
      ...cart.filter((l) => l.variant !== item.variant),
      ...(qty > 0 ? [{ variant: item.variant, qty, price: item.price }] : []),
    ])
  }
  async function sell(print = true) {
    const op: Sale = pending || {
      action: 'checkout',
      id,
      shift: open ? till!.shift!.id : '',
      print,
      lines: cart,
      method: 'cash',
      paid,
      discount,
      reference: 'pos-' + crypto.randomUUID(),
    }
    const key = 'sale-' + id
    sessionStorage.setItem(key, JSON.stringify(op))
    setPending(op)
    try {
      const result = await api('hub/flow-pos', op)
      setReceipt(undefined)
      if (op.print !== false) setPrintJob(result.receipt)
      setInfo(t('تم تسجيل البيع', 'Sale recorded'))
      refreshHistory((v) => v + 1)
      setRebate('')
      setCash('')
      setCart([])
      search('')
    } catch (e) {
      if (
        !(e instanceof Error) ||
        ![
          'discount_denied',
          'invalid',
          'price_changed',
          'flow_stock_unavailable',
          'shift_closed',
          'shift_hours',
          'shift_select',
          'forbidden',
        ].includes(e.message)
      )
        throw e
      sessionStorage.removeItem(key)
      setPending(undefined)
      setRebate('')
      setCash('')
      setCart([])
      await load()
      throw e
    }
    sessionStorage.removeItem(key)
    setPending(undefined)
    await load()
  }
  const blocked =
    busy ||
    !!pending ||
    !cart.length ||
    !canSell ||
    closing ||
    invalidDiscount ||
    !Number.isSafeInteger(paid) ||
    paid < total ||
    !!printJob
  function checkout(print: boolean) {
    if (blocked || selling.current) return
    selling.current = true
    void run(() => sell(print)).finally(() => {
      selling.current = false
      scanner.current?.focus({ preventScroll: true })
    })
  }
  function scan(raw: string, creating = false) {
    const code = raw.trim()
    if (!code || busy || closing || pending) return
    const item = till?.items.find((i) => i.barcode === code)
    if (item) {
      if (creating || !canSell) {
        setInfo(t('الصنف موجود بالفعل · ', 'Already in stock · ') + item.name)
        search(code)
      } else {
        adjust(item, item.step)
        search('')
      }
      return
    }
    if (creating) return
    if (code.length > 100) {
      setError(t('الباركود أطول من المسموح', 'Barcode too long'))
      return
    }
    setBarcode(code)
    setAdding(true)
    setNewItem(true)
    search('')
    setInfo(
      t(
        'الباركود غير مسجل. أكمل بيانات الصنف لإضافته.',
        'Unknown barcode. Complete the product details to add it.',
      ),
    )
  }
  const wh = warehouses.filter(
    (w) =>
      w.store_id === branch?.store_id &&
      !links.some((l) => l.warehouse_id === w.id),
  )
  const products =
    till?.items.filter((i) =>
      [i.name, i.label, i.barcode]
        .join(' ')
        .toLowerCase()
        .includes(q.trim().toLowerCase()),
    ) || []
  const productsUrl =
    '/' + (ar ? 'ar' : 'en') + '/hub/stores?view=store_owner&tab=products'
  const openingForm = branch && (
    <form
      key={id}
      className="grid gap-3 rounded-xl bg-slate-100 p-4 dark:bg-slate-800"
      onSubmit={(e) => {
        e.preventDefault()
        if (
          barcode.trim() &&
          till?.items.some((item) => item.barcode === barcode.trim())
        ) {
          setError(t('الباركود مسجل لصنف آخر', 'Barcode already in use'))
          return
        }
        const data = new FormData(e.currentTarget)
        void run(async () => {
          let product = data.get('product')
          if (!product) {
            const r = await api('store/products', {
              store_id: branch.store_id,
              name: String(data.get('name')).trim(),
              price: Number(data.get('price')),
              images: [],
              dedupe: true,
            })
            product = r.product.id
          }
          try {
            await api('hub/flow-setup', {
              id,
              action: 'opening',
              product,
              qty: Number(data.get('qty')),
              cost: Math.round(Number(data.get('cost')) * 100),
              barcode: barcode.trim(),
            })
          } finally {
            await load()
          }
          setAdding(false)
          setBarcode('')
          search('')
          scanner.current?.focus()
        })
      }}
    >
      <strong>{t('الرصيد الافتتاحي للصنف', 'Opening stock')}</strong>
      {choices.length > 0 && (
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={newItem}
            onChange={(e) => setNewItem(e.target.checked)}
          />
          {t(
            'إضافة منتج جديد بدلًا من ربط منتج موجود',
            'Create a new product instead of linking an existing one',
          )}
        </label>
      )}
      {choices.length > 0 && !newItem ? (
        <label>
          {t('اختر منتجًا من متجري', 'Choose a store product')}
          <select className={field} name="product">
            {choices.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} · {p.price}
              </option>
            ))}
          </select>
        </label>
      ) : (
        <>
          <p>
            {t(
              'هيتم نشر المنتج في متجري وتفعيل تتبّع المخزون بالكميات اللي هتدخلها.',
              'Publishes the product to your store and enables stock tracking.',
            )}
          </p>
          <input
            className={field}
            name="name"
            placeholder={t('اسم الصنف', 'Product name')}
            required
            pattern=".*\S.*"
            maxLength={200}
          />
          <label>
            {t('سعر البيع', 'Sale price')}
            <input
              name="price"
              className={field}
              type="number"
              step="0.01"
              min="0.01"
              required
            />
          </label>
        </>
      )}
      <div className="grid grid-cols-2 gap-3">
        <label>
          {t('عدد القطع', 'Pieces')}
          <input
            className={field}
            type="number"
            min="1"
            max="1000000"
            required
            name="qty"
          />
        </label>
        <label>
          {t('تكلفة القطعة', 'Unit cost')}
          <input
            className={field}
            type="number"
            step="0.01"
            min="0"
            required
            name="cost"
          />
        </label>
      </div>
      <input
        name="barcode"
        value={barcode}
        onChange={(e) => setBarcode(e.currentTarget.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault()
            scan(e.currentTarget.value, true)
          }
        }}
        maxLength={100}
        className={field}
        placeholder={t('باركود اختياري', 'Optional barcode')}
      />
      <button disabled={busy} className={primary}>
        {choices.length && !newItem
          ? t('تفعيل التتبّع وحفظ الرصيد', 'Track and save stock')
          : t('نشر المنتج وحفظ الرصيد', 'Publish and save stock')}
      </button>
      <a href={productsUrl} className="underline">
        {t('إدارة المنتجات في متجري', 'Manage store products')}
      </a>
    </form>
  )
  const pos = screen === 'pos' || !!pending
  const inventory = screen === 'inventory' && !pending
  const home = screen === 'overview' && !pending
  const labels = screen === 'labels' && !pending
  const catalog = screen === 'products' && !pending
  useEffect(() => {
    if (
      !pos ||
      !tab ||
      busy ||
      pending ||
      adding ||
      closing ||
      !scanner.current
    )
      return
    function enter(e: KeyboardEvent) {
      if (
        e.isComposing ||
        e.defaultPrevented ||
        e.ctrlKey ||
        e.altKey ||
        e.metaKey ||
        !scanner.current?.getClientRects().length ||
        document.querySelector('dialog[open], [aria-modal="true"]')
      )
        return
      if (
        e.target !== document.body &&
        !(
          e.target instanceof HTMLButtonElement &&
          e.target.hasAttribute('data-pos-product')
        )
      )
        return
      if (e.key.length === 1 && e.key.trim()) {
        e.preventDefault()
        scanner.current.focus({ preventScroll: true })
        search(e.key)
      } else if (
        e.key === 'Enter' &&
        e.target === document.body &&
        !e.repeat &&
        !scanner.current.value
      ) {
        e.preventDefault()
        checkout(true)
      }
    }
    document.addEventListener('keydown', enter)
    return () => document.removeEventListener('keydown', enter)
  })
  const shortcuts = [
    { key: 'pos', label: t('الكاشير', 'Cashier'), icon: Barcode },
    { key: 'inventory', label: t('المخزون', 'Inventory'), icon: Boxes },
    { key: 'products', label: t('المنتجات', 'Products'), icon: Package },
  ]
  return (
    <div
      className="space-y-4 text-sm max-sm:[&_input]:text-base max-sm:[&_select]:text-base"
      data-flow-screen={pos ? 'pos' : screen}
    >
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-sky-700 dark:text-cyan-300">
            <Store size={18} />
            {home ? (
              t('دعيدر فلو', 'Daidar Flow')
            ) : (
              <a href={base} className="underline">
                {t('الحسابات', 'Accounts')}
              </a>
            )}{' '}
            {branch && ' · ' + branch.branch}
          </div>
          <h1
            className={
              home
                ? 'sr-only md:not-sr-only md:mt-2 md:text-2xl md:font-black'
                : 'mt-2 text-xl font-black sm:text-2xl'
            }
          >
            {pos
              ? t('نقطة البيع', 'Point of sale')
              : inventory
                ? t('إدارة المخزون', 'Manage inventory')
                : home
                  ? t('الحسابات', 'Accounts')
                  : labels
                    ? t('ملصقات الباركود', 'Barcode labels')
                    : catalog
                      ? t('المنتجات والأسعار', 'Products & pricing')
                      : t('الإعدادات', 'Settings')}
          </h1>
        </div>
        <nav
          aria-label={t('أقسام الحسابات', 'Account sections')}
          className="order-last grid w-full grid-cols-3 gap-1 rounded-2xl border border-slate-200 bg-white p-1 dark:border-slate-700 dark:bg-slate-900 lg:order-none lg:ms-auto lg:w-auto"
        >
          {shortcuts.map(({ key, label, icon: Icon }) => {
            const active = key === (pending ? 'pos' : screen)
            const locked = !!pending && !active
            return (
              <a
                key={key}
                href={locked ? undefined : base + '?tab=' + key}
                aria-current={active ? 'page' : undefined}
                aria-disabled={locked || undefined}
                className={
                  'inline-flex min-h-11 items-center justify-center gap-1 rounded-xl px-1 text-xs font-bold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-600 sm:gap-2 sm:px-4 sm:text-sm ' +
                  (active
                    ? 'bg-cyan-400 text-slate-950'
                    : locked
                      ? 'cursor-not-allowed opacity-50'
                      : 'hover:bg-cyan-50 dark:hover:bg-slate-800')
                }
              >
                <Icon size={17} aria-hidden className="max-[360px]:hidden" />
                {label}
                {key === 'pos' && cart.length > 0 && (
                  <span className="rounded-full bg-slate-900 px-1.5 text-xs text-white">
                    {cart.length}
                  </span>
                )}
              </a>
            )
          })}
        </nav>
        <div className="flex max-w-full flex-wrap items-center gap-1 sm:gap-2">
          {screen !== 'settings' && !labels && !pending && (
            <a
              href={base + '?tab=settings'}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl border px-3"
            >
              <Settings2 size={17} aria-hidden />
              <span className="sr-only sm:not-sr-only">
                {t('الإعدادات', 'Settings')}
              </span>
            </a>
          )}
          {links.length > 1 && (
            <select
              aria-label={t('الفرع', 'Branch')}
              className="max-w-full rounded-lg bg-slate-800 p-2 text-white"
              value={id}
              disabled={busy || !!pending || !!cart.length}
              onChange={(e) => void run(() => load(e.target.value))}
            >
              {links.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.branch}
                </option>
              ))}
            </select>
          )}
          {pos && open && (
            <button
              className="min-h-11 rounded-xl border px-2 text-xs sm:px-4 sm:text-sm"
              disabled={busy || !!pending || !!cart.length}
              onClick={() => setClosing(!closing)}
            >
              {closing ? t('رجوع', 'Back') : t('إقفال الوردية', 'Close shift')}
            </button>
          )}
          <button
            disabled={busy}
            onClick={() => {
              if (catalog)
                window.dispatchEvent(new Event('daidar-refresh-products'))
              void run(() => load())
            }}
            aria-label={t('تحديث', 'Refresh')}
            className="p-3"
          >
            <RefreshCw size={18} className={busy ? 'animate-spin' : ''} />
          </button>
        </div>
      </header>
      {error && (
        <p role="alert" className="rounded-xl bg-red-50 p-4 text-red-800">
          {error}
        </p>
      )}
      {info && (
        <p
          role="status"
          className="rounded-xl bg-emerald-50 p-4 text-emerald-900"
        >
          {info}
        </p>
      )}
      {ready && !branch && (
        <FlowConnections ar={ar} onConnected={() => void run(() => load())} />
      )}
      {branch && !branch.warehouse_id && (
        <form
          className={card + ' space-y-4'}
          onSubmit={(e) => {
            e.preventDefault()
            const data = new FormData(e.currentTarget)
            void run(async () => {
              await api('hub/flow-setup', {
                id,
                action: 'prepare',
                warehouse: data.get('warehouse'),
              })
              await load()
            })
          }}
        >
          <h2 className="text-lg font-bold">
            {t('جهّز مخزن الفرع', 'Set up branch stock')}
          </h2>
          {wh.length ? (
            <select name="warehouse" className={field}>
              {wh.map((w) => (
                <option value={w.id} key={w.id}>
                  {w.name}
                </option>
              ))}
            </select>
          ) : (
            <p>
              {t(
                'هننشئ مخزن باسم الفرع بدون أي أرصدة. أضف الكميات الفعلية قبل البيع.',
                'Create an empty branch warehouse, then record actual quantities.',
              )}
            </p>
          )}
          <button className={primary} disabled={busy}>
            {wh.length
              ? t('ربط المخزن', 'Link warehouse')
              : t('إنشاء مخزن الفرع', 'Create branch warehouse')}
          </button>
        </form>
      )}
      {branch?.warehouse_id && till && (
        <>
          {home && (
            <Accounts
              key={id}
              id={id}
              base={base}
              items={till.items}
              t={t}
              busy={busy}
              api={api}
              reload={load}
            />
          )}
          {fromStore && store && branch.store_id !== store ? (
            <p role="alert">
              {t(
                'اختار فرعًا مرتبطًا بمتجرك أو اربط المتجر من الإعدادات.',
                'Select a branch linked to this store or link it from settings.',
              )}
            </p>
          ) : labels ? (
            <BarcodeLabels
              key={id}
              branch={id}
              shop={till.shop.name}
              items={till.items}
              t={t}
              base={base}
              busy={busy}
            />
          ) : catalog ? (
            <FlowProducts
              key={id}
              link={id}
              store={branch.store_id}
              t={t}
              base={base}
              updated={() => {
                void run(() => load(id))
              }}
            />
          ) : (
            inventory && (
              <>
                <div className="flex flex-wrap gap-3 items-center justify-between">
                  <div>
                    <strong>
                      {t('إجمالي المخزون', 'Total inventory')} ·{' '}
                      <bdi>
                        {money(
                          till.items.reduce((n, i) => n + i.stockValue, 0),
                        )}
                      </bdi>
                    </strong>{' '}
                    {t('بالتكلفة', 'at cost')}
                  </div>
                  <div className="flex flex-wrap items-center gap-2 max-sm:w-full max-sm:[&>*]:grow max-sm:[&>*]:px-2 max-sm:[&>*]:text-center max-sm:[&>*]:text-xs">
                    <button
                      className={primary}
                      disabled={busy}
                      onClick={() => {
                        setBarcode('')
                        setAdding(!adding)
                      }}
                    >
                      <PackagePlus size={17} />
                      {adding
                        ? t('إغلاق الإضافة', 'Cancel')
                        : t('إضافة صنف', 'Add product')}
                    </button>
                    <a
                      href={base + '?tab=products'}
                      className="rounded-xl border p-3"
                    >
                      {t('تعديل المنتجات والأسعار', 'Edit products & prices')}
                    </a>
                    <a
                      href={base + '?tab=labels'}
                      className="inline-flex items-center justify-center gap-2 rounded-xl border p-3 font-bold"
                    >
                      <Barcode size={18} />
                      {t('ملصقات الباركود', 'Barcode labels')}
                    </a>
                  </div>
                </div>
                {adding && openingForm}
                <Inventory
                  key={id}
                  version={stockVersion}
                  items={till.items}
                  history={till.adjustments}
                  warehouse={
                    warehouses.find((w) => w.id === branch.warehouse_id)
                      ?.name || branch.branch
                  }
                  t={t}
                  busy={busy || !!pending}
                  error={panel === 'stock' ? error : ''}
                  notice={panel === 'stock' ? info : ''}
                  save={(payload) =>
                    run(async () => {
                      setPanel('stock')
                      await api('hub/flow-pos', { id, ...payload })
                      await load()
                      updateStock((v) => v + 1)
                      setInfo(
                        payload.action === 'count'
                          ? t('تم تسجيل فرق الجرد', 'Count recorded')
                          : payload.action === 'pricing'
                            ? t(
                                'تم حفظ السعر والربح المستهدف',
                                'Price and target saved',
                              )
                            : t('تم حفظ حد التنبيه', 'Alert saved'),
                      )
                    })
                  }
                />
              </>
            )
          )}
          {(pos || screen === 'settings') && (
            <div className="grid items-start gap-3 lg:grid-cols-2">
              <ShiftManager
                key={id}
                data={till}
                active={open ? till.shift?.plan_id : undefined}
                feedback={panel === 'shift' ? error : ''}
                busy={busy || !!pending}
                t={t}
                save={(payload) =>
                  run(async () => {
                    setPanel('shift')
                    const saved = await api('hub/flow-pos', { id, ...payload })
                    await load(id, saved.revision)
                    setInfo(t('تم تحديث جدول الورديات', 'Schedule updated'))
                  })
                }
              />
              <PaperSettings
                width={width}
                t={t}
                setWidth={(n) => {
                  setWidth(n)
                  try {
                    localStorage.setItem(printKey, String(n))
                  } catch {
                    setError(
                      t('تعذر حفظ المقاس على الجهاز', 'Unable to save locally'),
                    )
                  }
                }}
              />
            </div>
          )}
          {screen === 'settings' && !pending && (
            <FlowConnections
              ar={ar}
              onConnected={() => void run(() => load())}
            />
          )}
          {pos &&
            (pending ? (
              <button
                disabled={busy}
                className={primary}
                onClick={() => void run(sell)}
              >
                {t(
                  'تحقق من البيع المعلّق وأعد المحاولة بنفس الفاتورة',
                  'Retry pending sale with same reference',
                )}
              </button>
            ) : (
              <>
                {(!open || closing) && (
                  <form
                    key={String(closing)}
                    className={card + ' flex flex-wrap items-end gap-3'}
                    onSubmit={(e) => {
                      e.preventDefault()
                      const password = new FormData(e.currentTarget).get(
                        'shiftPassword',
                      )
                      const amount = Math.round(
                        Number(new FormData(e.currentTarget).get('amount')) *
                          100,
                      )
                      void run(async () => {
                        const r = await api('hub/flow-pos', {
                          id,
                          plan: plan?.id,
                          password,
                          action: closing ? 'close' : 'open',
                          amount,
                          shift: till.shift?.id,
                        })
                        if (closing)
                          setInfo(
                            t('فرق الدرج ', 'Drawer difference ') +
                              money(amount - r.expected),
                          )
                        setClosing(false)
                        await load()
                      })
                    }}
                  >
                    {!closing && (
                      <div className="w-full rounded-xl bg-cyan-50 p-3 text-sm text-cyan-950 dark:bg-cyan-950 dark:text-cyan-100">
                        <strong>
                          {canSell
                            ? t(
                                'البيع بدون وردية متاح',
                                'You can sell without a shift',
                              )
                            : t(
                                'ابدأ البيع بفتح الوردية',
                                'Open a shift to start selling',
                              )}
                        </strong>
                        <p>
                          {canSell
                            ? t(
                                'كل عملية بتتسجل في سجل المبيعات. افتح وردية لو عايز تتابع رصيد الدرج.',
                                'Every sale is recorded. Open a shift to reconcile drawer cash.',
                              )
                            : t(
                                'اكتب النقدية الموجودة في الدرج فقط. لو الدرج فاضي سيبها صفر، وبعد الفتح اختار صنف أو امسح الباركود.',
                                'Enter the cash already in the drawer, or leave zero. Then select a product or scan its barcode.',
                              )}
                        </p>
                      </div>
                    )}
                    {!open && till.plans.length > 0 && (
                      <label className="min-w-44 flex-1">
                        {t('الوردية', 'Shift')}
                        <select
                          className={field}
                          value={choice}
                          onChange={(e) => choose(e.target.value)}
                        >
                          {till.plans.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.name} · {p.start} – {p.end}
                            </option>
                          ))}
                        </select>
                      </label>
                    )}
                    {(closing ? plan?.lockClose : plan?.lockOpen) && (
                      <label className="min-w-44 flex-1">
                        {t('كلمة مرور الوردية', 'Shift password')}
                        <input
                          className={field}
                          key={plan?.id}
                          name="shiftPassword"
                          type="password"
                          autoComplete="off"
                          required
                          maxLength={128}
                        />
                      </label>
                    )}
                    <label className="flex-1 space-y-2 min-w-44">
                      <strong>
                        {closing
                          ? t('النقدية الفعلية عند الإقفال', 'Cash counted')
                          : t('رصيد الدرج عند البداية', 'Opening cash')}
                      </strong>
                      <input
                        name="amount"
                        defaultValue={closing ? undefined : 0}
                        className={field}
                        type="number"
                        required
                        min="0"
                        step="0.01"
                        placeholder="0.00"
                      />
                    </label>
                    <button className={primary} disabled={busy}>
                      {closing
                        ? t('تأكيد الإقفال', 'Confirm close')
                        : t('فتح الوردية', 'Open shift')}
                    </button>
                  </form>
                )}

                {open && !closing && (
                  <div
                    className={
                      card +
                      ' flex flex-wrap items-center justify-between gap-2'
                    }
                  >
                    <strong className="text-emerald-700 dark:text-emerald-300">
                      {t('● الوردية مفتوحة', '● Shift open')}{' '}
                      {till.shift?.plan_name}{' '}
                      {plan && (
                        <bdi>
                          {plan.start} – {plan.end}
                        </bdi>
                      )}
                    </strong>
                    <span>
                      {t('رصيد الدرج المتوقع', 'Expected cash')} ·{' '}
                      {money(till.shift!.balance)}
                    </span>
                  </div>
                )}
                <div className="grid items-start gap-4 lg:grid-cols-[1fr_340px]">
                  <section className={card + ' min-w-0 space-y-4'}>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h2 className="text-lg font-black">
                        {t('الأصناف', 'Products')} · {till.items.length}
                      </h2>
                      <button
                        className="flex items-center gap-2 font-bold text-sky-700 dark:text-cyan-300"
                        onClick={() => {
                          setBarcode('')
                          setAdding(!adding)
                        }}
                      >
                        <PackagePlus size={18} />
                        {t('إضافة صنف', 'Add product')}
                      </button>
                    </div>
                    {(adding || !till.items.length) && openingForm}
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        className="rounded-lg p-2 text-cyan-700 focus:ring-2"
                        aria-label={t(
                          'تركيز قارئ الباركود',
                          'Focus barcode scanner',
                        )}
                        onClick={() => scanner.current?.focus()}
                      >
                        <Barcode />
                      </button>
                      <input
                        className={field}
                        aria-label={t(
                          'ابحث بالاسم أو امسح الباركود',
                          'Search or scan barcode',
                        )}
                        ref={scanner}
                        autoComplete="off"
                        value={q}
                        placeholder={t(
                          'ابحث بالاسم أو امسح الباركود',
                          'Search or scan barcode',
                        )}
                        onChange={(e) => search(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key !== 'Enter' || e.nativeEvent.isComposing)
                            return
                          e.preventDefault()
                          // The scanner terminator only adds a line. A separate Enter pays.
                          if (e.repeat) return
                          if (e.currentTarget.value.trim())
                            scan(e.currentTarget.value)
                          else if (!adding) checkout(true)
                        }}
                      />
                    </div>
                    {!products.length && q && (
                      <p>{t('لا توجد أصناف مطابقة', 'No matching products')}</p>
                    )}
                    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                      {products.map((item) => (
                        <button
                          key={item.variant}
                          data-pos-product
                          disabled={
                            busy ||
                            !canSell ||
                            closing ||
                            item.available < item.step
                          }
                          onClick={() => {
                            adjust(item, item.step)
                            if (window.matchMedia('(pointer:fine)').matches)
                              scanner.current?.focus({ preventScroll: true })
                          }}
                          className="space-y-3 rounded-xl border border-slate-200 p-4 text-start hover:border-cyan-500 disabled:opacity-60 dark:border-slate-600"
                        >
                          <strong className="block break-words">
                            {item.name} {item.label}
                          </strong>
                          <span className="block text-xs">
                            {t('متاح ', 'Available ')}
                            {item.available / 1000}
                          </span>
                          <span className="flex items-center justify-between font-bold text-sky-700 dark:text-cyan-300">
                            {money(item.price)} <Plus size={17} />
                          </span>
                        </button>
                      ))}
                    </div>
                  </section>
                  <section className={card + ' space-y-4 lg:sticky lg:top-20'}>
                    <h2 className="flex items-center gap-2 text-lg font-black">
                      <ShoppingCart size={19} />
                      {t('فاتورة جديدة', 'New sale')}
                    </h2>
                    {!cart.length && (
                      <p className="py-4 text-center text-slate-500">
                        {canSell
                          ? t('اختار صنف لإضافته', 'Select a product')
                          : t(
                              'افتح الوردية لبدء البيع',
                              'Open a shift to sell',
                            )}
                      </p>
                    )}
                    {cart.map((l) => {
                      const item = till.items.find(
                        (i) => i.variant === l.variant,
                      )
                      return (
                        <div
                          key={l.variant}
                          className="flex flex-wrap items-center justify-between gap-2 border-b pb-3"
                        >
                          <strong>
                            {item?.name} {item?.label}
                          </strong>
                          <div className="flex items-center gap-2">
                            <button
                              disabled={busy}
                              aria-label={t('تقليل', 'Decrease')}
                              className="p-2"
                              onClick={() =>
                                item ? adjust(item, -item.step) : setCart([])
                              }
                            >
                              <Minus size={15} />
                            </button>
                            {l.qty / 1000}
                            <button
                              disabled={busy || !item}
                              aria-label={t('زيادة', 'Increase')}
                              className="p-2"
                              onClick={() => item && adjust(item, item.step)}
                            >
                              <Plus size={15} />
                            </button>
                          </div>
                          {money(Math.round((l.qty * l.price) / 1000))}
                        </div>
                      )
                    })}
                    {!!cart.length && (
                      <div className="space-y-2 border-t border-slate-200 pt-3">
                        <div className="flex justify-between">
                          <span>{t('قبل الخصم', 'Subtotal')}</span>
                          {money(subtotal)}
                        </div>
                        {limit > 0 ? (
                          <>
                            <label htmlFor="invoice-discount">
                              {t('خصم الفاتورة', 'Invoice discount')} ·{' '}
                              {t('حتى', 'Up to')} {limit}%
                            </label>
                            <div className="flex gap-2">
                              <input
                                id="invoice-discount"
                                className={field}
                                type="number"
                                min="0"
                                step="0.01"
                                placeholder="0"
                                value={rebate}
                                onChange={(e) => setRebate(e.target.value)}
                                disabled={busy}
                              />
                              <select
                                aria-label={t('نوع الخصم', 'Discount type')}
                                className="rounded-xl border bg-transparent px-3"
                                value={percent ? 'percent' : 'amount'}
                                disabled={busy}
                                onChange={(e) => {
                                  setPercent(e.target.value === 'percent')
                                  setRebate('')
                                }}
                              >
                                <option value="amount">
                                  {t('ج.م', 'EGP')}
                                </option>
                                <option value="percent">%</option>
                              </select>
                            </div>
                            {invalidDiscount ? (
                              <p role="alert" className="text-red-600">
                                {t(
                                  'راجع حد الخصم المسموح',
                                  'Check the discount limit',
                                )}
                              </p>
                            ) : (
                              discount > 0 && (
                                <p>
                                  {t('قيمة الخصم', 'Discount')} ·{' '}
                                  {money(discount)}
                                </p>
                              )
                            )}
                          </>
                        ) : (
                          <small>
                            {t(
                              'الخصم غير مفعّل لهذا الحساب',
                              'Discounts are disabled for this account',
                            )}
                          </small>
                        )}
                      </div>
                    )}
                    <strong className="flex justify-between rounded-xl bg-cyan-50 p-3 text-lg text-cyan-950 dark:bg-cyan-950 dark:text-cyan-100">
                      {t('الإجمالي', 'Total')}
                      <span>{money(total)}</span>
                    </strong>
                    <label className="block">
                      {t('المستلم نقدًا', 'Cash received')}
                      <input
                        className={field}
                        type="number"
                        min="0"
                        step="0.01"
                        value={cash}
                        onFocus={() => {
                          cashKeys.current.count = 0
                        }}
                        onKeyDown={(e) => {
                          const keys = cashKeys.current
                          if (/^[0-9]$/.test(e.key)) {
                            keys.count =
                              e.timeStamp - keys.last < 55 ? keys.count + 1 : 1
                            keys.last = e.timeStamp
                          } else if (e.key === 'Enter') {
                            e.preventDefault()
                            if (e.repeat || e.nativeEvent.isComposing) return
                            if (
                              keys.count >= 4 &&
                              e.timeStamp - keys.last < 100
                            ) {
                              setCash('')
                              scanner.current?.focus()
                              setError(
                                t(
                                  'راجع المبلغ. لو بتستخدم القارئ امسح الصنف تاني في خانة الباركود.',
                                  'Check cash received. Rescan in the barcode field.',
                                ),
                              )
                              return
                            }
                            checkout(true)
                          } else keys.count = 0
                        }}
                        placeholder={(total / 100).toFixed(2)}
                        onChange={(e) => setCash(e.target.value)}
                      />
                    </label>
                    {cash && (
                      <button
                        className="text-sm underline"
                        onClick={() => setCash('')}
                      >
                        {t('استلام المبلغ بالضبط', 'Use exact cash')}
                      </button>
                    )}
                    <p>
                      {paid < total
                        ? t('المتبقي للدفع ', 'Still due ')
                        : t('الباقي ', 'Change ')}
                      {money(Math.abs(paid - total))}
                    </p>
                    <button
                      className={primary + ' w-full'}
                      disabled={blocked}
                      onClick={() => checkout(true)}
                    >
                      {t(
                        'تأكيد البيع وطباعة الفاتورة',
                        'Confirm sale and print receipt',
                      )}
                      <kbd className="rounded border border-black/20 px-1 text-xs">
                        Enter
                      </kbd>
                    </button>
                    <button
                      className="w-full rounded-xl border border-slate-300 px-3 py-3 font-bold disabled:opacity-50"
                      disabled={blocked}
                      onClick={() => checkout(false)}
                    >
                      {t(
                        'تأكيد البيع بدون طباعة',
                        'Confirm sale without printing',
                      )}
                    </button>
                    {till.last && (
                      <button
                        className="flex items-center gap-2 underline"
                        onClick={() => setReceipt(till.last)}
                      >
                        <ReceiptText size={17} />
                        {t('آخر فاتورة', 'Last receipt')}
                      </button>
                    )}
                  </section>
                </div>
              </>
            ))}
          {pos && (
            <SaleHistory
              ar={ar}
              id={id}
              key={id}
              version={historyVersion}
              fetchPage={fetchHistory}
              show={(r, print) => {
                if (print) setPrintJob(r)
                else setReceipt(r)
              }}
            />
          )}
          {printJob && (
            <div hidden>
              <Ticket
                ar={ar}
                t={t}
                width={width}
                receipt={printJob}
                branch={branch.branch}
                shop={till.shop}
                onPrinted={(ok) => {
                  if (!ok) {
                    setReceipt(printJob)
                    setError(
                      t(
                        'تعذرت الطباعة. الفاتورة محفوظة، أعد طباعتها من السجل.',
                        'Printing failed. Reprint from history.',
                      ),
                    )
                  }
                  setPrintJob(undefined)
                }}
              />
            </div>
          )}
          {pos && receipt && (
            <section className={card + ' space-y-3'} role="status">
              <h2 className="font-black">
                {t('معاينة الفاتورة', 'Receipt preview')} · {branch.branch}
              </h2>
              <Ticket
                ar={ar}
                t={t}
                width={width}
                receipt={receipt}
                branch={branch.branch}
                shop={till.shop}
              />
              <button
                className="mx-4 underline"
                onClick={() => setReceipt(undefined)}
              >
                {t('إغلاق', 'Dismiss')}
              </button>
            </section>
          )}
        </>
      )}
    </div>
  )
}
