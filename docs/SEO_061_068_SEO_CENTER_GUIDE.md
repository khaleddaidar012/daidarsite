# SEO-061 → SEO-068 (Tasks 149–156) — DAIDAR SEO Center inside `/admin`

- **Status:** Completed
- **UI Module:** `src/components/admin/SeoCenterManager.tsx` (mounted as `مركز SEO` inside `src/components/admin/AdminDashboard.tsx`)
- **Backend API:** `functions/lib/seo-admin.ts` (`/api/admin/seo/*`) backed by D1 tables from `migrations/0032_seo_foundation.sql` and `migrations/0034_seo_conversion_events.sql`.

## Modules Delivered

| Task | SEO ID | Sub-Tab | Key Capabilities |
| --- | --- | --- | --- |
| `149` | `SEO-061` | النظرة العامة والتكاملات | Live integration status cards (`Connected` / `Not Connected` / `Error` / `Disabled`), first-party conversion totals (`7/30/90/365` days), inventory counters, latest snapshots, zero demo numbers |
| `150` | `SEO-062` | الكلمات المفتاحية | Manage `seo_clusters` and `seo_keywords` mapped to single canonical URLs with locale/search filters and honest `volume_source` |
| `151` | `SEO-063` | الصفحات ومعاينة SERP | Manage `seo_pages` with optimistic revision locks, live Google SERP preview + title/description length guidance, quick URL owner import, and 1-click revision restore |
| `152` | `SEO-064` | سير عمل المحتوى | Displays D1 published/draft article counters, the 3 live Content Hub clusters, editorial plan reference, and direct link to the existing Articles manager |
| `153` | `SEO-065` | الفحص التقني وPSI | On-demand PageSpeed Insights trigger (60-minute quota cache, Lab vs CrUX Field separation), `seo_redirects` manager with loop protection, and `seo_audit_issues` resolution |
| `154` | `SEO-066` | SEO المحلي (مصر/دمياط) | Verified `DAIDAR_BRAND_ENTITY` NAP registry, `/local/damietta` + 7 industry links, and explicit `Requires Manual Action` reminder for GBP & Bing Places verification |
| `155` | `SEO-067` | المنافسون والفجوات | Log verified public competitor/content-gap observations into `seo_metric_snapshots (provider='competitor')` with source URLs and zero fabricated traffic/prices |
| `156` | `SEO-068` | التوصيات بالأدلة | Create, approve, mark implemented, or dismiss evidence-backed `seo_recommendations` (`P0`/`P1`/`P2`) |

## Honest Data & Security Guarantees

- Unauthenticated requests to `/api/admin/seo/*` return `401`; unauthorized employees return `403`.
- Providers without server secrets (`SEO_GSC_*`, `SEO_GA4_*`, `SEO_BING_API_KEY`) always render honestly as `Not Connected (Requires Access)`.
- Microsoft Clarity remains locked as `Disabled` (`SEO-060`).
