# TEST REPORT — NEXO ONE ASIA V5.0.0

- **Ngày kiểm thử**: `2026-12-24`
- **Môi trường**: Local workspace (`node v22.24.0`, `npm 10.9.9`, `Vitest 5.1.2`, `java: not found`, `NO_LOCAL_GIT`)

## 1. Kết quả tự động (ĐÃ CHẠY THỰC TẾ)

| Hạng mục | Lệnh / Công cụ | Kết quả | Trạng thái |
|---|---|---|---|
| Full Regression Suite | `npm run test:run` | **`24 passed \| 1 skipped (25 files)` · `313 passed \| 13 skipped (326 tests)`** (~11.11s) | `VERIFIED` |
| V5.0.0 Mega 27 Suite | `tests/v500-mega27.test.ts` | `5/5 passed` (V5.0.0 sync + `firebase-admin@13.x` + `api<=12`, 18 bilingual XSS-safe email templates, 11-state Order Lifecycle, Upstash/Sentry fallbacks, 15 readiness cards zero-secret & env-only != `VERIFIED`) | `VERIFIED` |
| Strict ESM/CJS Smoke Test (3 modes) | `node`, `node --no-experimental-require-module`, `npx tsx` `scripts/runtime-smoke-check.mjs` | `[RUNTIME_SMOKE_PASS] jose@4.15.9 (dual CJS+ESM), firebase-admin chain OK, health isolated, api=12/12` | `VERIFIED` |
| TypeScript & Production Build | `tsc --noEmit` & `compile_applet` (`npm run build`) | Exit code 0 (0 errors) | `VERIFIED` |
| Local Live Server Probes | `curl http://localhost:3000/api/*` | `/api/health` 200 (`V5.0.0`), `/api/health?probe=db` 200 (`NOT_CONFIGURED`), `/api/ops?action=email_templates` 200 (`count: 18`), unauth `/api/orders`, `/api/leads`, `POST /api/ops?action=readiness_test` 401 `UNAUTHENTICATED` | `VERIFIED` |
| Dependency Chain | `npm ls jose jwks-rsa firebase-admin --all` | `firebase-admin@13.10.0` → `jwks-rsa@3.2.2` → `jose@4.15.9` | `VERIFIED` |
| Vercel Serverless Count | `find api -type f` | **`12/12`** files | `VERIFIED` |
| Firestore Emulator Rules | `tests/firestore.rules.test.ts` | `13 skipped` locally (`java: not found`; chạy tự động trong GitHub Actions CI Java 21) | `PARTIAL` |
| Dependency Security Audit | `npm audit` / `bun audit` | Chưa chạy được tại workspace (`ENOLOCK` — cần chạy với `bun.lock` trên máy owner / CI) | `PARTIAL` |

## 2. Xác minh Live trên Vercel (`BLOCKED_OWNER_ACTION`)
- Chưa push `V5.0.0` từ workspace lên `https://github.com/taminhnghia/NEXOONE-ASIA`.
- Sau khi chạy `bun install` (cập nhật `bun.lock`), push nhánh `main` và xác nhận GitHub Actions xanh (bao gồm 13 bài test Firestore Emulator), cần chạy bộ live probe trong `docs/PRODUCTION_SETUP_V500.md` và xác nhận Runtime Logs **không còn `ERR_REQUIRE_ESM`**.

