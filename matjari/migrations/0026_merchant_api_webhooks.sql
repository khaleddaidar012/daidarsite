-- 0026_merchant_api_webhooks.sql
-- Task 308: Merchant Versioned REST API Keys, Rate Limits, Idempotency & Signed Webhooks
-- Additive-only migration; strictly tenant-isolated per store_id.
--
-- Rollback plan:
--   DROP INDEX IF EXISTS idx_webhook_deliveries_store;
--   DROP INDEX IF EXISTS idx_webhooks_store;
--   DROP INDEX IF EXISTS idx_api_keys_store;
--   DROP TABLE IF EXISTS store_webhook_deliveries;
--   DROP TABLE IF EXISTS store_webhook_subscriptions;
--   DROP TABLE IF EXISTS store_api_idempotency;
--   DROP TABLE IF EXISTS store_api_rate_limits;
--   DROP TABLE IF EXISTS store_api_keys;

CREATE TABLE IF NOT EXISTS store_api_keys (
  id TEXT PRIMARY KEY,
  store_id TEXT NOT NULL,
  name TEXT NOT NULL,
  key_prefix TEXT NOT NULL,
  key_hash TEXT NOT NULL UNIQUE,
  scopes_json TEXT NOT NULL DEFAULT '["products:read","orders:read"]',
  rate_limit_per_min INTEGER NOT NULL DEFAULT 60,
  last_used_at TEXT,
  revoked_at TEXT,
  created_by TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY(store_id) REFERENCES stores(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_api_keys_store ON store_api_keys(store_id, revoked_at);

CREATE TABLE IF NOT EXISTS store_api_rate_limits (
  bucket_key TEXT PRIMARY KEY,
  hits INTEGER NOT NULL DEFAULT 0,
  expires_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS store_api_idempotency (
  store_id TEXT NOT NULL,
  idempotency_key TEXT NOT NULL,
  method TEXT NOT NULL,
  path TEXT NOT NULL,
  status_code INTEGER NOT NULL,
  response_json TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (store_id, idempotency_key)
);

CREATE TABLE IF NOT EXISTS store_webhook_subscriptions (
  id TEXT PRIMARY KEY,
  store_id TEXT NOT NULL,
  target_url TEXT NOT NULL,
  events_json TEXT NOT NULL DEFAULT '["order.created"]',
  signing_secret TEXT NOT NULL,
  is_active INTEGER NOT NULL DEFAULT 1,
  failure_count INTEGER NOT NULL DEFAULT 0,
  last_status_code INTEGER,
  last_error TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY(store_id) REFERENCES stores(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_webhooks_store ON store_webhook_subscriptions(store_id, is_active);

CREATE TABLE IF NOT EXISTS store_webhook_deliveries (
  id TEXT PRIMARY KEY,
  subscription_id TEXT NOT NULL,
  store_id TEXT NOT NULL,
  event_type TEXT NOT NULL,
  payload_json TEXT NOT NULL,
  signature TEXT NOT NULL,
  attempt_count INTEGER NOT NULL DEFAULT 1,
  max_attempts INTEGER NOT NULL DEFAULT 3,
  status TEXT NOT NULL DEFAULT 'pending',
  http_status INTEGER,
  last_error TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY(subscription_id) REFERENCES store_webhook_subscriptions(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_webhook_deliveries_store ON store_webhook_deliveries(store_id, created_at);
