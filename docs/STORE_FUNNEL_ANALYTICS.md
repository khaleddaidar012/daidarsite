# Detailed Matjari journey analytics

The admin overview now offers rolling 24/48/72-hour, 7/30/90-day and all-history ranges. The period is calculated on the server; timestamps and daily chart buckets use Cairo time, including daylight-saving transitions. Missing hours/days are shown as zero, and an all-history chart is limited to the last 90 days while summary totals cover all available history.

The interface includes real event totals, store-creation/first-real-order/approved-paid milestones, the preceding equal period, an hourly or daily chart with an accessible table, all 15 stages with UI/server labels, campaign source/medium breakdowns including direct traffic, and the latest 25 eligible events. Internal/demo events are always excluded; tests are optional and visibly labelled. Failure and genuinely empty results have different states. Data from an older filter cannot replace a newer request's result.

These are event comparisons, not unique visitors or cohort conversion rates. Each stage compares against the immediately preceding stage, including zero; missing baselines show no rate. Ratios over 100% are displayed and explained, rather than silently capped. Copying links is not proof of external sharing and submitting a receipt is not proof of approved payment.

Only aggregates and recent event names/source/timestamps are returned. No actor IDs, customer details or raw metadata are exposed by the new analytics response. The existing authenticated admin endpoint and event-reporting permissions remain in force. No new schema or production migration is required.

## Validation

- `node scripts/test-store-funnel.cjs`: ten focused tests on synthetic in-memory SQLite. Covers cutoff boundaries, actual 1/2/3-day differences, exclusions, future-event filtering, Cairo/DST bucketing, previous-window boundaries, privacy, direct traffic and zero/over-100 comparisons.
- `node node_modules/typescript/bin/tsc --noEmit --incremental false`: type check.
- `node node_modules/next/dist/bin/next build`: production Next/static build; existing Matjari assets were already available. No dependency reinstall was needed for this check.
- UI review uses the actual new React component with an injected synthetic API under ignored `.wrangler/funnel-review/`, without production credentials or database access. Reviewed Arabic/English, responsive widths, dark mode, range updates, the timeline table, and separate error/empty states.
- Existing `scripts/test-matjari-p2-wave4.cjs` has an unrelated legacy fixture failure at line 301: its payment request still sends `features: ['main_store']` without the current plan selection and receives HTTP 400 rather than 201. The same failure was reproduced against the unchanged baseline API from HEAD. Do not report that entire older suite as passing or change live payment behavior to satisfy the obsolete fixture.

## Scope and delivery

Keep unrelated employee/store-permission edits out of the commit. Incorporate newer remote storefront commits before pushing. A Git push is not proof of Cloudflare deployment; verify the production deployment's commit separately. The independent visual concept is hosted on `daidar-new-style.pages.dev`, not the production admin interface.
