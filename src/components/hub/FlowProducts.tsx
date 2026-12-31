'use client'

import { useEffect, useRef, useState } from 'react'
import {
  ArrowRight,
  Barcode,
  Check,
  ImagePlus,
  Layers,
  Package,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react'
import ui from './FlowProducts.module.css'
type Option = {
  id?: string
  name: string
  barcode: string
  price: string
  qty: string
  cost: string
  available?: number | null
  remove?: boolean
}
type Product = {
  id: string
  name: string
  description: string
  category: string
  price: number
  images: string[]
  is_available: number
  revision: string
  options: {
    id: string
    name: string
    barcode: string | null
    sale_price_minor: number | null
    available: number | null
  }[]
}
type Draft = Omit<Product, 'price' | 'options'> & {
  price: string
  options: Option[]
  request: string
}
const emptyOption = (): Option => ({
  name: '',
  barcode: '',
  price: '',
  qty: '0',
  cost: '0',
})
const money = (n: number) =>
  n.toLocaleString('en-US', { maximumFractionDigits: 2 })
const minor = (s: string) => Math.round(Number(s) * 100)
const display = (p: Product) =>
  p.options.reduce((total, x) => total + (x.available ?? 0), 0) / 1000

async function photo(file: File) {
  if (
    !/^image\/(png|jpeg|webp)$/.test(file.type) ||
    file.size > 12 * 1024 * 1024
  )
    throw Error('image')
  const bitmap = await createImageBitmap(file)
  try {
    const scale = Math.min(1, 1200 / Math.max(bitmap.width, bitmap.height))
    const c = document.createElement('canvas')
    c.width = Math.max(1, Math.round(bitmap.width * scale))
    c.height = Math.max(1, Math.round(bitmap.height * scale))
    c.getContext('2d')!.drawImage(bitmap, 0, 0, c.width, c.height)
    for (const quality of [0.85, 0.7, 0.5]) {
      const data = c.toDataURL('image/webp', quality)
      if (data.length < 850000) return data
    }
    throw Error('image')
  } finally {
    bitmap.close()
  }
}

export default function FlowProducts({
  link,
  store,
  t,
  base,
  updated,
}: {
  link: string
  store: string
  t: (a: string, b: string) => string
  base: string
  updated: () => void
}) {
  const [rows, setRows] = useState<Product[]>([])
  const [draft, setDraft] = useState<Draft>()
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('all')
  const [pending, setPending] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [uploading, setUploading] = useState(false)
  const [limit, setLimit] = useState(12)
  const top = useRef<HTMLDivElement>(null)
  const lock = useRef(false)
  const currency = t('ج.م', 'EGP')
  const issues: Record<string, string> = {
    flow_access: t(
      'راجع صلاحية إدارة المتجر وربط الفرع بالحسابات.',
      'Check owner permissions and branch connection.',
    ),
    flow_stale: t(
      'البيانات اتغيّرت. ارجع للمنتجات وحدّث القائمة قبل التعديل.',
      'Data changed. Reload the list before editing.',
    ),
    flow_barcode: t(
      'الباركود مستخدم بالفعل. اختار باركود مختلف لكل نوع.',
      'Use a unique barcode per option.',
    ),
    flow_invalid: t(
      'راجع الأسعار وأسماء المتغيرات. لازم كل اسم يكون مختلف.',
      'Check prices and give each option a distinct name.',
    ),
    flow_in_stock: t(
      'لا يمكن إخفاء متغير له رصيد أو حجز في أي مخزن.',
      'This option still has stock or reservations.',
    ),
    flow_limit: t(
      'وصلت لحد المنتجات النشطة في الباقة.',
      'Active product limit reached.',
    ),
  }
  const failure = t(
    'تعذّر الاتصال. حاول مرة تانية.',
    'Connection failed. Try again.',
  )
  async function refresh(signal?: AbortSignal) {
    setPending(true)
    setError('')
    try {
      const res = await fetch(
        '/api/store/products?' +
          new URLSearchParams({ store_id: store, flow: link }),
        { cache: 'no-store', signal },
      )
      const data = await res.json()
      if (!res.ok) throw Error(issues[data.error] || failure)
      if (!signal?.aborted) setRows(data.products)
    } catch (e) {
      if (!signal?.aborted)
        setError(
          e instanceof Error && Object.values(issues).includes(e.message)
            ? e.message
            : failure,
        )
    } finally {
      if (!signal?.aborted) setPending(false)
    }
  }
  useEffect(() => {
    const sync = () => {
      if (!draft && !lock.current) void refresh()
    }
    window.addEventListener('focus', sync)
    window.addEventListener('daidar-refresh-products', sync)
    return () => {
      window.removeEventListener('focus', sync)
      window.removeEventListener('daidar-refresh-products', sync)
    }
  }, [store, link, draft])
  useEffect(() => {
    const c = new AbortController()
    void refresh(c.signal)
    return () => c.abort()
  }, [store, link])
  function edit(p?: Product) {
    const options =
      p?.options.map((v) => ({
        ...emptyOption(),
        id: v.id,
        name: v.name,
        barcode: v.barcode || '',
        price:
          v.sale_price_minor === null ? '' : String(v.sale_price_minor / 100),
        available: v.available,
      })) || []
    setDraft({
      id: p?.id || '',
      name: p?.name || '',
      category: p?.category || '',
      price: p ? String(p.price) : '',
      description: p?.description || '',
      images: p?.images || [],
      is_available: p?.is_available ?? 1,
      revision: p?.revision || '',
      request: crypto.randomUUID(),
      options: options.length ? options : [emptyOption()],
    })
    setNotice('')
    setError('')
    top.current?.scrollIntoView({ block: 'start' })
  }
  function change(i: number, patch: Partial<Option>) {
    setDraft(
      (d) =>
        d && {
          ...d,
          options: d.options.map((x, j) => (i === j ? { ...x, ...patch } : x)),
        },
    )
  }
  async function save(d: Draft) {
    if (lock.current || uploading) return
    lock.current = true
    setPending(true)
    setError('')
    try {
      const response = await fetch(
        '/api/store/products' + (d.id ? '/' + encodeURIComponent(d.id) : ''),
        {
          method: d.id ? 'PUT' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            store_id: store,
            name: d.name.trim(),
            price: Number(d.price),
            category: d.category.trim() || t('عام', 'General'),
            description: d.description.trim(),
            images: d.images,
            is_available: d.is_available,
            flow: {
              link,
              request: d.request,
              revision: d.revision,
              options: d.options.map((v, i) => ({
                id: v.id,
                name: v.name,
                barcode: v.barcode,
                price: i && v.price ? minor(v.price) : null,
                qty: Number(v.qty),
                cost: minor(v.cost),
                remove: v.remove,
              })),
            },
          }),
        },
      )
      const result = await response.json()
      if (!response.ok && result.error !== 'flow_saved') {
        setError(issues[result.error] || result.error || failure)
        return
      }
      setDraft(undefined)
      setQuery('')
      setFilter('all')
      setLimit(12)
      setNotice(
        t(
          'تم حفظ المنتج في متجري والحسابات.',
          'Product saved to Store and Accounts.',
        ),
      )
      top.current?.scrollIntoView({ block: 'start' })
      window.dispatchEvent(
        new CustomEvent('daidar-products-changed', { detail: store }),
      )
      updated()
      await refresh()
    } catch {
      setError(failure)
    } finally {
      setPending(false)
      lock.current = false
    }
  }
  const visible = rows.filter(
    (p) =>
      (filter === 'all' ||
        (filter === 'linked' ? p.options.length : !p.options.length)) &&
      [p.name, p.category, ...p.options.flatMap((v) => [v.name, v.barcode])]
        .join(' ')
        .toLowerCase()
        .includes(query.toLowerCase().trim()),
  )
  const back = () => {
    setDraft(undefined)
    setError('')
    void refresh()
    top.current?.scrollIntoView({ block: 'start' })
  }
  const priceInput = {
    type: 'number',
    inputMode: 'decimal' as const,
    min: '0.01',
    max: '10000000000',
    step: '0.01',
  }
  return (
    <div ref={top} className={ui.catalog}>
      {notice && (
        <p role="status" className={ui.success}>
          <Check size={17} />
          {notice}
        </p>
      )}
      {!draft ? (
        <>
          <section className={ui.toolbar}>
            <div className={ui.row}>
              <div>
                <h2>
                  {t('منتجات متجري', 'Store products')}{' '}
                  <bdi>({rows.length})</bdi>
                </h2>
                <small>
                  {t(
                    'سعر واحد للمتجر والكاشير، مع سعر اختياري لكل متغير.',
                    'Shared prices with optional overrides per variant.',
                  )}
                </small>
              </div>
              <div className="flex flex-wrap items-center gap-2 max-sm:[&>*]:grow">
                <a
                  href={base + '?tab=labels'}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border px-3 py-3 font-bold"
                >
                  <Barcode size={18} />
                  {t('ملصقات الباركود', 'Barcode labels')}
                </a>
                <button
                  className={ui.primary}
                  disabled={pending}
                  onClick={() => edit()}
                >
                  <Plus size={18} />
                  {t('منتج جديد', 'New product')}
                </button>
              </div>
            </div>
            <div className={ui.tools}>
              <label className={ui.search}>
                <Search size={18} />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={t(
                    'ابحث بالاسم أو التصنيف أو الباركود',
                    'Search name, category or barcode',
                  )}
                  aria-label={t('بحث المنتجات', 'Search products')}
                />
              </label>
              <select
                aria-label={t('حالة الربط', 'Stock tracking')}
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
              >
                <option value="all">{t('كل المنتجات', 'All products')}</option>
                <option value="linked">{t('مرتبط بالمخزون', 'Tracked')}</option>
                <option value="untracked">
                  {t('بدون تتبّع', 'Not tracked')}
                </option>
              </select>
            </div>
          </section>
          {error && (
            <div role="alert" className={ui.warning}>
              {error}
              <button onClick={() => void refresh()}>
                {t('إعادة المحاولة', 'Retry')}
              </button>
            </div>
          )}
          {pending ? (
            <p role="status">{t('تحديث المنتجات…', 'Refreshing products…')}</p>
          ) : !visible.length && !error ? (
            <p className={ui.toolbar}>
              {rows.length
                ? t(
                    'مفيش نتائج مطابقة. جرّب كلمة تانية.',
                    'No matching products.',
                  )
                : t('ابدأ بإضافة أول منتج لمتجرك.', 'Add your first product.')}
            </p>
          ) : null}
          <div className={ui.grid}>
            {visible.slice(0, limit).map((p) => (
              <article className={ui.card} key={p.id}>
                <div className={ui.identity}>
                  {p.images[0] ? (
                    <img loading="lazy" src={p.images[0]} alt="" />
                  ) : (
                    <span>
                      <Package size={25} />
                    </span>
                  )}
                  <div>
                    <small>
                      {p.category || t('عام', 'General')} ·{' '}
                      {p.is_available
                        ? t('ظاهر في المتجر', 'Listed')
                        : t('مخفي من المتجر', 'Hidden')}
                    </small>
                    <h3>{p.name}</h3>
                    <strong>
                      <bdi>{money(p.price)}</bdi> {currency}
                    </strong>
                  </div>
                </div>
                <div className={ui.detail}>
                  <span>
                    <Layers size={15} />
                    {p.options.length > 1
                      ? t(
                          'المتغيرات ' + p.options.length,
                          p.options.length + ' options',
                        )
                      : t('صنف واحد', 'Single option')}
                  </span>
                  <span>
                    {p.options.length
                      ? t('متاح ', 'Available ') + money(display(p))
                      : t('بدون تتبّع', 'Not tracked')}
                  </span>
                </div>
                <button
                  aria-label={t('تعديل ', 'Edit ') + p.name}
                  onClick={() => edit(p)}
                  disabled={pending}
                >
                  <Pencil size={16} />
                  {p.options.length
                    ? t('تعديل المنتج والمتغيرات', 'Edit product & options')
                    : t('تعديل وربط بالمخزون', 'Edit & track stock')}
                </button>
              </article>
            ))}
          </div>
          {visible.length > limit && (
            <button onClick={() => setLimit((n) => n + 12)}>
              {t('عرض المزيد', 'Show more')}
            </button>
          )}
        </>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault()
            void save(draft)
          }}
        >
          <fieldset disabled={pending || uploading}>
            <section className={ui.toolbar}>
              <div className={ui.row}>
                <h2>
                  {draft.id
                    ? t('تعديل المنتج', 'Edit product')
                    : t('منتج جديد', 'New product')}
                </h2>
                <button type="button" onClick={back}>
                  <ArrowRight size={16} />
                  {t('رجوع', 'Back')}
                </button>
              </div>
              <div className={ui.pair}>
                <label>
                  {t('اسم المنتج', 'Product name')}
                  <input
                    required
                    maxLength={200}
                    value={draft.name}
                    onChange={(e) =>
                      setDraft({ ...draft, name: e.target.value })
                    }
                  />
                </label>
                <label>
                  {t('التصنيف', 'Category')}
                  <input
                    maxLength={100}
                    list="flow-categories"
                    value={draft.category}
                    placeholder={t('عام', 'General')}
                    onChange={(e) =>
                      setDraft({ ...draft, category: e.target.value })
                    }
                  />
                </label>
              </div>
              <datalist id="flow-categories">
                {Array.from(new Set(rows.map((p) => p.category)))
                  .filter(Boolean)
                  .map((c) => (
                    <option key={c} value={c} />
                  ))}
              </datalist>
              <div className={ui.pair}>
                <label>
                  {t('سعر البيع الأساسي', 'Base price')} ({currency})
                  <input
                    {...priceInput}
                    required
                    value={draft.price}
                    onChange={(e) =>
                      setDraft({ ...draft, price: e.target.value })
                    }
                  />
                </label>
                <label>
                  {t('ظهور المنتج في متجري', 'Store visibility')}
                  <select
                    value={draft.is_available}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        is_available: Number(e.target.value),
                      })
                    }
                  >
                    <option value="1">{t('ظاهر', 'Listed')}</option>
                    <option value="0">{t('مخفي', 'Hidden')}</option>
                  </select>
                </label>
              </div>
              <label>
                {t('وصف المنتج', 'Description')}
                <textarea
                  rows={2}
                  value={draft.description}
                  onChange={(e) =>
                    setDraft({ ...draft, description: e.target.value })
                  }
                />
              </label>
              <div className={ui.images}>
                {draft.images.map((src, i) => (
                  <div key={i}>
                    <img alt="" src={src} />
                    <button
                      type="button"
                      aria-label={t('حذف الصورة ', 'Remove image ') + (i + 1)}
                      onClick={() =>
                        setDraft({
                          ...draft,
                          images: draft.images.filter((_, j) => i !== j),
                        })
                      }
                    >
                      <X size={16} />
                    </button>
                  </div>
                ))}
                {draft.images.length < 3 && (
                  <label>
                    <ImagePlus size={18} />
                    {uploading
                      ? t('جارٍ التجهيز', 'Processing')
                      : t('إضافة صورة', 'Add image')}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={async (e) => {
                        const file = e.target.files?.[0]
                        e.target.value = ''
                        if (!file) return
                        setUploading(true)
                        setError('')
                        try {
                          const image = await photo(file)
                          setDraft({
                            ...draft,
                            images: [...draft.images, image],
                          })
                        } catch {
                          setError(
                            t(
                              'جرّب صورة JPG أو PNG أو WebP أصغر.',
                              'Try a smaller JPG, PNG or WebP image.',
                            ),
                          )
                        } finally {
                          setUploading(false)
                        }
                      }}
                    />
                  </label>
                )}
              </div>
            </section>
            <div className={ui.heading}>
              <h2>{t('المتغيرات والباركود', 'Variants & barcodes')}</h2>
              <small>
                {t(
                  'كل لون أو مقاس له رصيد مستقل. سيب السعر فاضي عشان يتبع السعر الأساسي.',
                  'Each option has its own stock. Leave its price blank to follow the base price.',
                )}
              </small>
            </div>
            {draft.options.map((v, i) => (
              <section key={v.id || i} className={ui.toolbar}>
                <div className={ui.row}>
                  <strong>
                    <Barcode size={19} />
                    {i
                      ? v.name || t('متغير جديد', 'New option')
                      : t('الصنف الأساسي', 'Default option')}
                  </strong>
                  {i > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        v.id
                          ? change(i, { remove: !v.remove })
                          : setDraft({
                              ...draft,
                              options: draft.options.filter((_, j) => i !== j),
                            })
                      }
                    >
                      {v.remove ? (
                        t('تراجع', 'Undo')
                      ) : (
                        <>
                          <Trash2 size={15} />
                          {t('إزالة', 'Remove')}
                        </>
                      )}
                    </button>
                  )}
                </div>
                {v.remove ? (
                  <small>
                    {t(
                      'هيتم استبعاد المتغير بعد الحفظ إذا كان رصيده صفر.',
                      'Will be removed on save if stock is zero.',
                    )}
                  </small>
                ) : (
                  <>
                    <div className={ui.pair}>
                      <label>
                        {t('النوع أو المقاس', 'Option name')}
                        <input
                          required={i > 0}
                          maxLength={100}
                          placeholder={t('مثال، أزرق XL', 'Blue XL')}
                          value={v.name}
                          onChange={(e) => change(i, { name: e.target.value })}
                        />
                      </label>
                      <label>
                        {t('الباركود', 'Barcode')}
                        <input
                          maxLength={100}
                          dir="ltr"
                          value={v.barcode}
                          onChange={(e) =>
                            change(i, { barcode: e.target.value })
                          }
                        />
                      </label>
                      {i > 0 && (
                        <label>
                          {t('سعر المتغير', 'Option price')} ({currency})
                          <input
                            {...priceInput}
                            placeholder={draft.price}
                            value={v.price}
                            onChange={(e) =>
                              change(i, { price: e.target.value })
                            }
                          />
                        </label>
                      )}
                    </div>
                    {v.id ? (
                      <div className={ui.detail}>
                        <span>
                          {t('المتاح في الفرع', 'Available here')}{' '}
                          <bdi>{money((v.available ?? 0) / 1000)}</bdi>
                        </span>
                        <a href={base + '?tab=inventory'}>
                          {t('إدارة المخزون', 'Manage inventory')}
                        </a>
                      </div>
                    ) : (
                      <>
                        <div className={ui.pair}>
                          <label>
                            {t('كمية البداية', 'Initial quantity')}
                            <input
                              required
                              inputMode="numeric"
                              type="number"
                              min="0"
                              max="1000000"
                              value={v.qty}
                              onChange={(e) =>
                                change(i, { qty: e.target.value })
                              }
                            />
                          </label>
                          <label>
                            {t('تكلفة الوحدة', 'Unit cost')} ({currency})
                            <input
                              {...priceInput}
                              required
                              min="0"
                              value={v.cost}
                              onChange={(e) =>
                                change(i, { cost: e.target.value })
                              }
                            />
                          </label>
                        </div>
                        {Number(v.qty) === 0 && (
                          <small>
                            {t(
                              'هتبدأ بتتبّع المخزون من صفر. أضف الكمية عشان تقدر تبيع.',
                              'Stock starts at zero. Add units to enable sales.',
                            )}
                          </small>
                        )}
                      </>
                    )}
                  </>
                )}
              </section>
            ))}
            <button
              type="button"
              disabled={draft.options.length >= 40}
              onClick={() =>
                setDraft({
                  ...draft,
                  options: [...draft.options, emptyOption()],
                })
              }
            >
              <Plus size={17} />
              {t('إضافة متغير', 'Add option')}
            </button>
            {error && (
              <div role="alert" className={ui.warning}>
                {error}
              </div>
            )}
            <div className={ui.actions}>
              <button className={ui.primary}>
                <Check size={17} />
                {pending
                  ? t('جارٍ الحفظ…', 'Saving…')
                  : t('حفظ ومزامنة', 'Save & sync')}
              </button>
              <button type="button" onClick={back}>
                {t('إلغاء', 'Cancel')}
              </button>
            </div>
          </fieldset>
        </form>
      )}
    </div>
  )
}
