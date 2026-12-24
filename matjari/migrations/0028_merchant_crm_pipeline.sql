-- 0028_merchant_crm_pipeline.sql
-- Tasks 293 & 294: Merchant D CRM (Contacts, Deal Pipeline, Stage History & Follow-up Reminders)
-- Strictly isolated per store_id and completely separate from Daidar Company CRM & Partner Referrals.
--
-- Rollback plan:
--   DROP INDEX IF EXISTS idx_crm_followups_deal;
--   DROP INDEX IF EXISTS idx_crm_stage_logs_deal;
--   DROP INDEX IF EXISTS idx_crm_deals_store_stage;
--   DROP INDEX IF EXISTS idx_crm_contacts_store_phone;
--   DROP TABLE IF EXISTS merchant_crm_followups;
--   DROP TABLE IF EXISTS merchant_crm_stage_logs;
--   DROP TABLE IF EXISTS merchant_crm_deals;
--   DROP TABLE IF EXISTS merchant_crm_contacts;

CREATE TABLE IF NOT EXISTS merchant_crm_contacts (
  id TEXT PRIMARY KEY,
  store_id TEXT NOT NULL,
  full_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  phone_normalized TEXT NOT NULL,
  email TEXT NOT NULL DEFAULT '',
  source TEXT NOT NULL DEFAULT 'manual', -- 'storefront' | 'whatsapp' | 'manual' | 'import' | 'social'
  consent_contact INTEGER NOT NULL DEFAULT 0,
  assigned_to TEXT NOT NULL DEFAULT '',
  notes TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY(store_id) REFERENCES stores(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_crm_contacts_store_phone
  ON merchant_crm_contacts(store_id, phone_normalized);

CREATE TABLE IF NOT EXISTS merchant_crm_deals (
  id TEXT PRIMARY KEY,
  store_id TEXT NOT NULL,
  contact_id TEXT NOT NULL,
  linked_order_id TEXT,
  title TEXT NOT NULL,
  stage TEXT NOT NULL DEFAULT 'lead', -- 'lead' | 'contacted' | 'qualified' | 'proposal' | 'won' | 'lost'
  expected_value REAL NOT NULL DEFAULT 0,
  paid_revenue REAL NOT NULL DEFAULT 0,
  owner_id TEXT NOT NULL DEFAULT '',
  next_action TEXT NOT NULL DEFAULT '',
  due_at TEXT,
  loss_reason TEXT NOT NULL DEFAULT '',
  closed_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY(store_id) REFERENCES stores(id) ON DELETE CASCADE,
  FOREIGN KEY(contact_id) REFERENCES merchant_crm_contacts(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_crm_deals_store_stage
  ON merchant_crm_deals(store_id, stage, updated_at);

CREATE TABLE IF NOT EXISTS merchant_crm_stage_logs (
  id TEXT PRIMARY KEY,
  store_id TEXT NOT NULL,
  deal_id TEXT NOT NULL,
  event_type TEXT NOT NULL, -- 'stage_change' | 'owner_change' | 'created'
  from_value TEXT NOT NULL DEFAULT '',
  to_value TEXT NOT NULL DEFAULT '',
  actor_id TEXT NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY(deal_id) REFERENCES merchant_crm_deals(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_crm_stage_logs_deal
  ON merchant_crm_stage_logs(deal_id, created_at);

CREATE TABLE IF NOT EXISTS merchant_crm_followups (
  id TEXT PRIMARY KEY,
  store_id TEXT NOT NULL,
  deal_id TEXT NOT NULL,
  contact_id TEXT NOT NULL,
  owner_id TEXT NOT NULL DEFAULT '',
  title TEXT NOT NULL,
  due_at TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending', -- 'pending' | 'done' | 'cancelled'
  idempotency_key TEXT UNIQUE,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY(deal_id) REFERENCES merchant_crm_deals(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_crm_followups_deal
  ON merchant_crm_followups(deal_id, status, due_at);
