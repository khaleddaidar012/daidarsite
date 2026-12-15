# SEO-016 (Task 104) — Mobile Accessibility & UX Audit Matrix

- **Task:** `104` / `SEO-016` — سهولة الاستخدام والوصول على الأجهزة المختلفة
- **Date:** `2026-12-15`
- **Scope:** Public marketing routes (`/ar`, `/en`, `/ar/services/*`, `/ar/portfolio/*`, `/ar/tools/*`, `/ar/articles`, `/ar/request`)

## 1. Findings & Fixes Implemented

| Area | Issue Found | Severity | Fix Applied | File(s) |
|---|---|---|---|---|
| Keyboard Navigation | Missing Skip-to-Main-Content link and `<main>` focus target | Medium | Added bilingual `Skip to main content` / `تخطي إلى المحتوى الرئيسي` link (`sr-only focus:not-sr-only`) and `tabIndex={-1}` on `<main id="main-content">` | `src/app/[locale]/layout.tsx` |
| Anchor & Focus Offset | Fixed `82px` header could obscure focused elements or `#section` targets | Medium | Added `scroll-padding-top: 96px` on `html` | `src/styles/globals.css` |
| Mobile Touch Targets | Mobile theme toggle (`35px`), menu button (`38px`), and footer social icons (`36px`) were under WCAG `44×44px` | Medium | Enforced `min-h-[44px] min-w-[44px]` on mobile header controls and `w-11 h-11` (`44px`) on footer social links | `src/components/layout/Navbar.tsx`, `src/components/layout/Footer.tsx` |
| Portfolio Mobile Frames | Floating mobile screenshot overlapped desktop browser and cropped horizontal text | High | Switched to side-by-side non-overlapping flex layout with exact `aspect-[9/19]` (`412×860`) and `object-contain` | `src/components/portfolio/ProjectMockupCard.tsx` |
| Motion & Low-End Devices | Verified `prefers-reduced-motion: reduce` support and removal of infinite GPU/SVG animations (reusing `SEO-015` optimizations) | Low | Confirmed zero infinite animation loops in new architectural sections (`HeroSection`, `ServicesSection`, `HubBannerSection`, `WhyDaidarSection`, `ProcessSection`, `AboutSection`, `CtaSection`) | `src/styles/globals.css`, `src/components/sections/*` |

## 2. Device & Accessibility Matrix

| Dimension | Checked Target | Status | Notes |
|---|---|---|---|
| Desktop (`1440×900`, `1280×800`) | AR (`RTL`) & EN (`LTR`), Light & Dark | Verified (Static/Code + Build) | `overflow-x-hidden` on root container; no horizontal overflow |
| Tablet (`768×1024`) | Responsive Bento Grid, Ecosystem Tabs, Portfolio Grid | Verified (Code/Breakpoints) | 2-column grid transitions cleanly (`md:grid-cols-2`) |
| Mobile (`375×812`) | Touch targets `>= 44px`, Mobile Drawer (`Escape` + backdrop close), WhatsApp CTA | Verified (Code + Build) | Physical low-end Android / slow-3G field test remains manual |
| Keyboard & Screen Reader | Skip link, `aria-label`, `aria-expanded`, `aria-current="page"`, `role="tablist"`, `:focus-visible` | Verified (Code + TS) | All interactive controls use native `<button>` / `<a>` |
| Request / Conversion Forms | `/ar/request` & `/en/request` | Verified (No regression) | `RequestForm` untouched; `tsc --noEmit` & build pass |
| Physical Device Field Test | Real mid/low-tier Android over 3G | Requires Manual Action | Recommended after Cloudflare Pages deployment |
