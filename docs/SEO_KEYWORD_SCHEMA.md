# DAIDAR SEO-005 — Egypt Keyword Dataset Contract & Summary

- **Task ID:** `93` / `SEO-005` (Wave 1 — Audit & Baseline)
- **Date:** `2026-12-14`
- **Status:** `Completed` (Curated, normalized, deduplicated Egypt keyword dataset generated and validated; external search volume & keyword difficulty fields honestly marked `NOT_CONNECTED_REQUIRES_ACCESS`)
- **Dataset File:** [`docs/SEO_KEYWORD_MAP.csv`](./SEO_KEYWORD_MAP.csv) (UTF-8 with BOM for clean Arabic display in Excel & Google Sheets; formula-injection safe)
- **Generator & Validator:** [`scripts/build-seo-keyword-map.mjs`](../scripts/build-seo-keyword-map.mjs) · [`scripts/test-seo-keyword-map.cjs`](../scripts/test-seo-keyword-map.cjs)

---

## 1. Dataset Coverage Summary (`1382` Unique Relevant Queries)

- **Total Unique Keywords:** **`1382`** (strictly deduplicated after Arabic diacritic/hamza/ta-marbuta/ya normalization)
- **Distinct Semantic Clusters:** **`53`** (zero 1-page-per-keyword doorway generation)
- **Market Scope:** Egypt (`EG`) — Nationwide + Damietta/New Damietta, Cairo/Giza, Alexandria, Delta
- **Volume / Difficulty Honesty:** `search_volume` and `keyword_difficulty` are explicitly `NOT_CONNECTED_REQUIRES_ACCESS` (never `0`) until Google Search Console / Keyword Planner access is connected in Wave 5 (`143`–`144`).

### Breakdown by Dimension

| Dimension | Distribution |
| --- | --- |
| **Locale** | `ar`: **1056** · `en`: **326** |
| **Language Register** | `msa`: **916** · `english`: **326** · `colloquial_eg`: **100** · `mixed`: **37** · `variant`: **3** |
| **Brand Type** | `non_branded`: **1356** · `branded`: **26** |
| **Keyword Role** | `long_tail`: **1194** · `primary`: **79** · `secondary`: **69** · `semantic`: **40** |
| **Search Intent** | `commercial`: **509** · `informational`: **459** · `transactional`: **358** · `local`: **36** · `navigational`: **20** |
| **Funnel Stage** | `Purchase`: **389** · `Solution Discovery`: **366** · `Awareness`: **272** · `Problem Discovery`: **174** · `Comparison`: **154** · `Retention`: **27** |
| **Business Value** | `high`: **889** · `medium`: **493** |
| **Priority** | `P1`: **935** · `P0`: **387** · `P2`: **60** |
| **Target URL Status** | Existing live routes: **1026** · Planned routes (Waves 2–4): **356** |

---

## 2. CSV Field Contract (20 Columns)

| Column | Allowed Values / Format | Purpose |
| --- | --- | --- |
| `keyword_id` | `KW-0001`..`KW-1382` | Stable row identifier for D1 import (`95`) & SEO Center (`150`) |
| `keyword` | Natural Arabic or English query | Real searcher wording (colloquial, MSA, mixed, English) |
| `normalized_key` | Lowercase, stripped Arabic diacritics/punctuation, unified `ا/ي/ه` | Deterministic deduplication key |
| `locale` | `ar` · `en` | Target page language |
| `register` | `colloquial_eg` · `msa` · `english` · `mixed` · `variant` | Matches Egyptian searcher phrasing without unnatural stuffing |
| `brand_type` | `branded` · `non_branded` | Aligned 100% with `classifySearchQuery()` in `shared/seo-kpi-contract.ts` |
| `keyword_role` | `primary` · `secondary` · `long_tail` · `semantic` | Guides H1/title vs H2/body vs FAQ/AEO placement |
| `cluster_id` | `CL-*` (53 clusters) | Groups queries onto single canonical hubs to prevent cannibalization (`94`) |
| `search_intent` | `informational` · `commercial` · `transactional` · `navigational` · `local` | Drives page template & CTA matching (`141`) |
| `funnel_stage` | `Awareness` → `Problem Discovery` → `Solution Discovery` → `Comparison` → `Purchase` → `Retention` | Full-journey attribution |
| `target_industry` | `general_sme`, `retail_shop`, `furniture_damietta`, `fashion_apparel`, `tourism_travel`, `logistics_shipping`, etc. | Feeds Wave 2 industry pages (`109`) |
| `target_location` | `Egypt`, `Damietta & New Damietta`, `Cairo & Giza`, `Alexandria`, `Delta Egypt` | Honest geographic targeting without doorway pages |
| `target_url` | Existing route (`/ar/...`) or `PLANNED:/ar/...` | Explicit target mapping verified in Task `94` |
| `business_value` | `high` · `medium` · `low` | Commercial priority weight |
| `priority` | `P0` · `P1` · `P2` | Execution ordering |
| `search_volume` | `NOT_CONNECTED_REQUIRES_ACCESS` (or integer once verified) | Never `0` when unmeasured |
| `keyword_difficulty` | `NOT_CONNECTED_REQUIRES_ACCESS` (or 0–100 once verified) | Never `0` when unmeasured |
| `volume_source` | `unverified_pending_gsc_kwp` (or `gsc` / `kwp` later) | Explicit provenance |
| `research_date` | `YYYY-MM-DD` (`2026-12-14`) | Audit timestamp |
| `market` | `EG` | Target country code |

---

## 3. Next Wave 1 Step
- **Task `94` (`SEO-006` — تجميع النوايا وخريطة الصفحات ومنع تنافس الكلمات):** Lock the 1-to-1 cluster-to-URL ownership map and automated cannibalization guardrails on top of these 53 clusters.
