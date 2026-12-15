# SEO-055 → SEO-060 (Tasks 143–148) — Integrations Foundation, Connectors & Clarity Privacy Review

- **Domain:** `https://daidarsoluations.com`
- **Core Modules:**
  - `functions/lib/seo-integrations.ts`
  - `functions/lib/seo-admin.ts`
  - `functions/api/admin/[[path]].ts` (`/api/admin/seo/*`)
  - `functions/lib/store.ts` (server-only env bindings)

---

## 1. SEO-055 (Task 143, P0) — Integrations & Secrets Architecture

- **Strict Isolation from Customer SSO:** SEO connectors exclusively read `SEO_GSC_*`, `SEO_GA4_*`, `SEO_PSI_API_KEY`, and `SEO_BING_API_KEY`. They NEVER read or reuse `HUB_GOOGLE_CLIENT_ID` or `HUB_GOOGLE_CLIENT_SECRET`.
- **Zero Secret Storage in D1 or Client:** `seo_integrations` stores only non-secret metadata (`status`, `account_label`, `property_uri`, `last_sync_at`, `last_error`). Secret keys in `config_json` are blocked by `FORBIDDEN_SECRET_KEYS`.
- **Honest Statuses:** `connected`, `not_connected`, `error`, `disabled`. Missing credentials always return `not_connected` + `requires_access: true` with zero fabricated or demo numbers.
- **Retry & Quota Guard:** Bounded exponential backoff on `429` / `502` / `503`, sanitized error logs (Bearer tokens & API keys redacted), and RBAC enforcement via `seo_permissions`.

### Server Environment Variables Checklist (`Requires Access` on Cloudflare Pages)

| Provider | Env Variables (Server-Only Secrets) | Current State |
| --- | --- | --- |
| Google Search Console (`144`) | `SEO_GSC_SITE_URL`, `SEO_GSC_ACCESS_TOKEN` (or `SEO_GSC_CLIENT_ID` + `SEO_GSC_CLIENT_SECRET` + `SEO_GSC_REFRESH_TOKEN`) | **Requires Access** — connector implemented & tested; awaits live Google OAuth token in Cloudflare Pages |
| Google Analytics 4 (`145`) | `SEO_GA4_PROPERTY_ID`, `SEO_GA4_ACCESS_TOKEN` (or `SEO_GA4_CLIENT_ID` + `SEO_GA4_CLIENT_SECRET` + `SEO_GA4_REFRESH_TOKEN`) | **Requires Access** — connector implemented & tested; awaits live GA4 property & token |
| PageSpeed Insights (`146`) | `SEO_PSI_API_KEY` (optional, recommended for quota) | **Completed** — ready on demand with 60-minute cache guard |
| Bing Webmaster (`147`) | `SEO_BING_API_KEY`, `SEO_BING_SITE_URL` | **Requires Access** — connector implemented & tested; awaits Bing API key |
| Microsoft Clarity (`148`) | Not enabled | **Disabled by Decision** (see Section 5) |

---

## 2. SEO-056 (Task 144) — Google Search Console (Egypt) Connector

- **API:** Search Analytics `POST .../searchAnalytics/query` with `country == 'egy'`, dimensions `['query', 'page', 'device']`, 2-day lag offset.
- **Branded vs Non-Branded:** Splits queries matching `(daidar|دعيدر|متجري|matjari)` separately from non-branded discovery queries.
- **Read-Only Safety:** Never submits/deletes sitemaps or mutates GSC properties.
- **PII & Private Path Filter:** Drops any query containing PII (`containsSeoPii`) and any private path (`isPrivateSeoPath`).

## 3. SEO-057 (Task 145) — GA4 Data API Connector

- **API:** GA4 Data API `:runReport` filtered to `sessionDefaultChannelGroup == 'Organic Search'` and `country == 'Egypt'`.
- **No Double-Counting:** Stored with `provider = 'ga4'`, strictly isolated from `first_party` (`seo_conversion_events`).
- **Query Honesty:** Explicitly marks `organic_keywords_available: false` (GSC is the sole source for search queries).
- **URL Scrubbing:** Query parameters are stripped from `landingPagePlusQueryString` before storage.

## 4. SEO-058 (Task 146) — PageSpeed Insights v5 Connector

- **Lab vs Field Separation:** Stores `lab_lighthouse` (`performance`, `accessibility`, `best_practices`, `seo_audit_score`, `lcp_ms`, `cls`, `tbt_ms`) separately from `field_crux` (`available`, `lcp_ms`, `inp_ms`, `cls`).
- **Missing CrUX Handling:** When CrUX field data is absent for a URL, `field_crux.available = false` and values are `null` (never `0` or `pass`).
- **Quota Protection:** On-demand only (never called on every page view) with a 60-minute snapshot cache per `(path, strategy)`.

## 5. SEO-059 (Task 147) — Bing Webmaster Tools Connector

- **API:** Read-only `GetQueryStats` when `SEO_BING_API_KEY` is configured.
- **Source Separation:** Stored under `provider = 'bing'` with explicit `source_note` confirming Bing signals are never merged into Google Search Console or treated as proof of Google indexing.

## 6. SEO-060 (Task 148) — Optional Microsoft Clarity Privacy Review

- **Decision:** **Keep Disabled (`disabled`) by default.** Do NOT inject the Microsoft Clarity script into production pages at this stage.
- **Rationale:**
  1. Daidar already collects privacy-safe first-party conversion signals (`SEO-054`) and Core Web Vitals via PSI (`SEO-058`) without adding third-party session-replay JS overhead to mobile budgets.
  2. Recording DOM sessions carries high risk of leaking customer phone numbers, emails, store credentials, or admin/employee workflows if masking is ever misconfigured.
- **Mandatory Prerequisites Before Any Future Opt-In Activation:**
  1. Explicit owner approval + documented UX research question with a time-boxed end date.
  2. Public-pages-only loader strictly excluding `/admin`, `/employee`, `/hub/*`, `/track`, `/store-login`, `/share-review-dr9x4k`, `/contact` form inputs.
  3. Consent gate + `data-clarity-mask="true"` on all inputs and dynamic merchant data.
  4. Verified Lighthouse mobile TBT/LCP budget impact test before enabling.
