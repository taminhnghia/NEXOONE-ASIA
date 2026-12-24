# INCIDENT REPORT — V4.0.2 (`ERR_REQUIRE_ESM` on Vercel Serverless Functions)

- **Incident ID**: `INC-2026-1224-ERR-REQUIRE-ESM`
- **Target Version**: `V4.0.2` (fixing `V4.0.1`)
- **Affected Production Endpoints**: `/api/health`, `/api/ops`, `/api/orders`, `/api/leads` (plus `/api/quotes`, `/api/tickets`, `/api/contact` sharing the same import chain)
- **Observed Production Symptom**: `HTTP 500 FUNCTION_INVOCATION_FAILED`
- **Production Runtime Log**:
  ```
  Error [ERR_REQUIRE_ESM]: require() of ES Module
  /var/task/node_modules/jose/dist/webapi/index.js
  ```

## 1. Exact Root Cause
Verified via `npm ls jose firebase-admin --all`, `npm explain jose`, and local reproduction under `node --no-experimental-require-module`:

```
nexo-one-asia@4.0.1
└─┬ firebase-admin@14.7.0      (firebase-admin/lib/utils/jwt.js:24 -> require("jwks-rsa"))
  └─┬ jwks-rsa@4.1.0           (CommonJS; engines: "^20.19.0 || ^22.12.0 || >= 23.0.0")
    ├─ src/utils.js:1          -> const jose = require('jose');
    ├─ src/integrations/passport.js:1 -> const jose = require('jose');
    └── jose@6.3.1             (PURE ESM ONLY: "type": "module", exports default "./dist/webapi/index.js", NO "require" export)
```

Why V4.0.1's `engines.node >= 22.0.0` change did NOT fix production:
1. `firebase-admin@14.7.0` pulls `jwks-rsa@4.1.0` which calls CommonJS `require('jose')` synchronously on pure ESM `jose@6.3.1`.
2. In Node.js environments where `require(esm)` is disabled or incompatible (Node `<22.12.0` / `<20.19.0` or Vercel serverless loader wrappers), even `import('firebase-admin/auth')` crashes with `ERR_REQUIRE_ESM`.
3. `server/lib/firebaseAdmin.ts` statically imported `firebase-admin/auth` at the top level, and `server/handlers/health.ts` statically imported `firebaseAdmin.ts` — crashing `/api/health` on cold start before executing any handler logic.

## 2. Permanent Fix Implemented (V4.0.2)
1. **Dependency resolution (`package.json`)**: Pinned **`firebase-admin` to `"13.10.0"`**, which uses **`jwks-rsa@3.2.2`** → **`jose@4.15.9`** (dual CJS + ESM exports with both `"require": "./dist/node/cjs/index.js"` and `"import": "./dist/node/esm/index.js"`).
2. **Independent pure config parser (`server/lib/firebaseConfig.ts`)**: Zero external dependencies (no `firebase-admin`, no `jwks-rsa`, no `jose`).
3. **Lazy dynamic initialization (`server/lib/firebaseAdmin.ts`)**: Replaced all static runtime `firebase-admin` imports with `import type` and lazy `await import(...)` singleton loaders with structured error logging.
4. **Independent `/api/health` (`server/handlers/health.ts`)**: Zero top-level imports of `firebaseAdmin`, `firebase-admin`, `jose`, PayOS, or Resend. Dynamically loads `firebaseAdmin.ts` ONLY on `?probe=db` when credentials exist.
5. **Structured error logging (`server/lib/errors.ts`)**: Redacted `api_unhandled_error` log with correlation `requestId` (never leaks secrets or stack traces).
6. **Automated Regression Guard (`scripts/runtime-smoke-check.mjs` + `.github/workflows/ci.yml`)**: Runs under both default Node 22 and `--no-experimental-require-module` plus `tsx`.

## 3. Rollback Procedure
- Promote the previous Vercel deployment from **Vercel Dashboard → Deployments**, or revert the `V4.0.2` commit on `main`. Keep `BUSINESS_MODE=precommercial` and all 6 payment flags `false`.
