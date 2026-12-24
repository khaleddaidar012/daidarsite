-- 0023_merchant_branding.sql
-- Task 305: Merchant Storefront Remove Branding & Custom Footer Preference
-- Additive-only migration; preserves all existing store URLs, canonicals, and themes.
--
-- Rollback plan:
--   DROP TABLE IF EXISTS store_branding_settings;

CREATE TABLE IF NOT EXISTS store_branding_settings (
  store_id TEXT PRIMARY KEY,
  hide_daidar_branding INTEGER NOT NULL DEFAULT 0,
  custom_footer_text TEXT NOT NULL DEFAULT '',
  updated_by TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY(store_id) REFERENCES stores(id) ON DELETE CASCADE
);
