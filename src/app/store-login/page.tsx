'use client'
import { useEffect, useState } from 'react'
import { storeOwnerLoginUrl } from '../../../shared/hub-navigation'
import { CalmPreloader } from '@/components/ui/CalmPreloader'

export default function StoreOwnerLogin() {
  const [lang, setLang] = useState<'ar' | 'en'>('ar')

  useEffect(() => {
    const language = new URLSearchParams(window.location.search).get('lang') === 'en' ? 'en' : 'ar'
    setLang(language)
    window.location.replace(storeOwnerLoginUrl(language))
  }, [])

  return (
    <CalmPreloader
      locale={lang}
      brand="matjari"
      fullScreen
      title={lang === 'en' ? 'Opening Store Owner Login' : 'دخول أصحاب المتاجر'}
      subtitle={lang === 'en' ? 'Redirecting you securely to your store dashboard…' : 'جارٍ تحويلك بأمان إلى لوحة إدارة متجرك…'}
      fallbackHref={storeOwnerLoginUrl(lang)}
      fallbackLabel={lang === 'en' ? 'Continue to login' : 'متابعة إلى تسجيل الدخول'}
    />
  )
}
