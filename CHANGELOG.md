# CHANGELOG — NEXO ONE ASIA

## [V6.2.0] — Final Production Hardening & Go-Live Accelerator

### Added
- **TS/TSX Static Quality & Security Linter** (`scripts/lint-ts-security.mjs`): Integrated into `npm run lint` (`eslint . && node scripts/lint-ts-security.mjs`) and `.github/workflows/ci.yml` (`bun run lint`). Scans 172 `.ts`/`.tsx` files across `src/`, `server/`, `api/` across 8 security/quality rules and enforces `api/` <= `12`.
- **Isolated PayOS Sandbox Fixtures** (`server/services/payosSandboxFixtures.ts`): Deterministic `ISOLATED_TEST_FIXTURE` scenarios for valid, duplicate, mismatch, delayed, expired, cancelled, and refund webhooks plus HMAC-SHA256 signing & timing-safe verification. Zero live transactions.
- **Canonical Service Fulfillment Matrix** (`src/data/fulfillmentPolicy.ts`): Explicitly separates live lookup (`AUTOMATED_LIVE`) from `MANUAL_REQUIRED` / `PROVIDER_PENDING` provisioning across 7 categories.
- **Bilingual Legal Policy Draft Pages** (`src/pages/public/LegalPoliciesPage.tsx`): Wired `/legal`, `/terms`, `/privacy`, `/refund-policy`, and `/sla` in `src/App.tsx` (previously 404). Explicitly labeled *Pending Professional Review / Chờ rà soát chuyên môn*.
- **V6.2.0 Test Suite** (`tests/v620-final.test.ts`): 5 tests covering version sync, safety locks, 7 PayOS scenarios, fulfillment matrix honesty, legal routes, and CI lint enforcement.

### Changed
- `AdminOperationsCenterPage.tsx`: Updated subtitle to `Chuẩn V6.2.0 Hardening` and added live `lastRefreshedAt` ICT timestamp display.
- `AdminSystemSetupPage.tsx`: Clarified separation between Vercel `Production`, `Preview`, and `Development` env scopes.
- `.github/workflows/ci.yml`: Added `bun run lint` step before `bun run typecheck`.
- Synchronized `V6.2.0` / `6.2.0` across `package.json`, `src/`, `server/`, `public/robots.txt`, and `tests/*.test.ts` (30 files).

### Verification
- `npm run lint`: PASS (`172 TS/TSX files scanned, 8 rules, api=12/12`)
- `npm run typecheck`: PASS
- `npm run build`: PASS (`dist/sw.js` with 3 `NetworkOnly` rules, clean assets)
- `npm run smoke:runtime` (+ standard Node & `tsx`): PASS
- `npm run test:run`: **`31 passed | 1 skipped (32)`** · **`347 passed | 13 skipped (360)`** (13 Firestore Emulator tests skipped locally due to missing Java; run in Java 21 GitHub Actions CI)
- `bun audit --audit-level=high`: PASS (`0 critical`, `0 high`; `4 moderate` transitive advisories documented)
- Preserved `api/` = **`12/12`**, `BUSINESS_MODE=precommercial`, 6/6 payment flags `false`, `noindex, nofollow`, `robots.txt` `Disallow: /`, `firebase-admin@13.10.0`.

---

## [V6.1.0] — Ultra Prompt 34 (Commercial Acceptance & One-Time Setup)

### Added
- **Owner Operations Center** (`src/pages/admin/AdminOperationsCenterPage.tsx`, route `/admin/operations-center`): 17 real-data clickable dashboard cards linking to live modules with honest `0`/empty states.
- **One-Time Service Setup Wizard** (`src/pages/admin/AdminSystemSetupPage.tsx`, route `/admin/system-setup`): 15-section consolidated setup wizard with safe read-only connection checks and Vietnamese instructions.
- **Payment Reconciliation Screen** (`src/pages/admin/AdminPaymentReconciliationPage.tsx`, route `/admin/finance/reconciliation`): PayOS/bank reconciliation table with `Asia/Ho_Chi_Minh` range presets, VND formatting, exception tracking, and CSV export.
- **Safe Owner Custom-Claims Migration Script** (`scripts/migrate-owner-custom-claims.mjs`, `npm run claims:dry-run`): Default dry-run preview; requires `--apply --confirm-production` for live mutation.
- **16 Independent Commercial Readiness Categories** panel in `/admin/commercial-launch` (`VERIFIED | FAILED | PENDING | BLOCKED | OPTIONAL`).
- **Separated Order / Payment / Service State Machines** (`StandardOrderState`, `StandardPaymentState`, `StandardServiceState`, validators, and `mapLegacyOrderLifecycle`) in `server/lib/orderLifecycle.ts`.
- **Renewal Intervals & Dry-Run Scheduler**: `DEFAULT_RENEWAL_INTERVAL_DAYS = [30, 15, 7, 3, 1]` and `dryRun` option in `server/services/automationScheduler.ts` + `server/handlers/opsApi.ts`.
- **ESLint v10 Flat Config** (`eslint.config.mjs`): Separated `npm run lint` (`eslint .`) from `npm run typecheck` (`tsc --noEmit`).
- **Behavioral Test Suite** (`tests/v610-ultra34.test.ts`): 5 tests verifying state machines, dry-run scheduler, dry-run claims script, new routes/categories, ESLint separation, and PWA denylist.

### Security & Hardening
- Expanded PWA `navigateFallbackDenylist` in `vite.config.ts` to exclude `/api`, `/admin`, `/super-admin`, `/account`, `/partner`, `/workspace`, `/payment`, `/checkout`, and `/auth` from cached navigation fallback (verified in generated `dist/sw.js`).
- Preserved `api/` at **`12/12`**, `BUSINESS_MODE=precommercial`, all 6 payment flags `false`, `noindex, nofollow`, and `robots.txt` `Disallow: /`.

### Version Sync & Verification
- Synchronized `V6.1.0` / `6.1.0` across runtime config, UI, `public/robots.txt`, `package.json`, and 28 files.
- Verified: `npm run lint` PASS, `npm run typecheck` PASS, `npm run build` PASS, `npm run smoke:runtime` PASS, `npm run test:run` **`30 passed | 1 skipped (31)`** · **`342 passed | 13 skipped (355)`**.

---

## [V6.0.0] — Ultra Prompt 33 (Commercial Production Readiness)
- Claim-first RBAC (`server/lib/auth.ts`, `firestore.rules`, `src/contexts/AuthContext.tsx`) with `LEGACY_EMAIL_SUPER_ADMIN_FALLBACK` migration flag.
- PWA `NetworkOnly` runtime caching rules (3 handlers), logout Cache Storage cleanup, and `PWAUpdatePrompt.tsx` (VI/EN).
- Additive operational metadata on all 7 mandatory launch gates.
- Verified locally (`29 passed | 1 skipped`, `337 passed | 13 skipped`) and reported CI Run #13 SUCCESS on baseline commit `af1e7e55d3f8c3c1433bd9a3feadd0c2ccd2f5f8`.

## [V5.3.2] — Mega Prompt 32.2 + PWA Installability + Preview WebSocket Fix
- Added `vite-plugin-pwa`, PNG icons, `GlobalAccountCenterPage`, `WorkspaceSwitcher`, `PortalCommandSearch`, `AdminSystemSettingsPage`, 10-role RBAC matrix, and preview WebSocket fix.

## [V5.3.0 / V5.3.1] — Mega Prompt 32 & Prompt 32.1 Logout Hotfix
- Global `AccountMenu`, cross-tab `signOutAll()`, `safeInternalRedirectPath()`, 8-step Controlled Launch Workflow.

## [V4.0.2] — Critical ESM/CJS Backend Recovery
- Fixed `ERR_REQUIRE_ESM` (`firebase-admin` / `jwks-rsa` / `jose`), isolated `/api/health`, lazy Firebase Admin init, strict `12/12` API budget.
