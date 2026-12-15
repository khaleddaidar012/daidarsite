# SEO-053 (Task 141) — Intent-Based Conversion UX & CTAs

- **Status:** Completed
- **Domain:** `https://daidarsoluations.com`
- **Source Modules:**
  - `shared/seo-intent-cta.ts`
  - `src/components/seo/IntentCtaStrip.tsx`

## 1. Intent-to-CTA Matrix

| Page Type | Searcher Intent (Egypt) | Primary Destination | Secondary Destination |
| --- | --- | --- | --- |
| `pricing` | EGP pricing & subscription comparison | `/{locale}/hub/stores?view=landing` (14-day Matjari trial) | `/{locale}/tools/online-store-cost-calculator` |
| `store_product` | Ready Egyptian online store | `/{locale}/hub/stores?view=landing` | `/{locale}/pricing` |
| `flow_product` | Sales, invoices & inventory system | `/{locale}/request?service=system` | `/{locale}/pricing` |
| `hub_product` | Unified Daidar account & subscriptions | `/{locale}/hub` | `/{locale}/pricing` |
| `service` | Custom website / SaaS / ERP | `/{locale}/request?service=system` | `/{locale}/portfolio` |
| `industry` | Sector-specific solution (Damietta furniture, logistics, etc.) | `/{locale}/request?service=system` | `/{locale}/portfolio` |
| `local` | Damietta & Egypt software partner | `/{locale}/request?service=system` | `/{locale}/portfolio` |
| `comparison` | Platform vs custom store comparison | `/{locale}/pricing` | `/{locale}/tools/online-store-cost-calculator` |
| `tool` | Free business calculator / generator user | `/{locale}/request` | Official WhatsApp consultation link |
| `article` | Educational guide reader | `/{locale}/pricing` | `/{locale}/request` |

## 2. Conversion Guardrails

1. **Zero dark patterns:** No exit-intent popups, no fake scarcity counters, no countdown timers, and no fabricated discounts.
2. **Existing product behavior preserved:** The 14-day Matjari trial, official EGP plan tiers (`200 / 350 / 550` EGP, `800 / 1200 / 1600` EGP, `350` EGP), SSO, and checkout/subscription flows are completely unchanged.
3. **Click ≠ Confirmed Lead:** Clicking a CTA button or navigating to `/request` is never counted as a confirmed `contact_form_submit`, `request_quote`, or `subscription_completed` conversion (enforced server-side by `SEO-054`).
4. **Honest product availability:** `Daidar Flow` CTAs direct users to verified consultation and approved pricing details without presenting unlaunched features as finished.
