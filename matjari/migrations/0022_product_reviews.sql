-- 0022_product_reviews.sql
-- Task 304: Verified-buyer Product Reviews & Policy-Audited Moderation
-- Additive-only migration; safe for existing stores, products, and orders.
--
-- Rollback plan:
--   DROP INDEX IF EXISTS idx_review_audit_review;
--   DROP INDEX IF EXISTS idx_review_audit_store;
--   DROP INDEX IF EXISTS idx_product_reviews_store_status;
--   DROP INDEX IF EXISTS idx_product_reviews_product_status;
--   DROP TABLE IF EXISTS product_review_audit_logs;
--   DROP TABLE IF EXISTS product_reviews;

CREATE TABLE IF NOT EXISTS product_reviews (
  id TEXT PRIMARY KEY,
  store_id TEXT NOT NULL,
  product_id TEXT NOT NULL,
  order_id TEXT NOT NULL,
  rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
  comment TEXT NOT NULL DEFAULT '',
  reviewer_label TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'published', -- 'published' | 'hidden'
  is_reported INTEGER NOT NULL DEFAULT 0,
  report_reason TEXT NOT NULL DEFAULT '',
  hide_reason_category TEXT NOT NULL DEFAULT '',
  hide_reason_note TEXT NOT NULL DEFAULT '',
  merchant_reply TEXT NOT NULL DEFAULT '',
  merchant_replied_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(store_id, product_id, order_id),
  FOREIGN KEY(store_id) REFERENCES stores(id) ON DELETE CASCADE,
  FOREIGN KEY(product_id) REFERENCES products(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_product_reviews_product_status
  ON product_reviews(store_id, product_id, status, created_at);

CREATE INDEX IF NOT EXISTS idx_product_reviews_store_status
  ON product_reviews(store_id, status, is_reported, created_at);

CREATE TABLE IF NOT EXISTS product_review_audit_logs (
  id TEXT PRIMARY KEY,
  review_id TEXT NOT NULL,
  store_id TEXT NOT NULL,
  actor_id TEXT NOT NULL,
  actor_role TEXT NOT NULL,
  action TEXT NOT NULL, -- 'created' | 'hidden' | 'restored' | 'reported' | 'replied' | 'dismiss_report'
  reason_category TEXT NOT NULL DEFAULT '',
  note TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY(review_id) REFERENCES product_reviews(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_review_audit_review ON product_review_audit_logs(review_id, created_at);
CREATE INDEX IF NOT EXISTS idx_review_audit_store ON product_review_audit_logs(store_id, created_at);
