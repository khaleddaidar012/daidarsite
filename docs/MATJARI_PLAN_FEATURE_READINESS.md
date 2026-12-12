# Matjari plan feature readiness

Audit scope: source code and local automated tests only. The audit did not read a production store or D1 binding, use a merchant account, make a payment, or run a manual migration. At the user's later request, the audited code branch was deployed to the original site; no payment or manual D1 migration was performed.

## Plan promises and evidence

| Feature | Plans promise | Readiness | Evidence and permission boundary | Next step |
|---|---|---|---|---|
| Non-owner store staff | Basic 0, Silver 1, Gold 3 | **Needs implementation** | `matjari/lib/subscription-plans.ts` defines the limits and `SubscriptionCheckout.tsx` displays them. No Matjari staff invite/account route or seat-count check was found. Employee renewal requests are a payment workflow, not employee access. No API authorization exists to verify. | Task 163 |
| Product CSV import | Basic off; Silver/Gold on | **Not available** | Only `csvImport` flags exist in `subscription-plans.ts`. No CSV import screen, parser, endpoint, preview, or server plan gate was found under `matjari/`. | Task 164 |
| Store sales reports | Gold on | **Not available as promised** | `GET /stats` returns visit/device/daily traffic data. Owner dashboard has order counts and order lists; it does not expose sales reports. `GET /admin/analytics` counts platform-wide orders/products and is admin analytics, not tenant sales reporting. `salesReports` is only declared in the plan catalog. | Task 165 |
| Order export | Gold on | **Not available** | Store order UI lists and filters fetched orders. `GET /orders` returns store-scoped JSON for the app, but there is no export/download UI or CSV response and no `orderExport` API gate. | Task 166 |
| Five storefront themes | All tiers: 5 | **Implemented in source; automated checks pass** | Five IDs and metadata are in `shared/store-themes.ts`; `StoreThemePicker.tsx` previews them; `PUT /theme` validates and saves a theme; migration `0010_store_theme.sql` adds the store setting. `scripts/test-matjari.cjs` checks all five IDs, rejects invalid IDs, and checks authenticated saves. All tiers set `themeLimit: 5`. Production migration state and live visual behavior were not checked. | No feature ticket; retain deployment check |
| Product images | 3 per product on all tiers | **Partially implemented; promise not met** | The Product type and editor have a single `image_data` string and one upload state. The API accepts one image string (up to 1 MB); client compression targets 700 KB. `imagesPerProduct: 3` is declared but not enforced or represented as a gallery. | Task 167 |
| Active product quota | Basic 100, Silver 300, Gold 500 | **Implemented in source; automated checks pass** | `POST/PUT /products` enforce the active count server-side. `ProductsView.tsx` explains the limit and preserves over-limit legacy products for archiving. `scripts/test-matjari.cjs` covers concurrent adds at limit, reactivation denial, archiving an over-limit legacy item, and no implicit Basic downgrade for unmapped paid subscriptions. | No feature ticket; verify visually before release |

## Readiness tickets

These are discovery follow-ups only. No feature implementation was started in this audit.

| ID | Priority | Status | Acceptance outline |
|---|---|---|---|
| 163 — Matjari store staff accounts and seat limits | P1 | TODO | Define the staff role/invitation and removal lifecycle; Silver must allow one non-owner and Gold three total. Enforce tenant ownership, active seats, and plan limits in the API, not only the UI. Test boundary, concurrent invite, revocation, and cross-store denial with synthetic accounts. |
| 164 — Matjari product CSV import | P1 | TODO | Before coding, publish the accepted CSV columns, encoding, size/row limits, duplicate policy, and error format. Provide a preview and row-level validation; enforce Silver/Gold access server-side; ensure invalid or duplicate rows cannot silently create partial/incorrect products. Test Arabic text and formula-like values. |
| 165 — Matjari store sales reports | P1 | TODO | Define report metrics, date ranges/time zone, and treatment of cancelled/refunded/partially fulfilled orders before implementation. Enforce store isolation and Gold access in the API; test totals against synthetic order fixtures and deny Basic/Silver requests. |
| 166 — Matjari order export | P1 | TODO | Provide a Gold-only, store-scoped export matching the chosen date/status filters and source order snapshots. Enforce access in the API; encode Arabic safely, neutralize spreadsheet formulas, and test tenant isolation and denied lower tiers. |
| 167 — Matjari product image gallery and limits | P1 | TODO | Support up to the promised three images per product with server-side count/type/size validation and safe replacement/removal. Decide storage and backward-compatible handling before schema changes; verify current single-image records remain visible and over-limit edits do not lose them. |

## Plan gate summary (tasks 69–72)

| Task | Status | Validation | Deployment | Notes |
|---|---|---|---|---|
| 69 — central plan definitions | Done | Passed | Deployed | On `main` at `67c8789`; Matjari bundle fingerprint is `c38d0b145c153020`. |
| 70 — legacy subscription protections | Done by user direction | Partial | Deployed | The real legacy-row audit was deferred; no production D1 read or manual migration. |
| 71 — plan cards, duration, Kashier flow | Done | Passed (mock) | Deployed | No Kashier sandbox configuration was available; no live payment was made. |
| 72 — feature readiness gate | In progress | Local audit/tests; public page visually checked | Deployed by user direction | Original site serves bundle fingerprint `c38d0b145c153020`. The public landing was reviewed on mobile (319×635) and desktop (1517×754), Arabic and English. Authenticated checkout remains unverified because the Vite local API shim has no working auth/session endpoint. Five feature gaps remain open. |

## Validation and limits

- `node scripts/test-matjari.cjs` passed against an in-memory SQLite database with synthetic data. The suite intentionally logs an injected storage-failure case while testing recovery.
- `npm run build` passed; Vite reported the existing single JavaScript chunk above 500 KB. `git diff --check` passed.
- Theme and active-product behavior have source-level/API test evidence. Staff seats, CSV import, sales reporting, order export, and multi-image products are not testable as available features because they are absent.
- The local public landing layout was visually checked in Arabic and English at 319×635 and 1517×754. No authenticated dashboard screenshot was captured: Vite's local API shim returns an error for `auth/session`, so it cannot open a merchant session for the plan checkout. Do not infer checkout readiness or sell gated features from the public-page check.
- The user deferred task 70's restored-backup data audit. Its status does not mean legacy production rows were mapped or verified.

