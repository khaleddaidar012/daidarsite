-- 0025_store_promotions.sql
-- Task 272 (COMMERCE-06): Store Promotions & Coupons Engine
-- Additive-only migration; strictly tenant-isolated and concurrency-safe.
--
-- Rollback plan:
--   DROP INDEX IF EXISTS idx_coupon_redemptions_store;
--   DROP INDEX IF EXISTS idx_store_coupons_store_active;
--   DROP TABLE IF EXISTS store_coupon_redemptions;
--   DROP TABLE IF EXISTS store_coupons;

CREATE TABLE IF NOT EXISTS store_coupons (
  id TEXT PRIMARY KEY,
  store_id TEXT NOT NULL,
  code TEXT NOT NULL,
  discount_type TEXT NOT NULL CHECK (discount_type IN ('fixed', 'percent')),
  discount_value REAL NOT NULL CHECK (discount_value > 0),
  min_order_amount REAL NOT NULL DEFAULT 0,
  max_discount_amount REAL,
  max_uses INTEGER,
  uses_count INTEGER NOT NULL DEFAULT 0,
  starts_at TEXT,
  ends_at TEXT,
  excluded_product_ids_json TEXT NOT NULL DEFAULT '[]',
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(store_id, code),
  FOREIGN KEY(store_id) REFERENCES stores(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_store_coupons_store_active
  ON store_coupons(store_id, is_active, code);

CREATE TABLE IF NOT EXISTS store_coupon_redemptions (
  id TEXT PRIMARY KEY,
  coupon_id TEXT NOT NULL,
  store_id TEXT NOT NULL,
  order_id TEXT NOT NULL UNIQUE,
  coupon_code TEXT NOT NULL,
  subtotal_amount REAL NOT NULL DEFAULT 0,
  discount_amount REAL NOT NULL DEFAULT 0,
  final_total REAL NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY(coupon_id) REFERENCES store_coupons(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_coupon_redemptions_store
  ON store_coupon_redemptions(store_id, created_at);
