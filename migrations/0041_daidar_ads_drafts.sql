-- Task 289: D Ads Campaign Drafts, Budget Caps & Pre-Flight Safety Engine
-- Strictly tenant-isolated per owner_id (supports BOTH standalone businesses and store merchants).
-- NEVER activates real external ads or deducts merchant funds before official OAuth + approval (284/290).

CREATE TABLE IF NOT EXISTS ads_campaigns (
  id TEXT PRIMARY KEY,
  owner_id TEXT NOT NULL,
  idempotency_key TEXT,
  provider TEXT NOT NULL DEFAULT 'meta_ads' CHECK (provider IN ('meta_ads', 'google_ads', 'tiktok_ads')),
  workspace_type TEXT NOT NULL DEFAULT 'standalone' CHECK (workspace_type IN ('standalone', 'store')),
  store_id TEXT,
  source_product_id TEXT,
  source_product_name TEXT,
  campaign_name TEXT NOT NULL DEFAULT '',
  ad_account_ref TEXT NOT NULL DEFAULT '',
  ad_account_currency TEXT NOT NULL DEFAULT 'EGP',
  ad_account_has_payment_method INTEGER NOT NULL DEFAULT 0,
  page_ref TEXT NOT NULL DEFAULT '',
  objective TEXT NOT NULL DEFAULT 'traffic' CHECK (objective IN ('traffic', 'messages', 'sales', 'awareness')),
  target_country TEXT NOT NULL DEFAULT 'EG',
  audience_summary TEXT NOT NULL DEFAULT '',
  age_min INTEGER NOT NULL DEFAULT 18,
  age_max INTEGER NOT NULL DEFAULT 55,
  gender TEXT NOT NULL DEFAULT 'all' CHECK (gender IN ('all', 'male', 'female')),
  headline TEXT NOT NULL DEFAULT '',
  primary_text TEXT NOT NULL DEFAULT '',
  creative_url TEXT NOT NULL DEFAULT '',
  destination_url TEXT NOT NULL DEFAULT '',
  tracking_pixel_id TEXT NOT NULL DEFAULT '',
  currency TEXT NOT NULL DEFAULT 'EGP',
  daily_budget REAL NOT NULL DEFAULT 0,
  duration_days INTEGER NOT NULL DEFAULT 7,
  total_budget REAL NOT NULL DEFAULT 0,
  spend_cap REAL NOT NULL DEFAULT 0,
  daidar_platform_fee REAL NOT NULL DEFAULT 0,
  start_date TEXT,
  end_date TEXT,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'ready_pending_oauth', 'cancelled')),
  external_execution_status TEXT NOT NULL DEFAULT 'not_submitted' CHECK (external_execution_status IN ('not_submitted', 'pending_meta_oauth')),
  spend_confirmed INTEGER NOT NULL DEFAULT 0,
  approved_by_user_id TEXT,
  approved_by_name TEXT,
  approved_at INTEGER,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_ads_campaigns_owner_updated
  ON ads_campaigns(owner_id, status, updated_at DESC);

CREATE UNIQUE INDEX IF NOT EXISTS idx_ads_campaigns_owner_idempotency
  ON ads_campaigns(owner_id, idempotency_key)
  WHERE idempotency_key IS NOT NULL;
