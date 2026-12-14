export type ProjectCategory =
  | 'website'
  | 'ecommerce'
  | 'system'
  | 'saas'
  | 'desktop'
  | 'booking'
  | 'education'
  | 'product'

export type ProjectShowcaseType =
  | 'web_mock'
  | 'desktop_mock'
  | 'dashboard_mock'
  | 'saas_mock'

export interface ProjectGalleryItem {
  id: string
  url: string
  captionAr?: string
  captionEn?: string
  kind?: 'desktop' | 'mobile' | 'dashboard' | 'windows' | 'screen'
}

export interface ProjectExtraLink {
  labelAr: string
  labelEn?: string
  url: string
}

export interface Project {
  managed?: boolean
  id: string
  slug: string
  category: ProjectCategory
  status: 'published' | 'draft' | 'archived'
  titleAr: string
  titleEn: string
  clientNameAr?: string
  clientNameEn?: string
  logo?: string | null
  descriptionAr: string
  descriptionEn: string
  longDescriptionAr: string
  longDescriptionEn: string
  challengeAr?: string
  challengeEn?: string
  solutionAr?: string
  solutionEn?: string
  businessValueAr?: string
  businessValueEn?: string
  technologiesAr: string[]
  technologiesEn: string[]
  featuresAr: string[]
  featuresEn: string[]
  image: string | null
  gallery?: ProjectGalleryItem[]
  link: string | null
  demoLink?: string | null
  extraLinks?: ProjectExtraLink[]
  relatedIds?: string[]
  showcaseType?: ProjectShowcaseType
  deliveryStatus?: 'completed' | 'in_progress' | 'draft_content'
  isOwnProduct?: boolean
  featured?: boolean
  order: number
  seoTitleAr?: string
  seoTitleEn?: string
  seoDescriptionAr?: string
  seoDescriptionEn?: string
  relatedServiceSlug?: 'websites' | 'ecommerce-stores' | 'erp-crm-systems' | 'booking-systems'
  hasRealScreenshots?: boolean
}

export interface ClientReview {
  id: string
  client_name: string
  client_company?: string
  client_role: string
  company_logo?: string
  rating: number
  comment: string
  comment_en?: string
  project_id?: string
  project_slug?: string
  featured?: number
  sort_order?: number
  status?: 'published' | 'hidden' | 'archived'
  visible?: number
  source_url?: string
  created_at: number
}

export type Locale = 'ar' | 'en'

export interface ServiceRequest {
  name: string
  phone: string
  email: string
  service: string
  description: string
}

export type ServiceId = 'website' | 'ecommerce' | 'system' | 'saas' | ''
