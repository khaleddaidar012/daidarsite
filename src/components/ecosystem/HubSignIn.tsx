'use client'

import { useState, type FormEvent } from 'react'
import { companyName } from '../../../shared/hub-business'
import { BranchChoice, CompanyField } from './BusinessFields'
import { AtSign, Eye, EyeOff, KeyRound, UserRound, ShieldCheck } from 'lucide-react'
import { clearHubAuthCache, useHubAuth } from '@/components/providers/HubAuthProvider'
import { afterEntry, destination, translate, type Language } from './hubEntryRouting'
import { detectInAppBrowser, buildAndroidChromeIntentUrl } from '../../../matjari/src/lib/pwa-browser'
import { growthHandoff } from '../../../shared/growth-context'
import { addStoreDraftToHandoff, readStoreDraft } from '../../../shared/store-draft'

type Mode = 'login' | 'signup' | 'forgot' | 'reset' | 'link'
function Field({lang,label,name,password=false,email=false,min=1}:{
  lang:Language;label:string;name:string;password?:boolean;email?:boolean;min?:number
}) {
  const [show,setShow]=useState(false)
  const t=translate(lang)
  const Icon=password?KeyRound:name==='name'?UserRound:AtSign
  return <label className="he-field">{label}<span>
    <Icon size={18}/>
    <input name={name} required minLength={min} maxLength={password?256:name==='name'?120:254} dir="auto"
      autoComplete={password?(min===12?'new-password':'current-password'):name==='name'?'name':email?'email':'username'}
      type={password&&!show?'password':email?'email':'text'}/>
    {password && <button type="button" aria-label={show?t('إخفاء كلمة المرور','Hide password'):t('إظهار كلمة المرور','Show password')}
      onClick={()=>setShow(!show)}>{show?<EyeOff size={18}/>:<Eye size={18}/>}</button>}
  </span></label>
}

export function HubSignIn({lang}:{lang:Language}) {
  const {google,expired,config}=useHubAuth()
  const query=new URLSearchParams(location.search)
  const t=translate(lang)
  const [mode,setMode]=useState<Mode>(()=>query.has('token')?'reset':query.has('ecosystem_link')?'link':
    query.get('mode')==='signup'?'signup':query.get('mode')==='forgot'?'forgot':'login')
  const [handover,setHandover]=useState(false)
  const [continueTo,setContinueTo]=useState('')
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState(0)
  const [notice,setNotice]=useState<'sent'|'changed'|'copied'|''>('')
  const [oauth,setOauth]=useState(query.get('oauth'))
  const signup=mode==='signup', reset=mode==='reset', forgot=mode==='forgot', linking=mode==='link'
  const target=destination(lang)
  const home='/'+lang+'/hub'
  const title=signup?t('إنشاء حساب جديد','Create an account'):forgot?t('نسيت كلمة المرور؟','Forgot your password?'):
    reset?t('تعيين كلمة مرور جديدة','Set a new password'):linking?t('ربط الحساب القديم','Link an existing account'):
    handover?t('اختر كلمة مرور لمتجرك','Choose your store password'):t('تسجيل الدخول','Sign in')
  const googleQuery=new URLSearchParams({locale:lang,...(query.get('ecosystem_resume')==='1'?{resume:'1'}:{return_to:target||home})})
  const embedded=detectInAppBrowser({referrer:document.referrer}).isInApp||query.has('external_browser_required')
  function change(next: Mode) {
    setMode(next);setError(0);setNotice('');setHandover(false);setOauth(null)
    const url=new URL(location.href)
    for(const key of ['mode','ecosystem_link','token','oauth','expired']) url.searchParams.delete(key)
    if(next==='link')url.searchParams.set('ecosystem_link','1')
    else if(next!=='login')url.searchParams.set('mode',next)
    history.replaceState(null,'',url)
  }
  async function openExternal() {
    const url=growthHandoff(new URL(location.href))
    url.searchParams.delete('external_browser_required')
    if(signup && (query.get('surface')==='matjari'||target.includes('/hub/stores'))) addStoreDraftToHandoff(url,readStoreDraft())
    if(/Android/i.test(navigator.userAgent))location.assign(buildAndroidChromeIntentUrl(url.href,false))
    else try {await navigator.clipboard.writeText(url.href);setNotice('copied')} catch {window.prompt(t('انسخ الرابط','Copy link'),url.href)}
  }
  async function submit(event:FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if(busy)return
    setError(0);setOauth(null);setNotice('')
    const values=Object.fromEntries(new FormData(event.currentTarget))
    const company=signup?companyName(values.companyName):undefined
    if(signup&&!company){setError(2);return}
    if((reset||handover)&&values.confirm!==(reset?values.password:values.new_password)){setError(1);return}
    setBusy(true)
    try {
      const path=forgot?'password-reset':reset?'reset':signup?'signup':'login'
      const res=await fetch('/api/hub/'+path,{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({email:values.email,password:values.password,name:values.name,locale:lang,
          companyName:company,multiBranch:values.multiBranch==='on',
          return_to:target,link_identity:linking,new_password:values.new_password,token:reset?query.get('token'):undefined})})
      const data=await res.json()
      if(!res.ok){setError(res.status);return}
      if(forgot){setNotice('sent');return}
      if(reset){change('login');setNotice('changed');return}
      if(data.requiresStorePassword){setHandover(true);return}
      clearHubAuthCache()
      const entry=new URL(home,location.origin)
      if(query.get('ecosystem_resume')==='1')entry.searchParams.set('ecosystem_resume','1')
      if(target)entry.searchParams.set('return_to',target)
      const merchant=data.loginSystem==='store'
      const next=merchant ? afterEntry(lang) : entry.href
      if(res.headers.get('X-Hub-Business')==='retry'){setContinueTo(next);return}
      location.replace(next)
    } catch {setError(500)} finally {setBusy(false)}
  }
  if(continueTo)return <>
    <h2>{t('تم تسجيل الدخول','Signed in')}</h2>
    <p role="alert">{t('تعذّر حفظ بيانات النشاط. راجع هوية الشركة من إعدادات الحساب.','We could not save the business profile. Check your account settings.')}</p>
    <button className="he-primary" onClick={()=>location.replace(continueTo)}>{t('متابعة','Continue')}</button>
  </>
  const message=error===2?t('أدخل اسمًا صحيحًا للشركة.','Enter a valid company name.'):
    error===1?t('كلمتا المرور غير متطابقتين.','Passwords do not match.'):
    error===401?t('راجع اسم المستخدم أو البريد وكلمة المرور.','Check your email or username and password.'):
    error===409?(signup?t('البريد مسجّل بالفعل. جرّب تسجيل الدخول أو استعادة الحساب.','Email already registered. Sign in or recover your account.'):t('تعذّر ربط الحساب. راجع ملكية الحسابين.','Check ownership of both accounts before linking.')):
    error===410?t('الرابط منتهي أو مستخدم. اطلب رابطًا جديدًا.','This link expired or was used. Request another link.'):
    error===429?t('محاولات كثيرة. حاول بعد ١٥ دقيقة.','Too many attempts. Try again in 15 minutes.'):
    error===422?t('راجع البيانات وطول كلمة المرور.','Check the fields and password length.'):
    forgot?t('إرسال البريد غير متاح حاليًا. حاول لاحقًا.','Email delivery is unavailable. Try later.'):
    t('تعذر إكمال الطلب. حاول مرة أخرى.','Could not complete the request. Try again.')
  return <>
    <h2>{title}</h2>
    <p>{linking?t('أثبت ملكية حسابك السابق لإظهار أنظمتك واشتراكاتك في هذا الحساب.','Confirm your existing account to bring its systems and subscriptions here.'):
      forgot?t('اكتب البريد المسجّل لاستلام رابط الاستعادة.','Enter your registered email for a recovery link.'):
      reset||handover?t('استخدم ١٢ حرفًا على الأقل.','Use at least 12 characters.'):
      signup?t('حساب مجاني لخدمات دعيدر، بدون اشتراك تلقائي.','One free account. No automatic subscriptions.'):
      t('أدخل بيانات حسابك للوصول إلى خدماتك.','Access your services with your D_hub account.')}</p>
    {target && <div className="he-note">{t('بعد الدخول هترجع إلى ','After sign-in you’ll return to ')}<bdi dir="ltr">{target.split('?')[0]}</bdi></div>}
    {(expired||query.has('expired'))&&mode==='login'&&<div role="alert">{t('انتهت جلستك. سجّل الدخول للمتابعة.','Session expired. Sign in to continue.')}</div>}
    {oauth&&<div role="alert">{oauth==='cancelled'?t('ألغيت تسجيل الدخول عبر Google.','Google sign-in cancelled.'):t('تعثّر دخول Google. أعد المحاولة أو استخدم كلمة المرور.','Google sign-in failed. Retry or use your password.')}</div>}
    {google && !handover && (signup||mode==='login') && <>
      {embedded?<button className="he-secondary" onClick={openExternal}>{t('متابعة Google في متصفح خارجي','Continue Google in an external browser')}</button>:
        <a className="he-secondary" href={(config?'/api/ecosystem/google?':'/api/hub/google?')+googleQuery}><b className="text-lg text-blue-600">G</b>{t('المتابعة باستخدام Google','Continue with Google')}</a>}
      <p className="text-center">{t('أو بالبريد الإلكتروني','or use email')}</p>
    </>}
    {notice&&<div className="he-note" role="status">{notice==='sent'?t('لو البريد مسجّل، هيوصلك رابط صالح لمدة ساعة.','If registered, you’ll receive a link valid for one hour.'):
      notice==='copied'?t('تم نسخ الرابط. افتحه في المتصفح.','Open the copied link in your browser.'):t('تم تحديث كلمة المرور. سجّل دخولك.','Password updated. Sign in again.')}</div>}
    <form key={mode} className="he-form" onSubmit={submit}>
      {signup&&<Field lang={lang} name="name" min={2} label={t('الاسم','Name')}/>}
      {signup&&<CompanyField ar={lang==='ar'}/>}
      {!reset&&<Field lang={lang} name="email" email={signup||forgot} label={signup||forgot?t('البريد الإلكتروني','Email'):t('البريد الإلكتروني أو اسم المستخدم','Email or username')}/>}
      {!forgot&&<Field lang={lang} password name="password" min={signup||reset?12:1}
        label={handover?t('كلمة المرور المؤقتة','Temporary password'):signup?t('كلمة المرور (١٢ حرفًا على الأقل)','Password (12+ characters)'):t('كلمة المرور','Password')}/>}
      {handover&&<Field lang={lang} password name="new_password" min={12} label={t('كلمة المرور الجديدة','New password')}/>}
      {(reset||handover)&&<Field lang={lang} password name="confirm" min={12} label={t('تأكيد كلمة المرور','Confirm password')}/>}
      {mode==='login'&&!handover&&<button type="button" className="he-link" onClick={()=>change('forgot')}>{t('نسيت كلمة المرور؟','Forgot password?')}</button>}
      {(signup||mode==='login')&&<BranchChoice ar={lang==='ar'}/>}
      {!!error&&<div role="alert">{message}</div>}
      {error===410&&<button type="button" className="he-link" onClick={()=>change('forgot')}>{t('طلب رابط جديد','Request new link')}</button>}
      <button className="he-primary" type="submit" disabled={busy}>{busy?t('جارٍ المتابعة…','Working…'):forgot?t('إرسال رابط الاستعادة','Send recovery link'):handover?t('حفظ ومتابعة','Save and continue'):title}</button>
    </form>
    {linking?<a className="he-link" href={home}>{t('تخطي الربط','Skip linking')}</a>:
      <button className="he-link w-full" disabled={busy} onClick={()=>change(mode==='login'?'signup':'login')}>{mode==='login'?t('إنشاء حساب مجاني','Create free account'):t('العودة لتسجيل الدخول','Back to sign in')}</button>}
    {config&&mode==='login'&&!handover&&<button className="he-link w-full" onClick={()=>change('link')}><ShieldCheck size={16}/>{t('ربط حساب قديم','Link an existing account')}</button>}
  </>
}
