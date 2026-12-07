-- 0014_orders_idempotency_and_analytics.sql
-- Additive-only migration for M14 (order idempotency + isolated owner test orders)
-- and M15 (server-authoritative conversion funnel events with sanitized UTM).
--
-- Rollback plan (safe because tables are additive and independent of core orders/stores):
--   DROP INDEX IF EXISTS idx_conversion_events_name_time;
--   DROP INDEX IF EXISTS idx_conversion_events_store;
--   DROP INDEX IF EXISTS idx_test_orders_store;
--   DROP TABLE IF EXISTS conversion_events;
--   DROP TABLE IF EXISTS test_orders;
--   DROP TABLE IF EXISTS order_idempotency;

CREATE TABLE IF NOT EXISTS order_idempotency (
  idempotency_key TEXT PRIMARY KEY,
  store_id TEXT NOT NULL,
  order_id TEXT NOT NULL,
  total_price REAL NOT NULL DEFAULT 0,
  is_test INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS test_orders (
  id TEXT PRIMARY KEY,
  store_id TEXT NOT NULL,
  actor_id TEXT NOT NULL,
  customer_name TEXT NOT NULL,
  customer_phone TEXT NOT NULL,
  customer_address TEXT DEFAULT '',
  items_json TEXT NOT NULL,
  total_price REAL NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'test',
  notes TEXT DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_test_orders_store ON test_orders(store_id, created_at);

CREATE TABLE IF NOT EXISTS conversion_events (
  id TEXT PRIMARY KEY,
  dedupe_key TEXT UNIQUE,
  event_name TEXT NOT NULL,
  source TEXT NOT NULL,
  actor_type TEXT NOT NULL DEFAULT 'visitor',
  is_internal INTEGER NOT NULL DEFAULT 0,
  is_demo INTEGER NOT NULL DEFAULT 0,
  is_test INTEGER NOT NULL DEFAULT 0,
  store_id TEXT,
  actor_id TEXT,
  utm_source TEXT,
  utm_medium TEXT,
  utm_campaign TEXT,
  utm_content TEXT,
  utm_term TEXT,
  meta_json TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_conversion_events_name_time ON conversion_events(event_name, created_at);
CREATE INDEX IF NOT EXISTS idx_conversion_events_store ON conversion_events(store_id, event_name);
