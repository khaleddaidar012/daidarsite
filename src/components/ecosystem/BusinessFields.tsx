import { Building2, Store } from 'lucide-react'

export function CompanyField({ar, initial = ''}:{ar:boolean;initial?:string}) {
  return <label className="he-field">{ar?'اسم الشركة أو النشاط':'Company or business name'}
    <span>
      <Building2 size={18} aria-hidden/>
      <input name="companyName" dir="auto" autoComplete="organization" required maxLength={120}
        placeholder={ar?'مثال، دعيدر للحلول البرمجية':'Your business name'} defaultValue={initial}/>
    </span>
  </label>
}

export function BranchChoice({ar,initial=false,settings=false}:{ar:boolean;initial?:boolean;settings?:boolean}) {
  return <label className="he-branches">
    <input name="multiBranch" type="checkbox" defaultChecked={initial}/>
    <Store size={20} aria-hidden/>
    <span><strong>{ar?'تمتلك أكتر من فرع؟':'Own multiple branches?'}</strong>
      <small>{settings
        ? ar?'تقدر تغيّر الاختيار من هنا من غير تغيير الباقة أو صلاحيات فريقك.':'This preference does not change your plan or team permissions.'
        : ar?'اختار إدارة الفروع لحسابك. تقدر تعدّل اختيارك من إعدادات الحساب.':'Choose branch management. You can change this in account settings.'}</small>
    </span>
  </label>
}
