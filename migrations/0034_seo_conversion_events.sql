-- SEO-054 (Task 142): First-party SEO conversion events with idempotent deduplication and zero PII
-- Additive migration; does not modify existing store, hub, or visit tables.

CREATE TABLE IF NOT EXISTS seo_conversion_events (
  id TEXT PRIMARY KEY,
  event_name TEXT NOT NULL CHECK(event_name IN (
    'request_quote',
    'contact_form_submit',
    'whatsapp_click',
    'phone_click',
    'email_click',
    'start_free_trial',
    'create_store',
    'view_pricing',
    'view_case_study',
    'use_free_tool',
    'download_template',
    'subscription_completed'
  )),
  event_source TEXT NOT NULL CHECK(event_source IN ('client','server')),
  dedupe_key TEXT NOT NULL,
  path TEXT NOT NULL,
  locale TEXT NOT NULL DEFAULT 'ar' CHECK(locale IN ('ar','en')),
  source_type TEXT NOT NULL DEFAULT 'direct' CHECK(source_type IN ('organic_search','direct','referral','social','campaign')),
  referrer_host TEXT NOT NULL DEFAULT '',
  service_or_product TEXT NOT NULL DEFAULT '',
  country TEXT NOT NULL DEFAULT 'EG',
  event_day TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  UNIQUE(event_name, dedupe_key)
);

CREATE INDEX IF NOT EXISTS idx_seo_conv_day ON seo_conversion_events(event_day, event_name);
CREATE INDEX IF NOT EXISTS idx_seo_conv_source ON seo_conversion_events(source_type, country, created_at);
CREATE INDEX IF NOT EXISTS idx_seo_conv_path ON seo_conversion_events(path, created_at);
