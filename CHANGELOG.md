# CHANGELOG — NEXO ONE ASIA

## [V6.3.2] — PayOS Webhook Registration Probe Fix & Sanitized Diagnostics

### Root Cause Found & Fixed
- **Production PayOS `confirm-webhook` HTTP 401** (`server/services/paymentProviders.ts`, `server/services/paymentService.ts`, `server/handlers/paymentApi.ts`):
  - `PayOsAdapter.verifyWebhook()` previously enforced `data.accountNumber === expectedMerchantAccountNumber` *before* recognizing the official PayOS webhook registration sample (`orderCode: 123`, `amount: 3000`, `description: 'VQRIO123'`, `accountNumber: '12345678'`, `currency: 'VND'`, `code: '00'`).
  - Reordered verification so HMAC-SHA256 validation (`PAYOS_CHECKSUM_KEY`, `crypto.timingSafeEqual`) and signed payload field checks run first, then the official PayOS verification sample is recognized and returns **HTTP 200** (`paid: false`, zero DB/order/payment/ledger side effects) even when `PAYOS_MERCHANT_ACCOUNT_NUMBER` holds the real merchant account.
  - Preserved strict merchant account matching, `paymentLinkId`, `amount`, `currency`, idempotency, and authorization checks for **all** real/non-probe transactions (including rejecting tampered `orderCode=123` / `amount!=3000` payloads with `MERCHANT_MISMATCH`).
  - Added sanitized structured diagnostic events (`payos_webhook_verification_probe_accepted`, `payos_webhook_rejected`) distinguishing `INVALID_SIGNATURE` (`401`), `MERCHANT_MISMATCH` (`401`/`403`), and `INVALID_PAYLOAD` (`400`) without logging secrets, signatures, or merchant account numbers.
  - Handled `Buffer` `req.body` cleanly inside `server/handlers/paymentApi.ts` and defaulted omitted `env` query parameter on PayOS webhooks to `'live'` in production (`getServerAppEnv() === 'production'`), so the unified URL **`https://nexoone.asia/api/ops?action=payment_webhook&provider=payos`** works without `&env=live` and without Firebase session or custom headers.
  - Unified the Webhook URL (removed stale `&env=live` suffix) in `docs/DEPLOYMENT_GUIDE.md` and `PRODUCTION_READINESS.md` to match System Setup.

### Added
- **V6.3.2 Regression Suite** (`tests/v632-payos-webhook.test.ts`): 6 tests covering the legitimate signed official PayOS probe in LIVE mode with HTTP 200 and zero financial side effects, forged signature rejection (`401 INVALID_SIGNATURE`), tampered probe & mismatched real merchant rejection (`401 MERCHANT_MISMATCH`), `INVALID_PAYLOAD` diagnostics (`400`), unified Webhook URL without `&env=live` / auth headers defaulting to `live` in production, zero secret logging, `V6.3.2` version sync, `api=12/12`, `precommercial` safety locks, and preserved V6.3.1 OIDC Firestore fixes.

### Changed
- Pinned mid-campaign `nowMs` (`2026-06-01T00:00:00Z`) in `tests/v30-mega10.test.ts` so its 2026 campaign fixture stays deterministic past `2027-01-01`.
- Synchronized `V6.3.2` / `6.3.2` across `package.json`, `public/robots.txt`, `src/`, `server/`, and `tests/` (37 files updated).
- Preserved `server/lib/firebaseOidc.ts` (V6.3.1 OIDC Firestore fix), `bun.lock` (Bun 1.4.5), `api/` = **`12/12`**, `BUSINESS_MODE=precommercial`, and all 6 payment flags `false`.

### Verification (Actual Results)
- `bun install --frozen-lockfile`: **PASS**
- `bun audit --audit-level=high`: **PASS** (`0` high/critical vulnerabilities; `6` below high)
- `bun run lint` (`eslint . && node scripts/lint-ts-security.mjs`): **PASS** (`176 TS/TSX files scanned, 8 rules, api=12/12`)
- `bun run typecheck`: **PASS**
- `bun run build`: **PASS**
- `bun run smoke:runtime`: **PASS** (`jose@4.15.9`, `firebase-admin` chain OK, health isolated, `api=12/12`)
- `bun run test:run`: **PASS** — **`34 passed | 1 skipped (35 files)`** · **`373 passed | 14 skipped (387 tests)`**
- `npm run test:rules`: **SKIPPED locally** (14 Firestore Emulator tests require Java 21; runs in GitHub Actions CI)

---

## [V6.3.1] — Firestore Production OIDC Root-Cause Fix & Staged Diagnostics

### Root Cause Found & Fixed
- **Firestore Named Database Read Probe `"Missing or insufficient permissions"`** (`server/lib/firebaseOidc.ts`, `server/lib/firebaseAdmin.ts`):
  - Installed stack compatibility mismatch: `google-auth-library@10.9.1` returns a Web Fetch `Headers` instance from `ExternalAccountClient.getRequestHeaders()`, whereas `@google-cloud/firestore@7.11.6` uses `google-gax@4.6.1` (`fallbackServiceStub.js`, `preferRest: true`), which spreads headers with `{ ...authHeader, ...headers }`.
  - Because Fetch `Headers` has zero own enumerable properties, `{ ...new Headers({ authorization: 'Bearer ...' }) }` evaluates to `{}` — silently stripping `Authorization: Bearer <token>` and `x-goog-user-project` from every Firestore REST call after STS exchange and IAM impersonation had already succeeded.
  - Added `normalizeRequestHeadersForGax()` and `createGaxCompatibleAuthClient()` (`authCompat: 'plain_object_compat'`) to convert `Headers`/iterables/objects to plain enumerable `Record<string, string>` objects with `Authorization` fallback via `getAccessToken()`.
  - Preserved `google-auth-library@10.9.1` (required for `subject_token_supplier`; nested `google-gax` `google-auth-library@9.15.1` lacks `subject_token_supplier`).

### Added
- **Direct Firestore v1 REST Read Probe & 7-Stage Secret-Free Diagnostics** (`server/lib/firebaseOidc.ts`):
  - Separate diagnostic stages for `vercel_oidc`, `sts_token_exchange`, `iam_impersonation`, `access_token`, `firestore_rest_read`, `firestore_sdk_read`, and optional `firestore_sdk_write_cleanup` (writes, reads back, and deletes a temporary `_health_probe` document in `finally`).
  - Strictly whitelisted stage/code/reason output; never logs or returns OIDC tokens, access tokens, secrets, or raw API error bodies.
  - Detects `mismatchDetected` when direct REST and SDK results diverge.
- **Health & System Setup Synchronization** (`server/handlers/health.ts`, `server/services/readinessService.ts`, `server/handlers/opsApi.ts`, `src/pages/admin/AdminSystemSetupPage.tsx`):
  - Base `GET /api/health` stays zero-import/isolated; `?probe=db` now reports whitelisted `authCompat` and `restComparison` cross-check when SDK read returns `PERMISSION_DENIED`.
  - `/admin/system-setup` reflects Vercel OIDC keyless mode, syncs with `/api/health?probe=db`, renders staged diagnostics, and adds a **Kiểm tra Ghi + Dọn dẹp** action on `firestore_named_db`.
- **Expanded OIDC Regression Suite** (`tests/firebase-oidc.test.ts`):
  - Reproduces `{ ...new Headers(...) } => {}`, proves plain-object normalization + `getAccessToken()` fallback, runs an integration test against real `@google-cloud/firestore@7.11.6` + `google-gax@4.6.1` with an ephemeral local HTTP server, verifies direct REST probe & 7-stage cleanup without token leaks, and checks SDK major versions + `precommercial` locks.

### Changed
- Replaced `Math.random()` with `crypto.randomBytes(4).toString('hex')` for `_health_probe` document IDs in `server/services/readinessService.ts`.
- Synchronized `V6.3.1` / `6.3.1` across `package.json`, `public/robots.txt`, `src/`, `server/`, and `tests/` (36 files updated).
- Preserved existing Workload Identity Pool (`nexo-one-production`), Service Account (`nexo-one-firestore-prod@aqueous-zephyr-v4cnq.iam.gserviceaccount.com`), database-scoped IAM Condition, `api/` = **`12/12`**, `BUSINESS_MODE=precommercial`, and all 6 payment flags `false`.

### Verification (Actual Results)
- `npm run lint` (`eslint . && node scripts/lint-ts-security.mjs`): **PASS** (`176 TS/TSX files scanned, 8 rules, api=12/12`)
- `npm run typecheck`: **PASS**
- `npm run build`: **PASS**
- `npm run smoke:runtime`: **PASS** (`jose@4.15.9`, `firebase-admin` chain OK, health isolated, `api=12/12`)
- `npm run test:run`: **PASS** — **`33 passed | 1 skipped (34 files)`** · **`367 passed | 14 skipped (381 tests)`**
- `npm run test:rules`: **SKIPPED locally** (14 Firestore Emulator tests require Java 21; runs in GitHub Actions CI with `REQUIRE_FIRESTORE_EMULATOR=1`)
- Git commit / push: **BLOCKED in container** (`.git` directory is absent here; owner must push V6.3.1 to `taminhnghia/NEXOONE-ASIA` and verify live `/api/health?probe=db` on `https://nexoone.asia`).

---

## [V6.3.0] — Production Go-Live Hardening & Consolidation

### Fixed (Root Causes)
- **Email/Password Registration & Firestore Persistence** (`firestore.rules`, `src/contexts/AuthContext.tsx`):
  - Added `'password'` to allowed `provider` values in `firestore.rules` (`['google', 'facebook', 'password']`) to match `firebase-blueprint.json` and `DRAFT_firestore.rules`.
  - Removed the silent `'password'` bypass/in-memory fallback in `AuthContext.tsx` (`loadOrCreateFirebaseProfile` and `updateMemberDetails`) so every Firebase Auth provider persists and updates real `users/{uid}` Firestore documents with explicit error surfacing if rules are not yet deployed.
  - Added emulator test case in `tests/firestore.rules.test.ts` verifying `'password'` profile creation/update and blocking provider spoofing or role escalation.
- **Production Access-Denied Gate** (`src/layouts/PortalLayout.tsx`):
  - Gated the `"Chuyển vai trò phù hợp (Demo)"` button strictly behind `CLIENT_ENV.showDemoRoleSwitcher` (`demo`/`development`/`DEV` only). Non-demo environments now show `"Đăng nhập tài khoản phù hợp"` and a Logout action for signed-in users.
- **Checkout Idempotency Key Integrity** (`src/pages/public/CartCheckoutPages.tsx`):
  - Updated `idempotencyKey` derivation to hash the full cart signature (`productId`, `planName`, `billingCycle`, `quantity`, `selectedAddons`, `appliedCouponCode`) instead of `billableItems.length` alone.
- **Production Copy Hygiene** (`src/App.tsx`, `src/pages/public/ResourcesSupportPages.tsx`):
  - Made referral toast (`/r/:code`), `/academy`, `/about`, `/careers`, `SupportCenterPage`, and `StatusPage` mode-aware via `CLIENT_ENV.isDemo` so non-demo environments no longer claim Demo Mode.
- **Stale Version References** (`server/services/readinessService.ts`):
  - Replaced remaining `V4.0.1` owner action prompts with `V6.3.0`.

### Added
- **V6.3.0 Go-Live Regression Suite** (`tests/v630-golive.test.ts`): 5 automated tests covering version sync, `firestore.rules` `'password'` support, `AuthContext` bypass removal, `PortalLayout` demo gate, checkout `idempotencyKey` signature, and copy hygiene.
- **Root Production Readiness Report** (`PRODUCTION_READINESS.md`): Consolidates verified results, skipped checks, and external service blockers for owner go-live.

### Changed
- Synchronized `V6.3.0` / `6.3.0` across `package.json`, `public/robots.txt`, `src/`, `server/`, and `tests/` (35 files updated).
- Preserved `src/data/ecosystemI18n.ts`, `src/data/packageThemes.ts`, and `src/data/visualAssets.ts`.

### Verification (Actual Results)
- `npm run lint` (`eslint . && node scripts/lint-ts-security.mjs`): **PASS** (`175 TS/TSX files scanned, 8 rules, api=12/12`)
- `npm run typecheck`: **PASS**
- `npm run build`: **PASS**
- `npm run smoke:runtime`: **PASS** (`jose@4.15.9`, `firebase-admin` chain OK, health isolated, `api=12/12`)
- `npm run test:run`: **PASS** — **`32 passed | 1 skipped (33 files)`** · **`352 passed | 14 skipped (366 tests)`**
- `npm run test:rules`: **SKIPPED locally** (14 Firestore Emulator tests require Java 21; runs in GitHub Actions CI with `REQUIRE_FIRESTORE_EMULATOR=1`)
- `npm ci`: **SKIPPED locally** (repo uses `bun.lock`, no `package-lock.json`)
- Git commit / push: **BLOCKED in container** (`.git` directory is absent here)
- Safety locks preserved: `api/` = **`12/12`**, `BUSINESS_MODE=precommercial`, 6/6 payment flags `false`, `noindex, nofollow`, `robots.txt` `Disallow: /`.

---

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
