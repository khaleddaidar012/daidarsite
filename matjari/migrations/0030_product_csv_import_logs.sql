-- Migration 0030: Matjari Product CSV Import Audit Logs (Task 164)
-- Additive-only migration. Records every committed CSV import batch for traceability.

CREATE TABLE IF NOT EXISTS product_csv_import_logs (
    id TEXT PRIMARY KEY,
    store_id TEXT NOT NULL,
    actor_id TEXT NOT NULL,
    plan_id TEXT NOT NULL,
    duplicate_policy TEXT NOT NULL DEFAULT 'skip',
    total_rows INTEGER NOT NULL DEFAULT 0,
    imported_count INTEGER NOT NULL DEFAULT 0,
    skipped_duplicates_count INTEGER NOT NULL DEFAULT 0,
    rejected_count INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY(store_id) REFERENCES stores(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_product_csv_import_logs_store
    ON product_csv_import_logs(store_id, created_at DESC);

-- Rollback plan:
-- DROP INDEX IF EXISTS idx_product_csv_import_logs_store;
-- DROP TABLE IF EXISTS product_csv_import_logs;
