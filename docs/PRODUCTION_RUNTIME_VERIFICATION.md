# PRODUCTION RUNTIME VERIFICATION — NEXO ONE ASIA V4.0.2

- **Date**: `2026-12-24`
- **Local Node.js**: `v22.24.0` · **npm**: `10.9.9`
- **Local Git SHA**: `NO_LOCAL_GIT` (workspace has no `.git` directory)

## 1. Local Verified Evidence (`VERIFIED`)

| Check | Command / Target | Result | Status |
|---|---|---|---|
| Strict ESM/CJS Smoke Check | `node --no-experimental-require-module scripts/runtime-smoke-check.mjs` | `[RUNTIME_SMOKE_PASS] jose@4.15.9 (dual CJS+ESM), firebase-admin chain OK, health isolated, api=12/12` | `VERIFIED` |
| All 12 Serverless Bundles | `esbuild --bundle --platform=node --format=esm --packages=external` + `node --no-experimental-require-module` import | **12/12 `BUNDLE_OK`** (`health`, `ops`, `orders`, `leads`, `quotes`, `tickets`, `contact`, `domain-check`, `config/public`, `ai/recommend`, `auth/callback`, `auth/facebook`) | `VERIFIED` |
| Full Regression Suite | `npm run test:run` | **`23 passed | 1 skipped (24 files)` · `308 passed | 13 skipped (321 tests)`** | `VERIFIED` |
| TypeScript & Build | `tsc --noEmit` & `vite build` | Exit code 0 (0 errors) | `VERIFIED` |
| Local Live `GET /api/health` | `http://localhost:3000/api/health` | Verified in turn check below (returns `V4.0.2`, `requestId`, `databaseState: "NOT_CONFIGURED"`) | `VERIFIED` |

## 2. Live Vercel Verification — Pending Owner Push & Lockfile Update (`BLOCKED_OWNER_ACTION`)
Because this AI Studio workspace cannot push to GitHub or trigger Vercel deploys directly, live acceptance must be executed **after** pushing `V4.0.2` (and regenerating `bun.lock` via `bun install` so CI `--frozen-lockfile` succeeds):

```bash
curl -sS https://nexoone.asia/api/health
curl -sS "https://nexoone.asia/api/health?probe=db"
curl -sS https://nexoone.asia/api/config/public
curl -sS "https://nexoone.asia/api/domain-check?domain=google.com"
curl -i -sS -X POST -H "Content-Type: application/json" -d '{"testKey":"vercel"}' "https://nexoone.asia/api/ops?action=readiness_test"
curl -i -sS https://nexoone.asia/api/orders
curl -i -sS https://nexoone.asia/api/leads
curl -I -sS https://www.nexoone.asia/
```

Expected responses after deploy:
- `/api/health`: **HTTP 200**, `version: "V4.0.2"`, `ok: true`
- `/api/health?probe=db`: **HTTP 200**, `READ_VERIFIED` (if `FIREBASE_SERVICE_ACCOUNT_JSON` set) or `NOT_CONFIGURED`
- `/api/ops?action=readiness_test`, `/api/orders`, `/api/leads` (unauthenticated): **HTTP 401** (JSON error with `requestId`, **NO `FUNCTION_INVOCATION_FAILED`**, **NO `ERR_REQUIRE_ESM`**)
- `https://www.nexoone.asia/`: **HTTP 308** redirect to `https://nexoone.asia/`
- Vercel Runtime Logs: **0 occurrences of `ERR_REQUIRE_ESM`**.

## 3. Known Remaining Items
- **13 Firestore Emulator tests**: Skipped locally (`java: not found`); executed automatically in GitHub Actions CI.
- **Canonical Lockfile**: Regenerate and commit `bun.lock` (`bun install`) when pushing `V4.0.2` so `bun install --frozen-lockfile` passes in CI.
- **Commercial Launch Locks**: `BUSINESS_MODE=precommercial`, all 6 payment flags `false`, 7 gates locked.
