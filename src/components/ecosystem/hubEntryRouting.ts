import { safeHubReturn } from '../../../shared/hub-navigation'
export type Language = 'ar' | 'en'
export const translate = (locale: Language) => (ar: string, en: string) => locale === 'ar' ? ar : en
export function destination(locale: Language) {
  const value = safeHubReturn(new URLSearchParams(location.search).get('return_to'))
  return value?.replace(/^\/(ar|en)\//, '/' + locale + '/') || ''
}

export function afterEntry(lang: Language, fallback = '') {
  if (new URLSearchParams(location.search).get('ecosystem_resume') === '1') return '/api/ecosystem/continue'
  return destination(lang) || safeHubReturn(fallback)?.replace(/^\/(ar|en)\//, '/'+lang+'/') || '/'+lang+'/hub'
}
