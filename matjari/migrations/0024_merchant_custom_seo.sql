-- 0024_merchant_custom_seo.sql
-- Task 306: Per-Store Custom SEO (Meta, OG, Product JSON-LD, Sitemap, Robots, Loop-Free 301 Redirects)
-- Additive-only migration; strictly tenant-isolated by store_id.
--
-- Rollback plan:
--   DROP INDEX IF EXISTS idx_store_seo_redirects_store;
--   DROP INDEX IF EXISTS idx_store_product_seo_store_slug;
--   DROP TABLE IF EXISTS store_seo_redirects;
--   DROP TABLE IF EXISTS store_product_seo;
--   DROP TABLE IF EXISTS store_seo_settings;

CREATE TABLE IF NOT EXISTS store_seo_settings (
  store_id TEXT PRIMARY KEY,
  seo_title_ar TEXT NOT NULL DEFAULT '',
  seo_description_ar TEXT NOT NULL DEFAULT '',
  seo_title_en TEXT NOT NULL DEFAULT '',
  seo_description_en TEXT NOT NULL DEFAULT '',
  og_image_url TEXT NOT NULL DEFAULT '',
  allow_indexing INTEGER NOT NULL DEFAULT 1,
  gsc_verification_token TEXT NOT NULL DEFAULT '',
  updated_by TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY(store_id) REFERENCES stores(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS store_product_seo (
  product_id TEXT PRIMARY KEY,
  store_id TEXT NOT NULL,
  slug TEXT NOT NULL DEFAULT '',
  seo_title TEXT NOT NULL DEFAULT '',
  seo_description TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY(store_id) REFERENCES stores(id) ON DELETE CASCADE,
  FOREIGN KEY(product_id) REFERENCES products(id) ON DELETE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_store_product_seo_store_slug
  ON store_product_seo(store_id, slug) WHERE slug != '';

CREATE TABLE IF NOT EXISTS store_seo_redirects (
  id TEXT PRIMARY KEY,
  store_id TEXT NOT NULL,
  from_slug TEXT NOT NULL,
  to_slug TEXT NOT NULL,
  status_code INTEGER NOT NULL DEFAULT 301,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(store_id, from_slug),
  FOREIGN KEY(store_id) REFERENCES stores(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_store_seo_redirects_store
  ON store_seo_redirects(store_id, from_slug);
