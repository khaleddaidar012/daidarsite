CREATE TABLE IF NOT EXISTS flow_schedule (
 store_id TEXT NOT NULL, link TEXT NOT NULL, actor TEXT NOT NULL,
 revision TEXT NOT NULL, plans TEXT NOT NULL,
 attempts INTEGER NOT NULL DEFAULT 0, reset_at INTEGER NOT NULL DEFAULT 0,
 PRIMARY KEY(store_id,link,actor)
);
ALTER TABLE flow_shifts ADD COLUMN plan_id TEXT;
ALTER TABLE flow_shifts ADD COLUMN plan_name TEXT;
