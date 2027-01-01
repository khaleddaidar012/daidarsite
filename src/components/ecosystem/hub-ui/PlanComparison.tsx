import { Crown, Radio, Store, ChevronDown } from 'lucide-react'
import { proposedApps, proposedTiers } from '../../../../shared/hub-tiers'
import { HUB_SERVICE_REGISTRY } from '../../../../shared/hub-service-registry'
import type { FavoriteKey } from '../../../../shared/hub-favorites'
import { customerAppIcon } from './HubControls'

const icons = { basic: Store, plus: Radio, gold: Crown }

function label(app: FavoriteKey, ar: boolean) {
  if (app === 'cashier') return ar ? 'الكاشير' : 'Cashier'
  if (app === 'inventory') return ar ? 'المخزون' : 'Inventory'
  const service = HUB_SERVICE_REGISTRY.find(s => s.key === app)
  return ar ? service?.labelAr.split(' (')[0] : service?.labelEn
}

export function PlanComparison({ar, partner}: {ar: boolean; partner: boolean}) {
  const lang = ar ? 0 : 1
  return <section data-plan-comparison="" className="space-y-4 text-slate-900 dark:text-white">
    <header>
      <h2 className="text-xl font-bold">{ar ? 'مقارنة الباقات' : 'Compare plans'}</h2>
      <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
        {ar ? 'معاينة للأسعار المقترحة فقط. اشتراكك الحالي مش هيتغيّر.' : 'Proposed prices for preview only. Your subscription stays the same.'}
      </p>
    </header>
    <div className="grid items-start gap-4 lg:grid-cols-3">
      {proposedTiers.map((tier, index) => {
        const Icon = icons[tier.id]
        const apps = proposedApps(tier.id, partner)
        const previous = proposedTiers[index - 1]
        const featured = tier.id === 'plus'
        return <article key={tier.id} data-tier={tier.id} className={`overflow-hidden rounded-2xl border bg-white dark:bg-slate-900 ${featured ? 'border-cyan-500' : 'border-slate-200 dark:border-slate-700'}`}>
          <div className={`p-5 ${featured ? 'bg-slate-950 text-white' : 'bg-slate-50 dark:bg-slate-800'}`}>
            <div className="flex items-center gap-2">
              <Icon aria-hidden size={20} className={tier.id === 'gold' ? 'text-amber-600' : featured ? 'text-cyan-300' : 'text-cyan-600'}/>
              <h3 className="text-lg font-bold">{tier.name[lang]}</h3>
            </div>
            <p className="my-2 text-sm">{tier.purpose[lang]}</p>
            <p className="text-sm"><strong className="text-3xl font-bold">{tier.egp}</strong> {ar ? 'جنيه شهريًا' : 'EGP per month'}</p>
          </div>
          <div className="space-y-4 p-5">
            <div className="text-sm leading-7 lg:min-h-32">
              <h4 className="font-bold text-cyan-800 dark:text-cyan-300">{ar ? 'تقدر تعمل إيه؟' : 'What can you do?'}</h4>
              <p>{tier.outcome[lang]}</p>
            </div>
            <details className="group border-t border-slate-200 pt-2 dark:border-slate-700">
              <summary className="mb-2 flex min-h-11 cursor-pointer list-none items-center justify-between gap-1 rounded-md text-sm font-bold focus-visible:outline-cyan-600 focus-visible:-outline-offset-2">
                {ar ? 'الخدمات المشمولة' : 'Included apps'} ({apps.length})
                <ChevronDown aria-hidden size={16} className="motion-safe:transition-transform group-open:rotate-180"/>
              </summary>
              {previous && <p className="pb-2 text-xs text-cyan-800 dark:text-cyan-300">{ar ? 'تشمل كل خدمات الباقة ' : 'Includes everything in '}{previous.name[lang]}</p>}
              <ul className="space-y-2">
                {apps.map(app => {
                  const App = customerAppIcon(app)
                  return <li key={app} data-tier-app={app} className="flex items-center gap-2 text-sm">
                    <App aria-hidden size={16} className="shrink-0 text-cyan-700 dark:text-cyan-300"/>{label(app, ar)}
                  </li>
                })}
              </ul>
            </details>
          </div>
        </article>
      })}
    </div>
    <p className="text-xs leading-6 text-slate-600 dark:text-slate-300">
      {ar ? 'النشر والمحادثات والإعلانات والشحن والدفع تتطلب ربطًا بمزودي الخدمة. قد تُطبق رسوم خارجية، وميزانية الإعلانات منفصلة.' : 'Publishing, messaging, ads, shipping and payments require provider connections. External fees may apply. Ad spend is separate.'}
    </p>
  </section>
}
