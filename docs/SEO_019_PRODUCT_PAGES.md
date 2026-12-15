# SEO-019 (Task 107) — Product Pages & Factsheets (Hub, Matjari, Flow)

- **Task:** `107` / `SEO-019` — صفحات Hub وFlow ومتجري بحسب الحالة الفعلية
- **Date:** `2026-12-15`
- **Source of Truth:** `src/data/products.ts`

## Published Indexable Product URLs (AR + EN)

| Product | URLs | Real Current Status | Primary Action |
|---|---|---|---|
| Overview Hub | `/ar/products`, `/en/products` | Live Index | Links to all 3 factsheets + live portals |
| Daidar Hub | `/ar/products/daidar-hub`, `/en/products/daidar-hub` | **Live & Operational** | `/{locale}/hub` (no auto-trial on page view) |
| Matjari | `/ar/products/matjari`, `/en/products/matjari` | **Live & Operational** (Cloud Web + PWA, from 200 EGP/mo) | `/{locale}/hub/stores` |
| Daidar Flow | `/ar/products/daidar-flow`, `/en/products/daidar-flow` | **In Development / Custom Deployment** | `/{locale}/request?service=erp` |

## Compliance Checks
- Existing `/hub`, `/hub/stores`, SSO sessions, subscriptions, and desktop workflows are 100% untouched.
- Zero unbuilt features promised; Daidar Flow explicitly states it is not yet a self-serve subscription, and Matjari explicitly distinguishes PWA from Google Play Store apps.
- Each product page outputs `SoftwareApplication` + `FAQPage` + `BreadcrumbList` JSON-LD, bilingual `hreflang` alternates, and is registered in `src/app/sitemap.xml/route.ts`, `Navbar`, and `Footer`.
