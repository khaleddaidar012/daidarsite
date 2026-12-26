CREATE TABLE dhub_payments (
 id TEXT PRIMARY KEY, identity_id TEXT NOT NULL, hub_id TEXT NOT NULL REFERENCES hub_users(id),
 mode TEXT NOT NULL CHECK(mode IN ('test','live')), created INTEGER NOT NULL,
 session_id TEXT UNIQUE, checkout TEXT, transaction_id TEXT UNIQUE,
 paid INTEGER, until_ms INTEGER, store_id TEXT, synced INTEGER,
 state TEXT NOT NULL DEFAULT 'pending' CHECK(state IN ('pending','paid','expired','failed'))
);
CREATE UNIQUE INDEX dhub_pending ON dhub_payments(identity_id) WHERE state='pending';
CREATE INDEX dhub_history ON dhub_payments(identity_id,created DESC);
