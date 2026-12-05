-- Explicit grants; migration grants no store new privileges.
CREATE TABLE inventory_entitlements (
  store_id TEXT NOT NULL REFERENCES stores(id) ON DELETE RESTRICT,
  feature TEXT NOT NULL CHECK(feature IN ('basic','advanced')),
  enabled INTEGER NOT NULL DEFAULT 0 CHECK(enabled IN (0,1)),
  expires_at TEXT,
  granted_by TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY(store_id,feature)
);
-- A failed assertion aborts the batch; successful assertions leave no rows.
CREATE TABLE inventory_write_guards (ok INTEGER NOT NULL CHECK(ok=1));
CREATE TRIGGER inventory_write_guard_cleanup AFTER INSERT ON inventory_write_guards
BEGIN DELETE FROM inventory_write_guards WHERE rowid=NEW.rowid; END;
