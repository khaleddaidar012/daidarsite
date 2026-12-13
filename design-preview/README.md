# Daidar Solutions — local design review

Seven connected, Arabic-first website concepts. This is an isolated static design prototype, not a change to the production app. Existing application files and user edits are untouched.

Run from the repository root:

```powershell
node design-preview/server.cjs
```

Open **http://localhost:5188/**. Navigation uses `#/home`, `#/services`, `#/products`, `#/work`, `#/about`, `#/request`, and `#/articles`. English is available in the header and changes the document to LTR. The footer's next-page link lets reviewers follow all seven screens in sequence.

Open **http://localhost:5188/review/index.html** for sequential full-page desktop/mobile screenshots. Browser checks and captures are recorded under `review/`. `qa.cjs` uses the existing Chrome installation and Node built-ins; no browser package is installed. It checks Arabic/English routes, responsive widths, filtering, product previews, dialog dismissal/focus return, and the locally simulated project brief. These checks concern the prototype, not the production systems or APIs.

All UI previews are custom HTML/SVG concepts, not live product screenshots. Dashboard values and diagrams are illustrative, labelled accordingly. Portfolio copy for Nile Link and Spark uses the current repository's project descriptions; Al-Saha is a direction supplied in the brief, with its scope explicitly awaiting confirmation. Daidar Book is presented as a proposed product concept. No invented client quotes or business results are included.

Interactive review: mobile navigation, product tabs, service/project details, portfolio and article filters, article reading dialogs, and a five-step project brief with validation and a summary. The form stores its draft in page memory only and never transmits data. Refreshing the page clears it. It has no connection to the production form, analytics, auth, payment or database.

Assets: existing Daidar logo copied from `public/logo.png`; Google Fonts Cairo downloaded for offline review (SIL Open Font License; https://github.com/google/fonts/tree/main/ofl/cairo); Geist from the existing Next.js dependency (SIL OFL; https://github.com/vercel/geist-font). No external assets are requested at runtime. Logo identity is retained; the visual system is a proposal for review before any integration or publication.

The standalone design was published on 13 December 2026 at **https://daidar-new-style.pages.dev/**; the sequential screenshots are at **https://daidar-new-style.pages.dev/review/index.html**. This is a separate Cloudflare Pages project, with no production database, authentication bindings or API Functions. The main marketing website was not replaced by this concept.

Reproduce the static artifact with `node scripts/package-design-preview.cjs`. Deploy from the printed artifact directory, not the repository root, to avoid auto-discovering unrelated Pages Functions. The artifact excludes the QA server, test browser profile and scripts. Form submissions remain disabled and the prototype keeps drafts only in browser memory.

A local server must remain running for the localhost link. Stop it with Ctrl+C.
