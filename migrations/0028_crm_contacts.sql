CREATE TABLE IF NOT EXISTS crm_lead_contacts(id TEXT PRIMARY KEY,lead_id TEXT NOT NULL REFERENCES crm_leads(id) ON DELETE CASCADE,channel TEXT NOT NULL,note TEXT NOT NULL DEFAULT '',created_by TEXT NOT NULL,created_by_name TEXT NOT NULL DEFAULT '',contacted_at INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS crm_lead_contacts_lead ON crm_lead_contacts(lead_id,contacted_at DESC,id DESC);
