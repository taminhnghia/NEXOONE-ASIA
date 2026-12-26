# NEXO ONE ASIA — V6.2.0 Test & Security Audit Report

Date: 2026-12-26 (sandbox run)  
Runtime: `Node v22.24.0`, `Bun 1.4.5`, `npm 10.9.9`  
Environment limits: `JAVA=NONE`, `NO_PLAYWRIGHT_BROWSER`, `NO_GIT_DIR`

## 1. Automated Verification Matrix

| Check | Command | Result | Status |
|---|---|---|---|
| ESLint + TS/TSX security & API cap | `npm run lint` | `172 TS/TSX files scanned, 8 rules, api=12/12` | **`VERIFIED`** |
| TypeScript check | `npm run typecheck` | Exit 0 | **`VERIFIED`** |
| Production build (Vite + PWA) | `npm run build` | `dist/sw.js` (7.2K, 3 `NetworkOnly`), `dist/manifest.webmanifest` (556B) | **`VERIFIED`** |
| ESM/CJS guard (no-experimental-require-module) | `npm run smoke:runtime` | Exit 0 | **`VERIFIED`** |
| ESM/CJS guard (standard Node) | `node scripts/runtime-smoke-check.mjs` | Exit 0 | **`VERIFIED`** |
| ESM/CJS guard (tsx) | `npx tsx scripts/runtime-smoke-check.mjs` | Exit 0 | **`VERIFIED`** |
| Unit & behavioral tests | `npm run test:run` | `31 passed \| 1 skipped (32)` · `347 passed \| 13 skipped (360)` | **`VERIFIED`** |
| Dependency audit (high/critical) | `bun audit --audit-level=high` | Exit 0 — `0 critical`, `0 high` (`4 moderate` transitive) | **`VERIFIED`** |
| Owner claims script dry-run | `node scripts/migrate-owner-custom-claims.mjs --dry-run --email=taminhnghia.com@gmail.com` | `DRY_RUN_PREVIEW_ONLY` | **`VERIFIED`** |
| Vercel API budget | `find api -type f ... \| wc -l` | `12 / 12` | **`VERIFIED`** |
| Firestore Emulator rules tests (13 tests) | `npm run test:rules` | Skipped locally (`JAVA=NONE`); runs in Java 21 GitHub Actions CI | **`PENDING`** |
| npm audit | `npm audit --omit=dev` | `ENOLOCK` (canonical lockfile is `bun.lock`) | **`OPTIONAL`** |

## 2. Actual `bun audit` Findings (Exact Output)

- **Critical:** `0`
- **High:** `0`
- **Moderate (4 transitive packages — non-blocking, documented):**
  1. `glob@11.1.0` (`vite-plugin-pwa > workbox-build > glob`) — `GHSA-3g3m-2fjr-6pw4`
  2. `minimatch@11.0.22, 5.1.9, 10.2.6` (`eslint`, `@firebase/eslint-plugin-security-rules`, `vite-plugin-pwa`) — `GHSA-g3hv-75wg-m249`, `GHSA-c859-jr93-m5j4`
  3. `uuid@9.0.1` (`firebase-admin > google-auth-library > gcp-metadata > gaxios > uuid`, `@google/genai`) — `GHSA-w5hq-g745-h8pq`

> **Do NOT blindly force-upgrade `firebase-admin`** — pin `13.10.0` protects the V4.0.2 `ERR_REQUIRE_ESM` recovery fix.

## 3. V6.2.0 New Suite (`tests/v620-final.test.ts` — 5/5 PASS)

1. V6.2.0 version sync, `BUSINESS_MODE=precommercial`, 6/6 payment flags `"false"`, `noindex, nofollow`, `robots.txt` `Disallow: /`, and `api/` = `12/12`.
2. All 7 `PAYOS_SANDBOX_SCENARIOS` evaluated deterministically + HMAC-SHA256 valid/tampered/empty signature verification.
3. All 7 `SERVICE_FULFILLMENT_MATRIX` categories enforce honest provisioning flags (lookup `AUTOMATED_LIVE` vs provisioning `MANUAL_REQUIRED` / `PROVIDER_PENDING`).
4. All 5 legal draft routes (`/legal`, `/terms`, `/privacy`, `/refund-policy`, `/sla`) wired in `src/App.tsx` and labeled *Pending Professional Review / Chờ rà soát chuyên môn*.
5. CI workflow enforces `bun run lint`, `bun audit --audit-level=high`, Java 21, and `REQUIRE_FIRESTORE_EMULATOR: "1"`.
