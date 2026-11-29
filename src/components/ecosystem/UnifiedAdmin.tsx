'use client'

import { AdminV2App } from '@/components/admin-v2/AdminV2App'

export default function UnifiedAdmin({
  ar,
  initialTab,
}: {
  ar: boolean
  onLogout?: () => void
  storeOrigin?: string
  initialTab?: string
}) {
  return (
    <AdminV2App
      locale={ar ? 'ar' : 'en'}
      account={{
        user: {
          id: 'platform-admin',
          name: ar ? 'إدارة المنصة' : 'Platform Admin',
          email: '',
          platform_admin: true,
        },
      }}
      initialTab={initialTab}
    />
  )
}
