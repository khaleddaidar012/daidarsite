# SEO-017 (Task 105) — Public Information Architecture, Navigation & Breadcrumbs

- **Task:** `105` / `SEO-017` — هيكلة الموقع العام والتنقل وBreadcrumbs
- **Date:** `2026-12-15`
- **Canonical Domain:** `https://daidarsoluations.com` (AR primary `/ar`, EN alternate `/en`)

## 1. Public Information Architecture (<= 2 Clicks from Home)

| Level | Route Pattern (`/{locale}`) | Purpose & Search Intent | Crawl Entry Points | Breadcrumb Trail |
|---|---|---|---|---|
| L0 | `/{locale}` | Brand, core offering, Egypt software/store/ERP overview | Root `/` (`301` → `/ar`), Header logo | — |
| L1 | `/{locale}/services` | All software services hub | Header dropdown, Home Services CTA, Footer | Home → Services |
| L2 | `/{locale}/services/{slug}` | Dedicated SEO service pages (`websites`, `ecommerce-stores`, `erp-crm-systems`, `booking-systems`) | Header dropdown, Home Bento cards, Services hub, Footer | Home → Services → {Service} |
| L1 | `/{locale}/portfolio` | Live client work & Daidar products showcase | Header link, Home Portfolio CTA, Footer | Home → Portfolio |
| L2 | `/{locale}/portfolio/{slug}` | Case studies (`al-saha-travel-web`, `al-saha-travel-desktop`, `spark-engineering-*`, `etqan-*`, `nilelink-logistics`, `el-kayan-crm`) | Home Trustbar, Portfolio grid, Related projects | Home → Portfolio → {Project} |
| L1 | `/{locale}/tools` | 20 Free Business & Store Tools hub | Header link, Products dropdown, Home Ecosystem, Footer | Home → Free Tools |
| L2 | `/{locale}/tools/{slug}` | 20 standalone calculators, generators & Excel templates | Tools hub, Service pages cross-links | Home → Free Tools → {Tool} |
| L1 | `/{locale}/articles` | Practical Arabic/English guides & Content Hub | Header link, Home Articles preview, Footer | Home → Articles |
| L1 | `/{locale}/request` | Lead capture / custom project inquiry | Header primary CTA, Hero CTA, Service CTAs, Footer | Home → Request Service |
| App | `/{locale}/hub`, `/{locale}/hub/stores`, `/track` | Daidar Hub, Matjari cloud stores, live project tracking | Header Daidar Hub button, Products dropdown, Footer | — (App portals) |

## 2. Private / Non-Indexable Routes (Protected)
- `/admin`, `/task_tracker`, `/api/*`, `/s/*` — disallowed in `public/robots.txt` and/or `noindex, nofollow`. Zero leakage into public navigation or `sitemap.xml`.

## 3. Redirect Preservation
- `/` → `/ar` (`301` in `public/_redirects`)
- `/{locale}/portfolio/nile-link-logistics` → `/{locale}/portfolio/nilelink-logistics` (`301`)
- No existing indexed routes were removed or renamed.

## 4. Implementation Summary
- Created unified accessible component `src/components/ui/Breadcrumbs.tsx` rendering semantic `<nav aria-label="Breadcrumb"><ol>...</ol></nav>` + matching `BreadcrumbList` JSON-LD.
- Integrated visible Breadcrumbs + `BreadcrumbList` JSON-LD on `/[locale]/services`, `/[locale]/portfolio`, `/[locale]/tools`, `/[locale]/articles`, and `/[locale]/request` (complementing existing breadcrumbs on `/services/[slug]`, `/portfolio/[slug]`, and `/tools/[slug]`).
- Verified every public hub and detail page is reachable via crawlable `<Link href="...">` elements in `Navbar`, Home sections, and `Footer` within 1–2 clicks without bloating the top navigation bar.
