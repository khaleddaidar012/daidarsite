-- 0002_hub_entitlements_quotas.sql
-- Tasks 282 & 283: Hub Workspace Quotas, Idempotent Usage Ledger & Effective-Dated Price Versions
-- Additive-only migration; preserves all existing ec_users, ec_links, and ec_entitlements.
--
-- Rollback plan:
--   DROP INDEX IF EXISTS idx_ec_quota_ledger_workspace;
--   DROP INDEX IF EXISTS idx_ec_plan_versions_plan;
--   DROP TABLE IF EXISTS ec_quota_ledger;
--   DROP TABLE IF EXISTS ec_workspace_quotas;
--   DROP TABLE IF EXISTS ec_plan_price_versions;

CREATE TABLE IF NOT EXISTS ec_plan_price_versions (
  version_id TEXT PRIMARY KEY,
  plan_id TEXT NOT NULL,
  currency TEXT NOT NULL DEFAULT 'EGP',
  monthly_price REAL NOT NULL,
  effective_from TEXT NOT NULL,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_ec_plan_versions_plan
  ON ec_plan_price_versions(plan_id, is_active, effective_from);

CREATE TABLE IF NOT EXISTS ec_workspace_quotas (
  workspace_id TEXT NOT NULL,
  period_key TEXT NOT NULL, -- e.g. '2026-12' for monthly quotas or 'lifetime'
  metric TEXT NOT NULL,     -- 'stores' | 'products' | 'social_posts' | 'ad_campaigns' | 'staff_seats' | 'crm_contacts'
  used_count INTEGER NOT NULL DEFAULT 0,
  limit_count INTEGER NOT NULL DEFAULT 0,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (workspace_id, period_key, metric)
);

CREATE TABLE IF NOT EXISTS ec_quota_ledger (
  idempotency_key TEXT PRIMARY KEY,
  workspace_id TEXT NOT NULL,
  period_key TEXT NOT NULL,
  metric TEXT NOT NULL,
  delta INTEGER NOT NULL,
  actor_id TEXT NOT NULL,
  created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_ec_quota_ledger_workspace
  ON ec_quota_ledger(workspace_id, period_key, metric);
