# CHANGELOG — NEXO ONE ASIA

## [V6.0.0] — Ultra Prompt 33 (Commercial Production Readiness)

### Security & RBAC
- Added claim-first `hasSuperAdminClaim()` and `resolveSuperAdminEligibility()` in `server/lib/auth.ts`.
- Added transitional env gate `LEGACY_EMAIL_SUPER_ADMIN_FALLBACK` (default `'true'` during migration; documented in `.env.example`).
- Added protected `admins/{uid}` `super_admin` record recognition on server and updated `firestore.rules` (not auto-deployed) to evaluate custom claims (`request.auth.token.super_admin == true || request.auth.token.role == 'super_admin'`) before legacy email fallback.
- Preserved all 9 server-only collection deny-alls in `firestore.rules`.

### PWA Production Hardening
- Updated `vite.config.ts` with `registerType: 'prompt'`, `devOptions.enabled: false`, and 3 explicit Workbox `NetworkOnly` rules for `/api/*`, Firebase/Firestore/Auth endpoints, and authenticated/admin/payment routes.
- Added `clearPrivateRuntimeCaches()` invoked during `signOutAll()` and remote-tab logout in `src/contexts/AuthContext.tsx`.
- Created and mounted `src/components/common/PWAUpdatePrompt.tsx` (VI/EN update banner using `useRegisterSW`).

### Commercial Activation Control Center
- Extended `LaunchGateResult` in `server/services/readinessService.ts` with `verificationEvidence`, `lastCheckedAt`, `responsibleRole`, `requiredOwnerAction`, `blockingIssue`, and `recommendedResolution`.
- Distinguished `NOT_CONFIGURED`, `CONFIGURED`, `OWNER_CONFIRMED`, `VERIFIED`, and `FAILED` cleanly across all 7 mandatory launch gates.
- Updated `src/pages/admin/AdminProductionReadinessPage.tsx` to display operational gate metadata.

### Version Sync & Tests
- Synchronized `V6.0.0` / `6.0.0` across 28 files (`package.json`, `src/config/env.ts`, `server/envConfig.ts`, `src/data/paymentCore.ts`, `server/lib/monitoring.ts`, `server/lib/orderLifecycle.ts`, `server/services/readinessService.ts`, `public/robots.txt`, and existing test suites).
- Added `/tests/v600-ultra33.test.ts` (5 tests) covering version sync, RBAC custom-claim migration, `LEGACY_EMAIL_SUPER_ADMIN_FALLBACK=false`, PWA `NetworkOnly` + cache clearing, launch gate metadata, and fail-closed `401`/`503` checks.
- Verified: `29 passed | 1 skipped (30 files)` · `337 passed | 13 skipped (350 tests)`, `tsc --noEmit` PASS, `npm run build` PASS, `api/` = `12/12`, `dist/sw.js` contains `3` `NetworkOnly` handlers.

### Documentation
- Added complete `V6.0.0` release suite (`FINAL_ACCEPTANCE_V600`, `PRODUCTION_READINESS_V600`, `ONE_TIME_SERVICE_SETUP_V600_VI`, `SECURITY_AUDIT_V600`, `TEST_REPORT_V600`, `GO_LIVE_CHECKLIST_V600_VI`, `ROLLBACK_RUNBOOK_V600`, `MASTER_DATA_V600`).

---

## [V5.3.2] — Mega Prompt 32.2 + PWA Installability + Preview WebSocket Fix
- Added `vite-plugin-pwa`, PNG icons (`192`, `512`, `maskable`, `apple-touch-icon`), `usePWAInstall`, `PWAInstallButton`, `OfflineIndicator`.
- Added `GlobalAccountCenterPage`, `WorkspaceSwitcher`, `PortalCommandSearch`, `AdminSystemSettingsPage`, 7-group `ADMIN_NAV`, 10-role `MODULE_PERMISSION_MATRIX`, `canAssignRole()`, `GET /api/ops?action=rbac_matrix`.
- Fixed Vite HMR WebSocket error in Cloud Run preview via `server.ts`.

## [V5.3.0 / V5.3.1] — Mega Prompt 32 & Prompt 32.1 Logout Hotfix
- Global `AccountMenu`, `signOutAll()` with cross-tab sync, `safeInternalRedirectPath()`.
- 5 business modes, 8-step Controlled Launch Workflow, `GET/POST /api/ops?action=commercial_approval`, `robots.txt` private exclusions.

## [V5.0.0 – V5.2.0] — Commercial Readiness, Resend Webhook, Scheduler & Firestore Protection
- Verified Resend domain `mail.nexoone.asia`, Svix raw-body webhook, 10 safe automation jobs (Vercel Hobby daily cron), Firestore Distributed Protection Engine, optional Upstash Redis & Sentry HTTP Store API.

## [V4.0.2] — Critical ESM/CJS Backend Recovery
- Fixed `ERR_REQUIRE_ESM` (`firebase-admin` / `jwks-rsa` / `jose`), isolated `/api/health`, lazy Firebase Admin init, strict `12/12` API budget.
