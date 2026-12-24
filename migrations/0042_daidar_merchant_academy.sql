-- Task 298: D Academy for Merchants & Business Owners
-- Cross-device progress persistence strictly isolated per user_id.
-- Strictly separate from partner commissions; NEVER grants financial rank or paid service entitlements.

CREATE TABLE IF NOT EXISTS merchant_academy_progress (
  user_id TEXT NOT NULL,
  lesson_id TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'in_progress' CHECK (status IN ('in_progress', 'completed')),
  notes TEXT NOT NULL DEFAULT '',
  updated_at INTEGER NOT NULL,
  completed_at INTEGER,
  PRIMARY KEY (user_id, lesson_id)
);

CREATE INDEX IF NOT EXISTS idx_merchant_academy_user
  ON merchant_academy_progress(user_id, updated_at DESC);
