-- Migration 0029: Matjari Store Staff Accounts & Plan Seat Limits (Task 163)
-- Additive-only migration. Preserves existing merchant owner accounts and never counts
-- the store owner toward non-owner staff seat limits (Basic=0, Silver=1, Gold=3).

CREATE TABLE IF NOT EXISTS store_staff_members (
    id TEXT PRIMARY KEY,
    store_id TEXT NOT NULL,
    user_id TEXT NOT NULL UNIQUE,
    full_name TEXT NOT NULL,
    email TEXT NOT NULL,
    permissions_json TEXT NOT NULL DEFAULT '[]',
    status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active', 'disabled', 'removed')),
    seat_slot INTEGER CHECK(seat_slot IS NULL OR seat_slot >= 1),
    created_by TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY(store_id) REFERENCES stores(id) ON DELETE CASCADE,
    FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Database-enforced atomic seat slot uniqueness for active staff per store.
-- Concurrent creation or reactivation attempts racing for the last slot cannot exceed seat_limit.
CREATE UNIQUE INDEX IF NOT EXISTS idx_store_staff_active_slot
    ON store_staff_members(store_id, seat_slot)
    WHERE status = 'active' AND seat_slot IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_store_staff_store_status
    ON store_staff_members(store_id, status);

CREATE TABLE IF NOT EXISTS store_staff_audit_logs (
    id TEXT PRIMARY KEY,
    store_id TEXT NOT NULL,
    staff_id TEXT NOT NULL,
    action TEXT NOT NULL,
    actor_id TEXT NOT NULL,
    details_json TEXT NOT NULL DEFAULT '{}',
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY(store_id) REFERENCES stores(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_store_staff_audit_store
    ON store_staff_audit_logs(store_id, created_at DESC);

-- Rollback plan (safe because tables are additive and isolated from owner accounts):
-- DROP INDEX IF EXISTS idx_store_staff_audit_store;
-- DROP TABLE IF EXISTS store_staff_audit_logs;
-- DROP INDEX IF EXISTS idx_store_staff_store_status;
-- DROP INDEX IF EXISTS idx_store_staff_active_slot;
-- DROP TABLE IF EXISTS store_staff_members;
