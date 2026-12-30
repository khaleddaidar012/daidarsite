import Link from 'next/link'
import { CheckCircle2, Settings2 } from 'lucide-react'
import type { HubAccountService } from './HubAuthHome'
import { HubAppIcon } from './hub-ui/HubControls'
import ui from './hub-ui/hub.module.css'

export function IncludedService({item,ar,row=false}:{
  item:NonNullable<HubAccountService['module']>; ar:boolean; row?:boolean
}){
  const {def,action}=item

  const setup=action.kind==='create_store'
  const State=setup?Settings2:CheckCircle2
  return <Link href={action.href} data-included-service={def.key}
    className={ui.root+' flex flex-wrap items-center gap-3 p-4 transition-colors hover:bg-cyan-50 dark:hover:bg-cyan-950/40 '+(row?'':ui.panel)}>
    <HubAppIcon app={def.key}/>
    <div className="min-w-0 flex-1 basis-48">
      <h3 className="text-sm font-bold text-slate-900 dark:text-white">{ar?def.labelAr:def.labelEn}</h3>
      <p className="mt-1 text-xs leading-5 text-slate-600 dark:text-slate-300">{ar?def.taglineAr:def.taglineEn}</p>
      <span className="mt-2 inline-flex items-center gap-1 text-xs text-teal-700 dark:text-teal-300">
        <State size={14}/>{setup?(ar?'مشمولة · تحتاج إعداد متجر':'Included · Store setup needed'):(ar?'مفعّلة':'Active')}
      </span>
    </div>
    <span className={ui.secondary}>{ar?action.labelAr:action.labelEn}</span>
  </Link>
}
