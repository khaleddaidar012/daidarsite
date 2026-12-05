# Inventory task reports

## INV-003

Task ID: INV-003
Task Name: الأمان وعزل بيانات المتاجر
Status: Completed (security foundation; subsequent endpoints must use the same guard)
Implementation Summary: server-only actor and store context; active subscription and role checks; private access route; immutable tenant-scoped audit receipt and canonical UUID retry identity; failed batches roll back and duplicate operations return the original result. No quantity mutation endpoint is exposed yet.
Modified Files: matjari/lib/inventory/security.ts; matjari/lib/inventory/routes.ts; matjari/functions/api/[[route]].ts; scripts/inventory-test-helpers.cjs; scripts/test-inventory-security.cjs; docs/INVENTORY_PROGRESS.md.
Database Changes: none beyond INV-002 tables, used locally only.
Tests Executed: node scripts/test-inventory-security.cjs; node scripts/test-matjari.cjs; node scripts/test-ecosystem.cjs; node node_modules/typescript/bin/tsc --noEmit.
Test Results: all passed; 8 simultaneous identical calls apply once in local SQLite adapter; rollback, payload conflict, tenant, role, revoked user, expired subscription and CSRF covered.
Acceptance Criteria: all currently registered inventory paths use ownership and role guard; arbitrary mutations are denied; reusable atomic retry/audit foundation validated. Every later endpoint requires its own validation/authorization tests.
Known Issues: no remote D1 concurrency or production deployment verified; future feature grants handled by INV-026.
Commit: recorded in tasks repository.
Next Task: INV-026 (dependency order), then INV-007.

## INV-026

Task ID: INV-026
Task Name: الاشتراكات والصلاحيات
Status: Completed
Implementation Summary: global basic/advanced release flags plus explicit per-store grants; advanced requires basic. No automatic grant, checkout/pricing change or Hub entitlement rewrite. Super-admin grant/revoke API validates reason/expiry, audits changes and supports idempotency. Every stock mutation must include the transaction-time grant assertion.
Modified Files: matjari/lib/inventory/features.ts; matjari/lib/inventory/routes.ts; matjari/functions/api/[[route]].ts; matjari/migrations/0012_inventory_entitlements.sql; scripts/test-inventory-features.cjs; docs/INVENTORY_PROGRESS.md.
Database Changes: additive explicit entitlement table and transient assertion table/cleanup trigger; applied only in local test fixtures.
Tests Executed: node scripts/test-inventory-features.cjs; node scripts/test-inventory-security.cjs; node node_modules/typescript/bin/tsc --noEmit.
Test Results: passed, including disabled flags, admin-only grants, tenant scope, CSRF, exact retries/conflicts, expiry, advanced/basic dependency, revoked-after-read batch rollback, missing-schema default denial and unchanged existing subscriptions.
Acceptance Criteria: both feature tiers independently controlled without changing prices or current grants; default off and server-enforced.
Known Issues: no real grants issued; hosted preview/production flags remain untouched. Grant API is not automatically added to Hub delegation.
Commit: recorded in tasks repository.
Next Task: INV-007.
