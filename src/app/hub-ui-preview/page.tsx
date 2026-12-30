import { notFound } from 'next/navigation'
import Gallery from './Gallery'

export const metadata = {
  title: 'مكتبة عناصر دعيدر هب',
  robots: { index: false, follow: false },
}

export default function HubUiPreview() {
  if (process.env.NODE_ENV !== 'development' && !process.env.CF_PAGES_BRANCH?.startsWith('codex/hub-v3-')) {
    notFound()
  }
  return <Gallery />
}
