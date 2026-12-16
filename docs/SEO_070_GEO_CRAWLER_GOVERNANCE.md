# SEO-070 (Task 158) — GEO Discoverability & Crawler Governance

- **Status:** Completed
- **Artifacts:** `public/robots.txt`, `public/llms.txt`

## 1. Public vs Private Access Matrix

| Route Group | Robots Policy | Indexability | Notes |
| --- | --- | --- | --- |
| Public marketing, pricing, services, products, industries, `/local/damietta`, portfolio, tools, articles | `Allow: /` | `index, follow` | Listed in `https://daidarsoluations.com/sitemap.xml` |
| `/admin`, `/employee`, `/task_tracker`, `/track`, `/store-login`, `/share-review-dr9x4k` | `Disallow` | `noindex, nofollow` | Hard-excluded from sitemap, metadata, and analytics |
| `/ar/hub/(admin|dashboard|my-services|subscriptions|account|login)` & `/en/hub/*` | `Disallow` | `noindex` | Customer & admin private surfaces |
| `/api/*` (`/api/admin/`, `/api/employee/`, `/api/seo-events`, `/api/free-tool-events`, etc.) | `Disallow` | Non-HTML | Protected server endpoints |

## 2. Search Discovery vs AI Model Training Separation

- **Search & Answer Discovery (`Googlebot`, `Bingbot`, `OAI-SearchBot`, `PerplexityBot`):** Allowed on public indexable pages via `User-agent: *` while strictly respecting every private `Disallow` rule.
- **No Security Reduction for GEO:** Zero private dashboards, customer accounts, or internal routes are ever opened to crawlers.
- **Model Training Crawlers Policy:** Because `robots.txt` directives for model-training bots (e.g., `GPTBot`, `Google-Extended`, `CCBot`) are a business-level content licensing decision, they remain under standard public policy until the business owner explicitly requests blocking model training separately from search indexing (`Requires Manual Decision` if owner wants to block training crawlers).

## 3. Experimental `/llms.txt` Note

- `public/llms.txt` is published strictly as an **experimental public index** summarizing verified brand facts and canonical URLs.
- It is **NOT** an official Google ranking factor, **NOT** a substitute for `sitemap.xml`, and contains zero private routes or unverified claims.
