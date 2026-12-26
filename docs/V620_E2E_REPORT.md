# NEXO ONE ASIA — V6.2.0 E2E & Live Probe Report

Date: 2026-12-26  
Target: Local dev server (`http://127.0.0.1:3000`, restarted after V6.2.0 build)

## 1. Live HTTP Endpoint Probes (`curl`)

| Method | Path | HTTP Code | Result | Status |
|---|---|---:|---|---|
| `GET` | `/api/health` | `200` | `version: "V6.2.0"`, `businessMode: "precommercial"`, `domainLookup: "live"`, `databaseState: "NOT_CONFIGURED"` | **`VERIFIED`** |
| `GET` | `/legal` | `200` | Legal/Tax/E-Invoice draft page served | **`VERIFIED`** |
| `GET` | `/terms` | `200` | Terms draft page served | **`VERIFIED`** |
| `GET` | `/privacy` | `200` | Privacy draft page served | **`VERIFIED`** |
| `GET` | `/refund-policy` | `200` | Refund draft page served | **`VERIFIED`** |
| `GET` | `/sla` | `200` | SLA draft page served | **`VERIFIED`** |
| `GET` | `/admin/operations-center` | `200` | Operations Center route served | **`VERIFIED`** |
| `GET` | `/admin/system-setup` | `200` | One-Time Setup Wizard route served | **`VERIFIED`** |
| `GET` | `/admin/finance/reconciliation` | `200` | Reconciliation route served | **`VERIFIED`** |
| `GET` | `/manifest.webmanifest` | `200` | PWA manifest served | **`VERIFIED`** |
| `GET` | `/robots.txt` | `200` | `Disallow: /` + `V6.2.0` served | **`VERIFIED`** |
| `GET` | `/api/ops?action=rbac_matrix` | `401` | Fail-closed unauthenticated rejection | **`VERIFIED`** |
| `GET` | `/api/ops?action=commercial_approval` | `401` | Fail-closed unauthenticated rejection | **`VERIFIED`** |
| `POST` | `/api/ops?action=automation_cron` | `503` | Fail-closed when `CRON_SECRET` is unset | **`VERIFIED`** |

## 2. Browser E2E Coverage (Playwright)

- **Status:** **`BLOCKED`** inside this sandbox (`NO_PLAYWRIGHT_BROWSER` — Chromium/Playwright binaries are not installed in the container).
- **What IS verified instead:** All route definitions, React compilation (`vite build`), TypeScript checks, API handlers, unauthenticated `401`/`503` guards, and live SSR/SPA responses above.
- **Recommended Owner / CI step:** Run full visual E2E click-through against `https://nexoone-asia.vercel.app` (or staging) for login, logout, domain search, quote submit, checkout preview, mobile menu, and dark/light theme before unlocking commercial mode.
