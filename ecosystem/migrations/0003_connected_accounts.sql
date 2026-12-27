-- Only server-verified asset metadata. Provider credentials must never enter this table.
CREATE TABLE IF NOT EXISTS ec_connected_accounts (
 id TEXT PRIMARY KEY,
 owner_id TEXT NOT NULL REFERENCES ec_users(id) ON DELETE CASCADE,
 provider TEXT NOT NULL,
 asset_id TEXT NOT NULL,
 label TEXT NOT NULL,
 verified_at INTEGER NOT NULL,
 expires_at INTEGER NOT NULL,
 revoked_at INTEGER,
 UNIQUE(owner_id, provider, asset_id)
);
CREATE TABLE IF NOT EXISTS ec_channel_grants (
 account_id TEXT NOT NULL REFERENCES ec_connected_accounts(id) ON DELETE CASCADE,
 permission TEXT NOT NULL CHECK(permission IN ('publish','comments','messages','ads')),
 expires_at INTEGER NOT NULL,
 PRIMARY KEY(account_id,permission)
);
