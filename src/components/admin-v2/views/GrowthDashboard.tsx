import { useState, type FormEvent } from 'react'
import { adminApi } from '../api'

type Stats = Record<string, number | null>
type Row = Record<string, string | number | null>
export interface GrowthData {
  totals: Stats
  journey: Stats
  campaigns: Array<Row & { source: string; campaign: string }>
  cohorts: Array<Row & { month: string }>
  devices: Array<Row & { device: string; browser: string }>
  failures: Array<{ reason: string; count: number }>
  followup?: Array<{ store: string; name: string; state: string; trial_end: string | null }>
}

export function GrowthDashboard({ data, ar, onSaved, section }: { data: GrowthData; ar: boolean; onSaved: () => void; section: 'overview' | 'journey' | 'campaigns' | 'trials' | 'devices' }) {
  const [feedback, setFeedback] = useState('')
  const [saving, setSaving] = useState(false)
  const text = (a: string, b: string) => ar ? a : b
  const number = new Intl.NumberFormat(ar ? 'ar-EG' : 'en', { maximumFractionDigits: 2 })
  const metric = (value: number | null | undefined) => value == null ? 'N/A' : number.format(value)
  async function saveSpend(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saving) return
    const form = new FormData(event.currentTarget)
    setSaving(true)
    setFeedback('')
    try {
      await adminApi.saveCampaignSpend({
        source: String(form.get('source')), campaign: String(form.get('campaign')),
        day: String(form.get('day')), spend_piasters: Math.round(Number(form.get('spend')) * 100),
      })
      setFeedback(text('تم حفظ التكلفة.', 'Spend saved.'))
      onSaved()
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : text('تعذر حفظ التكلفة.', 'Could not save spend.'))
    } finally { setSaving(false) }
  }
  const campaignCols = [
    ['visitors','زوار','Visitors'], ['visits','زيارات','Visits'], ['starts','ضغطات بدء','Starts'],
    ['registrations','حسابات جديدة','Registrations'], ['signins','دخول مكتمل','Signed in'],
    ['stores','متاجر جديدة','Created'], ['products','أضافت منتجات','Added products'],
    ['trials','بدأت تجربة','Trials'], ['published','نُشرت','Published'], ['paid','مدفوعة','Paid'],
    ['spend','تكلفة','Spend'], ['cost_per_visit','تكلفة الزيارة','Cost/visit'], ['cost_per_registration','تكلفة التسجيل','Cost/signup'],
    ['cost_per_trial','تكلفة التجربة','Cost/trial'], ['cost_per_published','تكلفة المتجر المنشور','Cost/published store'],
    ['cac','تكلفة الاكتساب','CAC'], ['roas','العائد الإعلاني','ROAS'],
  ] as const
  const cohortCols = [
    ['trials','بدأت','Started'], ['no_products','بلا منتجات','No products'], ['unpublished','غير منشورة','Unpublished'],
    ['unshared','بلا حدث مشاركة','No share recorded'], ['ordered','استقبلت طلبات','Received orders'],
    ['ending_soon','تنتهي خلال 3 أيام','Ends in 3 days'], ['converted','مدفوعة','Paid'],
    ['renewed','جدّدت','Renewed'], ['ended','انتهت','Ended'], ['ended_unconverted','انتهت دون اشتراك','Ended without subscribing'],
  ] as const
  return <section className="space-y-5" aria-label={text('قياس نمو متجري', 'Matjari growth')}>
    {section === "overview" && <>    <div className="grid gap-2 sm:grid-cols-3 lg:grid-cols-6">
      {([
        ['visits','زيارات الصفحة','Landing views'], ['visitors','زوار فريدون قابلون للقياس','Measured visitors'],
        ['sessions','جلسات قابلة للقياس','Measured sessions'], ['active_stores','متاجر نشطة الآن','Active stores'],

      ] as const).map(([key,a,b]) => <div key={key} className="rounded-xl border border-slate-200 p-3">
        <p className="text-xs">{text(a,b)}</p><strong className="text-lg">{metric(data.totals[key])}</strong>
      </div>)}
    </div></>}
    {section === "journey" && <>    <div className="rounded-xl border border-slate-200 p-3">
      <h3 className="font-bold">{text('التسرب بين مراحل نفس المجموعة', 'Drop-off within the measured group')}</h3>
      <p className="mt-1 text-sm">{text('زيارة ← بدء ← إنشاء متجر ← تجربة', 'Landing → Start → Store → Trial')} · {[data.journey.landing,data.journey.started,data.journey.created,data.journey.trial].map(metric).join(' → ')}</p>
      <p className="mt-1 text-xs">
        {text('معدلات الاستمرار', 'Step conversion')}{' '}
        {[data.journey.start_rate,data.journey.create_rate,data.journey.trial_rate].map((value) => value == null ? 'N/A' : metric(value) + '%').join(' / ')}
        {' · '}{text('متوسط وقت الإنشاء بالدقائق', 'Mean minutes to create store')}{' '}{metric(data.journey.create_minutes)}
      </p>
    </div></>}
    {section === "campaigns" && <>    <section>
      <h3 className="mb-2 font-bold">{text('الحملات وتكاليفها بالجنيه', 'Campaigns and costs in EGP')}</h3>
      <form onSubmit={saveSpend} className="mb-2 flex flex-wrap gap-2">
        <input name="source" aria-label={text('المصدر','Source')} placeholder="facebook" required maxLength={80} className="rounded border px-2 py-1 text-sm dark:bg-slate-900" />
        <input name="campaign" aria-label={text('الحملة','Campaign')} placeholder={text('اسم الحملة أو المعرّف','Campaign name or ID')} required maxLength={80} className="rounded border px-2 py-1 text-sm dark:bg-slate-900" />
        <input name="day" type="date" aria-label={text('تاريخ التكلفة','Spend date')} required className="rounded border px-2 py-1 text-sm dark:bg-slate-900" />
        <input name="spend" type="number" min="0" step=".01" required aria-label={text('التكلفة بالجنيه','Spend in EGP')} placeholder={text('التكلفة','Spend')} className="w-28 rounded border px-2 py-1 text-sm dark:bg-slate-900" />
        <button type="submit" disabled={saving} className="rounded bg-sky-700 px-3 py-1 text-sm font-bold text-white">{text('حفظ التكلفة','Save spend')}</button>
      </form>
      {feedback && <p className="mb-2 text-sm" role="status">{feedback}</p>}
      {[campaignCols.slice(0, 10), campaignCols.slice(10)].map((columns, index) => (
        <div key={columns[0][0]} className="mt-3 overflow-x-auto" tabIndex={0} aria-label={index === 0 ? text('نشاط الحملات', 'Campaign activity') : text('تكاليف وعائد الحملات', 'Campaign costs and return')}>
          <table className="w-full text-xs">
            <caption className="pb-1 text-start text-xs font-bold">{index === 0 ? text('النشاط والتحويلات', 'Activity and conversions') : text('التكلفة والعائد', 'Costs and return')}</caption>
            <thead><tr><th scope="col" className="p-2 text-start">{text('المصدر / الحملة','Source / Campaign')}</th>
              {columns.map(([key,a,b]) => <th key={key} scope="col" className="p-2">{text(a,b)}</th>)}
            </tr></thead>
            <tbody>{data.campaigns.map(row => <tr key={row.source+'|'+row.campaign} className="border-t">
              <th className="whitespace-nowrap p-2 text-start" scope="row">{row.source} / {row.campaign}</th>
              {columns.map(([key]) => {
                const value = row[key];
                return <td className="p-2 text-center" key={key}>{metric(typeof value !== 'number' ? null : key === 'spend' ? value/100 : value)}</td>
              })}
            </tr>)}</tbody>
          </table>
        </div>
      ))}
    </section></>}
    {section === "trials" && <>    <section>
      <h3 className="mb-2 font-bold">{text('التجارب حسب شهر البداية', 'Trials by start month')}</h3>
      <div className="overflow-x-auto">
        <table className="w-full text-xs"><thead><tr><th className="p-2 text-start" scope="col">{text('الشهر','Month')}</th>
          {cohortCols.map(([key,a,b]) => <th key={key} scope="col" className="p-2">{text(a,b)}</th>)}</tr></thead>
          <tbody>{data.cohorts.map(row => <tr key={row.month} className="border-t"><th scope="row" className="p-2 text-start">{row.month}</th>
            {cohortCols.map(([key]) => <td key={key} className="p-2 text-center">{metric(typeof row[key] === 'number' ? row[key] : null)}</td>)}</tr>)}</tbody></table>
      </div>
    </section>
    {!!data.followup?.length && <section>
      <h3 className="mb-2 font-bold">{text('متابعة التجارب','Trial follow-up')}</h3>
      <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {data.followup.map(row => <li key={row.store} className="rounded border p-2 text-sm">
          <span className="font-bold">{row.name}</span>{' · '}
          {row.state === 'expired' ? text('انتهت','Expired') : row.state === 'ending' ? text('تنتهي قريبًا','Ending soon')
            : row.state === 'missing_products' ? text('بلا منتجات','No products') : text('رابط لم يُشارك بعد','No share recorded')}
        </li>)}
      </ul>
    </section>}</>}
    {section === "devices" && <>    <section className="grid gap-3 sm:grid-cols-2">
      <div><h3 className="font-bold">{text('الجهاز والمتصفح','Device and browser')}</h3>
        {data.devices.map(row => <p key={row.device+row.browser} className="text-sm">{row.device} / {row.browser} · {metric(typeof row.visitors === 'number' ? row.visitors : null)} {text('زوار','visitors')} · {metric(typeof row.signed_in === 'number' ? row.signed_in : null)} {text('دخلوا','signed in')}</p>)}
      </div>
      <div><h3 className="font-bold">{text('أسباب تعثر الدخول','Sign-in issues')}</h3>
        {data.failures.map(row => <p key={row.reason} className="text-sm">{row.reason === 'cancelled' ? text('إلغاء من المستخدم','Cancelled') : row.reason === 'unavailable' ? text('الخدمة غير متاحة','Unavailable') : row.reason === 'conflict' ? text('تعارض في ربط الحساب','Account link conflict') : text('تعذر التحقق','Verification failed')} · {metric(row.count)}</p>)}
      </div>
    </section></>}
  </section>
}
