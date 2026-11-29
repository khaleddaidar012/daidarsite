import type { Metadata } from 'next'
import HubWorkspace from '@/components/ecosystem/HubWorkspace'
import { hubAdminSubroutes } from '../../../../../../shared/hub-navigation'

export const dynamicParams = false

export function generateStaticParams() {
  return ['ar', 'en'].flatMap((locale) =>
    hubAdminSubroutes.map((tab) => ({ locale, tab }))
  )
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; tab: string }>
}): Promise<Metadata> {
  const { locale } = await params
  return {
    title:
      locale === 'en'
        ? 'Daidar Hub — Enterprise Control Center'
        : 'دعيدر هب — مركز التحكم الإداري',
    robots: { index: false, follow: false },
  }
}

export default async function HubAdminTabPage({
  params,
}: {
  params: Promise<{ locale: string; tab: string }>
}) {
  const { locale, tab } = await params
  return (
    <HubWorkspace
      locale={locale === 'en' ? 'en' : 'ar'}
      section="admin"
      adminTab={tab}
    />
  )
}
