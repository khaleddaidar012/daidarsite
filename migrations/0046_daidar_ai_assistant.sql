-- Tasks 276 & 310: D AI — Merchant Assistant Drafts, Human-Review Gate, Quotas & Cost Ledger
-- Strictly tenant-isolated per owner_id. NEVER auto-publishes or auto-sends without human approval.

CREATE TABLE IF NOT EXISTS ai_drafts (
  id TEXT PRIMARY KEY,
  owner_id TEXT NOT NULL,
  task_type TEXT NOT NULL CHECK (task_type IN ('product_description', 'seo_meta', 'social_ad_copy', 'customer_reply')),
  source_title TEXT NOT NULL DEFAULT '',
  redacted_input TEXT NOT NULL DEFAULT '',
  pii_redacted_count INTEGER NOT NULL DEFAULT 0,
  output_text TEXT NOT NULL DEFAULT '',
  generation_mode TEXT NOT NULL DEFAULT 'structured_template_no_key' CHECK (generation_mode IN ('structured_template_no_key', 'external_llm')),
  provider_name TEXT NOT NULL DEFAULT 'none',
  review_status TEXT NOT NULL DEFAULT 'pending_review' CHECK (review_status IN ('pending_review', 'accepted', 'discarded')),
  auto_published INTEGER NOT NULL DEFAULT 0,
  estimated_cost_usd REAL NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS ai_usage_ledger (
  id TEXT PRIMARY KEY,
  owner_id TEXT NOT NULL,
  month_key TEXT NOT NULL,
  task_type TEXT NOT NULL,
  provider_name TEXT NOT NULL DEFAULT 'none',
  tokens_estimated INTEGER NOT NULL DEFAULT 0,
  estimated_cost_usd REAL NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_ai_drafts_owner ON ai_drafts(owner_id, updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_ai_usage_owner_month ON ai_usage_ledger(owner_id, month_key);
