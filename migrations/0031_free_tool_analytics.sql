CREATE TABLE IF NOT EXISTS free_tool_events (
  seq INTEGER PRIMARY KEY AUTOINCREMENT,
  scope TEXT NOT NULL,
  day TEXT NOT NULL,
  slug TEXT NOT NULL,
  kind TEXT NOT NULL CHECK(kind IN ('visit','use','matjari','request')),
  session_id TEXT NOT NULL,
  source TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  UNIQUE(scope, day, slug, kind, session_id)
);
CREATE INDEX IF NOT EXISTS free_tool_events_report ON free_tool_events(scope, day, slug, kind);
CREATE INDEX IF NOT EXISTS free_tool_events_inbox ON free_tool_events(scope, kind, slug, seq);
CREATE TABLE IF NOT EXISTS free_tool_reads (
  scope TEXT NOT NULL,
  admin TEXT NOT NULL,
  slug TEXT NOT NULL,
  through_seq INTEGER NOT NULL,
  PRIMARY KEY(scope, admin, slug)
);
