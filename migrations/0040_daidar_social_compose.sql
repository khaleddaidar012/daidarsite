-- Task 285 (+ internal calendar foundation from 287):
-- D Social Composer, Per-Channel Overrides, Drafts & Timezone-Safe Content Calendar
-- Strictly tenant-isolated per owner_id (supports BOTH standalone businesses and store merchants).
-- Never records external publish success without real OAuth provider confirmation (284/286).

CREATE TABLE IF NOT EXISTS social_posts (
  id TEXT PRIMARY KEY,
  owner_id TEXT NOT NULL,
  workspace_type TEXT NOT NULL DEFAULT 'standalone' CHECK (workspace_type IN ('standalone', 'store')),
  store_id TEXT,
  source_product_id TEXT,
  source_product_name TEXT,
  source_product_price REAL,
  source_product_currency TEXT DEFAULT 'EGP',
  base_caption TEXT NOT NULL DEFAULT '',
  link_url TEXT NOT NULL DEFAULT '',
  media_url TEXT NOT NULL DEFAULT '',
  media_mime TEXT NOT NULL DEFAULT '',
  media_width INTEGER,
  media_height INTEGER,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'scheduled_pending_integration', 'cancelled')),
  review_confirmed INTEGER NOT NULL DEFAULT 0,
  scheduled_at_utc TEXT,
  scheduled_timezone TEXT NOT NULL DEFAULT 'Africa/Cairo',
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS social_post_targets (
  id TEXT PRIMARY KEY,
  post_id TEXT NOT NULL,
  owner_id TEXT NOT NULL,
  channel TEXT NOT NULL CHECK (channel IN ('facebook_page', 'instagram_business', 'tiktok_business')),
  custom_caption TEXT,
  eligible INTEGER NOT NULL DEFAULT 1,
  ineligible_reason TEXT NOT NULL DEFAULT '',
  delivery_status TEXT NOT NULL DEFAULT 'draft' CHECK (delivery_status IN ('draft', 'pending_integration', 'cancelled')),
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  UNIQUE(post_id, channel),
  FOREIGN KEY (post_id) REFERENCES social_posts(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_social_posts_owner_updated
  ON social_posts(owner_id, status, updated_at DESC);

CREATE INDEX IF NOT EXISTS idx_social_posts_owner_schedule
  ON social_posts(owner_id, scheduled_at_utc);

CREATE INDEX IF NOT EXISTS idx_social_post_targets_post
  ON social_post_targets(post_id, owner_id);
