CREATE TABLE IF NOT EXISTS partner_referral_visits (
  scope TEXT NOT NULL,
  partner_id TEXT NOT NULL,
  session_hash TEXT NOT NULL,
  day TEXT NOT NULL,
  PRIMARY KEY (scope, partner_id, session_hash)
) WITHOUT ROWID;
