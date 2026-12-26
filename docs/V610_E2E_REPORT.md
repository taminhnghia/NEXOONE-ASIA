# E2E ACCEPTANCE REPORT — NEXO ONE ASIA V6.1.0

## 1. Local Automated & HTTP Acceptance (Executed)

- **Public/Admin SPA Routing Probes (`127.0.0.1:3000`)**: `/admin/operations-center`, `/admin/system-setup`, `/admin/finance/reconciliation`, `/manifest.webmanifest` all return `HTTP 200`.
- **Fail-Closed Auth & Secret Guards**: Unauthenticated requests to `/api/ops?action=rbac_matrix`, `/api/ops?action=commercial_approval`, `/api/orders`, `/api/leads`, `/api/tickets` return `401`; secret-gated `/api/ops?action=automation_cron` and `email_webhook` return `503`.
- **Behavioral Unit/Integration Tests (`tests/v610-ultra34.test.ts`, `tests/v600-ultra33.test.ts`, `tests/precommercial.test.ts`, `tests/v11-business-ops.test.ts`, `tests/v510-mega30.test.ts`, `tests/v520-mega31.test.ts`)**: All passing (`342/342` executable tests).
- **Generated Service Worker (`dist/sw.js`)**: Verified directly — contains `3` `NetworkOnly` handlers and full private `navigateFallbackDenylist` regex (`admin|super-admin|account|partner|workspace|payment|checkout|auth`).

## 2. Browser-Level E2E Checklist (Playwright — Pending CI / Owner Browser Run)

Headless Chromium/Playwright binary is not pre-installed in this sandbox; therefore no fabricated Playwright pass is claimed. Run the following interactive checks on `https://nexoone.asia` after deploying `V6.1.0`:

1. Anonymous visitor: Homepage → Domain Search → Service Detail → Package Compare → Cart → Checkout validation (blocked from fake payment in `precommercial`).
2. Authenticated Customer: Order history, timeline, manual fulfillment notice, support ticket submission, renewal view.
3. Logout across portals (`AccountMenu`, sidebar button, mobile drawer, Customer/Partner/Affiliate), across 2 tabs, PWA standalone window, and browser Back button (private content must NOT restore from cache).
4. Super Admin: `/admin/operations-center` (17 clickable cards), `/admin/system-setup` (15 setup sections + safe read-only tests), `/admin/finance/reconciliation` (range filters + CSV export), `/admin/commercial-launch` (16 independent categories + 7 gates locked).
5. PWA update flow: Open app with previous SW → deploy `V6.1.0` → confirm `PWAUpdatePrompt` appears → click "Cập nhật ngay" → confirm version sync.
