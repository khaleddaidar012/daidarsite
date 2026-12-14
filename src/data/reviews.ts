import type { ClientReview } from '@/types'

/**
 * التقييمات الحقيقية المنقولة حرفيًا من الموقع الرسمي (https://daidarsoluations.com/ar#testimonials)
 * مع ربط كل تقييم بمشروعه المعروف. عند توفر قاعدة البيانات، تُجلب التقييمات الحية من /api/reviews تلقائيًا.
 */
export const migratedReviews: ClientReview[] = [
  {
    id: '2e09b24b-d23c-4732-8408-d44dd4ed24ca',
    client_name: 'عبدالله عبداللطيف',
    client_company: 'شركة الساحة ترافيل',
    client_role: 'مدير شركة الساحة ترافيل',
    company_logo: '',
    rating: 5,
    comment: 'افكار ابداعيه جميله \nانضباط في المواعيد \nمعامله قمه في الاحترام \nاضافة جيده لاي بيزنس',
    comment_en:
      'Creative and thoughtful ideas, strong commitment to deadlines, respectful communication, and a genuine addition to any business.',
    project_id: 'al-saha-travel-web',
    project_slug: 'al-saha-travel-web',
    featured: 1,
    sort_order: 1,
    status: 'published',
    visible: 1,
    source_url: 'https://daidarsoluations.com/ar#testimonials',
    created_at: 1796154852846,
  },
  {
    id: '78279a7a-03e8-490e-aef1-b9e980682d07',
    client_name: 'Ahmed Tarek',
    client_company: 'Itqaan Quran Academy',
    client_role: 'Itqaan Quran Academy',
    company_logo: '',
    rating: 5,
    comment:
      'حقيقي شركه دعيدر هي كنز لأي حد عايز يطور من شغله صراحه ربنا يبارك فيهم و بنصح اي حد عايز يطور شغله للاحسن أنه يتعامل معاهم',
    comment_en:
      'Daidar Solutions is genuinely a great partner for anyone looking to elevate their business. Truly recommend working with them.',
    project_id: 'etqan-website',
    project_slug: 'etqan-website',
    featured: 1,
    sort_order: 2,
    status: 'published',
    visible: 1,
    source_url: 'https://daidarsoluations.com/ar#testimonials',
    created_at: 1796154240627,
  },
  {
    id: '25e62c25-7af6-4df3-a870-fa0cad77e01a',
    client_name: 'احمد توفيق',
    client_company: 'متجر على منصة متجري',
    client_role: 'مؤسس متجر',
    company_logo: '',
    rating: 5,
    comment: 'من أفضل واحسن الناس جوده وسرعه وافكار وحلول مبتكره وأسعار تنافسيه',
    comment_en:
      'Among the very best in quality, speed, innovative ideas and solutions, and competitive pricing.',
    project_id: 'daidar-store',
    project_slug: 'daidar-store',
    featured: 1,
    sort_order: 3,
    status: 'published',
    visible: 1,
    source_url: 'https://daidarsoluations.com/ar#testimonials',
    created_at: 1796242887130,
  },
]
