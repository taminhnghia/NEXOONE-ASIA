# TEST REPORT — NEXO ONE ASIA V6.0.0

- **Execution Environment:** Node.js Linux sandbox (`vitest`, `tsc`, `vite build`, local Express server probes)
- **Date:** 2026-12-26

## 1. Automated Verification Results

| Check | Command | Result | Details |
|---|---|---|---|
| TypeScript Check | `npm run typecheck` / `lint_applet` | **PASS** | `0` errors (`tsc --noEmit`) |
| Production Build | `npm run build` / `compile_applet` | **PASS** | Clean Vite + PWA build |
| Runtime Smoke (npm) | `npm run smoke:runtime` | **PASS** | V4.0.2 `ERR_REQUIRE_ESM` regression guard clean |
| Runtime Smoke (node) | `node scripts/runtime-smoke-check.mjs` | **PASS** | Clean |
| Runtime Smoke (tsx) | `npx tsx scripts/runtime-smoke-check.mjs` | **PASS** | Clean |
| Vitest Full Suite | `npm run test:run` | **PASS** | **`29 passed \| 1 skipped (30 files)`** · **`337 passed \| 13 skipped (350 tests)`** |
| New V6.0.0 Suite | `tests/v600-ultra33.test.ts` | **PASS** | `5/5` passed (version sync, custom claims, fallback toggle, PWA `NetworkOnly`, 7 gate metadata, fail-closed `401`/`503`) |
| API Route Budget | `find api -type f \| wc -l` | **PASS** | **`12`** (Vercel Hobby limit respected) |
| PWA Artifacts | `dist/sw.js` & `dist/manifest.webmanifest` | **PASS** | `dist/sw.js` (`6896` B, **`3`** `NetworkOnly` handlers), `dist/manifest.webmanifest` (`556` B) |

## 2. Live Local HTTP Probes (`http://127.0.0.1:3000`)

| Endpoint | Expected | Actual |
|---|---|---|
| `GET /api/health` | `200`, `version: "V6.0.0"`, `businessMode: "precommercial"` | **`200`** (`V6.0.0`, `precommercial`) |
| `GET /api/ops?action=rbac_matrix` | `401` | **`401`** |
| `GET /api/ops?action=commercial_approval` | `401` | **`401`** |
| `GET /api/ops?action=automation_cron` | `503` (secret unset) | **`503`** |
| `GET /api/orders` | `401` | **`401`** |
| `GET /api/leads` | `401` | **`401`** |
| `GET /manifest.webmanifest` | `200` | **`200`** |

## 3. Known Sandbox Limitations (Honest Disclosure)

- **13 Firestore Emulator tests (`skipped`)**: `java` runtime is unavailable in this sandbox. Must execute on GitHub Actions CI.
- **`bun audit`**: `bun.lock` is unavailable in this sandbox. Must execute on GitHub Actions CI.
- **GitHub Push / Live Vercel Deploy**: Local `.git` remote is not present. Push and live J01–J15 / A01–A15 acceptance must be completed from the owner repository.
