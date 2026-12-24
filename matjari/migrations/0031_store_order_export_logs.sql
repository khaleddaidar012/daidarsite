-- Migration 0031: Matjari Order CSV Export Audit Logs (Tasks 165-166)
-- Additive-only migration. Exports are generated on-the-fly (zero server file retention)
-- and only non-PII metadata (filter parameters and row count) is logged for security audit.

CREATE TABLE IF NOT EXISTS store_order_export_logs (
    id TEXT PRIMARY KEY,
    store_id TEXT NOT NULL,
    actor_id TEXT NOT NULL,
    filters_json TEXT NOT NULL DEFAULT '{}',
    row_count INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY(store_id) REFERENCES stores(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_store_order_export_logs_store
    ON store_order_export_logs(store_id, created_at DESC);

-- Rollback plan:
-- DROP INDEX IF EXISTS idx_store_order_export_logs_store;
-- DROP TABLE IF EXISTS store_order_export_logs;
