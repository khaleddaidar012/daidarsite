'use client'
import {useEffect} from 'react'
import {storeOwnerLoginUrl} from '../../../shared/hub-navigation'
export default function StoreOwnerLogin(){
 useEffect(()=>{const language=new URLSearchParams(window.location.search).get('lang')||'ar';window.location.replace(storeOwnerLoginUrl(language))},[])
 return <main dir="rtl" className="grid min-h-screen place-items-center bg-slate-50 p-6"><div className="text-center"><h1 className="text-xl font-bold">دخول أصحاب المتاجر</h1><p role="status" className="my-4 text-slate-500">جارٍ فتح تسجيل الدخول إلى إدارة متجرك…</p><a className="text-sky-700 underline" href={storeOwnerLoginUrl()}>متابعة إلى تسجيل الدخول</a></div></main>
}
