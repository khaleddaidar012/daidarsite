-- Task 81: Product badges ('offer' | 'available_today' | 'preorder') with Cairo daily date tracking
ALTER TABLE products ADD COLUMN badge TEXT;
ALTER TABLE products ADD COLUMN badge_date TEXT;
CREATE INDEX IF NOT EXISTS idx_products_store_badge ON products(store_id, badge);

-- Task 80: Invite 5 Friends -> Automatic Free Month (30-day non-cash gift extension)
CREATE TABLE IF NOT EXISTS store_referral_codes (
  store_id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  code TEXT NOT NULL UNIQUE,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS store_referrals (
  id TEXT PRIMARY KEY,
  referrer_store_id TEXT NOT NULL,
  referrer_user_id TEXT NOT NULL,
  referral_code TEXT NOT NULL,
  referred_store_id TEXT NOT NULL UNIQUE,
  referred_user_id TEXT NOT NULL UNIQUE,
  referred_global_user_id TEXT,
  status TEXT NOT NULL DEFAULT 'pending', -- pending | qualified | under_review | rejected
  qualification_reason TEXT,
  review_note TEXT,
  ip_hmac TEXT,
  ip_recorded_at TEXT,
  reward_cycle_id TEXT,
  qualified_at TEXT,
  reviewed_by TEXT,
  reviewed_at TEXT,
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_store_referrals_referrer_status ON store_referrals(referrer_store_id, status);
CREATE INDEX IF NOT EXISTS idx_store_referrals_ip_hmac ON store_referrals(ip_hmac, created_at);
CREATE INDEX IF NOT EXISTS idx_store_referrals_cycle ON store_referrals(reward_cycle_id);

CREATE TABLE IF NOT EXISTS store_referral_rewards (
  id TEXT PRIMARY KEY,
  reward_cycle_id TEXT NOT NULL UNIQUE,
  referrer_store_id TEXT NOT NULL,
  referrer_user_id TEXT NOT NULL,
  cycle_number INTEGER NOT NULL,
  qualified_referral_ids_json TEXT NOT NULL,
  gift_days INTEGER NOT NULL DEFAULT 30,
  source TEXT NOT NULL DEFAULT 'referral_5_friends',
  previous_end_date TEXT,
  new_end_date TEXT,
  subscription_id TEXT,
  granted_at TEXT DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_store_referral_rewards_store ON store_referral_rewards(referrer_store_id, granted_at DESC);
