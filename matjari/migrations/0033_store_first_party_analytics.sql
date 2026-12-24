-- Task 297: D Analytics First-Party Merchant Store Telemetry (Strictly Tenant-Isolated per store_id)

CREATE TABLE IF NOT EXISTS store_analytics_events (
  id TEXT PRIMARY KEY,
  store_id TEXT NOT NULL,
  event_type TEXT NOT NULL CHECK (event_type IN ('store_visit', 'product_view', 'add_to_cart', 'checkout_started')),
  session_id TEXT NOT NULL DEFAULT '',
  product_id TEXT,
  source_channel TEXT NOT NULL DEFAULT 'direct',
  utm_source TEXT,
  utm_campaign TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (store_id) REFERENCES stores(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_store_analytics_store_created
  ON store_analytics_events (store_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_store_analytics_store_type_created
  ON store_analytics_events (store_id, event_type, created_at DESC);
