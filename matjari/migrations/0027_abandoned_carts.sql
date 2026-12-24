-- 0027_abandoned_carts.sql
-- Task 275 (COMMERCE-09): Store Buyer Abandoned Carts, Consent, Opt-Out & Recovery Attribution
-- Additive-only migration; strictly tenant-isolated per store_id and separate from merchant trial CRM.
--
-- Rollback plan:
--   DROP INDEX IF EXISTS idx_abandoned_carts_store_status;
--   DROP INDEX IF EXISTS idx_abandoned_carts_phone;
--   DROP TABLE IF EXISTS store_abandoned_cart_reminders;
--   DROP TABLE IF EXISTS store_abandoned_carts;

CREATE TABLE IF NOT EXISTS store_abandoned_carts (
  id TEXT PRIMARY KEY,
  store_id TEXT NOT NULL,
  recovery_token TEXT NOT NULL UNIQUE,
  customer_name TEXT NOT NULL DEFAULT '',
  customer_phone TEXT NOT NULL,
  phone_normalized TEXT NOT NULL,
  consent_contact INTEGER NOT NULL DEFAULT 0,
  opted_out INTEGER NOT NULL DEFAULT 0,
  opted_out_at TEXT,
  items_json TEXT NOT NULL,
  snapshot_total REAL NOT NULL DEFAULT 0,
  abandon_after_minutes INTEGER NOT NULL DEFAULT 30,
  status TEXT NOT NULL DEFAULT 'open', -- 'open' | 'recovered' | 'opted_out' | 'expired'
  reminder_count INTEGER NOT NULL DEFAULT 0,
  max_reminders INTEGER NOT NULL DEFAULT 2,
  last_reminder_at TEXT,
  clicked_recovery_at TEXT,
  recovered_order_id TEXT,
  recovery_source TEXT NOT NULL DEFAULT '', -- '' | 'reminder_click' | 'organic'
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY(store_id) REFERENCES stores(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_abandoned_carts_store_status
  ON store_abandoned_carts(store_id, status, updated_at);

CREATE INDEX IF NOT EXISTS idx_abandoned_carts_phone
  ON store_abandoned_carts(store_id, phone_normalized, status);

CREATE TABLE IF NOT EXISTS store_abandoned_cart_reminders (
  id TEXT PRIMARY KEY,
  cart_id TEXT NOT NULL,
  store_id TEXT NOT NULL,
  channel TEXT NOT NULL DEFAULT 'whatsapp_manual',
  actor_id TEXT NOT NULL,
  idempotency_key TEXT UNIQUE,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY(cart_id) REFERENCES store_abandoned_carts(id) ON DELETE CASCADE
);
