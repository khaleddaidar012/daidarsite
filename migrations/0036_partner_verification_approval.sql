-- Daidar Partners: Partner Account Verification (KYC) & Mandatory Admin Approval Workflow
-- Migration 0036 (Non-destructive, additive only)

ALTER TABLE partners ADD COLUMN phone TEXT;
ALTER TABLE partners ADD COLUMN whatsapp TEXT;
ALTER TABLE partners ADD COLUMN city TEXT;
ALTER TABLE partners ADD COLUMN national_id_number TEXT;
ALTER TABLE partners ADD COLUMN id_front_file_id TEXT;
ALTER TABLE partners ADD COLUMN id_back_file_id TEXT;
ALTER TABLE partners ADD COLUMN payout_method TEXT;
ALTER TABLE partners ADD COLUMN payout_account TEXT;
ALTER TABLE partners ADD COLUMN marketing_channels TEXT;
ALTER TABLE partners ADD COLUMN marketing_bio TEXT;
ALTER TABLE partners ADD COLUMN approval_status TEXT NOT NULL DEFAULT 'pending_verification';
ALTER TABLE partners ADD COLUMN verification_submitted_at TEXT;
ALTER TABLE partners ADD COLUMN approved_at TEXT;
ALTER TABLE partners ADD COLUMN approved_by TEXT;
ALTER TABLE partners ADD COLUMN rejection_reason TEXT;

CREATE INDEX IF NOT EXISTS idx_partners_approval_status ON partners(approval_status, created_at DESC);

CREATE TABLE IF NOT EXISTS partner_verification_files (
  id TEXT PRIMARY KEY,
  partner_id TEXT NOT NULL,
  doc_side TEXT NOT NULL, -- id_front | id_back
  mime_type TEXT NOT NULL,
  size_bytes INTEGER NOT NULL,
  storage_type TEXT NOT NULL DEFAULT 'inline', -- r2 | inline
  object_key TEXT,
  data_base64 TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_partner_verification_files_partner ON partner_verification_files(partner_id, created_at DESC);
