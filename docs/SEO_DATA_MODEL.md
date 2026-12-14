# DAIDAR SEO-007 — D1 SEO Data Model, RBAC, Revisions & Rollback Plan

- **Task ID:** `95` / `SEO-007` (Wave 1 — Final Foundation Task)
- **Date:** `2026-12-14`
- **Status:** `Completed` (Additive D1 migration, server RBAC/revision/redirect/integration library, and isolated SQLite tests including rollback verification completed; **no production D1 migration executed by the agent**)
- **Artifacts:**
  - Migration: [`migrations/0032_seo_foundation.sql`](../migrations/0032_seo_foundation.sql)
  - Server Library: [`functions/lib/seo-foundation.ts`](../functions/lib/seo-foundation.ts)
  - Automated Tests: [`scripts/test-seo-foundation.cjs`](../scripts/test-seo-foundation.cjs)

---

## 1. Reuse-First Architecture Decision (No New Database Required)

Rather than provisioning a separate database, SEO governance lives as **13 strictly additive `seo_*` tables** inside the existing primary D1 binding (`DB`), directly reusing:
- `employees` (`0002_employees.sql`) for foreign-key RBAC in `seo_permissions`.
- `articles` & `article_categories` (`0024_articles_and_permissions.sql`) for Content Hub articles (no duplicate article tables!).
- `admin_notifications` (`0006_admin_notifications.sql`) and existing D1 JSON backup (`POST /api/admin/database-backup`) which automatically backs up every table in `DB`.

---

## 2. Tables, Uniqueness, Guardrails & Downstream Consumers

| Table | Purpose & Uniqueness | Guardrails | Consumer Waves |
| --- | --- | --- | --- |
| `seo_permissions` | Granular employee RBAC (`can_view`, `can_edit_meta`, `can_manage_keywords`, `can_manage_audits`, `can_manage_integrations`) | SQLite `CHECK` forces every sub-permission `<= can_view`; deny-by-default if table missing | Wave 6 (`149–156`) |
| `seo_clusters` & `seo_keywords` | Stores the 56 clusters & 1,382+ Egypt keywords (`UNIQUE(normalized_key, locale)`) | `search_volume` and `keyword_difficulty` remain `NULL` when unmeasured (never `0`) | Wave 6 (`150`) |
| `seo_pages` | Managed metadata/canonical/robots overrides (`UNIQUE(locale, path)`) | Blocks private paths (`/admin`, `/employee`, `/hub/admin`, etc.) and non-official canonical hosts; optimistic locking via `revision` | Wave 6 (`151`) |
| `seo_revisions` | Immutable restorable JSON snapshots (`UNIQUE(entity_type, entity_id, revision_number)`) | `restoreSeoPageRevision()` restores any historical version as a new revision without deleting history | Wave 6 (`151–152`) |
| `seo_audit_runs` & `seo_audit_issues` | Stores crawl/PageSpeed/GSC audit runs and prioritized findings | `ON DELETE CASCADE` from run to issues; severity constrained to `Critical/High/Medium/Low` | Wave 5 (`146`), Wave 6 (`153`) |
| `seo_recommendations` | Evidence-based actionable SEO recommendations with approval workflow | Requires `evidence_json` and explicit review status | Wave 6 (`156`) |
| `seo_redirects` | Managed 301/302/410 redirects (`from_path UNIQUE`) | `CHECK(from_path <> to_path)` + server-side 2-hop redirect-loop guard | Wave 6 (`151`), Wave 7 (`160`) |
| `seo_internal_links` | Topic-cluster internal linking graph & orphan tracking | `CHECK(from_path <> to_path)` + unique `(from_path, to_path, anchor_text)` | Wave 3 (`119`) |
| `seo_integrations` | Non-secret status metadata for `gsc`, `ga4`, `pagespeed`, `bing`, `clarity` | Server rejects any secret/token/api_key fields in `config_json` (`422`); secrets stay strictly in Cloudflare Workers Secrets | Wave 5 (`143–148`) |
| `seo_metric_snapshots` | Historical time-series metrics by provider, date, country, locale, device, path, query_type | Supports 30/60/90d & YoY comparisons cleanly | Wave 5 (`144–147`), Wave 7 (`162`) |
| `seo_audit_log` | Immutable actor/action/entity trail (`admin`/`employee`/`system`) | No PII, passwords, or OAuth tokens stored | Wave 6 (`149–156`) |

---

## 3. Migration, Backup & Rollback Plan

1. **Before Production Application (Manual Owner Step when ready for Wave 5/6):**
   - Download a fresh JSON backup via `/admin` (`POST /api/admin/database-backup`) or `wrangler d1 export`.
   - Apply `migrations/0032_seo_foundation.sql` once against `DB` (all statements use `CREATE TABLE IF NOT EXISTS` / `CREATE INDEX IF NOT EXISTS` and are also safely auto-bootstrapped via `ensureSeoFoundation(env)` on authenticated admin SEO access).
2. **Clean Rollback Procedure (Verified in `scripts/test-seo-foundation.cjs`):**
   - Because `0032_seo_foundation.sql` performs zero `ALTER TABLE` or `UPDATE` statements on existing tables, rollback simply drops the 13 `seo_*` tables in reverse foreign-key order (`seo_audit_log` → `seo_permissions`). Verified in automated testing that `employees`, `articles`, and `article_categories` remain 100% untouched.

---

## 4. Wave 1 Completion Milestone
With Task `95` (`SEO-007`) complete, **all 6 tasks of Wave 1 (`90`, `91`, `92`, `93`, `94`, `95`) are now complete!**
Next up: **Wave 2 — Task `104` (`SEO-016` — سهولة الاستخدام والوصول على الموبايل وباقي الأجهزة)** and **`105` (`SEO-017` — التنقل وBreadcrumbs)**.
