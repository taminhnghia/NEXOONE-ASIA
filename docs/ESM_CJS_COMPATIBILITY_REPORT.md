# ESM / CJS COMPATIBILITY REPORT — NEXO ONE ASIA V4.0.2

## 1. Before Fix (`V4.0.1` — `FAILED`)

| Package | Version | Module Format | Consumer Call | Issue |
|---|---|---|---|---|
| `firebase-admin` | `14.7.0` | CJS `lib/` + ESM wrapper | `lib/utils/jwt.js:24`: `require("jwks-rsa")` | Loads CJS `jwks-rsa@4` |
| `jwks-rsa` | `4.1.0` | CommonJS (`src/index.js`) | `src/utils.js:1`: `const jose = require('jose')` | Calls `require()` on pure ESM package |
| `jose` | `6.3.1` | Pure ESM (`"type": "module"`) | `exports["."].default = "./dist/webapi/index.js"` | **NO `require` export condition** → `ERR_REQUIRE_ESM` |

Reproduced locally with:
```bash
node --no-experimental-require-module -e "import('firebase-admin/auth')"
# Error [ERR_REQUIRE_ESM]: require() of ES Module .../jose/dist/webapi/index.js
# from .../jwks-rsa/src/utils.js not supported.
```

*(Note: `firebase-admin/app` and `firebase-admin/firestore` both loaded cleanly even with `--no-experimental-require-module`.)*

## 2. After Fix (`V4.0.2` — `VERIFIED`)

| Package | Version | Module Format | Exports / Behavior |
|---|---|---|---|
| `firebase-admin` | `13.10.0` | Official Firebase LTS CJS + ESM | Uses `jwks-rsa@^3.1.0` |
| `jwks-rsa` | `3.2.2` | CommonJS (`engines.node: ">=14"`) | Uses `jose@^4.15.4` |
| `jose` | `4.15.9` | **Dual CJS + ESM** | `"import": "./dist/node/esm/index.js"`, `"require": "./dist/node/cjs/index.js"` |

## 3. Verification Matrix

| Check | Command | Result |
|---|---|---|
| ESM `import()` strict mode | `node --no-experimental-require-module scripts/runtime-smoke-check.mjs` | `PASS` |
| CJS `require()` strict mode | Inside `runtime-smoke-check.mjs` | `PASS` |
| Default Node 22 + `tsx` | `node scripts/runtime-smoke-check.mjs && npx tsx scripts/runtime-smoke-check.mjs` | `PASS` |
| All 12 Vercel API bundles (`esbuild` ESM + strict Node load) | `esbuild --platform=node --format=esm --packages=external` + `import()` | **12/12 `BUNDLE_OK`** |

## 4. Guardrails Preventing Regression
- `scripts/runtime-smoke-check.mjs` asserts:
  - `jose`'s `exports["."]` defines both `require` and `import` conditions.
  - `server/handlers/health.ts` has zero top-level imports of `firebaseAdmin`, `firebase-admin`, or `jose`.
  - `server/lib/firebaseAdmin.ts` has zero top-level runtime imports of `firebase-admin`.
  - Vercel `api/` function count stays `<= 12`.
- Added to `.github/workflows/ci.yml` so every future PR/push is blocked before Vercel deploy if `ERR_REQUIRE_ESM` returns.
