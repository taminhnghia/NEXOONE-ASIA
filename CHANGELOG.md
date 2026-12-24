# CHANGELOG — NEXO ONE ASIA

## V4.0.1 — Final Stabilization, Live Acceptance & Commercial Launch Control (2026-12-24)

### Stabilization & Live Probe Fixes
- Added `"engines": { "node": ">=22.0.0" }` to `package.json` to align Vercel runtime with `firebase-admin@14.7.0` (resolving suspected cause of live HTTP 500 `FUNCTION_INVOCATION_FAILED` on API routes using `firebase-admin`; requires push + live log confirmation).
- Added permanent (308) host redirect from `www.nexoone.asia` to `https://nexoone.asia/:path*` in `vercel.json`.
- Replaced `__dirname` with `import.meta.dirname` in `vite.config.ts` to remove Vite 8 native config warning.
- Synchronized Firebase project & named DB references to `aqueous-zephyr-v4cnq` / `ai-studio-nexoone-8bb0a5f8-bc10-4757-babf-f06e6b37df91` (rules deployed from AI Studio).
- Synchronized version to `V4.0.1` across `package.json`, `src/config/env.ts`, `server/envConfig.ts`, `src/data/paymentCore.ts`, admin pages, and regression tests.

### Production Configuration Center & Launch Control
- Expanded `/server/services/readinessService.ts` and `/src/pages/admin/AdminProductionReadinessPage.tsx` into **12 individual integration cards** (`Vercel`, `Firebase Admin`, `Firestore Named Database`, `Firebase Authentication`, `PayOS`, `Resend`, `DNS and HTTPS`, `Sentry`, `Upstash`, `Electronic Invoice`, `Domain Registrar`, `Facebook OAuth`) with `missingEnvVars`, Vietnamese setup steps, commercial impact, official console links, `lastCheckedAt`, and safe non-mutating probes.
- Added admin-only `POST /api/ops?action=readiness_test` (strict allowlist validation, RBAC, spoofed-role rejection, zero secrets leaked) while keeping Vercel `api/` count at **12/12**.
- Added unified **7-gate Commercial Launch Control** (`evaluateCommercialLaunchGates()`: `G16`, `G17`, `G18`, `EMAIL`, `LEGAL_TAX`, `SECURITY`, `OWNER`), locking `canActivateCommercial = false` whenever any mandatory gate is not `VERIFIED`.

### Email Center Hardening
- Added 24-hour TTL `idempotencyKey` deduplication (`SKIPPED_DUPLICATE`) in `server/services/emailService.ts` to prevent duplicate notifications.
- Added read-only `probeEmailProviderConnection()` (`GET https://api.resend.com/domains`, never sends an email).
- Added masked delivery logs table in the Email Center tab of `/admin/production-readiness`.

### Safety Locks Preserved
- `BUSINESS_MODE=precommercial`, `<meta name="robots" content="noindex, nofollow" />`, all 6 payment flags locked `false`, no live business data modified.

### Verification
- Vitest: `22 passed | 1 skipped (23 files)` · `303 passed | 13 skipped (316 tests)` (including new `tests/v401-mega25.test.ts` 6/6).
- Vercel Hobby `api/` count: `12/12`.
- Static safety scan: `CLEAN_STATIC_SCAN`.

## V4.0.0 — Final Integration & Commercial Readiness (2026-12-24)

### Repository Migration & Build Stability
- Migrated repository & Vercel defaults from `NEXO-One` / `nexo-one-drab.vercel.app` to `https://github.com/taminhnghia/NEXOONE-ASIA` and `https://nexoone-asia.vercel.app` (with optional `LEGACY_ALLOWED_ORIGINS` transition compatibility).
- Fixed Vercel `npm install` peer conflict by upgrading `devDependencies.esbuild` from `^0.25.0` to `^0.28.0` for compatibility with `vite@8` and `tsx`.
- Added initial Email & Notification Center (11 HTML-escaped templates) and `/admin/production-readiness` Owner Action Center.

## V1.2.1 — Commercial Frontend & Business Integration (2026-12-21)

### P0 Business Logic Fixes
- **Domain Pricing Master**, **Unified Commission Engine**, **Work Order Permissions & State Machine**, **Unified Renewal Center**, and **Order Editor Financial Integrity**.
