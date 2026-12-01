import type { Metadata } from 'next'
import { HiddenReviewForm } from '@/components/reviews/HiddenReviewForm'

export const metadata: Metadata = {
  title: 'شاركنا رأيك | دعيدر للحلول البرمجية',
  description: 'نموذج خاص لتسجيل آراء وتقييمات عملاء دعيدر للحلول البرمجية.',
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: {
      index: false,
      follow: false,
      noimageindex: true,
    },
  },
}

export default function HiddenReviewSubmissionPage() {
  return <HiddenReviewForm />
}
