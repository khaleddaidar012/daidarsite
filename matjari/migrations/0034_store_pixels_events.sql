-- Task 307 (+ 142): Per-Store Pixel IDs & Deduplicated Conversion Event Debug Ledger
-- Strictly isolated per store_id; NEVER stores raw PII or arbitrary JS snippets.

CREATE TABLE IF NOT EXISTS store_pixel_configs (
  store_id TEXT PRIMARY KEY,
  meta_pixel_id TEXT NOT NULL DEFAULT '',
  tiktok_pixel_id TEXT NOT NULL DEFAULT '',
  ga4_measurement_id TEXT NOT NULL DEFAULT '',
  gtm_container_id TEXT NOT NULL DEFAULT '',
  google_ads_id TEXT NOT NULL DEFAULT '',
  snap_pixel_id TEXT NOT NULL DEFAULT '',
  capi_configured INTEGER NOT NULL DEFAULT 0,
  require_consent INTEGER NOT NULL DEFAULT 1,
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (store_id) REFERENCES stores(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS store_pixel_events_log (
  id TEXT PRIMARY KEY,
  store_id TEXT NOT NULL,
  event_id TEXT NOT NULL,
  event_name TEXT NOT NULL CHECK (event_name IN ('PageView', 'ViewContent', 'AddToCart', 'InitiateCheckout', 'Purchase')),
  source_channel TEXT NOT NULL DEFAULT 'browser' CHECK (source_channel IN ('browser', 'server')),
  value REAL NOT NULL DEFAULT 0,
  currency TEXT NOT NULL DEFAULT 'EGP',
  order_id TEXT,
  order_status TEXT,
  consent_granted INTEGER NOT NULL DEFAULT 1,
  status TEXT NOT NULL DEFAULT 'recorded' CHECK (status IN ('recorded', 'blocked_consent', 'ignored_cancelled')),
  sanitized_meta_json TEXT NOT NULL DEFAULT '{}',
  pii_stripped_count INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(store_id, event_id, source_channel),
  FOREIGN KEY (store_id) REFERENCES stores(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_store_pixel_events_store_time
  ON store_pixel_events_log(store_id, created_at DESC);
