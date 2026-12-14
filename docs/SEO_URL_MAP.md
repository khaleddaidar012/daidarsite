# DAIDAR SEO-006 — Intent Clusters, Canonical URL Map & Cannibalization Policy

- **Task ID:** `94` / `SEO-006` (Wave 1 — Audit & Baseline)
- **Date:** `2026-12-14`
- **Status:** `Completed` (All `1,382` keywords across `56` intent clusters mapped 1-to-1 onto `84` canonical AR/EN URLs with `0` split clusters, `0` primary keyword collisions, and `0` locale/URL mismatches)
- **Source Dataset:** [`docs/SEO_KEYWORD_MAP.csv`](./SEO_KEYWORD_MAP.csv)
- **Typed Ownership Registry:** [`shared/seo-url-map.ts`](../shared/seo-url-map.ts)
- **Automated Gate:** [`scripts/audit-seo-url-map.mjs`](../scripts/audit-seo-url-map.mjs) (`node scripts/audit-seo-url-map.mjs`)

---

## 1. Architecture Summary (No 1-Page-Per-Keyword Spam)

- **1,382 unique Egypt queries** consolidate cleanly into **56 semantic clusters** targeting **84 bilingual URLs**:
  - **58 Existing Live URLs** (`1,031` queries — 74.6% already mapped to live indexable pages, preserving 100% of existing `/hub`, `/hub/stores`, `/s/<slug>`, `/services/*`, `/tools/*`, and `/portfolio/*` links).
  - **26 Planned High-Value URLs** (`351` queries — 13 AR/EN pairs scheduled across Waves 2–4: Pricing, Daidar Flow product page, Platform Comparison, Damietta Local page, 7 Egypt Industry Solutions, and 3 Content Hub Clusters).
- **Zero Auto-Generated Doorway Pages:** Cairo, Giza, Alexandria, and Delta nationwide commercial searches route to core `/services/*` and `/hub/stores` pages rather than thin duplicated city templates. Only **Damietta / New Damietta** earns a dedicated local page (`112`) backed by real local presence and the furniture showroom/factory vertical.

---

## 2. Pillar & Support URL Map (AR & EN)

| Canonical Sub-Path (`/{locale}...`) | Role | Status | Owning Cluster(s) | Primary Intent | Planned Task |
| --- | --- | --- | --- | --- | --- |
| `` (Home) | Pillar | **Live** | `CL-BRAND-DAIDAR` | Navigational | — |
| `/hub` | Pillar | **Live** | `CL-PRODUCT-HUB` | Commercial | `107` polish |
| `/hub/stores` | Pillar | **Live** | `CL-MATJARI-CORE`, `CL-MATJARI-COLLOQUIAL`, `CL-MATJARI-EN` | Transactional | `107` polish |
| `/services` | Pillar Hub | **Live** | *(Distributes equity to 4 services)* | Commercial | `105` breadcrumbs |
| `/services/websites` | Support | **Live** | `CL-WEB-DEV-AR`, `CL-WEB-COLLOQUIAL`, `CL-WEB-DEV-EN`, `CL-LOCAL-EGYPT-CITIES`, `CL-AEO-QUESTIONS-WEB-ERP` | Transactional | — |
| `/services/ecommerce-stores` | Support | **Live** | `CL-ECOMM-CUSTOM`, `CL-ECOMM-CUSTOM-EN`, `CL-AEO-QUESTIONS-ECOMM` | Transactional | — |
| `/services/erp-crm-systems` | Support | **Live** | `CL-ERP-CRM-AR`, `CL-SHOP-SYSTEM-COLLOQUIAL`, `CL-ERP-CRM-EN` | Transactional | — |
| `/services/booking-systems` | Support | **Live** | `CL-BOOKING-AR`, `CL-BOOKING-EN` | Transactional | — |
| `/portfolio` + `/portfolio/[slug]` | Pillar + Cases | **Live** | `CL-CASE-STUDIES` | Commercial | `117` case studies |
| `/tools` | Tool Hub | **Live** | `CL-TOOLS-HUB` | Informational | — |
| `/tools/[slug]` (20 AR + 20 EN) | Tool Leaves | **Live** | `CL-TOOL-*` (20 dedicated 1-to-1 tool clusters) | Info / Commercial | — |
| `/pricing` | Pillar | **Planned** | `CL-PRICING-EGYPT`, `CL-PRICING-EGYPT-EN` | Commercial | Wave 2 (`108`) |
| `/products/daidar-flow` | Support | **Planned** | `CL-PRODUCT-FLOW` | Commercial | Wave 2 (`107`) |
| `/compare/ecommerce-platforms-egypt` | Support | **Planned** | `CL-COMPARE-PLATFORMS`, `CL-COMPARE-EN` | Commercial | Wave 3 (`118`) |
| `/local/damietta` | Support | **Planned** | `CL-LOCAL-DAMIETTA` | Local | Wave 4 (`112`) |
| `/industries/furniture-damietta` | Support | **Planned** | `CL-IND-FURNITURE` | Commercial | Wave 2 (`109`) |
| `/industries/fashion-retail` | Support | **Planned** | `CL-IND-FASHION` | Commercial | Wave 2 (`109`) |
| `/industries/electronics-retail` | Support | **Planned** | `CL-IND-ELECTRONICS` | Commercial | Wave 2 (`109`) |
| `/industries/logistics-shipping` | Support | **Planned** | `CL-IND-LOGISTICS` | Commercial | Wave 2 (`109`) |
| `/industries/clinics-centers` | Support | **Planned** | `CL-IND-CLINICS` | Commercial | Wave 2 (`109`) |
| `/industries/engineering-contracting` | Support | **Planned** | `CL-IND-CONTRACTING` | Commercial | Wave 2 (`109`) |
| `/industries/wholesale-distribution` | Support | **Planned** | `CL-IND-WHOLESALE` | Commercial | Wave 2 (`109`) |
| `/articles/ecommerce-guides` | Content Cluster | **Planned** | `CL-CONTENT-ECOMM-GUIDES` | Informational | Wave 3 (`114`–`115`) |
| `/articles/software-guides` | Content Cluster | **Planned** | `CL-CONTENT-SOFTWARE-GUIDES` | Informational | Wave 3 (`114`–`115`) |
| `/articles/store-growth-retention` | Content Cluster | **Planned** | `CL-CONTENT-RETENTION` | Informational | Wave 3 (`114`–`115`) |

---

## 3. Cannibalization Boundaries (Enforced Rules)

1. **`CAN-01` (`/hub/stores` vs `/services/ecommerce-stores`):** Matjari owns SaaS/ready-store intent (instant launch, 14-day free trial, 200 EGP/mo, 0% commission); `/services/ecommerce-stores` owns custom-built e-commerce, B2B/multi-vendor, and ERP integration intent.
2. **`CAN-02` (`/services/websites` vs `/pricing` vs `/tools/website-cost-calculator`):** Service page owns hiring/agency intent; `/pricing` owns transparent EGP price tables & comparisons; the tool owns interactive estimation.
3. **`CAN-03` (`/services/erp-crm-systems` vs `/products/daidar-flow` vs `/hub`):** Custom web ERP/CRM service vs. offline Windows desktop inventory software (`Daidar Flow`) vs. Daidar Hub unified portal & system management subscriptions.
4. **`CAN-04` (`/local/damietta` vs `/industries/furniture-damietta`):** Local agency queries («شركة برمجة في دمياط») route to `/local/damietta`; vertical furniture showroom/factory queries route to `/industries/furniture-damietta`.
5. **`CAN-05` (`/tools` vs `/tools/[slug]`):** Hub owns generic «أدوات مجانية للتجار» queries; each of the 20 tool leaves owns its exact calculator/template intent 1-to-1.
6. **`CAN-06` (`/articles/*` vs `/services/*`):** Informational guides target «كيف / لماذا / خطوات / أخطاء» and link internally to commercial service/product pages without competing on primary transactional head terms.

---

## 4. URL Preservation & Redirect Policy

- **Zero Breaking Moves:** All 70 currently live indexable URLs (`/ar`, `/en`, `/ar/hub`, `/ar/hub/stores`, `/ar/services/*`, `/ar/tools/*`, `/ar/portfolio/*`, `/ar/articles`, `/ar/request`) plus merchant short links (`/s/<slug>`) and custom store domains remain untouched.
- **Consolidated Secondary Hub Sections (`4becffb`):** `/ar/hub/{services,systems,other-services}` already send `noindex, follow` + canonical to `/ar/hub` — preventing duplicate-title competition without breaking Hub navigation.
- **Audit Gate Evidence (`2026-12-14`):** `node scripts/audit-seo-url-map.mjs` resolved `19` initial split `(cluster, locale)` mappings down to **`0` split clusters**, **`0` primary keyword collisions**, and **`0` locale/URL mismatches**.

---

## 5. Next Wave 1 Step
- **Task `95` (`SEO-007` · P0 — بنية بيانات SEO والصلاحيات والمراجعات في D1)**: Create the final Wave 1 foundational schema, RBAC permissions, and revision history tables that power Wave 5 connectors and Wave 6 SEO Center.
