-- Additive campaign attribution and spend. Existing events stay intact.
CREATE TABLE IF NOT EXISTS growth_event_context (
  dedupe_key TEXT PRIMARY KEY,
  visitor_id TEXT NOT NULL,
  session_id TEXT NOT NULL,
  first_touch TEXT NOT NULL,
  last_touch TEXT NOT NULL,
  referrer TEXT,
  landing_path TEXT NOT NULL,
  device TEXT NOT NULL,
  browser TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_growth_context_visitor ON growth_event_context(visitor_id, session_id);
CREATE TABLE IF NOT EXISTS growth_campaign_spend (
  source TEXT NOT NULL,
  campaign TEXT NOT NULL,
  day TEXT NOT NULL,
  spend_piasters INTEGER NOT NULL CHECK(spend_piasters >= 0),
  PRIMARY KEY(source, campaign, day)
);

CREATE TABLE IF NOT EXISTS growth_meta_delivery (
  event_id TEXT PRIMARY KEY,
  claimed_at INTEGER NOT NULL,
  sent_at INTEGER
);
