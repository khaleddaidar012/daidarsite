-- 0015_kashier_payment_sessions.sql
-- Additive-only migration for Kashier Payment Sessions v3 (merchant subscriptions).
-- Supports Test/Sandbox and Live modes with server-enforced idempotent activation.
--
-- Rollback plan:
--   DROP INDEX IF EXISTS idx_kashier_sessions_store;
--   DROP INDEX IF EXISTS idx_kashier_sessions_kashier_id;
--   DROP TABLE IF EXISTS kashier_payment_sessions;

CREATE TABLE IF NOT EXISTS kashier_payment_sessions (
  id TEXT PRIMARY KEY,
  kashier_session_id TEXT,
  store_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  features_json TEXT NOT NULL,
  months INTEGER NOT NULL DEFAULT 1,
  amount REAL NOT NULL,
  currency TEXT NOT NULL DEFAULT 'EGP',
  mode TEXT NOT NULL DEFAULT 'test',
  status TEXT NOT NULL DEFAULT 'created',
  session_url TEXT,
  transaction_id TEXT,
  payment_method TEXT,
  raw_status TEXT,
  activated_subscription_id TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  paid_at TEXT,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_kashier_sessions_store ON kashier_payment_sessions(store_id, created_at);
CREATE INDEX IF NOT EXISTS idx_kashier_sessions_kashier_id ON kashier_payment_sessions(kashier_session_id);
