# V6.0.0 REQUIREMENT TRACEABILITY MATRIX (Audit for Ultra Prompt 34)

Audited directly against repository source code and test evidence before upgrading to `V6.1.0`.

| Ultra Prompt 33 Requirement | Source File / Function | Test Evidence | Status | Remaining Work |
|---|---|---|---|---|
| Claim-first Super Admin RBAC | `server/lib/auth.ts` (`hasSuperAdminClaim`, `resolveSuperAdminEligibility`) | `tests/v600-ultra33.test.ts` | **IMPLEMENTED & TESTED** | Assign live custom claims via `scripts/migrate-owner-custom-claims.mjs` |
| Transitional legacy email fallback flag | `server/lib/auth.ts` (`isLegacyEmailFallbackEnabled`), `.env.example` | `tests/v600-ultra33.test.ts` | **IMPLEMENTED & TESTED** | Flip `LEGACY_EMAIL_SUPER_ADMIN_FALLBACK="false"` after owner claim login verified |
| Firestore Rules custom-claim support & 9 deny-all collections | `firestore.rules` (`hasSuperAdminClaim`, `isSuperAdmin`) | `tests/v600-ultra33.test.ts` (static), `tests/firestore.rules.test.ts` (skipped locally) | **PARTIALLY_IMPLEMENTED** | Run 13 Firestore Emulator tests on CI (`java` unavailable locally) & deploy rules manually |
| PWA `NetworkOnly` runtime caching | `vite.config.ts`, `dist/sw.js` (`3` handlers) | `tests/v600-ultra33.test.ts` + `grep` on `dist/sw.js` | **IMPLEMENTED & TESTED** | Expanded `navigateFallbackDenylist` completed in V6.1.0 |
| Logout Cache Storage cleanup | `src/contexts/AuthContext.tsx` (`clearPrivateRuntimeCaches`) | `tests/v600-ultra33.test.ts` | **IMPLEMENTED & TESTED** | Live browser E2E check across tabs/PWA |
| PWA Version Update Notification | `src/components/common/PWAUpdatePrompt.tsx` | `tests/v600-ultra33.test.ts` + build | **IMPLEMENTED & TESTED** | Live release-to-release SW update verification |
| 7 Launch Gates enriched metadata | `server/services/readinessService.ts` (`evaluateCommercialLaunchGates`), `AdminProductionReadinessPage.tsx` | `tests/v600-ultra33.test.ts` | **IMPLEMENTED & TESTED** | Live owner verification of G16/G17/G18/EMAIL/LEGAL_TAX/SECURITY/OWNER |
| `V6.0.0` version sync & `12/12` API budget | `package.json`, `src/config/env.ts`, `server/envConfig.ts`, `api/` | `tests/v600-ultra33.test.ts` + `/api/health` | **IMPLEMENTED & TESTED** | Upgraded to `V6.1.0` |
| Live PayOS / Resend / Sentry / DB verification | External provider consoles | None locally | **PENDING_EXTERNAL_VERIFICATION** | Verify independently per `docs/V610_OWNER_SETUP_VI.md` |
| Real ESLint separation from `tsc` | Missing in V6.0.0 (`lint` ran `tsc --noEmit`) | Added in V6.1.0 (`eslint.config.mjs`) | **MISSING (fixed in V6.1.0)** | Re-enable TS parser when `typescript-eslint` supports TS 7.0+ |
| Owner Operations Center (`/admin/operations-center`) | Missing in V6.0.0 | Added in V6.1.0 | **MISSING (fixed in V6.1.0)** | Connect live Firestore data once Admin SDK configured on Vercel |
| One-Time System Setup Wizard (`/admin/system-setup`) | Partial (`/admin/production-readiness`) | Consolidated in V6.1.0 (15 sections) | **PARTIALLY_IMPLEMENTED (completed in V6.1.0)** | Owner runs safe tests after Vercel deploy |
| Dedicated Payment Reconciliation screen | Partial (`paymentService.ts` backend only) | UI added in V6.1.0 (`/admin/finance/reconciliation`) | **PARTIALLY_IMPLEMENTED (completed in V6.1.0)** | Run live reconciliation on first small-value pilot payment |
