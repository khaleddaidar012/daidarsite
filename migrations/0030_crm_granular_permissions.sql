ALTER TABLE crm_permissions ADD COLUMN can_add INTEGER NOT NULL DEFAULT 0 CHECK(can_add IN(0,1));
UPDATE crm_permissions SET can_add=can_edit;
ALTER TABLE crm_permissions ADD COLUMN can_delete INTEGER NOT NULL DEFAULT 0 CHECK(can_delete IN(0,1));
ALTER TABLE crm_leads ADD COLUMN deleted_at INTEGER;
ALTER TABLE crm_leads ADD COLUMN deleted_by TEXT;
