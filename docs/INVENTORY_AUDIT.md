# INV-001 — Inventory Management System

Date: 2026-12-05. Audited baseline: `origin/main` at `00fb007`.
Implementation repository: `khaleddaidar012/daidarsite`.
Task source: `khaleddaidar012/tasks`, `projects/daidar_site/INVENTORY_MANAGEMENT_SYSTEM.md`, files 39–68 (INV-001–030).

## Existing architecture

The root Next.js site builds the React/Vite Matjari application into `public/matjari` via `scripts/build-site.cjs`. Merchant UI lives in `matjari/src`, Arabic/English in LanguageContext/translations, with existing navy/blue Tailwind styling and lucide icons. `StoreOwnerDashboard.tsx` already declares the inventory tab with `soon: true`; reuse it. `ProductsView.tsx`, `CartDrawer.tsx`, `PublicStorefront.tsx`, `OrderDetails.tsx`, and `services/api.ts` are the integration points. No replacement application is needed.

The shared handler is `matjari/functions/api/[[route]].ts`. The root `functions/api/store/[[path]].ts` remaps `/api/store` to it and binds `ECOSYSTEM_STORE_DB` as `DB`. This wrapper overrides READ_ONLY_PREVIEW to false: a preview name alone is not a write safety boundary. Standalone Matjari also exposes the handler. Hub administrative delegation in `functions/lib/ecosystem-admin.ts` uses a server-created actor and an explicit path allowlist; it currently does not allow arbitrary inventory/product/order administration. Do not widen that list without separate permission tests.

## Database and data relationships

Store migrations 0001–0010 define stores, users, subscriptions, products, traffic_stats, orders, auth sessions/rate limits, subscription proof/review records, renewal requests, domains/links/aliases, order notes, and themes. Store, Hub/admin and Ecosystem identity databases are distinct; do not create cross-database foreign keys.

| Existing table | Relevant fields / relationship | Inventory consequence |
|---|---|---|
| products | id, store_id, name, description, price REAL, category, image_data, is_available | Keep the catalog identity and retail price; add separate private inventory settings/items. No existing quantity, SKU, variant, cost or unit. |
| orders | id, store_id, items_json, total_price REAL, status, notes | Preserve historical snapshots; normalize new reservation allocations in child tables, not by rewriting historical JSON. |
| users | merchant/super_admin, store_id, is_active | Actor comes from currentActor, never a request role/store claim. No existing merchant staff permission model. |
| subscriptions | latest row per store, dates, status, price, JSON notes | Preserve paid/free/expired/cancelled behavior and current prices. |
| ec_entitlements | system/resource/user/status/plan/dates | Currently a store-level registry, not inventory feature grants. Do not infer inventory access from plan text. |

Public product GET uses SELECT * and returns the resulting objects. Adding purchase cost or supplier information to products would leak it without explicit projection. Keep private inventory data in separate tables, and later add only a public availability projection.

Products are physically deleted by the current DELETE endpoint. Stores/products/users can be physically removed through the standalone admin handler. Inventory references must prevent loss of history; update product archival and store deletion behavior before enabling tracking. Orders have immutable product/name/price snapshots but no reservation linkage.

## Orders and stock integration

Actual allowed states: `new`, `contacted`, `preparing`, `shipped`, `delivered`, `cancelled`. The UI treats legacy `completed_via_whatsapp` as new. PUT currently accepts any allowed state regardless of prior state. POST validates integer quantities 1–999, recalculates prices from products, and stores verified snapshots. Duplicate product lines are not normalized; no idempotency key, inventory check, transaction spanning stock, expiry, returns, or variants exists.

CartDrawer records a real order before offering an optional manual WhatsApp message; that path must reserve once. A WhatsApp-only sale outside checkout requires a separate manual stock movement. Do not interpret opening WhatsApp as fulfillment.

Proposed lifecycle for approval: new/contacted/preparing reserve; shipped consumes reservation and on-hand together; delivered does not consume again; cancellation before fulfillment releases; after fulfillment use an explicit accepted return with saleable quantity. Historical orders must not retroactively consume newly enabled stock. Fulfillment point and expiry of unconfirmed orders are business decisions awaiting the owner's response, not existing application behavior.

## Authentication, authorization and subscriptions

`matjari/lib/auth.ts` verifies active actors through unified Ecosystem links when configured, otherwise credential-bound secure sessions. Existing origin/fetch-site/JSON checks apply to writes. The privatePath list currently enumerates endpoints; every inventory endpoint must be included or separately guarded. Merchant ownership and subscription activity must be checked server-side on every operation. Super-admin delegation is server-only; do not accept an actor from HTTP.

Inventory is currently an unavailable checkout add-on and not in subscriptionFeatureCatalog. Basic store price in the audited source is EGP200. Implementation must not turn an unavailable paid add-on into an automatic grant or change customer billing. Feature flags and explicit inventory entitlements must precede UI enablement. Employee Hub permissions must not implicitly grant merchant stock access.

## Design constraints for INV-002

- Reuse products/orders, separate private product inventory settings, variants, warehouse balances, append-only movements, reservations, suppliers, purchase orders/receipts, batches, stocktaking and store settings.
- Composite store/record keys must enforce tenant relationships in the database as well as the API. Use restrictive historical references, archive instead of cascade-delete.
- Store quantity in integer thousandths; discrete units require whole units. Keep input within safe integer bounds. Store money in integer minor units and total stock value for weighted-average calculations; document rounding and snapshot cost on outflow. Never aggregate unlike units or currencies.
- Available = on-hand minus reserved; allow explicit overselling only through a documented policy. A reservation must not update physical stock.
- Use D1 batch transactions and conditional revision/availability checks; a failed assertion must fail the whole batch, not silently produce a zero-row update followed by a successful movement. Retry keys scoped to tenant and operation, with payload comparison.
- Provide a default warehouse without inventing balances for legacy products. Do not auto-enable tracking or backfill historic sales.
- Implement INV-026 before exposing mutations and INV-004 only after the usable product/order/stock flow, as recorded in the Epic dependency order.

## Risks, backup and release

The top-level `matjari/wrangler.jsonc` DB UUID is the production store database per WORK_NOTES, despite its preview name. env.preview lists different databases but is read-only for management. No remote migration or production inspection was performed. Verify actual deployed bindings before an isolated write-capable preview.

`matjari/scripts/migrate-d1.js` only applies 0001 to local SQLite; it is not a complete migration runner. Existing `functions/lib/database-backup.ts` exports paged JSON; that alone does not prove a transactionally consistent recoverable D1 backup during concurrent writes. Before deployment, pause writes, obtain a native D1 export and recovery bookmark, verify restore in isolation, record schema version and row counts, then migrate. Code rollback keeps additive tables; restoring a pre-change snapshot after new orders would lose data and requires reconciliation and explicit approval. No automatic destructive down migration.

D1 transaction and foreign-key design references, checked 2026-12-05:

- [D1 batch atomicity](https://developers.cloudflare.com/d1/worker-api/d1-database/)
- [D1 foreign keys](https://developers.cloudflare.com/d1/sql-api/foreign-keys/)
- [Recovery bookmarks](https://developers.cloudflare.com/d1/reference/time-travel/)

## Validation and task report

Task ID: INV-001

Task Name: تحليل المشروع الحالي

Status: Completed (analysis scope only)

Implementation Summary: mapped catalog/orders/UI/identity/subscriptions/databases, actual task repository, risks, integration files and dependency-adjusted implementation order.

Modified Files: docs/INVENTORY_AUDIT.md; task repository Epic, indices and 30 task files.

Database Changes: none.

Tests Executed: `node scripts/test-matjari.cjs`; `node scripts/test-ecosystem.cjs` on baseline 00fb007.

Test Results: both exit 0. Matjari deliberately injects a storage failure to test rollback; the printed error is expected, not a suite failure. These are local SQLite tests, not Cloudflare deployment tests.

Acceptance Criteria: architecture/data/links/status/auth/subscription/file/risk audit complete. No claim of implemented inventory or full future system tests.

Known Issues: fulfillment and unconfirmed-reservation expiry policy awaiting owner input; production schema/bindings/backups not verified; preserve existing uncommitted files (notifications, SubscriptionCheckout, HeroLaptopShowcase, preview HTML and exports).

Commit: recorded in task repository after commit creation.

Next Task: INV-002 — additive database foundation and local migration tests; do not finalize policy defaults until approved.

## Policy decision resolved — 2026-12-05

Owner explicitly selected physical deduction at shipped and indefinite reservations until cancellation/fulfillment. This supersedes pending-policy notes above.
