-- Run on Matjari's store database, not the Hub partner database.
CREATE TABLE IF NOT EXISTS partner_customer_stores (
  store_id TEXT PRIMARY KEY REFERENCES stores(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  partner_id TEXT NOT NULL,
  referral_code TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS partner_customer_stores_owner ON partner_customer_stores(partner_id, created_at);
