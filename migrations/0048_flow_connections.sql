-- One open connection per store branch. Closed records remain as audit history.
CREATE TABLE IF NOT EXISTS flow_connections (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES hub_users(id),
  store_id TEXT NOT NULL,
  branch TEXT NOT NULL CHECK(length(trim(branch)) BETWEEN 1 AND 80),
  warehouse_id TEXT,
  created_at INTEGER NOT NULL,
  closed_at INTEGER
);
CREATE UNIQUE INDEX IF NOT EXISTS flow_branch_open ON flow_connections(store_id,branch COLLATE NOCASE) WHERE closed_at IS NULL;
CREATE UNIQUE INDEX IF NOT EXISTS flow_warehouse_open ON flow_connections(store_id,coalesce(warehouse_id,'')) WHERE closed_at IS NULL;
CREATE INDEX IF NOT EXISTS flow_history ON flow_connections(user_id,created_at);
