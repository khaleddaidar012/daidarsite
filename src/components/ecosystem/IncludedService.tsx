import Link from 'next/link'
import { CheckCircle2, Settings2 } from 'lucide-react'
import type { HubAccountService } from './HubAuthHome'
import { HUB_SERVICE_UI_META } from './HubServiceIcons'

export function IncludedService({item,ar,row=false}:{
  item:NonNullable<HubAccountService['module']>; ar:boolean; row?:boolean
}){
  const {def,action}=item
  const Icon=HUB_SERVICE_UI_META[def.key].icon
  const setup=action.kind==='create_store'
  const State=setup?Settings2:CheckCircle2
  return <Link href={action.href} data-included-service={def.key}
    className={'flex flex-wrap items-center gap-3 p-4 transition-colors hover:bg-cyan-50 dark:hover:bg-cyan-950/40 '+(row?'':'rounded-2xl border border-cyan-200 bg-white dark:border-cyan-900 dark:bg-slate-900')}>
    <span className="grid size-11 place-items-center rounded-xl bg-cyan-100 text-cyan-800 dark:bg-cyan-950 dark:text-cyan-300"><Icon className="size-5"/></span>
    <div className="min-w-0 flex-1 basis-48">
      <h3 className="text-sm font-bold text-slate-900 dark:text-white">{ar?def.labelAr:def.labelEn}</h3>
      <p className="mt-1 text-xs leading-5 text-slate-600 dark:text-slate-300">{ar?def.taglineAr:def.taglineEn}</p>
      <span className="mt-2 inline-flex items-center gap-1 text-xs text-teal-700 dark:text-teal-300">
        <State size={14}/>{setup?(ar?'مشمولة · تحتاج إعداد متجر':'Included · Store setup needed'):(ar?'مفعّلة':'Active')}
      </span>
    </div>
    <span className="rounded-xl bg-cyan-100 px-3 py-2 text-xs font-bold text-cyan-950">{ar?action.labelAr:action.labelEn}</span>
  </Link>
}
