'use client'
import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Barcode,
  Plus,
  Minus,
  Printer,
  Search,
  Check,
  ChevronDown,
  Trash2,
} from 'lucide-react'
import {
  encode,
  labelSVG,
  layout,
  maxCopies,
  presets,
  printLabels,
  validSize,
  type LabelItem,
  type Paper,
} from './labelPrint'
import css from './BarcodeLabels.module.css'

type T = (ar: string, en: string) => string
const defaults: Paper = {
  width: 50,
  height: 30,
  sheet: false,
  price: true,
  store: true,
}
function preferences(key: string) {
  try {
    const p = JSON.parse(localStorage.getItem(key) || 'null')
    if (
      p &&
      validSize(p) &&
      [p.sheet, p.price, p.store].every((v) => typeof v === 'boolean')
    )
      return p as Paper
  } catch {}
  return defaults
}
function presetOf(p: Paper) {
  return presets.findIndex(([w, h]) => w === p.width && h === p.height)
}
const title = (i: LabelItem) => [i.name, i.label].filter(Boolean).join(' · ')

export default function BarcodeLabels({
  items,
  t,
  base,
  branch,
  shop,
  busy,
}: {
  items: LabelItem[]
  t: T
  base: string
  branch: string
  shop: string
  busy: boolean
}) {
  const key = 'flow-labels-v1-' + branch
  const [paper, setPaper] = useState(() => preferences(key))
  const [preset, setPreset] = useState(() => presetOf(paper))
  const [copies, setCopies] = useState<Map<string, number>>(new Map())
  const [filter, setFilter] = useState(false)
  const [query, setQuery] = useState('')
  const [limit, setLimit] = useState(12)
  const [focus, setFocus] = useState('')
  const [failed, setFailed] = useState(false)
  const art = useRef<HTMLDivElement>(null)
  const panel = useRef<HTMLElement>(null)
  const currency = t('ج.م', 'EGP')
  const valid = validSize(paper)
  function configure(patch: Partial<Paper>) {
    const next = { ...paper, ...patch }
    setPaper(next)
    setFailed(false)
    if (validSize(next))
      try {
        localStorage.setItem(key, JSON.stringify(next))
      } catch {}
  }
  const selected = useMemo(
    () =>
      items
        .filter((i) => copies.has(i.variant))
        .map((item) => ({ item, copies: copies.get(item.variant)! })),
    [items, copies],
  )
  const total = selected.reduce((sum, row) => sum + row.copies, 0)
  const badCount = selected.some(
    (r) => r.copies < 1 || !Number.isInteger(r.copies),
  )
  const issue = (item: LabelItem) => {
    switch (encode(item.barcode, valid ? paper.width : 100).issue) {
      case 'missing':
        return t('بدون باركود', 'Missing barcode')
      case 'wide':
        return t('اختار ملصق أعرض', 'Choose a wider label')
      case 'unsupported':
        return t(
          'استخدم حروف إنجليزية أو أرقام ورموز عادية',
          'Use printable English letters, digits or symbols',
        )
      default:
        return ''
    }
  }
  const invalid = selected.find((r) => issue(r.item))
  const sample =
    selected.find((r) => r.item.variant === focus)?.item ??
    selected[0]?.item ??
    items.find((i) => i.barcode && !issue(i))
  const blocked = !valid
    ? t(
        'العرض من ٢٥ إلى ١٠٠ مم والارتفاع من ٢٠ إلى ٨٠ مم، بأرقام صحيحة.',
        'Width 25–100 mm and height 20–80 mm, whole numbers only.',
      )
    : invalid
      ? title(invalid.item) + ' · ' + issue(invalid.item)
      : badCount
        ? t('اكتب عدد النسخ لكل صنف.', 'Enter copies for each item.')
        : total > maxCopies
          ? t('الحد الأقصى ٥٠٠ ملصق في المرة.', 'Up to 500 labels per job.')
          : ''
  const { perPage } = valid ? layout(paper) : { perPage: 1 }
  const list = items.filter(
    (i) =>
      (!filter || copies.has(i.variant)) &&
      [i.name, i.label, i.barcode]
        .join(' ')
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  )
  function update(item: LabelItem, n: number | null) {
    const map = new Map(copies)
    if (n === null) map.delete(item.variant)
    else {
      map.set(item.variant, n)
      setFocus(item.variant)
    }
    setCopies(map)
    setFailed(false)
    if (!map.size) setFilter(false)
  }
  function preview() {
    panel.current?.scrollIntoView({ block: 'start', behavior: 'smooth' })
  }
  useEffect(() => {
    const node = art.current
    if (!node) return
    node.replaceChildren()
    if (!sample || !valid || encode(sample.barcode, paper.width).issue) return
    node.appendChild(labelSVG(paper, sample, shop, currency))
  }, [sample, valid, paper, shop, currency])
  function print() {
    if (!total || busy || blocked) return
    setFailed(false)
    try {
      printLabels(paper, selected, shop, currency)
    } catch {
      setFailed(true)
    }
  }
  return (
    <div className={css.root}>
      <section className={css.catalog}>
        <div className={css.row}>
          <h2>{t('أصناف الفرع', 'Branch items')}</h2>
          <a href={base + '?tab=products'}>
            {t('تعديل الباركود', 'Edit barcodes')}
          </a>
        </div>
        <div className={css.search}>
          <Search size={18} />
          <input
            type="search"
            aria-label={t('بحث الأصناف', 'Find items')}
            placeholder={t(
              'الاسم أو المقاس أو الباركود',
              'Name, size or barcode',
            )}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              setLimit(12)
            }}
            onKeyDown={(e) => {
              if (e.key !== 'Enter' || !query.trim()) return
              const hit = items.find((i) => i.barcode === query.trim())
              if (hit && !issue(hit)) {
                update(
                  hit,
                  Math.min(maxCopies, (copies.get(hit.variant) || 0) + 1),
                )
                setQuery('')
                setFilter(true)
              }
            }}
          />
        </div>
        <div className={css.filters}>
          <button
            aria-pressed={!filter}
            onClick={() => {
              setFilter(false)
              setLimit(12)
              setQuery('')
            }}
          >
            {t('الكل', 'All')} ({items.length})
          </button>
          <button
            aria-pressed={filter}
            onClick={() => {
              setFilter(true)
              setLimit(12)
              setQuery('')
            }}
          >
            {t('المحدد', 'Selected')} ({selected.length})
          </button>
          {selected.length > 0 && (
            <button
              onClick={() => {
                setCopies(new Map())
                setFilter(false)
                setFailed(false)
              }}
            >
              <Trash2 size={15} />
              {t('مسح التحديد', 'Clear')}
            </button>
          )}
        </div>
        {list.slice(0, limit).map((item) => {
          const problem = issue(item)
          const qty = copies.get(item.variant)
          const chosen = qty !== undefined
          const name = title(item)
          return (
            <article
              className={css.item}
              data-chosen={chosen}
              key={item.variant}
            >
              <button
                className={css.pick}
                disabled={!chosen && !!problem}
                aria-label={name}
                aria-pressed={chosen}
                onClick={() => update(item, chosen ? null : 1)}
              >
                <i>{chosen ? <Check size={17} /> : <Barcode size={20} />}</i>
                <span>
                  <b>{name}</b>
                  <small>
                    <bdi dir="ltr">{item.barcode}</bdi>
                    {item.barcode && ' · '}
                    <bdi>{(item.price / 100).toFixed(2)}</bdi> {currency}
                  </small>
                  {problem && <em>{problem}</em>}
                </span>
              </button>
              {chosen && (
                <div className={css.quantity}>
                  <button
                    aria-label={t('تقليل ', 'Decrease ') + name}
                    disabled={qty <= 1}
                    onClick={() => update(item, qty - 1)}
                  >
                    <Minus size={16} />
                  </button>
                  <input
                    aria-label={t('عدد نسخ ', 'Copies of ') + name}
                    type="number"
                    inputMode="numeric"
                    min={1}
                    max={maxCopies}
                    value={qty || ''}
                    onFocus={(e) => {
                      e.target.select()
                      setFocus(item.variant)
                    }}
                    onChange={(e) =>
                      update(
                        item,
                        Math.min(
                          maxCopies,
                          Math.max(0, Math.trunc(Number(e.target.value))),
                        ),
                      )
                    }
                  />
                  <button
                    aria-label={t('زيادة ', 'Increase ') + name}
                    disabled={qty >= maxCopies}
                    onClick={() => update(item, qty + 1)}
                  >
                    <Plus size={16} />
                  </button>
                </div>
              )}
            </article>
          )
        })}
        {!list.length && (
          <p>
            {!items.length
              ? t(
                  'أضف أصنافًا من صفحة المنتجات أولًا.',
                  'Add items in Products first.',
                )
              : filter && !selected.length
                ? t('اختار الأصناف من قائمة الكل.', 'Choose items under All.')
                : t('مفيش أصناف مطابقة.', 'No matching items.')}
          </p>
        )}
        {list.length > limit && (
          <button onClick={() => setLimit(limit + 24)}>
            {t('عرض المزيد', 'Show more')}
            <ChevronDown size={16} />
          </button>
        )}
      </section>
      <section className={css.panel} ref={panel}>
        <div className={css.row}>
          <h2>{t('إعدادات الطباعة', 'Print settings')}</h2>
          <small>{t('محفوظة على الجهاز', 'Saved on device')}</small>
        </div>
        <div className={css.segment}>
          <button
            aria-pressed={!paper.sheet}
            onClick={() => configure({ sheet: false })}
          >
            {t('رول حراري', 'Thermal roll')}
          </button>
          <button
            aria-pressed={paper.sheet}
            onClick={() => configure({ sheet: true })}
          >
            {t('ورق A4', 'A4 sheets')}
          </button>
        </div>
        <label>
          {t('مقاس الملصق (العرض × الارتفاع)', 'Label size (width × height)')}
          <select
            dir={preset === -1 ? 'auto' : 'ltr'}
            aria-label={t('مقاس الملصق', 'Label size')}
            value={preset}
            onChange={(e) => {
              const n = Number(e.target.value)
              setPreset(n)
              if (n >= 0)
                configure({ width: presets[n][0], height: presets[n][1] })
            }}
          >
            {presets.map(([w, h], i) => (
              <option dir="ltr" value={i} key={i}>
                {w} × {h} mm
              </option>
            ))}
            <option value={-1}>{t('مقاس مخصص', 'Custom size')}</option>
          </select>
        </label>
        {preset === -1 && (
          <div className={css.dimensions}>
            <label>
              {t('العرض', 'Width')}
              <input
                type="number"
                inputMode="numeric"
                min={25}
                max={100}
                value={paper.width || ''}
                onChange={(e) => configure({ width: Number(e.target.value) })}
              />
            </label>
            <label>
              {t('الارتفاع', 'Height')}
              <input
                type="number"
                inputMode="numeric"
                min={20}
                max={80}
                value={paper.height || ''}
                onChange={(e) => configure({ height: Number(e.target.value) })}
              />
            </label>
          </div>
        )}
        <div className={css.checks}>
          <label>
            <input
              type="checkbox"
              checked={paper.store}
              onChange={(e) => configure({ store: e.target.checked })}
            />
            {t('اسم المتجر', 'Store name')}
          </label>
          <label>
            <input
              type="checkbox"
              checked={paper.price}
              onChange={(e) => configure({ price: e.target.checked })}
            />
            {t('السعر', 'Price')}
          </label>
        </div>
        <div className={css.row}>
          <b>{t('معاينة الملصق', 'Label preview')}</b>
          <small dir="ltr">Code 128</small>
        </div>
        {selected.length > 1 && (
          <select
            aria-label={t('الصنف المعروض', 'Preview item')}
            value={sample?.variant}
            onChange={(e) => setFocus(e.target.value)}
          >
            {selected.map((r) => (
              <option key={r.item.variant} value={r.item.variant}>
                {title(r.item)} · {r.item.barcode}
              </option>
            ))}
          </select>
        )}
        <div className={css.preview}>
          <div
            ref={art}
            data-label-preview
            className={css.art}
            style={{
              aspectRatio: valid ? paper.width + '/' + paper.height : 'auto',
              maxWidth: valid
                ? Math.min(300, (220 * paper.width) / paper.height)
                : undefined,
            }}
          />
          {(!sample || !valid || issue(sample)) && (
            <span>
              {t(
                'اختار صنف بباركود مناسب للمقاس',
                'Select a barcode that fits',
              )}
            </span>
          )}
          {!selected.length && sample && (
            <small>{t('مثال للمعاينة فقط', 'Sample only')}</small>
          )}
        </div>
        {blocked && <p role="alert">{blocked}</p>}
        <div className={css.row}>
          <b>
            {t('عدد الملصقات', 'Labels')} <bdi>{total}</bdi>
          </b>
          <small>
            {paper.sheet
              ? Math.ceil(total / perPage) +
                t(' ورقة', ' sheets') +
                ' · ' +
                perPage +
                t(' في الورقة', ' per sheet')
              : t('ملصق واحد في كل صفحة', 'One label per page')}
          </small>
        </div>
        <button
          className={css.print}
          disabled={busy || !total || !!blocked}
          onClick={print}
        >
          <Printer size={18} />
          {t('طباعة الملصقات', 'Print labels')}
        </button>
        {failed && (
          <p role="alert">
            {t(
              'تعذّر فتح الطباعة. جرّب من المتصفح.',
              'Could not open print dialog. Try in your browser.',
            )}
          </p>
        )}
        <small>
          {t(
            'اختار نفس مقاس الورق في الطابعة واضبط المقياس على ١٠٠٪ بدون هوامش.',
            'Match the paper size and print at 100% with no margins.',
          )}
        </small>
      </section>
      <div className={css.dock}>
        <b>
          {t('العدد', 'Labels')} <bdi>{total}</bdi>
        </b>
        <button onClick={preview}>
          <Printer size={17} />
          {t('معاينة وطباعة', 'Preview & print')}
        </button>
      </div>
    </div>
  )
}
