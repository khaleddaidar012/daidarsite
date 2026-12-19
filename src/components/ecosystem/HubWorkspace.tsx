'use client'
import { useCallback, useEffect, useState } from 'react';
import { Store, Monitor, Users, Wrench, ArrowLeft, ArrowRight, Blocks, UserRound, Plus, LogOut, ExternalLink, PackageOpen, Globe, Menu, X } from 'lucide-react';
import { type HubSection, safeHubReturn } from '../../../shared/hub-navigation';
import ServiceSlider from './ServiceSlider';
import HubPortal from '@/components/hub/HubPortal';
import SystemManagementService from '@/components/hub/SystemManagementService';
import UnifiedAdmin from './UnifiedAdmin';
import { AdminV2App } from '@/components/admin-v2/AdminV2App';
import { PartnersPortal } from '@/components/partners/PartnersPortal';
import EcosystemPanel from '../../../shared/EcosystemPanel';
import FloatingWhatsAppButton from '../../../shared/FloatingWhatsAppButton';
import { buildDaidarSupportWhatsAppUrl } from '../../../shared/whatsapp';
import { CalmPreloader } from '@/components/ui/CalmPreloader';
import styles from './workspace.module.css';
type User={id:string;name:string;email:string;platform_admin:boolean};
type Service={id:string;system:string;title:string;activity?:string;plan:string;status:string;start:number|null;end:number|null;can_access:boolean;offline?:boolean;preview_url?:string|null};
type Account={hub_link_required?:boolean;user:User;services:Service[];orders:{id:string;number:string;service:string;status:string;created_at:number}[];unavailable:string[]};
const labels:Record<string,[string,string]>={free:['مجاني','Free'],active:['نشط','Active'],trial:['تجريبي','Trial'],pending:['قيد المراجعة','Pending'],awaiting_activation:['بانتظار التفعيل','Awaiting activation'],awaiting_transfer:['بانتظار التحويل','Awaiting transfer'],under_review:['قيد المراجعة','Under review'],needs_info:['مطلوب معلومات','Information required'],approved:['تمت الموافقة','Approved'],rejected:['مرفوض','Rejected'],expired:['منتهي','Expired'],cancelled:['ملغي','Cancelled'],suspended:['موقوف','Suspended'],monthly:['شهري','Monthly'],yearly:['سنوي','Yearly']};
export default function HubWorkspace({locale,section='home',adminTab}:{locale:'ar'|'en';section?:HubSection;adminTab?:string}){
 const ar=locale==='ar',text=(a:string,b:string)=>ar?a:b,href=(s:HubSection)=>`/${locale}/hub${s==='home'?'':'/'+s}`;
 const [account,setAccount]=useState<Account|null>(null),[config,setConfig]=useState<any>(null),[loading,setLoading]=useState(true),[error,setError]=useState('');
 const [flowApproval,setFlowApproval]=useState(false);
 const [mobileNavOpen,setMobileNavOpen]=useState(false);
 const [hideLegacyBanner,setHideLegacyBanner]=useState(false);
 const [requestNotice,setRequestNotice]=useState(''),[requestBusy,setRequestBusy]=useState(false),[consultationKey,setConsultationKey]=useState('');
 const storeOrigin=config?.store||'https://daidarsoluations.com';
 const storeAppUrl=new URL(`/${locale}/hub/stores/`,storeOrigin).toString();
 const load=useCallback(async()=>{setLoading(true);setError('');try{
   const c=await fetch('/api/ecosystem/config',{cache:'no-store'});let current:Account|null=null;
   if(c.ok){setConfig(await c.json());const r=await fetch('/api/ecosystem/customer',{cache:'no-store'});if(r.status!==401){const d=await r.json();if(!r.ok)throw Error(d.error);current=d}}
   else if(c.status===503){const r=await fetch('/api/hub/session',{cache:'no-store'}),s=await r.json();if(!r.ok)throw Error(s.error);if(s.user){const o=await fetch('/api/hub/orders',{cache:'no-store'}),data=await o.json();if(!o.ok)throw Error(data.error);current={user:{...s.user,platform_admin:false},orders:data.orders.map((x:any)=>({id:x.id,number:x.order_number,service:x.snapshot.product,status:x.status,created_at:x.created_at})),unavailable:['store'],services:data.subscriptions.map((s:any)=>({id:s.id,system:'flow',title:s.snapshot.product,activity:s.snapshot.activity,plan:s.snapshot.period,status:s.expires_at&&s.expires_at<=Date.now()?'expired':s.status==='active'?'active':'pending',start:s.starts_at,end:s.expires_at,can_access:false,offline:true}))}}}
   else throw Error(text('تعذر التحقق من حسابك. حاول مرة أخرى.','Could not check your account. Please retry.'));
   setAccount(current);
   if(current&&new URLSearchParams(location.search).has('ecosystem_resume'))location.assign('/api/ecosystem/continue');
 }catch(e){setError(e instanceof Error?e.message:'Error')}finally{setLoading(false)}},[ar]);
 useEffect(()=>{void load()},[load]);
 useEffect(()=>{const q=new URLSearchParams(location.search);setFlowApproval(q.has('flow_code'));if(q.has('token')&&section!=='login')location.replace(href('login')+location.search);const oauth=q.get('oauth');if(oauth&&section!=='login'){if(oauth==='cancelled')setError(text('تم إلغاء تسجيل الدخول عبر Google.','Google sign-in was cancelled.'));else if(oauth==='unavailable')setError(text('تسجيل الدخول عبر Google غير مفعّل حاليًا في إعدادات Cloudflare.','Google sign-in is not configured on Cloudflare yet.'));else if(oauth==='conflict')setError(text('حساب Google هذا مرتبط بحساب دعيدر آخر بالفعل.','This Google account is already linked to another Daidar identity.'));else setError(text('تعذر إكمال تسجيل الدخول عبر Google. حاول مرة أخرى.','Could not complete Google sign-in. Please try again.'))}},[section,locale,ar]);
 async function logout(){try{const r=await fetch(config?'/api/ecosystem/logout':'/api/hub/logout',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'});if(!r.ok)throw Error(text('تعذر تسجيل الخروج','Could not sign out'));location.assign(href('home'))}catch(e){setError((e as Error).message)}}
 async function saveRequest(body:unknown){const r=await fetch('/api/ecosystem/requests',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}),d=await r.json();if(!r.ok)throw Error(d.error);setRequestNotice(text('تم حفظ طلبك للمتابعة: ','Your request was saved: ')+d.number)}
 const adminHref = adminTab && adminTab !== 'overview' ? `/${locale}/hub/admin/${adminTab}` : href('admin');
 const login=(destination:HubSection)=>href('login')+'?return_to='+encodeURIComponent(destination==='admin'?adminHref:href(destination));
 const storeAccess=account&&config?'/api/store/ecosystem/login?via=hub':login('stores');
 const Arrow=ar?ArrowLeft:ArrowRight;
 const stateLabel=(status:string)=>labels[status]?.[ar?0:1]||text('بحاجة إلى مراجعة','Needs review');
 const date=(value:number|null)=>value?new Date(value).toLocaleDateString(ar?'ar-EG':'en-US',{timeZone:'Africa/Cairo'}):'—';
 const services=[
  {id:'stores',Icon:Store,green:true,title:text('عاوز متجر إلكتروني','I need an online store'),description:text('اعرض منتجاتك واستقبل طلبات العملاء على واتساب.','Show your products and receive customer orders on WhatsApp.'),action:text('استكشف المتاجر','Explore stores')},
  {id:'systems',Icon:Monitor,title:text('عاوز أنظّم نشاطي التجاري','I want to organize my business'),description:text('تابع المبيعات والمخزون والفواتير بسهولة.','Manage sales, inventory and invoices with ease.'),examples:ar?['محل ملابس','سوبر ماركت','أدوات كهربائية']:['Clothing shop','Supermarket','Electrical supplies'],action:text('استكشف الأنظمة','Explore systems')},
  {id:'other-services',Icon:Users,title:text('عاوز أدير العملاء وفريق العمل','I want to manage customers and my team'),description:text('تابع العملاء والمهام ونظّم شغل فريقك.','Follow customers and tasks, and organize your team.'),soon:true,action:text('قريبًا','Coming soon')},
  {id:'other-services',Icon:Wrench,title:text('محتاج خدمة تانية؟','Need another service?'),description:text('إدارة الأنظمة الحالية، الدعم الفني، والاستشارات التقنية.','System management, support and technical advice.'),action:text('اطلب استشارة','Request advice')}
 ];
 function serviceCards(subscriptions=false){return <>{account!.services.length?<div className={styles.grid}>{account!.services.map(s=><article key={s.system+s.id} className={styles.card}><div className={styles.statusRow}><span className={`${styles.icon} ${s.system==='store'?styles.green:''}`}>{s.system==='store'?<Store size={25}/>:<Monitor size={25}/>}</span><span className={styles.badge} data-state={s.status}>{stateLabel(s.status)}</span></div><h2>{s.title}</h2>{s.activity&&<p>{s.activity}</p>}<p>{labels[s.plan]?stateLabel(s.plan):s.plan}</p><dl className={styles.accountData}><div><dt>{text('تاريخ البداية','Start date')}</dt><dd>{date(s.start)}</dd></div><div><dt>{text('تاريخ الانتهاء','End date')}</dt><dd>{date(s.end)}</dd></div></dl>{s.offline&&<p>{text('تستخدم هذا النظام من البرنامج المثبّت على جهازك.','Use this system through the app installed on your computer.')}</p>}<div className={styles.actions}>{s.system==='store'&&s.can_access?<a className={styles.button} href={storeAccess}>{text('إدارة المتجر','Manage store')}</a>:s.status==='expired'?<a className={styles.button} href={href('other-services')}>{text('تجديد الاشتراك','Renew subscription')}</a>:<a className={`${styles.button} ${styles.secondary}`} href={href('subscriptions')}>{text('متابعة اشتراكي','View subscription')}</a>}{s.preview_url&&<a className={`${styles.button} ${styles.secondary}`} href={s.preview_url} target="_blank" rel="noopener noreferrer" referrerPolicy="no-referrer">{text('معاينة المتجر','Preview store')}<ExternalLink size={16}/></a>}</div></article>)}</div>:<section className={`${styles.card} ${styles.empty}`}><span className={styles.icon}><PackageOpen size={30}/></span><h2>{text('لسه ما عندكش خدمات مفعلة.','You have no active services yet.')}</h2><p>{text('اختار الخدمة المناسبة لنشاطك ونساعدك تبدأ.','Choose a service for your business and we will help you start.')}</p><a className={`${styles.button} ${styles.dark} ${styles.shimmer}`} href={href('services')}>{text('اطلب خدمتك الأولى','Request your first service')}</a></section>}<div className={styles.intro}><a className={`${styles.button} ${styles.dark} ${styles.shimmer}`} href={href('services')}><Plus size={19}/>{text('اطلب خدمة جديدة','Request a new service')}</a></div>{subscriptions&&<section className={styles.notice}><h2>{text('طلباتي','My requests')}</h2>{account!.orders.length?account!.orders.map(o=><p key={o.id}>{o.number} · {o.service} · {stateLabel(o.status)}</p>):<p>{text('لا توجد طلبات مسجلة بعد.','No recorded requests yet.')}</p>}</section>}</>}
 const privatePage=['dashboard','my-services','subscriptions','account','partners','admin'].includes(section);
 if(section==='admin'&&account?.user.platform_admin){
  return <AdminV2App locale={locale} account={account} initialTab={adminTab} />;
 }
 if(loading&&privatePage){
  return <CalmPreloader locale={locale} brand="daidar" fullScreen title={text('جارٍ تجهيز دعيدر هب','Preparing Daidar Hub')} subtitle={text('يتم تحميل حسابك وصلاحياتك…','Loading your account and workspace…')} />;
 }
 return <div className={styles.page} dir={ar?'rtl':'ltr'}>
 <header className={styles.header}>
  <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-3 px-4 py-3 sm:px-5 sm:py-4">
   <a href={href('home')} className="flex shrink-0 items-center gap-2.5 text-lg font-black text-[#10243c] sm:text-xl">
    <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#009fe3] text-white sm:h-11 sm:w-11 sm:rounded-[14px]">
     <Blocks size={21}/>
    </span>
    <span>{text('دعيدر هب','Daidar Hub')}</span>
   </a>

   {/* Desktop Navigation */}
   <nav className="hidden md:flex items-center gap-2" aria-label={text('التنقل الرئيسي','Main navigation')}>
    <a href={href('home')} aria-current={section==='home'?'page':undefined} className="rounded-xl px-3 py-2 text-sm font-bold text-slate-700 hover:bg-slate-100 aria-[current=page]:bg-sky-50 aria-[current=page]:text-sky-700">{text('الرئيسية','Home')}</a>
    {account&&<a href={href('dashboard')} className="rounded-xl px-3 py-2 text-sm font-bold text-slate-700 hover:bg-slate-100">{text('خدماتي','My services')}</a>}
    <a href={href('partners')} aria-current={section==='partners'?'page':undefined} className="rounded-xl px-3 py-2 text-sm font-bold text-slate-700 hover:bg-slate-100 aria-[current=page]:bg-sky-50 aria-[current=page]:text-sky-700">{text('شركاء دعيدر','Partners')}</a>
    <a href={href('services')} className="rounded-xl px-3 py-2 text-sm font-bold text-slate-700 hover:bg-slate-100">{text('طلب خدمة جديدة','New service')}</a>
    <a href={`/${ar?'en':'ar'}/hub${section==='home'?'':'/'+section}`} lang={ar?'en':'ar'} className="rounded-xl p-2 text-slate-600 hover:bg-slate-100" title={ar?'English':'العربية'}><Globe size={17}/><span className="sr-only">{ar?'English':'العربية'}</span></a>
    {account?<details className={styles.menu}><summary className="list-none rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-bold text-slate-800 cursor-pointer"><UserRound size={16} className="inline me-1"/> {account.user.name}</summary><div className={styles.menuPanel}><a href={href('dashboard')}>{text('لوحة التحكم','Dashboard')}</a><a href={storeAccess}>{text('إدارة متجري','My Matjari Store')}</a><a href={href('subscriptions')}>{text('اشتراكاتي','Subscriptions')}</a><a href={href('account')}>{text('حسابي','Account')}</a>{account.user.platform_admin&&<a href={href('admin')}>{text('الإدارة المركزية','Administration')}</a>}<button onClick={()=>void logout()}><LogOut size={15} className="inline me-1"/> {text('تسجيل الخروج','Sign out')}</button></div></details>:!loading&&<><a href={login(section==='admin'?'admin':'dashboard')} className="rounded-xl px-3 py-2 text-sm font-bold text-slate-700 hover:bg-slate-100">{text('تسجيل الدخول','Sign in')}</a>{section!=='admin'&&<a className="rounded-xl border border-sky-200 bg-sky-50 px-3.5 py-2 text-sm font-extrabold text-sky-800 hover:bg-sky-100" href={login('dashboard')+'&mode=signup'}>{text('إنشاء حساب','Create account')}</a>}</>}
    <a href={account?storeAccess:`/store-login?lang=${locale}`} className="inline-flex items-center gap-1.5 rounded-xl bg-[#008cc9] px-3.5 py-2 text-sm font-extrabold text-white shadow-xs hover:bg-[#0077ac]"><Store size={15}/><span>{account?text('متجري','My Store'):text('دخول المتاجر','Store Login')}</span></a>
   </nav>

   {/* Mobile Single-Row Compact Controls */}
   <div className="flex items-center gap-2 md:hidden">
    <a href={account?storeAccess:`/store-login?lang=${locale}`} className="inline-flex items-center gap-1.5 rounded-xl bg-[#008cc9] px-3 py-2 text-xs font-extrabold text-white shadow-xs">
     <Store size={14}/>
     <span>{account?text('متجري','My Store'):text('المتاجر','Stores')}</span>
    </a>
    <button
     type="button"
     onClick={()=>setMobileNavOpen(v=>!v)}
     aria-expanded={mobileNavOpen}
     aria-label={text('القائمة','Menu')}
     className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700"
    >
     {mobileNavOpen?<X size={18}/>:<Menu size={18}/>}
    </button>
   </div>
  </div>

  {/* Mobile Dropdown Drawer */}
  {mobileNavOpen&&(
   <div className="border-t border-slate-200 bg-white px-4 py-3 md:hidden space-y-1.5 shadow-sm">
    {account&&(
     <div className="mb-2 flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-xs">
      <span className="font-extrabold text-slate-800 truncate"><UserRound size={14} className="inline me-1"/> {account.user.name}</span>
      <button type="button" onClick={()=>void logout()} className="font-bold text-rose-600">{text('خروج','Sign out')}</button>
     </div>
    )}
    <a href={href('home')} className="block rounded-xl px-3 py-2.5 text-sm font-bold text-slate-800 hover:bg-slate-50">{text('الرئيسية','Home')}</a>
    {account&&<a href={href('dashboard')} className="block rounded-xl px-3 py-2.5 text-sm font-bold text-slate-800 hover:bg-slate-50">{text('خدماتي','My services')}</a>}
    <a href={href('partners')} className="block rounded-xl px-3 py-2.5 text-sm font-bold text-sky-700 hover:bg-sky-50">{text('شركاء دعيدر والأكاديمية','Daidar Partners & Academy')}</a>
    {account&&<a href={href('subscriptions')} className="block rounded-xl px-3 py-2.5 text-sm font-bold text-slate-800 hover:bg-slate-50">{text('اشتراكاتي','Subscriptions')}</a>}
    <a href={href('services')} className="block rounded-xl px-3 py-2.5 text-sm font-bold text-slate-800 hover:bg-slate-50">{text('طلب خدمة جديدة','New service')}</a>
    {account?.user.platform_admin&&<a href={href('admin')} className="block rounded-xl px-3 py-2.5 text-sm font-bold text-sky-700 hover:bg-sky-50">{text('الإدارة المركزية','Administration')}</a>}
    {!account&&!loading&&(
     <div className="grid grid-cols-2 gap-2 pt-1">
      <a href={login(section==='admin'?'admin':'dashboard')} className="rounded-xl border border-slate-200 py-2.5 text-center text-xs font-extrabold text-slate-800">{text('تسجيل الدخول','Sign in')}</a>
      <a href={login('dashboard')+'&mode=signup'} className="rounded-xl bg-[#008cc9] py-2.5 text-center text-xs font-extrabold text-white">{text('إنشاء حساب','Sign up')}</a>
     </div>
    )}
    <div className="border-t border-slate-100 pt-2">
     <a href={`/${ar?'en':'ar'}/hub${section==='home'?'':'/'+section}`} lang={ar?'en':'ar'} className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-slate-500">
      <Globe size={14}/><span>{ar?'Switch to English':'التبديل للعربية'}</span>
     </a>
    </div>
   </div>
  )}
 </header>
 <main className={styles.container}>
 {error&&<div role="alert" className={`${styles.notice} ${styles.error}`}><p>{error}</p><button className={styles.button} onClick={()=>void load()}>{text('إعادة المحاولة','Retry')}</button></div>}
 {loading&&<CalmPreloader locale={locale} brand="daidar" title={text('جارٍ تحميل حسابك','Loading your account')} subtitle={text('لحظات بسيطة…','Just a moment…')}/>}
 {account?.hub_link_required&&!hideLegacyBanner&&<section className="mb-5 rounded-2xl border border-amber-200 bg-amber-50/80 p-4 text-slate-800" role="status"><div className="flex items-start justify-between gap-3"><div className="space-y-1"><h2 className="text-sm font-black text-amber-950">{text('لديك حساب دعيدر سابق؟ اربطه هنا لإظهار خدماتك القديمة','Have an older Daidar account? Link it here')}</h2><p className="text-xs leading-5 text-amber-900/80">{text('حسابك الجديد شغّال بالفعل وتقدر تفتح متجري أو تطلب خدماتك فورًا. اربط حسابك القديم فقط لو عندك اشتراكات سابقة.','Your account is active now. Only link an older account if you have previous subscriptions.')}</p></div><button type="button" onClick={()=>setHideLegacyBanner(true)} aria-label={text('إغلاق','Dismiss')} className="rounded-lg p-1 text-amber-800 hover:bg-amber-100"><X size={16}/></button></div><div className="mt-3 flex flex-wrap gap-2">{config?.google&&<a className="inline-flex items-center rounded-xl bg-[#008cc9] px-3.5 py-2 text-xs font-extrabold text-white" href={'/api/ecosystem/google?return_to='+encodeURIComponent(href('dashboard'))}>{text('ربط Google القديم','Link Google')}</a>}<a className="inline-flex items-center rounded-xl border border-amber-300 bg-white px-3.5 py-2 text-xs font-extrabold text-slate-800" href={login('dashboard')+'&ecosystem_link=1'}>{text('ربط بكلمة المرور','Link with password')}</a></div></section>}
 {flowApproval&&<EcosystemPanel system="hub" ar={ar}/>}
 {section==='login'?<div className={styles.detail}><HubPortal locale={locale} entry="login" embedded/></div>:privatePage&&!account&&!loading?<section className={`${styles.card} ${styles.empty}`}><h1>{text('سجّل الدخول للوصول إلى خدماتك','Sign in to access your services')}</h1><p>{text('هنرجعك لنفس الصفحة بعد الدخول.','You will return here after signing in.')}</p><a className={styles.button} href={login(section)}>{text('تسجيل الدخول','Sign in')}</a></section>:section==='admin'&&account?(account.user.platform_admin?<UnifiedAdmin ar={ar} onLogout={()=>void logout()} storeOrigin={storeAppUrl}/>:<div role="alert" className={styles.notice}>{text('هذه الصفحة مخصصة لإدارة المنظومة.','This page is for platform administrators.')}</div>):<>
 {account&&['home','dashboard','my-services','subscriptions'].includes(section)&&<section className={styles.greeting}><div><p className={styles.eyebrow}>{text('كل خدماتك في مكان واحد','All your services in one place')}</p><h2>{text('أهلًا، ','Hello, ')}{account.user.name}</h2></div><div className={styles.actions}><a className={styles.button} href={storeAccess}><Store size={17}/>{text('افتح متجري','Open Matjari')}</a><a className={`${styles.button} ${styles.secondary}`} href={href('dashboard')}>{text('خدماتي','My services')}</a><a className={`${styles.button} ${styles.dark} ${styles.shimmer}`} href={href('services')}>{text('اطلب خدمة جديدة','Request service')}<Plus size={17}/></a></div></section>}
 {['home','services'].includes(section)&&<><ServiceSlider ar={ar}/><div className={styles.intro}><h2>{text('إيه اللي محتاجه لشغلك؟','What does your business need?')}</h2><p>{text('اختار الخدمة المناسبة، وإحنا نساعدك تبدأ.','Choose the right service. We will help you get started.')}</p></div><div className={styles.grid}>{services.map((s,i)=><a key={i} href={href(s.id as HubSection)+(s.soon?'?category=team':'')} className={`${styles.card} ${styles.serviceCard}`}><span className={`${styles.icon} ${s.green?styles.green:''}`}><s.Icon size={27}/></span><h2>{s.title}</h2><p>{s.description}</p>{s.examples&&<div className={styles.badges}>{s.examples.map(e=><span key={e} className={styles.badge}>{e}</span>)}</div>}<span className={styles.cardAction}>{s.action}<Arrow size={17}/></span></a>)}</div></>}
 {account&&['dashboard','my-services','subscriptions'].includes(section)&&<><nav className={styles.tabs} aria-label={text('حسابي وخدماتي','My account and services')}>{(['dashboard','subscriptions','account'] as const).map(s=><a href={href(s)} key={s} aria-current={section===s?'page':undefined}>{s==='dashboard'?text('خدماتي','My services'):s==='subscriptions'?text('اشتراكاتي وطلباتي','Subscriptions & requests'):text('حسابي','Account')}</a>)}</nav>{account.unavailable.length>0&&<p className={styles.notice}>{text('بعض الخدمات تحتاج ربط حسابك القديم لتظهر هنا.','Some services require linking your existing account to appear here.')}</p>}{serviceCards(section==='subscriptions')}</>}
 {section==='partners'&&account&&<PartnersPortal locale={locale} />}
 {section==='account'&&account&&<section className={`${styles.card} ${styles.detail}`}><h1>{text('حسابي','My account')}</h1><dl className={styles.accountData}><div><dt>{text('الاسم','Name')}</dt><dd>{account.user.name}</dd></div><div><dt>{text('البريد الإلكتروني','Email')}</dt><dd dir="ltr">{account.user.email}</dd></div></dl><a className={`${styles.button} ${styles.secondary}`} href={login('account')+'&ecosystem_link=1'}>{text('ربط حساب هب القديم بكلمة المرور','Connect existing Hub account with password')}</a><p>{text('لو عندك حساب متجر قديم، اربطه بعد إدخال بياناته وتأكيد الربط.','Connect an existing Store account by verifying its credentials and confirming the link.')}</p><a className={styles.button} href={storeAccess}>{text('ربط حساب متجري القديم','Connect existing Store account')}</a>{config?.google&&<a className={`${styles.button} ${styles.secondary}`} href={'/api/ecosystem/google?return_to='+encodeURIComponent(href('account'))}>{text('ربط Google','Connect Google')}</a>}<button className={`${styles.button} ${styles.secondary}`} onClick={()=>void logout()}>{text('تسجيل الخروج','Sign out')}</button></section>}
 {section==='stores'&&<section className={`${styles.card} ${styles.detail}`}><span className={`${styles.icon} ${styles.green}`}><Store size={28}/></span><h1>{text('متجرك الإلكتروني، جاهز لشغلك','Your online store, built for your business')}</h1><p>{text('اعرض منتجاتك وأسعارك وصورها، وشارك رابط متجرك مع عملائك. تصلك تفاصيل الطلب على واتساب، وتدير المنتجات من لوحة بسيطة.','Show products, prices and photos, then share your store link. Receive order details on WhatsApp and manage products from a simple dashboard.')}</p><div className={styles.actions}><a href={storeAccess} className={styles.button}>{text('ابدأ متجري','Start my store')}</a><a href={storeAppUrl+'?view=explore_stores'} className={`${styles.button} ${styles.secondary}`}>{text('استكشف المتاجر','Explore stores')}</a></div></section>}
 {section==='systems'&&<section className={styles.detail}><h1>{text('نظّم نشاطك التجاري','Organize your business')}</h1><p>{text('حلول للمبيعات والمخزون والفواتير تناسب نشاطك. اختر نشاطك وراجع تفاصيل الاشتراك قبل الطلب.','Sales, inventory and invoicing tools for your business. Choose your activity and review the subscription before ordering.')}</p>{account?<div className={styles.legacy}><HubPortal locale={locale} entry="systems" embedded/></div>:<div className={styles.notice}><div className={styles.badges}>{(ar?['محل ملابس','سوبر ماركت','أدوات كهربائية']:['Clothing shop','Supermarket','Electrical supplies']).map(a=><span className={styles.badge} key={a}>{a}</span>)}</div><p>{text('استكشف الحل المناسب، ثم سجّل الدخول لتقديم طلبك ومتابعته.','Find the right solution, then sign in to request it and track progress.')}</p><a className={styles.button} href={login('systems')}>{text('متابعة اختيار النظام','Choose my system')}</a></div>}</section>}
 {section==='other-services'&&<section className={styles.detail}><div className={styles.notice}><h1>{text('إدارة أنظمتك والدعم الفني','System management & support')}</h1><p>{text('إدارة بيانات وأنظمة إلكترونية تساعد السيستم بتاعك يشتغل بتكلفة أقل.','Data and system management that helps your business run at a lower cost.')}</p><p>{text('إدارة العملاء وفريق العمل: قريبًا. الاشتراك غير متاح حاليًا.','Customer and team management: coming soon. Subscriptions are not yet available.')}</p></div>{account&&config&&<form className={styles.notice} onSubmit={async e=>{e.preventDefault();if(requestBusy)return;const form=e.currentTarget;setRequestBusy(true);setError('');const key=consultationKey||crypto.randomUUID();setConsultationKey(key);try{await saveRequest({operation_id:key,kind:'consultation',note:new FormData(form).get('note')});setConsultationKey('');form.reset()}catch(e){setError((e as Error).message)}finally{setRequestBusy(false)}}}><label className="block font-bold">{text('محتاج استشارة في إيه؟','What would you like advice on?')}<textarea name="note" required maxLength={2000} className="mt-3 block w-full rounded-xl border p-4"/></label><button className={styles.button} disabled={requestBusy}>{text('أرسل طلب الاستشارة','Send consultation request')}</button></form>}{requestNotice&&<p role="status" className={styles.notice}>{requestNotice}</p>}{account?<SystemManagementService ar={ar} onRequest={config?saveRequest:undefined} onBack={()=>location.assign(href('services'))}/>:<a className={styles.button} href={login('other-services')}>{text('اطلب استشارة أو خدمة إدارة السيستم','Request advice or system management')}</a>}</section>}
 </>}
 <footer className={styles.footer}>{text('دعيدر هب · حلول أبسط، لشغل أفضل.','Daidar Hub · Simple tools for better business.')}</footer>
 </main>
 {section!=='admin'&&section!=='login'&&<FloatingWhatsAppButton scope="hub" ar={ar} href={buildDaidarSupportWhatsAppUrl(text('مرحبًا، أحتاج مساعدة في دعيدر هب','Hello, I need help with Daidar Hub'))}/>}
 </div>;
}
