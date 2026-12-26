'use client'

import { useState, type ReactNode } from 'react'
import Link from 'next/link'
import { ArrowLeft, ArrowRight, Globe2, Moon, Sun, ShieldCheck, Store, Boxes, LayoutGrid } from 'lucide-react'
import { useTheme } from '@/components/providers/ThemeProvider'
import { useHubAuth } from '@/components/providers/HubAuthProvider'
import { translate, destination, type Language } from './hubEntryRouting'
import { HubSignIn } from './HubSignIn'
import { HubSetup } from './HubSetup'
import './hub-entry.css'

function Brand({ lang }: { lang: Language }) {
  return <Link href={'/'+lang+'/hub'} className="he-brand">
    <img width="40" height="40" src="/daidar-logo.png" alt="" />
    <span>{translate(lang)('دعيدر هب','Daidar Hub')}</span>
  </Link>
}

function Preferences({ lang, onLanguage }: { lang: Language; onLanguage: () => void }) {
  const { theme, toggleTheme } = useTheme()
  const t = translate(lang)
  return <div className="flex gap-2">
    <button className="he-control" onClick={onLanguage} type="button"><Globe2 size={17}/>{t('English','العربية')}</button>
    <button className="he-control" onClick={toggleTheme} type="button" aria-label={t('تغيير المظهر','Change theme')}>{theme === 'dark' ? <Sun size={19}/> : <Moon size={19}/>}</button>
  </div>
}

export function PublicHub({ lang, children, switchLanguage }: { lang:Language; children:ReactNode; switchLanguage:()=>void }) {
  const t=translate(lang)
  const home='/'+lang+'/hub'
  return <div dir={lang==='ar'?'rtl':'ltr'} className="he-root">
    <header className="he-top">
      <Brand lang={lang}/>
      <Preferences lang={lang} onLanguage={switchLanguage}/>
      <nav className="flex flex-wrap items-center gap-3">
        <a className="he-link" href={'/'+lang}>{t('الموقع الرئيسي','Main site')}</a>
        <Link className="he-link" href={home+'/login'}>{t('تسجيل الدخول','Sign in')}</Link>
        <Link className="he-primary" href={home+'/login?mode=signup'}>{t('إنشاء حساب مجاني','Create free account')}</Link>
      </nav>
    </header>
    <main className="mx-auto max-w-7xl px-4 py-5 md:px-8">{children}</main>
  </div>
}

export function EntryLoading({ locale }: {locale:Language}) {
  return <div className="he-root grid place-items-center" role="status" aria-label={translate(locale)('جارٍ التحقق من الجلسة','Checking session')}>
    <div className="he-card space-y-5 motion-safe:animate-pulse" aria-hidden>
      {[65,95,100,100,80].map((width,i)=><div key={i} style={{width:width+'%'}} className="h-9 rounded-xl bg-slate-200 dark:bg-slate-700"/>)}
    </div>
  </div>
}

export function HubEntry({ locale, setup=false, unavailable=false }: { locale: Language; setup?:boolean; unavailable?:boolean }) {
  const [lang, setLang] = useState(locale)
  const t=translate(lang)
  const { refreshSession, account, logout }=useHubAuth()
  const home='/'+lang+'/hub'
  const Arrow=lang==='ar'?ArrowRight:ArrowLeft
  function switchLanguage() {
    const next = lang==='ar'?'en':'ar'
    const url = new URL(location.href)
    url.pathname=url.pathname.replace(/^\/(ar|en)\//,'/'+next+'/')
    if (url.searchParams.has('return_to')) url.searchParams.set('return_to',destination(next))
    // Keep form values in the mounted form only, including during a locale change.
    history.replaceState(null,'',url)
    setLang(next)
  }
  return <main className="he-root he-entry" lang={lang} dir={lang==='ar'?'rtl':'ltr'}>
    <aside>
      <Brand lang={lang}/>
      <div className="he-story">
        <small>{setup?t('إعداد مساحة العمل','Set up your workspace'):t('حساب واحد لكل خدماتك','One Daidar account')}</small>
        <h1>{setup?t('خلّي مساحة العمل تناسب نشاطك','Make this workspace yours'):t('حساب واحد لإدارة متجرك وأنظمة أعمالك','One home for your store and business')}</h1>
        <p>{t('تابع خدماتك واشتراكاتك، وافتح أدوات شغلك من مكان واحد.','Manage your services, subscriptions and everyday tools in one place.')}</p>
        {[[Store,t('متجري','D Store'),t('منتجاتك وطلبات عملائك','Products and orders')],
          [Boxes,t('دعيدر فلو','D Flow'),t('المبيعات والمخزون','Sales and inventory')],
          [LayoutGrid,t('أدوات الأعمال','Business tools'),t('حاسبات وأدوات مجانية','Free calculators and tools')]].map(([Icon,label,desc])=>{
          const Glyph=Icon as typeof Store
          return <div key={String(label)}><Glyph size={21}/><div><b>{String(label)}</b><p>{String(desc)}</p></div></div>
        })}
      </div>
      <footer><ShieldCheck size={18}/>{t('بيانات حسابك خاصة بك','Your account details stay private')}</footer>
    </aside>
    <section className="he-stage">
      <header>
        {setup ? <button className="he-link" onClick={()=>void logout(home)}>{t('تسجيل الخروج','Sign out')}</button> :
          <a className="he-link" href={home}><Arrow size={17}/>{t('العودة إلى هب','Back to Hub')}</a>}
        <Preferences lang={lang} onLanguage={switchLanguage}/>
      </header>
      <div className={'he-card'+(setup?' he-wide':'')}>
        {unavailable ? <><h2>{t('تعذّر التحقق من الجلسة','Could not check your session')}</h2>
          <p role="alert">{t('راجع اتصالك بالإنترنت وحاول مرة أخرى.','Check your connection and try again.')}</p>
          <button className="he-primary" onClick={()=>void refreshSession(true)}>{t('إعادة المحاولة','Retry')}</button></> :
          setup && account?.onboarding ? <HubSetup lang={lang} progress={account.onboarding} name={account.user.name} email={account.user.email}/> :
          <HubSignIn lang={lang}/>}
      </div>
    </section>
  </main>
}
