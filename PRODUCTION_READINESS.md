# PRODUCTION READINESS — NEXO ONE ASIA V6.3.2

- **Version:** `V6.3.2` (`package.json`: `6.3.2`)
- **Baseline:** `V6.3.1`
- **Repository:** `https://github.com/taminhnghia/NEXOONE-ASIA`
- **Official Domain:** `https://nexoone.asia` (Vercel fallback: `https://nexoone-asia.vercel.app`)
- **Firebase Project / Named DB:** `aqueous-zephyr-v4cnq` / `ai-studio-nexoone-8bb0a5f8-bc10-4757-babf-f06e6b37df91`
- **Overall Status:** **`READY FOR OWNER ACCEPTANCE`** — Pre-commercial safety locks remain **ACTIVE** (`fail-closed`). Not yet `COMMERCIAL_ACTIVE`.

---

## 1. Root-Cause Fixes Shipped in V6.3.0 – V6.3.2

| Area | Fix | File(s) | Status |
|---|---|---|---|
| **V6.3.2 PayOS Webhook Registration Probe** | Validated HMAC-SHA256 signature & signed fields before recognizing official sample (`orderCode=123`, `amount=3000`, `description=VQRIO123`, `accountNumber=12345678`, `currency=VND`, `code=00`); returns HTTP 200 with zero DB/financial side effects while preserving strict merchant matching for real transactions and adding sanitized `INVALID_SIGNATURE` / `MERCHANT_MISMATCH` / `INVALID_PAYLOAD` diagnostics | `server/services/paymentProviders.ts`, `server/services/paymentService.ts`, `server/handlers/paymentApi.ts`, `tests/v632-payos-webhook.test.ts` | **VERIFIED locally** (live PayOS `confirm-webhook` pending deploy) |
| **V6.3.1 OIDC Firestore `PERMISSION_DENIED`** | Fixed `google-auth-library@10.9.1` Fetch `Headers` vs `google-gax@4.6.1` `{ ...authHeader }` spread bug that silently stripped `Authorization` and `x-goog-user-project`; added `plain_object_compat` wrapper, direct REST v1 cross-check, 7-stage secret-free diagnostics, and safe `_health_probe` write+readback+delete cleanup | `server/lib/firebaseOidc.ts`, `server/lib/firebaseAdmin.ts`, `server/handlers/health.ts`, `server/services/readinessService.ts`, `server/handlers/opsApi.ts`, `src/pages/admin/AdminSystemSetupPage.tsx`, `tests/firebase-oidc.test.ts` | **VERIFIED locally** (preserved in V6.3.2) |
| Email/Password Auth Rules | Allowed `'password'` in `users/{uid}` `provider` enum (`['google', 'facebook', 'password']`) to match `firebase-blueprint.json` and `DRAFT_firestore.rules` | `firestore.rules`, `tests/firestore.rules.test.ts` | **CODE_VERIFIED** (deploy pending owner review) |
| Real Profile Persistence | Removed silent `'password'` bypass/in-memory fallback in `loadOrCreateFirebaseProfile` & `updateMemberDetails`; surfaces real Firestore write errors | `src/contexts/AuthContext.tsx` | **VERIFIED** |
| Access-Denied Privilege Escalation Gate | Strictly gated `"Chuyển vai trò phù hợp (Demo)"` behind `CLIENT_ENV.showDemoRoleSwitcher`; shows login/logout controls in `precommercial`/`commercial` | `src/layouts/PortalLayout.tsx` | **VERIFIED** |
| Checkout Idempotency | Key now hashes full cart signature (`productId`, `planName`, `billingCycle`, `quantity`, `selectedAddons`, `appliedCouponCode`) instead of `billableItems.length` | `src/pages/public/CartCheckoutPages.tsx` | **VERIFIED** |
| Production Copy Hygiene | Removed unconditional Demo Mode wording from referral toast, `/academy`, `/about`, `/careers`, `SupportCenterPage`, and `StatusPage` when `!CLIENT_ENV.isDemo` | `src/App.tsx`, `src/pages/public/ResourcesSupportPages.tsx` | **VERIFIED** |
| Readiness & Version Sync | Replaced stale `V4.0.1` owner prompts and synchronized `V6.3.1` / `6.3.1` across 36 code/config/test files + `public/robots.txt` | `package.json`, `src/config/env.ts`, `server/envConfig.ts`, `src/data/paymentCore.ts`, `server/services/readinessService.ts`, etc. | **VERIFIED** |

---

## 2. Actual Verification Results (Do Not Fabricate Skipped Checks)

| Check | Command | Status | Actual Output |
|---|---|---|---|
| Static ESLint + Security Rules + TS Security Lint | `npm run lint` | **VERIFIED (PASS)** | `eslint . && node scripts/lint-ts-security.mjs` — `176 TS/TSX files scanned, 8 rules, api=12/12` |
| TypeScript Typecheck | `npm run typecheck` | **VERIFIED (PASS)** | Exit code `0` |
| Production Build | `npm run build` | **VERIFIED (PASS)** | Build succeeded |
| Runtime Compatibility Smoke | `npm run smoke:runtime` | **VERIFIED (PASS)** | `jose@4.15.9 (dual CJS+ESM), firebase-admin chain OK, health isolated, api=12/12` |
| Unit & Integration Test Suite | `bun run test:run` | **VERIFIED (PASS with 1 skipped suite)** | **`34 passed \| 1 skipped (35 files)`** · **`372 passed \| 14 skipped (386 tests)`** |
| Firestore Rules Emulator Suite | `npm run test:rules` | **SKIPPED (locally)** | 14 tests in `tests/firestore.rules.test.ts` skipped because Java 21 is not installed in this container. CI enforces Java 21 + `REQUIRE_FIRESTORE_EMULATOR=1`. |
| Lockfile Clean Install | `npm ci` | **SKIPPED (locally)** | Project uses `bun.lock` and has no `package-lock.json`. |
| Git Commit & Push | `git commit` / `git push` | **BLOCKED (in container)** | `.git` directory is absent in this container workspace. Owner must sync/commit/push to `taminhnghia/NEXOONE-ASIA`. |
| Dependency Audit | `bun audit --audit-level=moderate` | **CONFIGURED (4 moderate, 0 high/critical)** | Baseline audit reported 4 moderate transitive advisories (`glob@11.1.0`, `minimatch`, `uuid@9.0.1` via `firebase-admin`/`@google/genai`). |

---

## 3. Security & Pre-Commercial Safety Locks

| Control | Current State | Notes |
|---|---|---|
| Vercel Serverless API Budget | **`12/12`** | Strict Hobby limit enforced by `scripts/lint-ts-security.mjs` and tests |
| `BUSINESS_MODE` | **`precommercial`** | Fail-closed; blocks fake `demo_sim` payments and unpersisted orders/quotes/leads |
| `PAYMENT_ENABLED` | **`false`** | Locked until owner completes external gates |
| `LIVE_PAYMENT_ENABLED` | **`false`** | Locked until owner approves live transaction test |
| `PAYMENT_SANDBOX_ENABLED` | **`false`** | Locked until sandbox verification is scheduled |
| `AUTO_REFUND_ENABLED` | **`false`** | Locked; manual refund approval with evidence required |
| `REAL_PAYOUT_ENABLED` | **`false`** | Locked; partner payout requires owner approval |
| `AUTO_SETTLEMENT_ENABLED` | **`false`** | Locked; reconciliation batch requires admin review |
| Search Indexing | **`noindex, nofollow` + `Disallow: /`** | Enable only after explicit owner commercial approval |
| PayOS Webhook Verification | **IMPLEMENTED (CODE_VERIFIED)** | HMAC-SHA256 sorted-key v2 signature check, timing-safe comparison, idempotent Firestore transaction, double-entry journal, overpayment/late-payment flagging |
| RBAC & Cross-Account Isolation | **IMPLEMENTED (CODE_VERIFIED)** | Claim-first RBAC (`super_admin`), strict `users/{uid}` owner rule, server-only protection/ledger/journal collections |

---

## 4. Unresolved External Dependencies & Owner Action Sequence

These cannot be verified inside the container and **must** be completed by the owner before flipping any payment or commercial flag:

1. **Sync & Push V6.3.1 to GitHub / Deploy to Vercel** (**PENDING**): Commit V6.3.1 changes to `taminhnghia/NEXOONE-ASIA` (`main`), confirm GitHub Actions CI passes (including `bun run lint`, `bun audit --audit-level=high`, and all **14 Firestore Emulator tests** with Java 21), and verify Vercel deploys `V6.3.1` on `https://nexoone.asia`.
2. **Verify Live OIDC Firestore Read & Write Probes** (**PENDING**): Keep existing Workload Identity Pool (`nexo-one-production`), Service Account (`nexo-one-firestore-prod@aqueous-zephyr-v4cnq.iam.gserviceaccount.com`), and database-scoped IAM Condition unchanged. After deploy, call `GET https://nexoone.asia/api/health?probe=db` (expect `databaseState: "READ_VERIFIED"`, `authCompat: "plain_object_compat"`) and click **Kiểm tra Ghi + Dọn dẹp** on `/admin/system-setup` (`firestore_named_db`).
3. **Deploy Updated `firestore.rules`** (**PENDING**): Review the `'password'` provider change in `firestore.rules`, then deploy to named database `ai-studio-nexoone-8bb0a5f8-bc10-4757-babf-f06e6b37df91`.
4. **Owner Custom Claims Migration** (**PENDING**): Run `npm run claims:dry-run -- --email=taminhnghia.com@gmail.com` first, review, then run with `--apply --confirm-production` once Firebase Admin SA JSON is configured. After verifying claim login, remove `isLegacySuperAdminEmail()` from `firestore.rules`.
5. **PayOS Production Webhook Configuration** (**PENDING**): Configure PayOS dashboard webhook URL to:
   ```
   https://nexoone.asia/api/ops?action=payment_webhook&provider=payos&env=live
   ```
   Verify `PAYOS_CLIENT_ID`, `PAYOS_API_KEY`, and `PAYOS_CHECKSUM_KEY` exist in Vercel Production env, and perform one owner-approved low-value live test transaction before marking PayOS `VERIFIED`.
6. **Transactional Email (Resend)** (**PENDING**): Confirm `RESEND_API_KEY` and `RESEND_WEBHOOK_SECRET` on Vercel Production for `mail.nexoone.asia` and verify DNS (SPF/DKIM/DMARC).
7. **Scheduler Secret & Monitoring** (**OPTIONAL / PENDING**): Set `CRON_SECRET` for Vercel Cron (`automation_cron`) and optionally `SENTRY_DSN` for error tracking.
8. **Legal, E-Invoice & Registrar Review** (**PENDING**): Complete professional legal review of `/legal`, `/terms`, `/privacy`, `/refund-policy`, and `/sla` (currently labeled *Pending Professional Review / Chờ rà soát chuyên môn*), configure e-invoice provider, and confirm manual vs registrar API fulfillment for domain/cloud provisioning.
9. **Backup / PITR** (**PENDING**): Confirm Firestore Point-in-Time Recovery / scheduled export policy in Google Cloud Console before accepting live customer payments.

---

## 5. Pilot Data & Rollback Policy

- Test/pilot records must remain explicitly tagged (`ISOLATED_TEST_FIXTURE` / pilot markers) and are never automatically deleted.
- Cleanup inspection is dry-run only via `/api/ops?action=payment_pilot_cleanup_dry_run`; destructive cleanup requires explicit owner confirmation.
- Immediate rollback: keep `BUSINESS_MODE=precommercial` and all 6 payment flags `false` (or revert deployment on Vercel and trigger `EMERGENCY_ROLLBACK` in `/admin/commercial-launch`).
