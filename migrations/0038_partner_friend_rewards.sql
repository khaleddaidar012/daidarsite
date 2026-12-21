CREATE INDEX IF NOT EXISTS partner_commissions_payment ON partner_commissions(payment_id);
CREATE TABLE IF NOT EXISTS partner_friend_links (
  partner_id TEXT PRIMARY KEY,
  code TEXT NOT NULL UNIQUE
);
CREATE TABLE IF NOT EXISTS partner_friend_attributions (
  friend_id TEXT PRIMARY KEY,
  inviter_id TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CHECK (friend_id <> inviter_id)
);
CREATE INDEX IF NOT EXISTS partner_friend_by_inviter ON partner_friend_attributions(inviter_id);
CREATE TABLE IF NOT EXISTS partner_friend_rewards (
  commission_id TEXT NOT NULL,
  payment_id TEXT NOT NULL,
  inviter_id TEXT NOT NULL,
  friend_id TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('credit','reversal')),
  amount_piasters INTEGER NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (commission_id, kind),
  UNIQUE (payment_id, kind),
  CHECK (inviter_id <> friend_id),
  CHECK ((kind='credit' AND amount_piasters>0) OR (kind='reversal' AND amount_piasters<0))
);
CREATE INDEX IF NOT EXISTS partner_friend_rewards_owner ON partner_friend_rewards(inviter_id);
