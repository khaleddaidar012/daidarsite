# DAIDAR SEO-003 — Baseline Snapshot, KPI Dictionary & Measurement Plan

- **Task ID:** `91` / `SEO-003` (Wave 1 — Audit & Baseline)
- **Date:** `2026-12-14`
- **Status:** `Completed` (KPI dictionary, branded/non-branded classification rules, honest dated baseline snapshot, comparison cadence, and typed measurement contract created and tested; external Google/CrUX APIs explicitly recorded as `Not Connected / Requires Access`)
- **Primary Market Scope:** Egypt (`EG`) · Timezone: `Africa/Cairo` · Locales: `ar` (default), `en` · Origin: `https://daidarsoluations.com`
- **Typed Contract:** [`shared/seo-kpi-contract.ts`](../shared/seo-kpi-contract.ts) · **Unit Tests:** [`scripts/test-seo-kpi.cjs`](../scripts/test-seo-kpi.cjs)

---

## 1. Measurement Principles (Anti-Vanity Guardrails)

1. **Business Outcomes First:** Raw impressions or visits never count as business success. Reporting separates four distinct layers: **Search Visibility → Technical Index Health → High-Intent Engagement → Qualified Leads & Paid Subscriptions**.
2. **Missing Data ≠ Zero:** When Google Search Console, GA4, or CrUX is not yet connected, baseline values are recorded as **`Not Connected (Requires Access)`** (`null` in code), never `0`.
3. **Branded vs. Non-Branded Separation:** Queries matching `daidar`, `daidarsoluations`, `matjari`, `دعيدر`, or `متجري` (after Arabic diacritic/letter normalization in `classifySearchQuery`) are reported separately from non-branded acquisition queries (e.g., «إنشاء متجر إلكتروني في مصر», «شركة برمجة مواقع في مصر», «حاسبة هامش الربح»).
4. **No Fake User-Level Attribution:** Search Console query data is aggregate-only; this plan never attempts to tie an individual search query to a specific person, phone number, or account.
5. **Targets Are Engineering/Operating Benchmarks — Not Promises:** Targets below guide prioritization and QA gates; they are not ranking guarantees or marketing claims.

---

## 2. Dated Baseline Snapshot (`2026-12-14`)

### A. Verified Local & Live Technical Baseline (Available Now)

| Metric | Baseline Value (`2026-12-14`) | Source & Evidence |
| --- | --- | --- |
| Public Indexable Pages (AR + EN) | **70** (`35 AR` + `35 EN`) | `scripts/audit-seo-crawl.mjs` on commit `4becffb` (`docs/SEO_AUDIT.md`) |
| Sitemap URLs (`sitemap.xml`) | **70** (100% parity with indexable pages) | `out/sitemap.xml` + live check (`37,388 bytes`, HTTP `200`) |
| Dedicated Service Landing Pages | **8** (`4 AR` + `4 EN` + `2` hub pages = 10 routes) | `src/data/services.ts` (`944004e`) |
| Free Tools Pages | **40** (`20 AR` + `20 EN` + `2` hub pages = 42 routes) | `src/data/tools.ts` (`7adffb7`) |
| Case Study / Portfolio Pages | **6** (`3 AR` + `3 EN` + `2` hub pages = 8 routes) | `src/data/projects.ts` |
| Critical / High / Medium Crawl Issues | **0 / 0 / 0** *(Low: 24 length hints)* | Re-verified post-fix on commit `4becffb` |
| Broken Internal Links / Orphan Public Pages | **0 / 0** | BFS crawl from `/ar` & `/en` (max depth = **3**) |
| Private/Admin/Auth Routes Hardened | **51** routes (`noindex` + `robots.txt` + `public/_headers`) | `4becffb` (live `_headers` verification pending Cloudflare deploy) |
| First-Party Matjari Conversion Events Ready | **21** allowlisted events (`7` client + `14` server-authoritative) | `shared/conversion-events.ts`, `matjari/migrations/0017_growth_measurement.sql` |

### B. External & Unconnected Data Sources (Honest Access Gaps)

| Data Source | Current Status (`2026-12-14`) | Missing Metrics | Planned Integration Task |
| --- | --- | --- | --- |
| **Google Search Console (GSC)** | `Not Connected / Requires Access` | Egypt impressions, clicks, CTR, average position, branded vs. non-branded split, actual Google-indexed page count | Wave 5 — Tasks `143` & `144` |
| **Google Analytics 4 (GA4 Data API)** | `Not Connected / Requires Access` | Organic sessions by landing page, device split (mobile/desktop/tablet), engaged sessions | Wave 5 — Tasks `143` & `145` |
| **PageSpeed Insights / CrUX (28d Field)** | `Not Connected / Requires Access` | Field LCP, INP, CLS pass rates across real Egypt mobile traffic | Wave 5 — Tasks `143` & `146` |
| **Main-Site First-Party SEO Funnel** | `Partial (First-Party)` | `/api/visit` currently logs daily anonymous UUID only (no landing path/source); `/api/contact` logs messages without landing-page/organic attribution; `/tools/*` completions not logged yet | Wave 3 — Task `142` (`SEO-054`) |
| **Bing Webmaster / Microsoft Clarity** | `Optional / Unconfigured` | Bing index coverage; optional UX heatmaps (privacy review required) | Wave 5 — Tasks `147` & `148` |

> **Note on `src/app/layout.tsx` line 54:** A `<meta name="business-profile-verification">` tag exists in `<head>` for Business Profile verification; it does **not** grant Search Console API or GA4 access.

---

## 3. Official KPI Dictionary (12 Core Metrics)

| Layer | KPI ID | Arabic / English Name | Authoritative Source | Branded Split | Strict Definition & Caveat |
| --- | --- | --- | --- | --- | --- |
| **Visibility** | `organic_impressions` | مرات الظهور العضوي (مصر) | GSC (`Requires Access`) | Yes | Total Google impressions in Egypt (`country=EGY`). Missing ≠ 0. |
| **Visibility** | `organic_clicks` | النقرات العضوية (مصر) | GSC (`Requires Access`) | Yes | Actual clicks from Google SERP in Egypt. Clicks ≠ leads. |
| **Visibility** | `organic_ctr` | معدل النقر العضوي (`CTR`) | GSC (`Requires Access`) | Yes | `clicks / impressions` per URL/cluster when `impressions > 0`. |
| **Visibility** | `non_branded_click_share` | حصة النقرات غير المرتبطة بالبراند | GSC (`Requires Access`) | N/A | Share of clicks whose query does not match `BRAND_PATTERNS`. Measures net-new acquisition. |
| **Technical** | `indexed_public_pages` | نسبة الصفحات المفهرسة فعليًا | GSC (`Requires Access`) | No | Indexed public URLs ÷ approved `sitemap.xml` URLs (currently 70). |
| **Technical** | `crawl_critical_high_issues` | مشكلات الزحف الحرجة والعالية | `audit-seo-crawl.mjs` (`Connected`) | No | Count of `Critical` + `High` audit findings per release build. |
| **Technical** | `mobile_cwv_pass_rate` | اجتياز Core Web Vitals (موبايل) | PSI / CrUX (`Requires Access`) | No | Share of audited pages meeting `LCP ≤ 2.5s`, `INP ≤ 200ms`, `CLS ≤ 0.1`. Lab and Field reported separately. |
| **Engagement** | `tool_completions` | إتمام استخدام الأدوات المجانية | D1 First-Party (`Task 142`) | No | Deduplicated completions across `/tools/*` with consent & zero PII capture. |
| **Engagement** | `service_to_cta_clicks` | نقرات التحويل من الصفحات العامة | D1 First-Party (`Task 142`) | No | Clicks to `/request`, `/hub/stores`, or WhatsApp from Services/Tools/Articles. Clicking WhatsApp ≠ confirmed message. |
| **Business** | `organic_qualified_leads` | العملاء المؤهلون (`Qualified Leads`) | D1 `messages` / CRM (`Task 142`) | No | Valid non-spam project requests attributed to organic landing pages (page/channel level only). |
| **Business** | `organic_matjari_trials` | تجارب متجري 14 يومًا العضوية | D1 `conversion_events` (`Partial`) | No | Server-authoritative `trial_published` / `store_created` events excluding demo/test accounts. |
| **Business** | `organic_paid_subscriptions` | **الاشتراكات المدفوعة المعتمدة (North Star)** | D1 `conversion_events` (`Partial`) | No | Server-authoritative `paid_activated` (Kashier Live or admin-approved payment). Pending receipts and Sandbox tests excluded. |

---

## 4. Period Comparison Cadence & Engineering Targets

### Comparison Rules (`safePeriodDelta`)
- **Rolling Review Windows:** `30d` (operational pulse), `60d` (post-content indexing lag), `90d` (quarterly Egypt acquisition trend), and `YoY` (seasonality once 12 months of history exist).
- **Zero / Missing Baseline Rule:** If the prior window is `null`, report `missing_baseline` (never `0%`). If the prior window is `0`, report absolute delta (`+N`) with `percentChange: null` (`zero_baseline`, never `Infinity%`).
- **Segmentation Dimensions:** Country (`EG` vs. other), Locale (`ar` vs. `en`), Device (`mobile`, `desktop`, `tablet`), Page Group (`home`, `services`, `products/hub`, `tools`, `portfolio`, `articles`), and Query Type (`branded` vs. `non_branded`).

### Operating & Engineering Benchmarks (Non-Promissory)

| Category | Target Benchmark | Activation Condition |
| --- | --- | --- |
| Technical Crawl Gate (`audit-seo-crawl.mjs`) | **0 Critical, 0 High** issues on every `main` release | Active immediately (`4becffb`) |
| Mobile Lab Performance / SEO / Accessibility | Lighthouse SEO `100`, Performance `90+`, Accessibility `95+`, Best Practices `95+` | Measured per template once PSI/Lighthouse gates run (`104`, `146`, `160`) |
| Mobile Field CWV (CrUX) | `LCP ≤ 2.5s`, `INP ≤ 200ms`, `CLS ≤ 0.1` | Active once CrUX traffic threshold & PSI connector (`146`) are live |
| Index Coverage | `≥ 95%` of `sitemap.xml` public URLs indexed in Google with `0` private routes indexed | Active after GSC connection (`144`) and 30–60d post-submission crawl |
| Commercial Conversion Tracking | 100% of `/request`, `/tools/*`, `/services/*`, and `/hub/stores` conversions captured with first-party dedupe & zero PII | Active after Wave 3 — Task `142` (`SEO-054`) |
| Organic Growth Targets (30/60/90d) | Numeric % growth targets to be locked **only after** the first 30 days of connected GSC + D1 first-party baseline data are captured | Locked after Wave 5 (`144`–`145`) first 30-day capture |

---

## 5. Next Wave 1 Step
- **Task `92` (`SEO-004` — دراسة السوق المصري ونوايا البحث والمنافسين)** using this Egypt market scope, branded/non-branded separation, and four-layer conversion model.
