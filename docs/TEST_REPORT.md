# TEST REPORT — NEXO ONE ASIA V4.0.2

- **Ngày kiểm thử**: `2026-12-24`
- **Môi trường**: Local workspace (`node v22.24.0`, `npm 10.9.9`, `Vitest 5.1.2`, `java: not found`, `NO_LOCAL_GIT`)

## 1. Kết quả tự động (ĐÃ CHẠY THỰC TẾ)

| Hạng mục | Lệnh / Công cụ | Kết quả | Trạng thái |
|---|---|---|---|
| Full Regression Suite | `npm run test:run` | **`23 passed \| 1 skipped (24 files)` · `308 passed \| 13 skipped (321 tests)`** (~10.38s) | `VERIFIED` |
| V4.0.2 Mega 26 Suite | `tests/v402-mega26.test.ts` | `5/5 passed` (dual CJS+ESM `jose@4`, `/api/health` isolation, lazy `firebaseAdmin`, 401 on `/api/ops` `/api/orders` `/api/leads`, 7 gates locked) | `VERIFIED` |
| Strict ESM/CJS Smoke Test | `node --no-experimental-require-module scripts/runtime-smoke-check.mjs` | `[RUNTIME_SMOKE_PASS] jose@4.15.9 (dual CJS+ESM), firebase-admin chain OK, health isolated, api=12/12` | `VERIFIED` |
| 12 Serverless Bundle Load | `esbuild` ESM + `node --no-experimental-require-module` import | **`12/12 BUNDLE_OK`** | `VERIFIED` |
| TypeScript & Production Build | `tsc --noEmit` & `vite build` | Exit code 0 (0 errors) | `VERIFIED` |
| Firestore Emulator Rules | `tests/firestore.rules.test.ts` | `13 skipped` locally (`java: not found`; chạy tự động trong GitHub Actions CI) | `PARTIAL` |
| Dependency Audit | `npm audit --omit=dev` | Chưa chạy được tại workspace (`ENOLOCK` — cần chạy với lockfile committed) | `PARTIAL` |

## 2. Xác minh Live trên Vercel (`BLOCKED_OWNER_ACTION`)
- Chưa push `V4.0.2` từ workspace lên `https://github.com/taminhnghia/NEXOONE-ASIA`.
- Sau khi push và cập nhật `bun.lock` (`bun install`), cần kiểm tra lại toàn bộ endpoint trong `docs/PRODUCTION_RUNTIME_VERIFICATION.md` và xác nhận Runtime Logs **không còn `ERR_REQUIRE_ESM`**.
