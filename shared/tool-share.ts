export const OFFICIAL_TOOLS_ORIGIN = 'https://daidarsoluations.com'

export function buildCanonicalToolShareUrl(locale: 'ar' | 'en', slug: string): string {
  const safeLocale = locale === 'en' ? 'en' : 'ar'
  const safeSlug = slug.trim().replace(/^\/+|\/+$/g, '')
  return `${OFFICIAL_TOOLS_ORIGIN}/${safeLocale}/tools/${encodeURIComponent(safeSlug)}`
}

export function buildToolShareMessage(locale: 'ar' | 'en', title: string, shareUrl: string): string {
  const cleanTitle = title.trim()
  if (locale === 'en') {
    return `Check out this free business tool from Daidar: ${cleanTitle}\n${shareUrl}`
  }
  return `جرّب هذه الأداة المجانية من دعيدر: ${cleanTitle}\n${shareUrl}`
}

export function buildToolWhatsAppShareUrl(locale: 'ar' | 'en', title: string, shareUrl: string): string {
  const message = buildToolShareMessage(locale, title, shareUrl)
  return `https://wa.me/?text=${encodeURIComponent(message)}`
}

export function buildToolFacebookShareUrl(shareUrl: string): string {
  return `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`
}
