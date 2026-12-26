-- No backfill. Existing identities keep direct access to their workspaces.
CREATE TABLE IF NOT EXISTS hub_onboarding (
  user_id TEXT PRIMARY KEY REFERENCES hub_users(id) ON DELETE CASCADE,
  step INTEGER NOT NULL DEFAULT 1 CHECK(step BETWEEN 1 AND 4),
  activity TEXT NOT NULL DEFAULT '',
  goals TEXT NOT NULL DEFAULT '[]',
  destination TEXT,
  paused INTEGER NOT NULL DEFAULT 0,
  completed INTEGER NOT NULL DEFAULT 0,
  revision INTEGER NOT NULL DEFAULT 0,
  verified INTEGER NOT NULL DEFAULT 0,
  otp_hash TEXT,
  sent_at INTEGER,
  attempts INTEGER NOT NULL DEFAULT 0
);
