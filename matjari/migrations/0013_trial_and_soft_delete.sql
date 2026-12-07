-- Additive Migration: 0013_trial_and_soft_delete.sql
-- Purpose: Central 14-day trial eligibility ledger, trial audit log, and restorable soft-delete ledger.
-- Zero destructive changes to existing stores, users, products, orders, or subscriptions tables.
-- Rollback plan:
--   DROP TABLE IF EXISTS deleted_stores;
--   DROP TABLE IF EXISTS trial_audit_logs;
--   DROP TABLE IF EXISTS trial_claims;

CREATE TABLE IF NOT EXISTS trial_claims (
    claim_key TEXT PRIMARY KEY,
    store_id TEXT NOT NULL,
    user_id TEXT DEFAULT '',
    source TEXT NOT NULL CHECK (source IN ('self_publish', 'admin_create', 'admin_grant')),
    actor_id TEXT NOT NULL,
    started_at TEXT NOT NULL,
    ends_at TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_trial_claims_store_id ON trial_claims(store_id);
CREATE INDEX IF NOT EXISTS idx_trial_claims_user_id ON trial_claims(user_id);

CREATE TABLE IF NOT EXISTS trial_audit_logs (
    id TEXT PRIMARY KEY,
    store_id TEXT NOT NULL,
    action TEXT NOT NULL,
    actor_id TEXT NOT NULL,
    reason TEXT DEFAULT '',
    old_end_date TEXT,
    new_end_date TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_trial_audit_store_id ON trial_audit_logs(store_id);

CREATE TABLE IF NOT EXISTS deleted_stores (
    store_id TEXT PRIMARY KEY REFERENCES stores(id) ON DELETE CASCADE,
    deleted_at TEXT NOT NULL DEFAULT (datetime('now')),
    deleted_by TEXT NOT NULL,
    reason TEXT DEFAULT '',
    retention_until TEXT NOT NULL,
    previous_is_active INTEGER NOT NULL DEFAULT 0,
    restored_at TEXT DEFAULT NULL,
    restored_by TEXT DEFAULT NULL
);

CREATE INDEX IF NOT EXISTS idx_deleted_stores_active ON deleted_stores(restored_at);
