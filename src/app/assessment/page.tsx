import type { Metadata } from 'next'
import AssessmentPage from './AssessmentPage'
export const metadata:Metadata={title:'اختبارات دعيدر',robots:{index:false,follow:false},referrer:'no-referrer'}
export default function Page(){return <AssessmentPage/>}
