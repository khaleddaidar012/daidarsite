export type PartnerLevelIconKey = 'shield' | 'compass' | 'hexagon' | 'layers' | 'gem';

export type PartnerApprovalStatus =
  | 'pending_verification'
  | 'pending_approval'
  | 'approved'
  | 'rejected'
  | 'suspended';

export interface PartnerLevel {
  id: string;
  level_number: number;
  slug: string;
  name_ar: string;
  name_en: string;
  icon_key: PartnerLevelIconKey;
  accent_color: string;
  commission_rate: number;
  min_qualified_customers: number;
  max_qualified_customers: number | null;
  included_services: string[];
  sort_order: number;
  is_active: number;
}

export interface PartnerSystemSettings {
  auto_promotion_enabled: boolean;
  retention_policy: 'cumulative' | 'active_paid';
  review_hold_days: number;
  near_level_threshold_remaining: number;
  withdrawal_methods: Array<{
    id: string;
    name_ar: string;
    name_en: string;
    min_amount_egp: number;
    processing_window_ar: string;
    processing_window_en: string;
    enabled: boolean;
  }>;
}

export interface PartnerProfile {
  id: string;
  global_user_id: string;
  email: string;
  full_name: string;
  country: string;
  phone: string | null;
  whatsapp: string | null;
  city: string | null;
  national_id_number: string | null;
  id_front_file_id: string | null;
  id_back_file_id: string | null;
  payout_method: string | null;
  payout_account: string | null;
  marketing_channels: string | null;
  marketing_bio: string | null;
  referral_code: string;
  referral_url: string;
  current_level_id: string;
  current_level_number: number;
  current_commission_rate: number;
  qualified_customers_count: number;
  active_paid_customers_count: number;
  level_reached_at: string;
  status: 'active' | 'suspended' | 'pending_review';
  approval_status: PartnerApprovalStatus;
  verification_submitted_at: string | null;
  approved_at: string | null;
  approved_by: string | null;
  rejection_reason: string | null;
  fraud_review_flag: number;
  fraud_review_reason: string | null;
  manual_level_override: number;
  academy_welcome_dismissed: number;
  created_at?: string;
}

export interface PartnerAdminDetailPayload {
  partner: PartnerProfile;
  current_level: PartnerLevel;
  next_level: PartnerLevel | null;
  progress: {
    qualified_count: number;
    current_floor: number;
    next_threshold: number | null;
    remaining_for_next: number;
    percent: number;
    is_max_level: boolean;
  };
  commissions_summary: {
    total_confirmed_egp: number;
    total_paid_egp: number;
    pending_payout_egp: number;
    total_sales_egp: number;
    transactions_count: number;
  };
  academy_summary: {
    completed_articles: number;
    total_articles: number;
    completion_percent: number;
    passed_quizzes: number;
    certificates_count: number;
    total_learning_minutes: number;
  };
  customers: Array<{
    id: string;
    global_user_id: string;
    customer_email: string | null;
    service_key: string;
    paid_amount: number;
    currency: string;
    status: string;
    subscription_active: number;
    qualified_at: string | null;
    created_at: string;
  }>;
  commissions: Array<{
    id: string;
    payment_id: string;
    payment_type: string;
    service_key: string;
    gross_amount: number;
    commission_rate: number;
    commission_amount: number;
    currency: string;
    level_number: number;
    status: string;
    created_at: string;
  }>;
  history: PartnerJourneyPayload['history'];
  audit_logs: Array<{
    id: string;
    actor_id: string;
    action: string;
    reason: string | null;
    created_at: string;
  }>;
  special_agreements: PartnerJourneyPayload['special_agreements'];
}

export interface PartnerJourneyPayload {
  partner: PartnerProfile;
  referral_visits: { total: number; today: number };
  friend_invite?: { url: string; referred: number; approved: number; bonus_piasters: number } | null;
  current_level: PartnerLevel;
  next_level: PartnerLevel | null;
  progress: {
    qualified_count: number;
    current_floor: number;
    next_threshold: number | null;
    remaining_for_next: number;
    percent: number;
    is_max_level: boolean;
  };
  levels: PartnerLevel[];
  history: Array<{
    id: string;
    from_level_number: number | null;
    to_level_number: number;
    from_commission_rate: number | null;
    to_commission_rate: number;
    qualified_customers_at_change: number;
    change_type: string;
    reason: string | null;
    created_at: string;
  }>;
  unread_count: number;
  has_more: boolean;
  notifications: Array<{
    id: string;
    event_type: string;
    title_ar: string;
    title_en: string;
    body_ar: string;
    body_en: string;
    is_read: number;
    created_at: string;
  }>;
  commissions_summary: {
    total_confirmed_egp: number;
    total_paid_egp: number;
    total_sales_egp: number;
    transactions_count: number;
  };
  special_agreements: Array<{
    id: string;
    service_scope: string;
    commission_rate: number;
    priority_mode: string;
    reason: string;
    ends_at: string | null;
  }>;
  settings: PartnerSystemSettings;
  rule_version: {
    id: string;
    version_number: number;
    created_at: string;
  } | null;
}

export const DEFAULT_PARTNER_LEVELS: PartnerLevel[] = [
  {
    id: 'level-1',
    level_number: 1,
    slug: 'starter-partner',
    name_ar: 'الشريك المبتدئ',
    name_en: 'Starter Partner',
    icon_key: 'shield',
    accent_color: '#0084d6',
    commission_rate: 20,
    min_qualified_customers: 0,
    max_qualified_customers: 9,
    included_services: ['matjari', 'systems', 'websites', 'android'],
    sort_order: 1,
    is_active: 1,
  },
  {
    id: 'level-2',
    level_number: 2,
    slug: 'active-partner',
    name_ar: 'الشريك النشط',
    name_en: 'Active Partner',
    icon_key: 'compass',
    accent_color: '#0284c7',
    commission_rate: 22.5,
    min_qualified_customers: 10,
    max_qualified_customers: 24,
    included_services: ['matjari', 'systems', 'websites', 'android'],
    sort_order: 2,
    is_active: 1,
  },
  {
    id: 'level-3',
    level_number: 3,
    slug: 'professional-partner',
    name_ar: 'الشريك المحترف',
    name_en: 'Professional Partner',
    icon_key: 'hexagon',
    accent_color: '#0d9488',
    commission_rate: 25,
    min_qualified_customers: 25,
    max_qualified_customers: 49,
    included_services: ['matjari', 'systems', 'websites', 'android'],
    sort_order: 3,
    is_active: 1,
  },
  {
    id: 'level-4',
    level_number: 4,
    slug: 'advanced-partner',
    name_ar: 'الشريك المتقدم',
    name_en: 'Advanced Partner',
    icon_key: 'layers',
    accent_color: '#4f46e5',
    commission_rate: 27.5,
    min_qualified_customers: 50,
    max_qualified_customers: 99,
    included_services: ['matjari', 'systems', 'websites', 'android'],
    sort_order: 4,
    is_active: 1,
  },
  {
    id: 'level-5',
    level_number: 5,
    slug: 'elite-partner',
    name_ar: 'الشريك المتميز',
    name_en: 'Elite Partner',
    icon_key: 'gem',
    accent_color: '#b45309',
    commission_rate: 30,
    min_qualified_customers: 100,
    max_qualified_customers: null,
    included_services: ['matjari', 'systems', 'websites', 'android'],
    sort_order: 5,
    is_active: 1,
  },
];

export const DEFAULT_PARTNER_SETTINGS: PartnerSystemSettings = {
  auto_promotion_enabled: true,
  retention_policy: 'cumulative',
  review_hold_days: 7,
  near_level_threshold_remaining: 2,
  withdrawal_methods: [
    {
      id: 'instapay',
      name_ar: 'إنستا باي (InstaPay)',
      name_en: 'InstaPay',
      min_amount_egp: 250,
      processing_window_ar: 'خلال 1 إلى 3 أيام عمل بعد المراجعة',
      processing_window_en: '1–3 business days after review',
      enabled: true,
    },
    {
      id: 'vodafone_cash',
      name_ar: 'فودافون كاش (Vodafone Cash)',
      name_en: 'Vodafone Cash',
      min_amount_egp: 200,
      processing_window_ar: 'خلال 1 إلى 3 أيام عمل بعد المراجعة',
      processing_window_en: '1–3 business days after review',
      enabled: true,
    },
    {
      id: 'bank_transfer',
      name_ar: 'تحويل بنكي (داخل مصر)',
      name_en: 'Bank Transfer (Egypt)',
      min_amount_egp: 500,
      processing_window_ar: 'خلال 2 إلى 5 أيام عمل بعد المراجعة',
      processing_window_en: '2–5 business days after review',
      enabled: true,
    },
  ],
};

export const PARTNER_COMMISSION_MIN = 20;
export const PARTNER_COMMISSION_MAX = 30;
