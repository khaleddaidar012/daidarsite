-- Task 269: D Pay — Merchant Customer Payments (Strictly separated from Daidar subscriptions & Partner wallets)
-- Zero card data storage, zero usurious fees, HMAC-verified webhooks, atomic deduplication & partial refunds.

CREATE TABLE IF NOT EXISTS merchant_payment_methods (
  id TEXT PRIMARY KEY,
  owner_id TEXT NOT NULL,
  method_code TEXT NOT NULL CHECK (method_code IN ('cod', 'instapay', 'vodafone_cash', 'bank_transfer', 'kashier_merchant', 'paymob_merchant', 'fawry_merchant')),
  display_label TEXT NOT NULL,
  instructions TEXT NOT NULL DEFAULT '',
  account_handle TEXT NOT NULL DEFAULT '',
  enabled INTEGER NOT NULL DEFAULT 1,
  requires_gateway_api INTEGER NOT NULL DEFAULT 0,
  updated_at INTEGER NOT NULL,
  UNIQUE(owner_id, method_code)
);

CREATE TABLE IF NOT EXISTS merchant_payment_transactions (
  id TEXT PRIMARY KEY,
  owner_id TEXT NOT NULL,
  ledger_scope TEXT NOT NULL DEFAULT 'merchant_customer_payments',
  order_ref TEXT NOT NULL,
  customer_name TEXT NOT NULL DEFAULT '',
  method_code TEXT NOT NULL,
  expected_amount REAL NOT NULL,
  paid_amount REAL NOT NULL DEFAULT 0,
  refunded_amount REAL NOT NULL DEFAULT 0,
  currency TEXT NOT NULL DEFAULT 'EGP',
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'partially_refunded', 'refunded', 'failed', 'cancelled')),
  proof_source TEXT NOT NULL DEFAULT 'unverified' CHECK (proof_source IN ('unverified', 'manual_merchant_confirmation', 'signed_webhook')),
  last_webhook_event_id TEXT,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS merchant_payment_webhook_events (
  event_id TEXT PRIMARY KEY,
  transaction_id TEXT NOT NULL,
  owner_id TEXT NOT NULL,
  received_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_mpay_tx_owner ON merchant_payment_transactions(owner_id, status, updated_at DESC);
