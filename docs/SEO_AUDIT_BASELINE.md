# DAIDAR SEO-001 — Repository Audit, Route Matrix & Safety Baseline

- **Task ID:** `89` / `SEO-001` (Phase 1 — Audit & Baseline)
- **Date:** `2026-12-14`
- **Status:** `Completed` (Audit & isolated baseline verified; no production changes or deployment)
- **Implementation Repository:** `khaleddaidar012/daidarsite`
- **Safe Working Branch / Worktree:** `codex/seo-001-audit` branched from `origin/main` at commit `3104cf0` (`docs: record Matjari production and Meta handoff [skip ci]`)
- **Official Public Origin:** `https://daidarsoluations.com` *(exact spelling preserved; no domain migration in this scope)*
- **Unrelated Work Preserved:** User's active local branch `codex/inv-007-product-settings` and uncommitted files were left completely untouched by using an isolated git worktree.

---

## 1. Verified Architecture & Versions

| Layer | Technology & Verified Version | Build / Runtime Mode |
| :--- | :--- | :--- |
| **Main Website & Hub** | `Next.js ^15.0.0`, `React ^18.3.1`, `TypeScript 5.8.2`, `Tailwind CSS ^3.4.14` | Static export (`output: 'export'`, `images.unoptimized: true`), built via `node scripts/build-site.cjs` |
| **API & Server Logic** | Cloudflare Pages Functions (`functions/api/*`, `functions/_middleware.ts`) | Edge/Workers runtime on Cloudflare Pages (`public/_routes.json` includes `/*`) |
| **Matjari Storefront & Store Admin** | `Vite ^6.1.0`, `React ^18.3.1`, `TypeScript ^5.7.3`, `Tailwind ^3.4.17` (`matjari/`) | SPA deployed on Cloudflare Pages (`daidar-matjari-preview` / storefront routes) |
| **Desktop Product** | `Daidar Flow` (`desktop/daidar-flow/`, Electron/React/TypeScript + local SQLite) | Installed Windows desktop app; not a web-runnable app |
| **Auth / SSO & Data** | Central Identity D1 + Hub D1 + Store D1 (`functions/lib/ecosystem.ts`, `jose ^6.2.15`, `resend ^4.0.0`) | Host-only `HttpOnly Secure` sessions, PKCE, Google OIDC, server-enforced RBAC |
| **Localization** | Dual locale routes `/ar/*` and `/en/*` (`generateStaticParams` in `src/app/[locale]/layout.tsx`) | Root `/` redirects to `/ar` with HTTP `302` (`public/_redirects`) |

---

## 2. Public vs. Private Route Matrix

### Public Indexable Surfaces (SEO Target)
| Route | Locale | Current SEO Status |
| :--- | :--- | :--- |
| `/ar`, `/en` | AR / EN | In `sitemap.xml`, has hreflang (missing `x-default`, wrong default host `daidarsolutions.com`) |
| `/ar/portfolio`, `/en/portfolio` | AR / EN | In `sitemap.xml` |
| `/ar/portfolio/[slug]`, `/en/portfolio/[slug]` | AR / EN | **Missing from `sitemap.xml`** |
| `/ar/request`, `/en/request` | AR / EN | In `sitemap.xml` |
| `/ar/articles`, `/en/articles` | AR / EN | **Missing from `sitemap.xml`** |
| `/ar/articles/read` | AR / EN | Query-driven reader; evaluate canonical/slug strategy in `SEO-002` / `SEO-026` |
| `/ar/hub`, `/en/hub` | AR / EN | **Missing from `sitemap.xml`** |
| `/ar/hub/stores`, `/en/hub/stores` | AR / EN | Matjari landing page — **Missing from `sitemap.xml`** |
| `/ar/hub/[section]`, `/en/hub/[section]` | AR / EN | Mixed: public service/info sections vs. authenticated customer sections (must separate indexability per section in `SEO-010`) |

### Private / Operational / Non-Indexable Surfaces (Must Never Leak or Be Indexed)
| Route | Purpose | Current `robots.txt` Protection |
| :--- | :--- | :--- |
| `/admin`, `/api/admin/*` | Legacy admin console & API | Disallowed in `robots.txt` |
| `/employee`, `/api/employee/*` | Employee portal & API | Disallowed in `robots.txt` |
| `/ar/hub/admin/[tab]`, `/en/hub/admin/[tab]` | Unified Hub Admin V2 | **NOT disallowed in `robots.txt`** |
| `/track` | Client private project tracking (token-gated) | **NOT disallowed in `robots.txt`** |
| `/store-login` | Direct store owner login | **NOT disallowed in `robots.txt`** |
| `/share-review-dr9x4k` | Private review sharing link | **NOT disallowed in `robots.txt`** |
| `/preview-v2/index.html` | Internal static design preview | **NOT disallowed in `robots.txt`** |
| `/ar/coming-soon`, `/en/coming-soon` | Placeholder page | Should be `noindex` |
| `/api/ecosystem/*`, `/api/hub/*`, `/api/store/*`, `/api/tracking`, `/api/visit` | Private/internal APIs | Should be excluded from crawling |

---

## 3. Critical SEO Findings Discovered (Input for SEO-002 & Phase 2)

1. **P0 — Domain Mismatch in Canonical/Sitemap/Robots:**
   - Official domain is `https://daidarsoluations.com`.
   - `src/app/layout.tsx` (`metadataBase`), `public/robots.txt` (`Sitemap:`), and `src/app/sitemap.xml/route.ts` all default to `https://daidarsolutions.com` (missing the `a`).
2. **P0 — Layout-Level Canonical Override Risk:**
   - `src/app/[locale]/layout.tsx` sets `alternates.canonical: '/[locale]'` and `languages: { ar: '/ar', en: '/en' }` at the layout level. Any inner page that does not explicitly define its own `alternates` inherits the homepage as its canonical URL.
3. **P0 — Static HTML `lang`/`dir` Hardcoded to Arabic:**
   - `src/app/layout.tsx` renders `<html lang="ar" dir="rtl">` for all routes, including `/en/*` (locale attributes are only patched client-side by `LocaleAttributes`).
4. **P0 — Unprotected Private Routes in `robots.txt`:**
   - `/track`, `/store-login`, `/share-review-dr9x4k`, `/ar/hub/admin/`, `/en/hub/admin/`, and `/preview-v2/` are not disallowed.
5. **P1 — Incomplete `sitemap.xml`:**
   - Only 6 static URLs are listed; `/ar/hub/stores`, `/en/hub/stores`, `/ar/articles`, `/en/articles`, and `/ar/portfolio/[slug]` are missing, and there is no `x-default` hreflang or `<lastmod>`.
6. **P1 — Root Redirect Status:**
   - `public/_redirects` uses `/ /ar 302` (temporary redirect); evaluate permanent/locale-aware strategy in `SEO-009`.

---

## 4. Product Readiness Truth Table (No Unverified Claims)

| Product | Verified Live / Ready State | Not Yet Ready / Out of Scope for Claims |
| :--- | :--- | :--- |
| **Daidar Hub** | Live on `daidarsoluations.com`; unified SSO, customer portal, admin V2, service requests, articles CMS | Full English translation of some legacy admin modules; MFA |
| **Matjari (متجري)** | Live platform landing (`/ar/hub/stores`), 3 central plans (200/350/550 EGP/mo), 14-day trial, 5 themes, Kashier integration (simulated/test) | 5 documented plan feature gaps (`163`–`167`: staff seats, CSV import, sales reports, CSV export, 3-image gallery); Inventory system (`INV-007`–`030` in progress on separate branch) |
| **Daidar Flow** | Windows desktop app foundation (UI, offline Ed25519 licensing, basic local SQLite inventory) | Not a web app; POS/sales, Windows installer, and cloud sync not released |

---

## 5. Safety Boundaries & Rollback Plan

- **Isolation:** All SEO implementation work runs in dedicated worktrees/branches (`codex/seo-*`) branched from `origin/main`, never modifying unrelated local branches (`codex/inv-007-product-settings`).
- **Protected Systems:** No modifications to SSO cookies/PKCE/OIDC, D1 production schemas, Kashier pricing/entitlements, or Cloudflare account/domain settings without explicit separate approval.
- **Rollback Plan:**
  - Code rollback: `git revert <commit>` on `main` (or abandon the `codex/seo-*` branch before merge).
  - Hosting rollback: Revert to the previous successful Cloudflare Pages deployment from the Pages dashboard without altering D1 bindings or secrets.

---

## 6. Isolated Baseline Smoke Test Evidence (`2026-12-14`)

Executed inside clean worktree `.worktrees/seo-001-audit` at `3104cf0` (no production DB or network calls):

| Command | Result | Coverage |
| :--- | :--- | :--- |
| `node scripts/test-ecosystem.cjs` | **PASS (`EXIT: 0`)** | SSO callbacks, single-use codes, tenant isolation, Google OIDC nonce/replay, subscription registry |
| `node scripts/test-hub.cjs` | **PASS (`EXIT: 0`)** | Hub account isolation, server prices, idempotent approval, Ed25519 license check |
| `node scripts/test-matjari.cjs` | **PASS (`EXIT: 0`)** | Store sessions, CSRF, signup, product edits, server-calculated order totals, tenant isolation |
| `node scripts/test-admin.cjs` | **PASS (`EXIT: 0`)** | Project tracking permissions, private finances, admin security, employee isolation, analytics |
| `tsc --noEmit` | **PASS (`EXIT: 0`)** | Zero TypeScript errors across the baseline codebase |

---

## 7. Items Pending Access / Next Steps

- **Requires Access:** Google Search Console, GA4 property, Cloudflare Pages production env vars (`NEXT_PUBLIC_SITE_URL` verification), and live Lighthouse/CWV measurements.
- **Next Task:** `90` / `SEO-002` — Technical Crawl, Indexing & Live HTML Audit of `https://daidarsoluations.com` (followed by `SEO-003` baseline KPIs, then Phase 2 technical fixes).
