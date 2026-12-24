-- Tasks 267 & 268: D Ship — Shipping Zones, Weight/COD Pricing & Shipments Lifecycle
-- Strictly tenant-isolated per owner_id with idempotent waybill protection.

CREATE TABLE IF NOT EXISTS shipping_zones (
  id TEXT PRIMARY KEY,
  owner_id TEXT NOT NULL,
  zone_code TEXT NOT NULL,
  zone_name TEXT NOT NULL,
  base_fee REAL NOT NULL,
  extra_kg_fee REAL NOT NULL DEFAULT 0,
  cod_fee REAL NOT NULL DEFAULT 0,
  estimated_days TEXT NOT NULL DEFAULT '1-3',
  currency TEXT NOT NULL DEFAULT 'EGP',
  active INTEGER NOT NULL DEFAULT 1,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  UNIQUE(owner_id, zone_code)
);

CREATE TABLE IF NOT EXISTS shipping_shipments (
  id TEXT PRIMARY KEY,
  owner_id TEXT NOT NULL,
  idempotency_key TEXT,
  order_ref TEXT NOT NULL,
  carrier_code TEXT NOT NULL DEFAULT 'merchant_fleet' CHECK (carrier_code IN ('merchant_fleet', 'bosta', 'aramex', 'mylerz')),
  tracking_number TEXT NOT NULL,
  recipient_name TEXT NOT NULL,
  recipient_phone TEXT NOT NULL DEFAULT '',
  zone_code TEXT NOT NULL,
  address TEXT NOT NULL DEFAULT '',
  weight_kg REAL NOT NULL DEFAULT 1,
  shipping_fee REAL NOT NULL,
  cod_amount REAL NOT NULL DEFAULT 0,
  cod_settled INTEGER NOT NULL DEFAULT 0,
  currency TEXT NOT NULL DEFAULT 'EGP',
  status TEXT NOT NULL DEFAULT 'created' CHECK (status IN ('created', 'picked_up', 'in_transit', 'delivered', 'returned', 'cancelled')),
  external_sync_status TEXT NOT NULL DEFAULT 'local_only' CHECK (external_sync_status IN ('local_only', 'pending_carrier_api')),
  timeline_json TEXT NOT NULL DEFAULT '[]',
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_shipping_zones_owner ON shipping_zones(owner_id, active);
CREATE INDEX IF NOT EXISTS idx_shipping_shipments_owner ON shipping_shipments(owner_id, status, updated_at DESC);
CREATE UNIQUE INDEX IF NOT EXISTS idx_shipping_shipments_idempotency
  ON shipping_shipments(owner_id, idempotency_key)
  WHERE idempotency_key IS NOT NULL;
