# INV-002 — Database foundation (pending policy decisions)

Implementation: `matjari/migrations/0011_inventory_foundation.sql`.
Local validation: `node scripts/test-inventory-schema.cjs`.

This is an additive database foundation, not an enabled inventory feature. No application endpoint or UI consumes these tables yet. No production or remote preview database was changed. Task INV-002 remains blocked on owner confirmation of fulfillment/expiry policy; INV-003 has not started.

## Storage model

| Table | Purpose |
|---|---|
| inventory_settings | Per-store flags, explicit fulfillment/expiry policy, weighted-average method, revision. Both flags default off. Policy defaults are deliberately unset. |
| inventory_warehouses | Store-owned warehouses, at most one active default; provision on explicit setup, not by migration for every legacy store. |
| inventory_product_settings | Optional extension of the existing product; unit/step, tracking, visibility, overselling, initial-stock marker, archive and revision. |
| inventory_variants | Default variant for a simple product; optional variant sale price; SKU/barcode unique within store and preserved as text. No second catalog product. |
| inventory_items | Warehouse/variant balance, on-hand, reserved, total cost value, latest purchase unit cost, revision and last movement timestamp. |
| inventory_operations | Immutable tenant-scoped operation ID, payload digest, actor snapshot, source, reference and final result. Insert with all effects in one batch. |
| inventory_movements | Immutable before/delta/after quantity and value, operation line, reason/notes, optional reversal reference. |
| inventory_reservations | Existing order/line to warehouse item allocation; active/fulfilled/released/expired, expiry timestamp. |
| inventory_suppliers / inventory_supplier_products | Archived suppliers, contact data and existing catalog product links. |
| inventory_purchase_orders / inventory_purchase_lines / inventory_purchase_receipts | Draft/order/partial/complete receipt, prices/discounts, received quantity and movement linkage. |
| inventory_batches | Warehouse-item batch quantity, manufacturing/expiry dates, reserved quantity, FEFO index. Later batch allocation ledger is required by INV-020. |
| inventory_stocktakes / inventory_stocktake_lines | Count sessions with item revision, count timestamp, reason and explicit approval operation. |

Composite tenant foreign keys prevent references to another store's catalog, orders, variants, warehouse, supplier, operation or stocktake. Historical references use RESTRICT. Application archival and friendly delete errors must be implemented in INV-010 before tracking can be enabled. Existing untracked products remain unchanged.

Actor IDs are snapshots rather than foreign keys to users: Hub-delegated identity IDs belong to the separate identity database, and audit history must survive user deactivation. Authorization still requires server verification in INV-003; a string actor ID is never proof of permission.

## Quantities, valuation and future mutations

Quantities use integer thousandths, with integer SQL type checks and bounded balances. Piece/carton/pack require a step of 1000; divisible/custom units can select 1/10/100/1000. Input parsing and step validation for every movement are still required in INV-007/008. Currency uses existing store currency and integer minor units; aggregate values across stores/currencies are not meaningful.

Stock value is stored as a total, not as an independently rounded average multiplied back by quantity. Proposed receipt value: round(received_milli × unit_cost_minor / 1000), net of allocated discounts. Weighted unit cost derives from total value / positive on-hand quantity. An outflow snapshots its allocated value and decrements the total once. Use integer/BigInt arithmetic for intermediate multiplication, because bounded valid operands can still multiply beyond JavaScript's safe integer range. Zero/negative stock and overselling must have explicit valuation rules before INV-008/016 acceptance. A current retail valuation minus cost is not realized profit.

Movement INSERT alone does not update balances; this schema does not yet implement the mutation service. The future service must batch operation claim, guarded balance/revision mutation, movement and related order/reservation state atomically. A zero-row guard must cause an assertion failure, not silently commit remaining statements. Same operation ID with changed payload must conflict; exact retries return the persisted result. SQL history triggers forbid updating/deleting movements and operation receipts.

Likewise, reservation, receipt and count tables do not automatically execute lifecycle transitions. INV-011/012/019/021 own those tested services. Batch-level allocation/movement detail, stock transfers and normalized accepted-return allocation will be added by the dependent tasks, not falsely presented as available now.

## Migration, backup and rollback runbook

1. Local checks first: run the schema suite, existing Matjari/Ecosystem suites, inspect `git diff --check`. The schema test applies all previous Store migrations, migrates both an empty and populated database, and verifies old product/order rows exactly.
2. Do not run the existing `d1:migrate` script as an all-migrations runner: it applies only 0001. Use the deployment's migration ledger and apply 0011 once after verifying prior versions; 0011 intentionally is not a repeatedly applied schema repair script.
3. Before any remote action, identify actual deployed database IDs and binding aliases. Top-level Matjari config points at production despite the name. A branch build can still carry production bindings; do not test inventory writes until an isolated target is verified.
4. Before an authorized production migration, pause store writes; record native D1 export, current recovery bookmark, schema version, row counts, and application commit. Store exports outside Git; they contain customer and credential data. Verify the export can restore into an isolated database and run integrity/foreign-key checks there.
5. Apply to isolated preview first, run lifecycle/tenant/concurrency tests through actual D1, then obtain separate production approval. The local test's native SQLite backup/reopen/re-migrate proves the local recovery procedure only, not D1 production recovery or an existing production backup.
6. Safe code rollback: leave additive tables and keep feature flags disabled. Do not DROP inventory history. After inventory writes begin, a pre-migration restore would erase newer orders/data; reconcile/export intervening writes and seek explicit approval rather than automatically restoring.

## Checks executed (2026-12-05)

`node scripts/test-inventory-schema.cjs`: passed. 37 invalid writes rejected; empty/legacy migration, exact old row preservation, default-off/unset policy, unique tenant SKU/barcode/defaults, fractional quantity representation, cross-tenant foreign keys, immutable history, protected product/order/store deletion, purchase/count drafts without stock changes, failed transaction rollback, native local snapshot restore/re-migration, integrity and foreign-key checks.

`node scripts/test-matjari.cjs` and `node scripts/test-ecosystem.cjs`: passed on 00fb007 for INV-001; no application code was changed by this schema task. No remote D1, UI responsiveness, real concurrent checkout, feature entitlement, API mutation or deployment verification is claimed. Full build belongs to changed application code and INV-030; it was not run for these SQL/documentation-only changes.

## Owner decisions required

- Physical fulfillment: deduct on `shipped` (recommended, goods leave the warehouse) or `delivered`?
- Unconfirmed new orders: expire after a configurable 24 hours, or retain reservations until manual cancellation? Confirmed orders should not automatically expire.

The database can represent either choice, but the task is not final until business semantics and defaults are recorded. No paid subscription permissions or prices changed.

## Task report

Task ID: INV-002

Task Name: تصميم قاعدة بيانات المخزون

Status: Blocked — fulfillment and reservation-expiry policy awaiting owner response.

Implementation Summary: added private tenant-scoped inventory foundation, constraints/indexes, immutable audit records and local migration/recovery tests; settings remain disabled and policy unset.

Modified Files: matjari/migrations/0011_inventory_foundation.sql; scripts/test-inventory-schema.cjs; docs/INVENTORY_SCHEMA.md.

Database Changes: SQL file added and exercised on temporary local SQLite only; no application/production migration applied.

Tests Executed: node scripts/test-inventory-schema.cjs.

Test Results: passed (37 rejected invalid writes plus positive assertions).

Acceptance Criteria: foundation/local compatibility and recovery verified; business policy not approved; no claim of complete inventory services.

Known Issues: owner policy decision pending; remote binding/backup verification and dependent service implementations outstanding.

Commit: recorded in actual task repository after commit creation.

Next Task: finalize INV-002 after the two decisions, then INV-003.
