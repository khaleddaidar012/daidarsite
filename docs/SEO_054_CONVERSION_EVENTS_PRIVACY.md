# SEO-054 (Task 142, P0) — First-Party SEO Conversion Events, Privacy & Deduplication

- **Status:** Completed
- **Domain:** `https://daidarsoluations.com`
- **Migration:** `migrations/0034_seo_conversion_events.sql` (additive `seo_conversion_events` table)
- **Modules:**
  - `shared/seo-conversion-events.ts`
  - `functions/lib/seo-conversion-events.ts`
  - `functions/api/seo-events.ts`
  - `functions/api/contact.ts` (server-authoritative `contact_form_submit` + `request_quote` binding)
  - `src/components/seo/SeoConversionTracker.tsx`

## 1. Official Event Dictionary (12 Events)

### Client-Reportable Events (via `POST /api/seo-events`)
| Event Name | Trigger | Deduplication |
| --- | --- | --- |
| `whatsapp_click` | Click on official `wa.me` link on public page | Per session + path |
| `phone_click` | Click on official `tel:` link on public page | Per session + path |
| `email_click` | Click on official `mailto:` link on public page | Per session + path |
| `view_pricing` | Visit to `/ar/pricing` or `/en/pricing` | Per session |
| `view_case_study` | Visit to `/ar/portfolio/{slug}` or `/en/portfolio/{slug}` | Per session + slug |
| `use_free_tool` | Public free tool calculation | Per session + tool |
| `download_template` | Public template export/download | Per session + template |

### Server-Authoritative Events (Rejected with `403` if sent from browser)
| Event Name | Server Source of Truth | Deduplication Key |
| --- | --- | --- |
| `contact_form_submit` | `functions/api/contact.ts` ONLY after Resend returns `200 OK` | `contact:{messageId}` |
| `request_quote` | `functions/api/contact.ts` ONLY after Resend returns `200 OK` with service selected | `quote:{messageId}` |
| `start_free_trial` | Store trial activation server flow | `trial:{storeId}` |
| `create_store` | Store provisioning server flow | `store:{storeId}` |
| `subscription_completed` | Server-confirmed subscription activation | `sub:{subscriptionId}` |

## 2. Privacy, PII Scrubbing & Data Minimization

- **Zero PII Stored:** Emails, phone numbers, names, messages, passwords, JWTs, bearer tokens, session cookies, and raw query parameters are strictly rejected by `containsSeoPii()` and never persisted.
- **Private Paths Excluded:** `/admin`, `/employee`, `/api/`, `/track`, `/store-login`, `/share-review-dr9x4k`, `/task_tracker`, and `/hub/(admin|dashboard|account|login)` are hard-blocked both client-side and server-side.
- **Referrer Minimization:** Only normalized `referrer_host` (hostname without path or query string) is kept.
- **Retention Policy:** `SEO_EVENT_RETENTION_DAYS = 365`.
- **No Double-Counting:** Enforced at the database level with `UNIQUE(event_name, dedupe_key)` (`INSERT OR IGNORE`), preventing SPA navigation replays, retries, or webhook duplicates from inflating conversion counts. First-party events (`provider = 'first_party'`) are also kept strictly separate from GA4 (`provider = 'ga4'`).
