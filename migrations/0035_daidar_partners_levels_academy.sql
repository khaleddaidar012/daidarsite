-- Daidar Partners: Levels, Automatic Promotions, Commission Rules Engine & Partner Academy
-- Migration 0035 (Non-destructive, additive only)

CREATE TABLE IF NOT EXISTS partner_system_settings (
  key TEXT PRIMARY KEY,
  value_json TEXT NOT NULL,
  updated_by TEXT,
  updated_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS partner_levels (
  id TEXT PRIMARY KEY,
  level_number INTEGER NOT NULL UNIQUE,
  slug TEXT NOT NULL UNIQUE,
  name_ar TEXT NOT NULL,
  name_en TEXT NOT NULL,
  icon_key TEXT NOT NULL DEFAULT 'shield',
  accent_color TEXT NOT NULL DEFAULT '#0084d6',
  commission_rate REAL NOT NULL CHECK (commission_rate >= 20 AND commission_rate <= 30),
  min_qualified_customers INTEGER NOT NULL CHECK (min_qualified_customers >= 0),
  max_qualified_customers INTEGER,
  included_services_json TEXT NOT NULL DEFAULT '["matjari","systems","websites","android"]',
  sort_order INTEGER NOT NULL DEFAULT 1,
  is_active INTEGER NOT NULL DEFAULT 1,
  updated_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS partner_level_rule_versions (
  id TEXT PRIMARY KEY,
  version_number INTEGER NOT NULL UNIQUE,
  rules_snapshot_json TEXT NOT NULL,
  summary_note TEXT,
  impact_preview_json TEXT,
  created_by TEXT NOT NULL,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS partners (
  id TEXT PRIMARY KEY,
  global_user_id TEXT NOT NULL UNIQUE,
  email TEXT NOT NULL,
  full_name TEXT NOT NULL,
  country TEXT NOT NULL DEFAULT 'EG',
  referral_code TEXT NOT NULL UNIQUE,
  current_level_id TEXT NOT NULL DEFAULT 'level-1',
  current_level_number INTEGER NOT NULL DEFAULT 1,
  current_commission_rate REAL NOT NULL DEFAULT 20,
  qualified_customers_count INTEGER NOT NULL DEFAULT 0,
  active_paid_customers_count INTEGER NOT NULL DEFAULT 0,
  level_reached_at TEXT DEFAULT (datetime('now')),
  status TEXT NOT NULL DEFAULT 'active', -- active | suspended | pending_review
  fraud_review_flag INTEGER NOT NULL DEFAULT 0,
  fraud_review_reason TEXT,
  manual_level_override INTEGER NOT NULL DEFAULT 0,
  manual_override_reason TEXT,
  academy_welcome_dismissed INTEGER NOT NULL DEFAULT 0,
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_partners_level ON partners(current_level_number, status);
CREATE INDEX IF NOT EXISTS idx_partners_country ON partners(country);

CREATE TABLE IF NOT EXISTS partner_special_agreements (
  id TEXT PRIMARY KEY,
  partner_id TEXT NOT NULL,
  service_scope TEXT NOT NULL DEFAULT 'all', -- all | matjari | systems | websites | android
  commission_rate REAL NOT NULL CHECK (commission_rate >= 0 AND commission_rate <= 50),
  priority_mode TEXT NOT NULL DEFAULT 'override', -- override | higher_of
  reason TEXT NOT NULL,
  starts_at TEXT DEFAULT (datetime('now')),
  ends_at TEXT,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_by TEXT NOT NULL,
  created_at TEXT DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_partner_special_agreements_partner ON partner_special_agreements(partner_id, is_active);

CREATE TABLE IF NOT EXISTS partner_qualified_customers (
  id TEXT PRIMARY KEY,
  partner_id TEXT NOT NULL,
  global_user_id TEXT NOT NULL,
  customer_email TEXT,
  service_key TEXT NOT NULL DEFAULT 'matjari',
  first_payment_id TEXT,
  paid_amount REAL NOT NULL DEFAULT 0,
  currency TEXT NOT NULL DEFAULT 'EGP',
  status TEXT NOT NULL DEFAULT 'qualified', -- pending_review_window | qualified | revoked
  subscription_active INTEGER NOT NULL DEFAULT 1,
  entitlement_start_at TEXT,
  entitlement_end_at TEXT,
  qualified_at TEXT,
  revoked_reason TEXT,
  revoked_at TEXT,
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now')),
  UNIQUE(partner_id, global_user_id)
);
CREATE INDEX IF NOT EXISTS idx_partner_qc_partner_status ON partner_qualified_customers(partner_id, status);

CREATE TABLE IF NOT EXISTS partner_commissions (
  id TEXT PRIMARY KEY,
  idempotency_key TEXT UNIQUE,
  partner_id TEXT NOT NULL,
  customer_global_user_id TEXT NOT NULL,
  service_key TEXT NOT NULL DEFAULT 'matjari',
  payment_id TEXT NOT NULL,
  payment_type TEXT NOT NULL DEFAULT 'initial', -- initial | renewal
  gross_amount REAL NOT NULL,
  commission_rate REAL NOT NULL,
  commission_amount REAL NOT NULL,
  currency TEXT NOT NULL DEFAULT 'EGP',
  level_id TEXT NOT NULL,
  level_number INTEGER NOT NULL,
  rule_version_id TEXT,
  rate_source TEXT NOT NULL DEFAULT 'partner_level', -- partner_level | special_agreement
  entitlement_end_at TEXT,
  status TEXT NOT NULL DEFAULT 'confirmed', -- pending | confirmed | paid | refunded | cancelled
  refund_reason TEXT,
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_partner_commissions_partner ON partner_commissions(partner_id, status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_partner_commissions_level ON partner_commissions(level_id, status);

CREATE TABLE IF NOT EXISTS partner_level_history (
  id TEXT PRIMARY KEY,
  idempotency_key TEXT UNIQUE,
  partner_id TEXT NOT NULL,
  from_level_id TEXT,
  from_level_number INTEGER,
  to_level_id TEXT NOT NULL,
  to_level_number INTEGER NOT NULL,
  from_commission_rate REAL,
  to_commission_rate REAL NOT NULL,
  qualified_customers_at_change INTEGER NOT NULL DEFAULT 0,
  rule_version_id TEXT,
  change_type TEXT NOT NULL, -- initial | auto_promotion | admin_override | fraud_reevaluation | policy_reevaluation
  actor_id TEXT NOT NULL,
  reason TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_partner_level_history_partner ON partner_level_history(partner_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_partner_level_history_month ON partner_level_history(change_type, created_at DESC);

CREATE TABLE IF NOT EXISTS partner_notifications (
  id TEXT PRIMARY KEY,
  idempotency_key TEXT UNIQUE,
  partner_id TEXT NOT NULL,
  event_type TEXT NOT NULL, -- near_level | level_promoted | level_reevaluated | policy_notice
  title_ar TEXT NOT NULL,
  title_en TEXT NOT NULL,
  body_ar TEXT NOT NULL,
  body_en TEXT NOT NULL,
  meta_json TEXT,
  is_read INTEGER NOT NULL DEFAULT 0,
  created_at TEXT DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_partner_notifications_partner ON partner_notifications(partner_id, is_read, created_at DESC);

CREATE TABLE IF NOT EXISTS partner_audit_logs (
  id TEXT PRIMARY KEY,
  actor_id TEXT NOT NULL,
  action TEXT NOT NULL,
  target_type TEXT NOT NULL,
  target_id TEXT NOT NULL,
  reason TEXT,
  payload_json TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_partner_audit_logs_created ON partner_audit_logs(created_at DESC);

-- Partner Academy Tables (Strictly isolated from financial level/commission calculations)
CREATE TABLE IF NOT EXISTS academy_tracks (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  track_number INTEGER NOT NULL UNIQUE,
  title_ar TEXT NOT NULL,
  title_en TEXT NOT NULL,
  description_ar TEXT NOT NULL,
  description_en TEXT NOT NULL,
  icon_key TEXT NOT NULL DEFAULT 'book',
  difficulty TEXT NOT NULL DEFAULT 'beginner', -- beginner | intermediate | advanced
  estimated_minutes INTEGER NOT NULL DEFAULT 15,
  is_published INTEGER NOT NULL DEFAULT 1,
  sort_order INTEGER NOT NULL DEFAULT 1,
  updated_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS academy_articles (
  id TEXT PRIMARY KEY,
  track_id TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  title_ar TEXT NOT NULL,
  title_en TEXT NOT NULL,
  summary_ar TEXT NOT NULL,
  summary_en TEXT NOT NULL,
  content_ar TEXT NOT NULL,
  content_en TEXT NOT NULL,
  reading_minutes INTEGER NOT NULL DEFAULT 5,
  difficulty TEXT NOT NULL DEFAULT 'beginner',
  dynamic_widgets_json TEXT DEFAULT '[]', -- e.g. ["matjari_plans","partner_levels","withdrawal_methods","earnings_calculator","checklist_30d"]
  is_new INTEGER NOT NULL DEFAULT 0,
  is_published INTEGER NOT NULL DEFAULT 1,
  sort_order INTEGER NOT NULL DEFAULT 1,
  updated_at TEXT DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_academy_articles_track ON academy_articles(track_id, sort_order);

CREATE TABLE IF NOT EXISTS academy_article_progress (
  id TEXT PRIMARY KEY,
  partner_id TEXT NOT NULL,
  article_id TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'in_progress', -- in_progress | completed
  scroll_percent INTEGER NOT NULL DEFAULT 0,
  last_position REAL NOT NULL DEFAULT 0,
  active_seconds INTEGER NOT NULL DEFAULT 0,
  started_at TEXT DEFAULT (datetime('now')),
  last_opened_at TEXT DEFAULT (datetime('now')),
  completed_at TEXT,
  UNIQUE(partner_id, article_id)
);

CREATE TABLE IF NOT EXISTS academy_bookmarks (
  id TEXT PRIMARY KEY,
  partner_id TEXT NOT NULL,
  article_id TEXT NOT NULL,
  created_at TEXT DEFAULT (datetime('now')),
  UNIQUE(partner_id, article_id)
);

CREATE TABLE IF NOT EXISTS academy_quizzes (
  id TEXT PRIMARY KEY,
  track_id TEXT NOT NULL UNIQUE,
  title_ar TEXT NOT NULL,
  title_en TEXT NOT NULL,
  passing_score INTEGER NOT NULL DEFAULT 70,
  is_published INTEGER NOT NULL DEFAULT 1,
  updated_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS academy_quiz_questions (
  id TEXT PRIMARY KEY,
  quiz_id TEXT NOT NULL,
  question_type TEXT NOT NULL DEFAULT 'mcq', -- mcq | true_false | scenario | objection | calculation
  prompt_ar TEXT NOT NULL,
  prompt_en TEXT NOT NULL,
  options_json TEXT NOT NULL, -- [{id, ar, en}]
  correct_option_id TEXT NOT NULL,
  explanation_ar TEXT NOT NULL,
  explanation_en TEXT NOT NULL,
  review_article_slug TEXT,
  sort_order INTEGER NOT NULL DEFAULT 1
);
CREATE INDEX IF NOT EXISTS idx_academy_quiz_questions_quiz ON academy_quiz_questions(quiz_id, sort_order);

CREATE TABLE IF NOT EXISTS academy_quiz_attempts (
  id TEXT PRIMARY KEY,
  partner_id TEXT NOT NULL,
  quiz_id TEXT NOT NULL,
  score_percent INTEGER NOT NULL,
  correct_count INTEGER NOT NULL,
  total_questions INTEGER NOT NULL,
  passed INTEGER NOT NULL DEFAULT 0,
  answers_json TEXT NOT NULL,
  created_at TEXT DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_academy_quiz_attempts_partner ON academy_quiz_attempts(partner_id, quiz_id, created_at DESC);

CREATE TABLE IF NOT EXISTS academy_certificates (
  id TEXT PRIMARY KEY,
  partner_id TEXT NOT NULL,
  track_id TEXT NOT NULL,
  certificate_code TEXT NOT NULL UNIQUE,
  best_score INTEGER NOT NULL,
  issued_at TEXT DEFAULT (datetime('now')),
  UNIQUE(partner_id, track_id)
);

CREATE TABLE IF NOT EXISTS academy_scripts (
  id TEXT PRIMARY KEY,
  channel TEXT NOT NULL, -- whatsapp | facebook | instagram | tiktok | linkedin | objection
  stage TEXT NOT NULL DEFAULT 'first_contact', -- first_contact | follow_up | demo | objection | post_trial
  industry TEXT NOT NULL DEFAULT 'general',
  title_ar TEXT NOT NULL,
  title_en TEXT NOT NULL,
  body_ar TEXT NOT NULL,
  body_en TEXT NOT NULL,
  wrong_example_ar TEXT,
  wrong_example_en TEXT,
  sort_order INTEGER NOT NULL DEFAULT 1,
  is_published INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS academy_plan_checklist_progress (
  id TEXT PRIMARY KEY,
  partner_id TEXT NOT NULL,
  item_key TEXT NOT NULL,
  week_number INTEGER NOT NULL,
  custom_target INTEGER,
  is_completed INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT DEFAULT (datetime('now')),
  UNIQUE(partner_id, item_key)
);
