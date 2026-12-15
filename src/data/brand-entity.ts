/**
 * DAIDAR SEO-022 (Task 110) & SEO-023 (Task 111)
 * Authoritative Brand Entity, Ecosystem Family & Verified NAP Registry
 *
 * Rules:
 * - Official domain stays https://daidarsoluations.com (never auto-changed).
 * - Only verified contact details and live social profiles are included.
 * - Never invent street addresses, unverified branches, or fabricated years/awards.
 */

export const DAIDAR_BRAND_ENTITY = {
  canonicalUrl: 'https://daidarsoluations.com',
  entityId: 'https://daidarsoluations.com/#organization',
  nameAr: 'دعيدر للحلول البرمجية',
  nameEn: 'Daidar Solutions',
  shortNameAr: 'دعيدر',
  shortNameEn: 'DAIDAR',
  alternateNames: ['دعيدر للحلول البرمجية', 'دعيدر', 'Daidar Solutions', 'DAIDAR'] as const,
  logoUrl: 'https://daidarsoluations.com/logo.png',
  contact: {
    phoneDisplay: '+20 106 153 2875',
    phoneE164: '+201061532875',
    whatsappUrl: 'https://wa.me/201061532875',
    email: 'khaledhesham012@gmail.com',
  },
  sameAs: [
    'https://www.facebook.com/daidarsoluations/',
    'https://www.instagram.com/daidarsolutions',
  ] as const,
  /**
   * Verified geographic operating model:
   * - Priority local focus: Damietta & New Damietta (Egypt).
   * - Online service delivery across all Egyptian governorates.
   * - No fabricated street address or fake branch offices.
   */
  locationModel: {
    countryCode: 'EG',
    countryNameAr: 'مصر',
    countryNameEn: 'Egypt',
    primaryRegionsAr: ['دمياط', 'دمياط الجديدة'] as const,
    primaryRegionsEn: ['Damietta', 'New Damietta'] as const,
    onlineCoverageRegionsAr: [
      'المنصورة',
      'القاهرة',
      'الجيزة',
      'الإسكندرية',
      'بورسعيد',
      'الإسماعيلية',
      'طنطا',
      'الزقازيق',
      'كفر الشيخ',
      'بنها',
      'المحلة الكبرى',
    ] as const,
    onlineCoverageRegionsEn: [
      'Mansoura',
      'Cairo',
      'Giza',
      'Alexandria',
      'Port Said',
      'Ismailia',
      'Tanta',
      'Zagazig',
      'Kafr El-Sheikh',
      'Banha',
      'El-Mahalla El-Kubra',
    ] as const,
  },
  ecosystemProducts: [
    {
      id: 'daidar-hub',
      nameAr: 'دعيدر هب',
      nameEn: 'Daidar Hub',
      status: 'live' as const,
      path: '/products/daidar-hub',
    },
    {
      id: 'matjari',
      nameAr: 'متجري (Daidar Store)',
      nameEn: 'Matjari (Daidar Store)',
      status: 'live' as const,
      path: '/products/matjari',
    },
    {
      id: 'daidar-flow',
      nameAr: 'دعيدر فلو',
      nameEn: 'Daidar Flow',
      status: 'in_development' as const,
      path: '/products/daidar-flow',
    },
  ],
} as const
