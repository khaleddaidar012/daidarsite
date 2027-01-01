import { useState, useRef, useEffect } from 'react'
import { Printer, Clock3, ChevronDown } from 'lucide-react'
import type { Receipt } from './WebPOS'
type Plan = {
  id: string
  name: string
  start: string
  end: string
  lockOpen: boolean
  lockClose: boolean
  available: boolean
}
export type Settings = {
  shop: { name: string; logo_data: string }
  revision: string
  plans: Plan[]
  recent: {
    plan_name: string
    opening: number
    counted: number
    expected: number
    opened_at: string
    closed_at: string | null
  }[]
}
type T = (ar: string, en: string) => string
const box =
  'group rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-900'
const summary =
  'flex cursor-pointer list-none items-center gap-2 font-bold [&::-webkit-details-marker]:hidden'
const field =
  'mt-1 block min-w-0 w-full rounded-xl border border-slate-300 bg-transparent p-2.5 dark:border-slate-600'
const btn =
  'rounded-xl bg-cyan-400 px-4 py-2.5 font-bold text-slate-950 disabled:opacity-50'
function date(value: string) {
  return new Date(value.replace(' ', 'T') + 'Z').toLocaleString('en-GB', {
    timeZone: 'Africa/Cairo',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}
export function ShiftManager({
  data,
  t,
  busy,
  active,
  feedback,
  save,
}: {
  data: Settings
  t: T
  busy: boolean
  active?: string | null
  feedback: string
  save: (payload: Record<string, unknown>) => Promise<void>
}) {
  const [editing, edit] = useState<string>()
  useEffect(() => {
    edit(undefined)
    setConfirm(false)
  }, [data.revision, active])
  const plan = data.plans.find((p) => p.id === editing)
  const [confirm, setConfirm] = useState(false)
  const locked = plan?.lockOpen || plan?.lockClose
  function start(id?: string) {
    edit(id)
    setConfirm(false)
  }
  return (
    <details className={box}>
      <summary className={summary}>
        <Clock3 size={19} className="text-cyan-600" />
        {t('إدارة الورديات', 'Manage shifts')}
        <span className="rounded-lg bg-cyan-50 px-2 text-cyan-900">
          {data.plans.length}
        </span>
        <ChevronDown size={16} className="ms-auto group-open:rotate-180" />
      </summary>
      <div className="mt-4 space-y-4">
        <p className="text-sm leading-6">
          {t(
            'المواعيد يومية بتوقيت القاهرة. يبدأ البيع بعد فتح الوردية يدويًا ويتوقف عند نهاية موعدها. اقفل الدرج بعد عدّ النقدية. بدون جدول، الفتح يدوي في أي وقت.',
            'Daily Cairo time. Open manually to sell. Sales stop at the end time. Count cash and close manually. Without a schedule, open anytime.',
          )}
        </p>
        {data.plans.map((p) => (
          <div
            key={p.id}
            className="flex flex-wrap items-center gap-3 rounded-xl bg-slate-50 p-3 dark:bg-slate-800"
          >
            <strong>{p.name}</strong>
            <bdi dir="ltr">
              {p.start} – {p.end}
            </bdi>
            {p.end < p.start && t('لليوم التالي', 'Next day')}
            <small>
              {[
                p.lockOpen && t('حماية الفتح', 'Protected opening'),
                p.lockClose && t('حماية الإقفال', 'Protected closing'),
              ]
                .filter(Boolean)
                .join(' · ') || t('بدون كلمة مرور', 'No password')}
            </small>
            {p.id !== active && (
              <button
                disabled={busy}
                className="ms-auto underline"
                onClick={() => start(p.id)}
              >
                {t('تعديل', 'Edit')}
              </button>
            )}
          </div>
        ))}
        {active !== undefined && (
          <p>
            {t(
              'يمكن إضافة ورديات جديدة. لتعديل الوردية المفتوحة نفسها، اقفلها أولًا.',
              'You may add shifts. Close the active one before editing it.',
            )}
          </p>
        )}
        {editing === undefined ? (
          <button className={btn} disabled={busy} onClick={() => start('')}>
            {t('+ إضافة وردية', '+ Add shift')}
          </button>
        ) : (
          <form
            key={editing}
            className="space-y-4 rounded-xl border p-4"
            onSubmit={async (e) => {
              e.preventDefault()
              const form = new FormData(e.currentTarget)
              await save({
                action: 'schedule',
                revision: data.revision,
                plan: editing,
                remove: confirm,
                name: form.get('name'),
                start: String(form.get('start')).slice(0,5),
                end: String(form.get('end')).slice(0,5),
                lockOpen: form.has('lockOpen'),
                lockClose: form.has('lockClose'),
                password: form.get('password'),
                newPassword: form.get('newPassword'),
              })
            }}
          >
            <div className="grid gap-3 sm:grid-cols-3">
              <label>
                {t('اسم الوردية', 'Shift name')}
                <input
                  className={field}
                  name="name"
                  required
                  maxLength={50}
                  defaultValue={plan?.name}
                  placeholder={t('مثال: صباحية', 'Morning')}
                />
              </label>
              <label>
                {t('موعد الفتح', 'Starts')}
                <input
                  className={field}
                  type="time"
                  name="start"
                  required
                  defaultValue={plan?.start || '08:00'}
                />
              </label>
              <label>
                {t('موعد الإقفال', 'Ends')}
                <input
                  className={field}
                  type="time"
                  name="end"
                  required
                  defaultValue={plan?.end || '16:00'}
                />
              </label>
            </div>
            <fieldset className="flex flex-wrap gap-4">
              <legend className="mb-2 font-bold">
                {t('اطلب كلمة مرور عند', 'Require a password for')}
              </legend>
              <label>
                <input
                  type="checkbox"
                  name="lockOpen"
                  defaultChecked={plan?.lockOpen}
                />{' '}
                {t('فتح الوردية', 'Opening')}
              </label>
              <label>
                <input
                  type="checkbox"
                  name="lockClose"
                  defaultChecked={plan?.lockClose}
                />{' '}
                {t('إقفال الوردية', 'Closing')}
              </label>
            </fieldset>
            {locked && (
              <label className="block">
                {t(
                  'كلمة المرور الحالية للتعديل أو الحذف',
                  'Current password to edit or delete',
                )}
                <input
                  className={field}
                  type="password"
                  name="password"
                  required
                  autoComplete="off"
                />
              </label>
            )}
            <label className="block">
              {t(
                'كلمة مرور الوردية عند اختيار الحماية (٦ أحرف على الأقل)',
                'Shift password for protected actions (6+ characters)',
              )}
              <input
                className={field}
                type="password"
                name="newPassword"
                maxLength={128}
                autoComplete="new-password"
                placeholder={
                  locked
                    ? t(
                        'اتركها فارغة للاحتفاظ بالحالية',
                        'Leave blank to keep current',
                      )
                    : ''
                }
              />
            </label>
            <div className="flex flex-wrap items-center gap-4">
              {feedback && <p className="w-full text-red-600">{feedback}</p>}
              <button className={btn} disabled={busy}>
                {confirm
                  ? t('تأكيد حذف الوردية', 'Confirm deletion')
                  : t('حفظ الوردية', 'Save shift')}
              </button>
              <button type="button" onClick={() => start()}>
                {t('إلغاء', 'Cancel')}
              </button>
              {plan && !confirm && (
                <button
                  type="button"
                  className="ms-auto text-red-600"
                  onClick={() => setConfirm(true)}
                >
                  {t('حذف', 'Delete')}
                </button>
              )}
            </div>
          </form>
        )}
        <h3 className="font-bold">{t('سجل آخر 12 وردية', 'Last 12 shifts')}</h3>
        {data.recent.map((r, i) => (
          <div
            key={i}
            className="flex flex-wrap justify-between gap-2 border-t py-2 text-sm"
          >
            <strong>{r.plan_name || t('وردية يدوية', 'Manual')}</strong>
            <bdi>
              {date(r.opened_at)} →{' '}
              {r.closed_at ? date(r.closed_at) : t('مفتوحة', 'Open')}
            </bdi>
            <span>
              {t('الافتتاح', 'Opening')} {(r.opening / 100).toFixed(2)}{' '}
              {r.closed_at && t(' · الإقفال ', ' · Closing ')}
              {r.closed_at && (r.counted / 100).toFixed(2)}{' '}
              {r.closed_at && t(' · الفرق ', ' · Difference ')}
              {r.closed_at && ((r.counted - r.expected) / 100).toFixed(2)}
            </span>
          </div>
        ))}
      </div>
    </details>
  )
}
const paperCSS = `
.ticket{background:white;color:black;box-sizing:border-box;padding:3mm;font:12px/1.6 Arial,sans-serif;overflow-wrap:anywhere;text-align:center}
.ticket img{max-width:70%;max-height:17mm;display:block;margin:0 auto 2mm}
.ticket h2{font-size:17px;margin:0}.ticket hr{border:0;border-top:1px dashed #555;margin:2mm 0}
.ticket section{break-inside:avoid;text-align:start;margin:1mm 0}.ticket div{display:flex;justify-content:space-between;gap:2mm;break-inside:avoid}
.ticket small{display:block;font-size:10px}.ticket footer{margin-top:3mm;font-size:11px}
`
export function PaperSettings({
  t,
  width,
  setWidth,
}: {
  t: T
  width: number
  setWidth: (v: number) => void
}) {
  return (
    <details className={box}>
      <summary className={summary}>
        <Printer className="text-cyan-600" size={19} />
        {t('إعدادات الطباعة', 'Printer settings')}
        <bdi className="text-sm">{width} mm</bdi>
        <ChevronDown size={16} className="ms-auto group-open:rotate-180" />
      </summary>
      <div className="mt-4 flex flex-wrap items-end gap-3">
        {[58, 80].map((n) => (
          <button
            key={n}
            aria-pressed={width === n}
            className={width === n ? btn : 'rounded-xl border px-4 py-2.5'}
            onClick={() => setWidth(n)}
          >
            {n} mm
          </button>
        ))}
        <form
          key={width}
          className="flex items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            setWidth(Number(new FormData(e.currentTarget).get('width')))
          }}
        >
          <label>
            {t('عرض مخصص بالملليمتر', 'Custom width (mm)')}
            <input
              className={field}
              name="width"
              type="number"
              min="40"
              max="112"
              required
              defaultValue={width}
            />
          </label>
          <button className={btn}>{t('حفظ', 'Save')}</button>
        </form>
        <p className="text-sm">
          {t(
            'يُحفظ المقاس على الجهاز ده. اختار نفس عرض الرول في الطابعة، مقياس 100٪، بدون هوامش أو رؤوس وتذييلات.',
            'Saved on this device. Match the printer roll, use 100% scale and disable margins, headers and footers.',
          )}
        </p>
      </div>
    </details>
  )
}
export function Ticket({
  t,
  width,
  receipt: r,
  onPrinted,
  shop,
  branch,
  ar,
}: {
  t: T
  width: number
  receipt: Receipt
  onPrinted?: (success: boolean) => void
  shop: Settings['shop']
  branch: string
  ar: boolean
}) {
  const ref = useRef<HTMLElement>(null)
  const [failed, fail] = useState(false)
  const started = useRef(false)
  useEffect(() => {
    if (!onPrinted) {
      ref.current?.scrollIntoView({ block: 'nearest' })
    } else if (!started.current) {
      started.current = true
      void print()
    }
  }, [r.reference, onPrinted])
  async function print() {
    const frame = document.createElement('iframe')
    frame.style.cssText =
      'position:fixed;left:-10000px;top:0;width:500px;height:700px;border:0'
    document.body.appendChild(frame)
    try {
      const doc = frame.contentDocument!,
        win = frame.contentWindow!
      const style = doc.createElement('style')
      style.textContent = '@page{margin:0;size:auto}body{margin:0}' + paperCSS
      doc.head.appendChild(style)
      doc.body.appendChild(ref.current!.cloneNode(true))
      await Promise.all(Array.from(doc.images, (img) => img.decode()))
      win.onafterprint = () => setTimeout(() => frame.remove(), 1000)
      win.focus()
      win.print()
      onPrinted?.(true)
      setTimeout(() => frame.remove(), 120000)
    } catch {
      frame.remove()
      fail(true)
      onPrinted?.(false)
    }
  }
  const amount = (n: number) => (n / 100).toFixed(2)
  const total = r.subtotal - r.discount
  return (
    <>
      <style>{paperCSS}</style>
      <div className="flex flex-wrap items-center gap-3">
        <button onClick={print} className={btn}>
          {t('طباعة الفاتورة', 'Print receipt')} · {width} mm
        </button>
        {failed && (
          <span role="alert">
            {t(
              'تعذرت الطباعة. راجع الشعار والطابعة.',
              'Check your logo and printer.',
            )}
          </span>
        )}
      </div>
      <div className="overflow-auto rounded-xl bg-slate-100 p-3 dark:bg-slate-800">
        <article
          ref={ref}
          dir={ar ? 'rtl' : 'ltr'}
          style={{
            width: width + 'mm',
            margin: 'auto',
            fontSize: width < 58 ? '10px' : '12px',
          }}
          className="ticket"
        >
          {shop.logo_data && <img alt="" src={shop.logo_data} />}
          <h2>{shop.name}</h2>
          {branch}
          <hr />
          <b>{t('فاتورة بيع', 'Sales receipt')}</b>
          <small dir="ltr">{r.reference}</small>
          <bdi>{date(r.created_at)}</bdi>
          <hr />
          {(
            JSON.parse(r.lines) as {
              name: string
              label: string
              qty: number
              price: number
              total: number
            }[]
          ).map((l, i) => (
            <section key={i}>
              <b>
                {l.name} {l.label}
              </b>
              <div>
                <bdi dir="ltr">
                  {l.qty / 1000} × {amount(l.price)}
                </bdi>
                <bdi>{amount(l.total)}</bdi>
              </div>
            </section>
          ))}
          <hr />
          <div>
            {t('قبل الخصم', 'Subtotal')}
            <bdi>{amount(r.subtotal)}</bdi>
          </div>
          <div>
            {t('الخصم', 'Discount')}
            <bdi>{amount(r.discount)}</bdi>
          </div>
          <div>
            <b>{t('الإجمالي', 'Total')}</b>
            <bdi>
              {amount(total)} {t('ج.م', 'EGP')}
            </bdi>
          </div>
          <div>
            {r.method === 'cash' ? t('نقدًا', 'Cash') : t('بطاقة', 'Card')}
            <bdi>{amount(r.paid)}</bdi>
          </div>
          <div>
            {t('الباقي', 'Change')}
            <bdi>{amount(r.paid - total)}</bdi>
          </div>
          <hr />
          {t('شكرًا لزيارتكم', 'Thanks for shopping with us')}
          <footer dir="ltr">Powered by Daidar Hub</footer>
        </article>
      </div>
    </>
  )
}
