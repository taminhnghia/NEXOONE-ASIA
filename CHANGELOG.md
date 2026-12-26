# CHANGELOG — NEXO ONE ASIA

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
