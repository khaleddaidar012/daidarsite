import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'دخول أصحاب المتاجر | دعيدر للحلول البرمجية',
  robots: { index: false, follow: false },
}

export default function StoreLoginLayout({ children }: { children: React.ReactNode }) {
  return children
}
