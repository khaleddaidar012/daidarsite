-- Daidar Matgary – Advanced Marketing Analytics (TASK-02 .. TASK-09)
-- Additive migration: preserves all historical conversion_events, growth_event_context,
-- growth_campaign_spend, stores, users, subscriptions, and affiliate records.

CREATE TABLE IF NOT EXISTS matjari_account_classifications (
  user_id TEXT PRIMARY KEY,
  classification TEXT NOT NULL CHECK(classification IN ('real_customer', 'employee', 'developer', 'test_account')),
  note TEXT NOT NULL DEFAULT '',
  updated_by TEXT,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_matjari_acct_class_type ON matjari_account_classifications(classification);

CREATE TABLE IF NOT EXISTS matjari_visitor_behavior (
  session_id TEXT PRIMARY KEY,
  visitor_id TEXT NOT NULL,
  source_channel TEXT NOT NULL DEFAULT 'unknown',
  utm_source TEXT,
  utm_medium TEXT,
  utm_campaign TEXT,
  device TEXT NOT NULL DEFAULT 'other',
  browser TEXT NOT NULL DEFAULT 'other',
  active_seconds INTEGER NOT NULL DEFAULT 0 CHECK(active_seconds >= 0),
  pages_viewed INTEGER NOT NULL DEFAULT 1 CHECK(pages_viewed >= 1),
  max_scroll_pct INTEGER NOT NULL DEFAULT 0 CHECK(max_scroll_pct >= 0 AND max_scroll_pct <= 100),
  watched_video INTEGER NOT NULL DEFAULT 0,
  viewed_pricing INTEGER NOT NULL DEFAULT 0,
  viewed_features INTEGER NOT NULL DEFAULT 0,
  viewed_reviews INTEGER NOT NULL DEFAULT 0,
  opened_demo INTEGER NOT NULL DEFAULT 0,
  clicked_start_free INTEGER NOT NULL DEFAULT 0,
  last_step TEXT NOT NULL DEFAULT 'landing',
  is_internal INTEGER NOT NULL DEFAULT 0,
  is_test INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_matjari_behavior_created ON matjari_visitor_behavior(created_at);
CREATE INDEX IF NOT EXISTS idx_matjari_behavior_visitor ON matjari_visitor_behavior(visitor_id);
CREATE INDEX IF NOT EXISTS idx_matjari_behavior_channel ON matjari_visitor_behavior(source_channel, utm_campaign);

CREATE TABLE IF NOT EXISTS matjari_tech_errors (
  id TEXT PRIMARY KEY,
  dedupe_key TEXT UNIQUE,
  error_type TEXT NOT NULL CHECK(error_type IN (
    'google_login_failed',
    'login_cancelled',
    'store_create_error',
    'payment_error',
    'js_error',
    'api_error',
    'slow_page_load'
  )),
  route_path TEXT NOT NULL DEFAULT '/',
  status_code INTEGER,
  load_ms INTEGER,
  code_hint TEXT NOT NULL DEFAULT '',
  visitor_id TEXT,
  session_id TEXT,
  store_id TEXT,
  device TEXT NOT NULL DEFAULT 'other',
  browser TEXT NOT NULL DEFAULT 'other',
  is_internal INTEGER NOT NULL DEFAULT 0,
  is_test INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_matjari_tech_errors_created ON matjari_tech_errors(created_at);
CREATE INDEX IF NOT EXISTS idx_matjari_tech_errors_type ON matjari_tech_errors(error_type);
CREATE INDEX IF NOT EXISTS idx_matjari_tech_errors_session ON matjari_tech_errors(session_id);

CREATE TABLE IF NOT EXISTS matjari_campaign_meta_stats (
  source TEXT NOT NULL,
  campaign TEXT NOT NULL,
  day TEXT NOT NULL,
  impressions INTEGER CHECK(impressions IS NULL OR impressions >= 0),
  clicks INTEGER CHECK(clicks IS NULL OR clicks >= 0),
  meta_leads INTEGER CHECK(meta_leads IS NULL OR meta_leads >= 0),
  notes TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY(source, campaign, day)
);
