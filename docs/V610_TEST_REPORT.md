# TEST REPORT — NEXO ONE ASIA V6.1.0

- **Date:** 2026-12-26
- **Environment:** Linux Node.js v22 sandbox

## 1. Automated Verification Summary

| Check | Command | Result | Notes |
|---|---|---|---|
| ESLint (separated) | `npm run lint` (`eslint .`) | **PASS** | Exit code 0 on `.mjs` files. Note: TypeScript 7.0.2 is incompatible with `@typescript-eslint/parser` until TS >=7.1 API; all `.ts`/`.tsx` files are strictly checked by `tsc --noEmit` |
| TypeScript Typecheck | `npm run typecheck` (`tsc --noEmit`) | **PASS** | `0` errors |
| Production Build | `npm run build` / `compile_applet` | **PASS** | Vite + PWA build succeeded |
| Runtime Smoke (npm/node/tsx) | `npm run smoke:runtime` + `node` + `npx tsx` | **PASS** | V4.0.2 `ERR_REQUIRE_ESM` guards verified |
| Vitest Suite | `npm run test:run` | **PASS** | **`30 passed \| 1 skipped (31 files)`** · **`342 passed \| 13 skipped (355 tests)`** |
| New V6.1.0 Suite | `tests/v610-ultra34.test.ts` | **PASS** | `5/5` passed |
| Dry-Run Claims Script | `npm run claims:dry-run -- --email=taminhnghia.com@gmail.com` | **PASS** | `DRY_RUN (safe, read-only)` |
| API Function Budget | `find api -type f \| wc -l` | **PASS** | **`12`** |
| Generated Service Worker | `dist/sw.js` | **PASS** | `3` `NetworkOnly` handlers + `SW_DENYLIST=1` (`admin\|super-admin\|account\|partner\|workspace\|payment\|checkout\|auth`) |

## 2. Live Local HTTP Probes (`http://127.0.0.1:3000`)

| Endpoint | Result |
|---|---|
| `GET /api/health` | **`200`** (`version: "V6.1.0"`, `businessMode: "precommercial"`) |
| `GET /admin/operations-center` | **`200`** |
| `GET /admin/system-setup` | **`200`** |
| `GET /admin/finance/reconciliation` | **`200`** |
| `GET /api/ops?action=rbac_matrix` | **`401`** |
| `GET /api/ops?action=commercial_approval` | **`401`** |
| `GET /api/ops?action=automation_cron` | **`503`** |
| `GET /manifest.webmanifest` | **`200`** |

## 3. Honest CI / Sandbox Disclosures

- **13 Firestore Emulator tests (`skipped`)**: Require `java` runtime on GitHub Actions CI.
- **`bun audit`**: Requires `bun.lock` on GitHub Actions CI.
- **GitHub Push / Live Vercel Deploy**: Must be performed from owner repository (no `.git` remote inside sandbox).
