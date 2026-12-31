CREATE TABLE IF NOT EXISTS hub_workspace_preferences (
  owner_id TEXT NOT NULL,
  workspace TEXT NOT NULL,
  settings TEXT NOT NULL CHECK (json_valid(settings)),
  revision INTEGER NOT NULL CHECK (revision > 0),
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (owner_id, workspace)
);
