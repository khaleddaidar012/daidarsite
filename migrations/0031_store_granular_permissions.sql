CREATE TABLE IF NOT EXISTS employee_store_permissions (
  employee_id TEXT PRIMARY KEY REFERENCES employees(id),
  can_view INTEGER NOT NULL DEFAULT 0 CHECK(can_view IN (0, 1)),
  can_create INTEGER NOT NULL DEFAULT 0 CHECK(can_create IN (0, 1)),
  can_renew INTEGER NOT NULL DEFAULT 0 CHECK(can_renew IN (0, 1) AND can_renew <= can_view),
  can_toggle INTEGER NOT NULL DEFAULT 0 CHECK(can_toggle IN (0, 1) AND can_toggle <= can_view),
  can_trial INTEGER NOT NULL DEFAULT 0 CHECK(can_trial IN (0, 1) AND can_trial <= can_view),
  can_domains INTEGER NOT NULL DEFAULT 0 CHECK(can_domains IN (0, 1) AND can_domains <= can_view),
  can_cancel INTEGER NOT NULL DEFAULT 0 CHECK(can_cancel IN (0, 1) AND can_cancel <= can_view),
  can_delete INTEGER NOT NULL DEFAULT 0 CHECK(can_delete IN (0, 1) AND can_delete <= can_view)
);
