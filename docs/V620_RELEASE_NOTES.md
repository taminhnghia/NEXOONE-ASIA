# NEXO ONE ASIA — V6.2.0 Release Notes

- **Version:** `V6.2.0` (`package.json`: `6.2.0`)
- **Baseline:** `V6.1.0`
- **Repository:** `https://github.com/taminhnghia/NEXOONE-ASIA`
- **Production Domain:** `https://nexoone.asia` (fallback: `https://nexoone-asia.vercel.app`)
- **Release Classification:** Pre-Commercial Hardening Release (**NOT `COMMERCIAL_ACTIVE`**)

## What Changed in V6.2.0

1. **Meaningful TS/TSX Linting & CI Enforcement**:
   - Restored real static security/quality checking across all `.ts`/`.tsx` files via `scripts/lint-ts-security.mjs` without bypassing ESLint or downgrading TypeScript 7.0.2.
   - Wired `npm run lint` to run both `eslint .` and `node scripts/lint-ts-security.mjs`.
   - Added `bun run lint` to `.github/workflows/ci.yml` ahead of `typecheck`.
   - Enforces the Vercel Hobby `12/12` serverless function cap automatically.

2. **Isolated PayOS Sandbox Verification Helpers**:
   - Added `server/services/payosSandboxFixtures.ts` with 7 deterministic scenarios (`valid`, `duplicate`, `mismatch`, `delayed`, `expired`, `cancelled`, `refund`) and HMAC-SHA256 timing-safe verification.
   - Tagged `ISOLATED_TEST_FIXTURE` — strictly prohibited from executing live transactions.

3. **Honest Fulfillment Policy Matrix**:
   - Added `src/data/fulfillmentPolicy.ts` covering all 7 service categories, explicitly separating live lookup (RDAP/DoH domains) from `MANUAL_REQUIRED` and `PROVIDER_PENDING` provisioning.

4. **Legal Policy Draft Routes Fixed**:
   - Fixed previously broken links (`/legal`, `/terms`, `/privacy`, `/refund-policy`, `/sla`) by adding bilingual editable draft pages in `src/pages/public/LegalPoliciesPage.tsx`, clearly flagged as *Pending Professional Review / Chờ rà soát chuyên môn*.

5. **Admin Polish & Version Sync**:
   - Updated `AdminOperationsCenterPage.tsx` with `Chuẩn V6.2.0 Hardening` and live ICT refresh timestamp.
   - Updated `AdminSystemSetupPage.tsx` to emphasize separation of Vercel `Production`, `Preview`, and `Development` environment variables.
   - Synchronized `V6.2.0` / `6.2.0` across 30 source/config/test files and `public/robots.txt`.

## Preserved Controls

- `BUSINESS_MODE="precommercial"`
- All 6 payment safety flags `"false"` (`PAYMENT_ENABLED`, `LIVE_PAYMENT_ENABLED`, `PAYMENT_SANDBOX_ENABLED`, `AUTO_REFUND_ENABLED`, `REAL_PAYOUT_ENABLED`, `AUTO_SETTLEMENT_ENABLED`)
- `noindex, nofollow` and `robots.txt` `Disallow: /`
- `api/` serverless budget = **`12/12`**
- `firebase-admin@13.10.0` pin preserved (V4.0.2 `ERR_REQUIRE_ESM` guard)
- Zero live payments executed, zero production data mutated, zero secrets exposed.
