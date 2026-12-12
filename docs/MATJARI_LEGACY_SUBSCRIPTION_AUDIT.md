# Matjari legacy subscription audit and conversion plan

Task 70 protects paid legacy subscriptions while the new Basic, Silver, and Gold catalog is in use. This change does not read production data, run a D1 migration, change customer records, or deploy.

## Where the current records live

- `matjari/migrations/0001_initial_schema.sql` defines subscription identity, recorded plan name, status, price, start/end dates, notes, and row timestamps.
- Approved manual requests are in `subscription_payment_requests`. New approvals link a subscription to its request through `notes.payment_request_id`; the request stores the selected features and amounts. Its receipt image is stored separately and is deliberately excluded from the audit output.
- Kashier records are in `kashier_payment_sessions`. `activated_subscription_id` links an activated subscription to the session; the session stores the amount, mode, transaction ID, method, status, and dates. The activation notes also retain the order and transaction references.
- Employee renewal proofs are in `employee_store_renewal_requests`. Linked manual renewals use `source_payment_request_id`; new direct renewals link the appended subscription record through `notes.employee_renewal_request_id`. Older direct renewals may not have either link; the audit marks those rows `unknown_or_legacy` rather than guessing.
- Historical paid add-ons are represented by the subscription's saved `notes.features` and `plan_name`. Their display/record is retained even though the add-on is no longer purchasable.
- Product rows and order item snapshots are separate. A product over a new plan's limit is not deleted or automatically hidden. Setting `is_available=0` removes it from the public catalog while retaining the product row; existing orders retain their saved item snapshots.

## Read-only inventory

`matjari/audits/legacy-subscriptions-readonly.sql` lists each subscription row, marks the current row per store, and reports old plan/features, price, dates, status, and any linked payment source/transaction record. It does not select proof images, credentials, email, or phone numbers and performs no writes.

Run it only against a local restored snapshot after an approved backup/restore exercise. Do not point it at production as part of this task. Rows with an unknown source or no explicit plan are unresolved; do not map them by price or by a similar-looking plan name.

## Compatibility behavior in the code

- New checkout requests select a catalog `plan_id`; server totals and features are rebuilt from the catalog. Client-provided totals or old add-on features cannot add the retired protection bundle.
- A pending legacy manual request containing the retired protection bundle cannot be newly approved through the old purchase path. Existing approved subscription rows and paid Kashier records are retained; this does not delete invoices, transactions, or notes.
- An active paid subscription with no recognized `plan_id` is treated as an unmapped legacy entitlement for active-product quotas until the audit identifies its original terms. It is not silently assigned today's Basic quota. Free and trial stores still use the Basic limit; explicit new plans use their catalog limit.
- Existing products, orders, subscription dates, and paid notes are unchanged. Direct employee renewals append a subscription record with its request ID, preserving the previous record and paid term. Known new-plan limits apply atomically to adding/reactivating products. Legacy rows are not automatically disabled or deleted.
- No automatic renewal, date reset, or term extension is introduced by this compatibility work.

## Conversion gate and rollback

Before any future migration:

1. Take a dated D1 export and verify that it can be restored into an isolated database.
2. Run the read-only inventory on that restored copy; classify each unmapped plan/add-on/payment source from the recorded contract and transaction evidence. Resolve unknowns with the account owner instead of inferring from price.
3. Produce a dry-run mapping and compare row counts, store/subscription IDs, paid features, prices, start/end dates, payment links, products, and orders before and after the proposed transform.
4. Test the migration and rollback on the restored copy; keep the untouched export available. The migration must be additive/idempotent and preserve the original subscription/payment history.
5. Do not execute a production migration or change a customer's entitlement until the mapping, restore result, and rollback are reviewed and explicitly authorized.

No production snapshot was read for task 70, so this repository contains the audit method and compatibility protections, not a claimed per-customer migration map.
