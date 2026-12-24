-- Tasks 274 & 309: D Inbox — Unified Store & Multi-Channel Messaging Foundation
-- Strictly tenant-isolated per owner_id with atomic inbound deduplication.

CREATE TABLE IF NOT EXISTS inbox_threads (
  id TEXT PRIMARY KEY,
  owner_id TEXT NOT NULL,
  channel TEXT NOT NULL DEFAULT 'store_chat' CHECK (channel IN ('store_chat', 'whatsapp_business', 'messenger', 'instagram_dm', 'email')),
  external_thread_ref TEXT,
  customer_name TEXT NOT NULL DEFAULT '',
  customer_contact TEXT NOT NULL DEFAULT '',
  subject TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'pending', 'resolved')),
  assigned_to TEXT NOT NULL DEFAULT '',
  unread_count INTEGER NOT NULL DEFAULT 0,
  tags_json TEXT NOT NULL DEFAULT '[]',
  linked_order_ref TEXT NOT NULL DEFAULT '',
  last_message_preview TEXT NOT NULL DEFAULT '',
  last_message_at INTEGER NOT NULL,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS inbox_messages (
  id TEXT PRIMARY KEY,
  thread_id TEXT NOT NULL,
  owner_id TEXT NOT NULL,
  direction TEXT NOT NULL CHECK (direction IN ('inbound', 'outbound')),
  external_message_id TEXT,
  sender_name TEXT NOT NULL DEFAULT '',
  body TEXT NOT NULL DEFAULT '',
  delivery_status TEXT NOT NULL DEFAULT 'sent_internal' CHECK (delivery_status IN ('received', 'sent_internal', 'pending_channel_integration', 'failed')),
  created_at INTEGER NOT NULL,
  FOREIGN KEY (thread_id) REFERENCES inbox_threads(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS inbox_quick_replies (
  id TEXT PRIMARY KEY,
  owner_id TEXT NOT NULL,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_inbox_threads_owner
  ON inbox_threads(owner_id, status, last_message_at DESC);

CREATE INDEX IF NOT EXISTS idx_inbox_messages_thread
  ON inbox_messages(thread_id, owner_id, created_at ASC);

CREATE UNIQUE INDEX IF NOT EXISTS idx_inbox_messages_dedupe
  ON inbox_messages(owner_id, external_message_id)
  WHERE external_message_id IS NOT NULL;
