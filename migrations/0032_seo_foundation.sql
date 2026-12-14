-- DAIDAR SEO-007: Additive SEO Data Model, Granular RBAC, Restorable Revisions & Audit Trail
-- Reuses existing D1 `DB` binding (`employees`, `articles`, `article_categories`, `admin_notifications`).
-- Zero destructive changes to existing tables, customer data, or secrets.

CREATE TABLE IF NOT EXISTS seo_permissions (
  employee_id TEXT PRIMARY KEY REFERENCES employees(id),
  can_view INTEGER NOT NULL DEFAULT 0 CHECK(can_view IN (0, 1)),
  can_edit_meta INTEGER NOT NULL DEFAULT 0 CHECK(can_edit_meta IN (0, 1) AND can_edit_meta <= can_view),
  can_manage_keywords INTEGER NOT NULL DEFAULT 0 CHECK(can_manage_keywords IN (0, 1) AND can_manage_keywords <= can_view),
  can_manage_audits INTEGER NOT NULL DEFAULT 0 CHECK(can_manage_audits IN (0, 1) AND can_manage_audits <= can_view),
  can_manage_integrations INTEGER NOT NULL DEFAULT 0 CHECK(can_manage_integrations IN (0, 1) AND can_manage_integrations <= can_view),
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS seo_clusters (
  id TEXT PRIMARY KEY,
  name_ar TEXT NOT NULL,
  name_en TEXT NOT NULL,
  pillar_path TEXT NOT NULL,
  primary_intent TEXT NOT NULL CHECK(primary_intent IN ('informational','commercial','transactional','navigational','local')),
  funnel_stage TEXT NOT NULL,
  priority TEXT NOT NULL DEFAULT 'P1' CHECK(priority IN ('P0','P1','P2')),
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS seo_pages (
  id TEXT PRIMARY KEY,
  locale TEXT NOT NULL CHECK(locale IN ('ar','en')),
  path TEXT NOT NULL,
  page_type TEXT NOT NULL CHECK(page_type IN ('pillar','support','service','product','tool','industry','local','article','comparison')),
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  canonical_url TEXT NOT NULL,
  robots TEXT NOT NULL DEFAULT 'index, follow',
  h1 TEXT NOT NULL DEFAULT '',
  schema_type TEXT NOT NULL DEFAULT 'WebPage',
  status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active','draft','archived')),
  revision INTEGER NOT NULL DEFAULT 1,
  updated_by TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  UNIQUE(locale, path)
);

CREATE INDEX IF NOT EXISTS idx_seo_pages_status_updated ON seo_pages(status, updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_seo_pages_type ON seo_pages(page_type, locale);

CREATE TABLE IF NOT EXISTS seo_keywords (
  id TEXT PRIMARY KEY,
  keyword TEXT NOT NULL,
  normalized_key TEXT NOT NULL,
  locale TEXT NOT NULL CHECK(locale IN ('ar','en')),
  register TEXT NOT NULL CHECK(register IN ('colloquial_eg','msa','english','mixed','variant')),
  brand_type TEXT NOT NULL CHECK(brand_type IN ('branded','non_branded')),
  keyword_role TEXT NOT NULL CHECK(keyword_role IN ('primary','secondary','long_tail','semantic')),
  cluster_id TEXT NOT NULL REFERENCES seo_clusters(id),
  search_intent TEXT NOT NULL CHECK(search_intent IN ('informational','commercial','transactional','navigational','local')),
  funnel_stage TEXT NOT NULL,
  target_industry TEXT NOT NULL DEFAULT 'general_sme',
  target_location TEXT NOT NULL DEFAULT 'Egypt',
  target_url TEXT NOT NULL,
  business_value TEXT NOT NULL DEFAULT 'medium' CHECK(business_value IN ('high','medium','low')),
  priority TEXT NOT NULL DEFAULT 'P1' CHECK(priority IN ('P0','P1','P2')),
  search_volume INTEGER,
  keyword_difficulty INTEGER CHECK(keyword_difficulty IS NULL OR (keyword_difficulty >= 0 AND keyword_difficulty <= 100)),
  volume_source TEXT NOT NULL DEFAULT 'unverified_pending_gsc_kwp',
  updated_at INTEGER NOT NULL,
  UNIQUE(normalized_key, locale)
);

CREATE INDEX IF NOT EXISTS idx_seo_keywords_cluster ON seo_keywords(cluster_id, locale);
CREATE INDEX IF NOT EXISTS idx_seo_keywords_url ON seo_keywords(target_url);
CREATE INDEX IF NOT EXISTS idx_seo_keywords_priority ON seo_keywords(priority, business_value);

CREATE TABLE IF NOT EXISTS seo_revisions (
  id TEXT PRIMARY KEY,
  entity_type TEXT NOT NULL CHECK(entity_type IN ('seo_page','article','seo_redirect','seo_cluster')),
  entity_id TEXT NOT NULL,
  revision_number INTEGER NOT NULL CHECK(revision_number >= 1),
  snapshot_json TEXT NOT NULL,
  change_note TEXT NOT NULL DEFAULT '',
  actor_id TEXT NOT NULL,
  actor_name TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL,
  UNIQUE(entity_type, entity_id, revision_number)
);

CREATE INDEX IF NOT EXISTS idx_seo_revisions_entity ON seo_revisions(entity_type, entity_id, revision_number DESC);

CREATE TABLE IF NOT EXISTS seo_audit_runs (
  id TEXT PRIMARY KEY,
  source TEXT NOT NULL CHECK(source IN ('crawl_audit','pagespeed','gsc','manual')),
  commit_sha TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL CHECK(status IN ('passed','warning','failed')),
  summary_json TEXT NOT NULL,
  actor_id TEXT NOT NULL,
  created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_seo_audit_runs_created ON seo_audit_runs(created_at DESC);

CREATE TABLE IF NOT EXISTS seo_audit_issues (
  id TEXT PRIMARY KEY,
  run_id TEXT NOT NULL REFERENCES seo_audit_runs(id) ON DELETE CASCADE,
  severity TEXT NOT NULL CHECK(severity IN ('Critical','High','Medium','Low')),
  category TEXT NOT NULL,
  path TEXT NOT NULL,
  summary TEXT NOT NULL,
  evidence TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'open' CHECK(status IN ('open','in_progress','resolved','wont_fix')),
  resolved_at INTEGER,
  resolved_by TEXT
);

CREATE INDEX IF NOT EXISTS idx_seo_audit_issues_run ON seo_audit_issues(run_id, severity);
CREATE INDEX IF NOT EXISTS idx_seo_audit_issues_status ON seo_audit_issues(status, severity);

CREATE TABLE IF NOT EXISTS seo_recommendations (
  id TEXT PRIMARY KEY,
  path TEXT NOT NULL,
  source TEXT NOT NULL,
  priority TEXT NOT NULL DEFAULT 'P1' CHECK(priority IN ('P0','P1','P2')),
  title TEXT NOT NULL,
  evidence_json TEXT NOT NULL,
  action_plan TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','approved','implemented','dismissed')),
  reviewed_by TEXT,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_seo_recommendations_status ON seo_recommendations(status, priority);

CREATE TABLE IF NOT EXISTS seo_redirects (
  id TEXT PRIMARY KEY,
  from_path TEXT NOT NULL UNIQUE,
  to_path TEXT NOT NULL,
  status_code INTEGER NOT NULL DEFAULT 301 CHECK(status_code IN (301, 302, 410)),
  note TEXT NOT NULL DEFAULT '',
  active INTEGER NOT NULL DEFAULT 1 CHECK(active IN (0, 1)),
  updated_by TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  CHECK(from_path <> to_path)
);

CREATE TABLE IF NOT EXISTS seo_internal_links (
  id TEXT PRIMARY KEY,
  from_path TEXT NOT NULL,
  to_path TEXT NOT NULL,
  anchor_text TEXT NOT NULL,
  cluster_id TEXT REFERENCES seo_clusters(id),
  status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active','planned','removed')),
  created_at INTEGER NOT NULL,
  UNIQUE(from_path, to_path, anchor_text),
  CHECK(from_path <> to_path)
);

CREATE INDEX IF NOT EXISTS idx_seo_internal_links_to ON seo_internal_links(to_path, status);

CREATE TABLE IF NOT EXISTS seo_integrations (
  provider TEXT PRIMARY KEY CHECK(provider IN ('gsc','ga4','pagespeed','bing','clarity')),
  status TEXT NOT NULL DEFAULT 'not_connected' CHECK(status IN ('not_connected','connected','error','disabled')),
  account_label TEXT NOT NULL DEFAULT '',
  property_uri TEXT NOT NULL DEFAULT '',
  last_sync_at INTEGER,
  last_error TEXT NOT NULL DEFAULT '',
  config_json TEXT NOT NULL DEFAULT '{}',
  updated_by TEXT NOT NULL DEFAULT 'system',
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS seo_metric_snapshots (
  id TEXT PRIMARY KEY,
  provider TEXT NOT NULL CHECK(provider IN ('gsc','ga4','pagespeed','bing','first_party','competitor')),
  metric_date TEXT NOT NULL,
  country TEXT NOT NULL DEFAULT 'EG',
  locale TEXT NOT NULL DEFAULT 'all' CHECK(locale IN ('ar','en','all')),
  device TEXT NOT NULL DEFAULT 'all' CHECK(device IN ('mobile','desktop','tablet','all')),
  path TEXT NOT NULL DEFAULT '',
  query_type TEXT NOT NULL DEFAULT 'all' CHECK(query_type IN ('branded','non_branded','all')),
  metrics_json TEXT NOT NULL,
  created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_seo_snapshots_lookup ON seo_metric_snapshots(provider, metric_date DESC, country);

CREATE TABLE IF NOT EXISTS seo_audit_log (
  id TEXT PRIMARY KEY,
  actor_id TEXT NOT NULL,
  actor_type TEXT NOT NULL CHECK(actor_type IN ('admin','employee','system')),
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  detail_json TEXT NOT NULL DEFAULT '{}',
  created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_seo_audit_log_created ON seo_audit_log(created_at DESC);
