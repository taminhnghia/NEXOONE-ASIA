# TEST REPORT — NEXO ONE ASIA V5.2.0

- **Ngày kiểm thử**: `2026-12-24`
- **Môi trường**: Local workspace (`node v22.24.0`, `npm 10.9.9`, `Vitest 5.1.2`, `java: not found`, `NO_LOCAL_GIT`)

## 1. Kết quả tự động (ĐÃ CHẠY THỰC TẾ)

| Hạng mục | Lệnh / Công cụ | Kết quả | Trạng thái |
|---|---|---|---|
| Full Regression Suite | `npm run test:run` | **`26 passed \| 1 skipped (27 files)` · `323 passed \| 13 skipped (336 tests)`** (~13.45s) | `VERIFIED` |
| V5.2.0 Mega 31 Suite | `tests/v520-mega31.test.ts` | `5/5 passed` (V5.2.0 sync + `firestore.rules` deny-all, atomic concurrent rate limit/lock/lease/idempotency/dedup/TTL cleanup, fail-closed critical scope, Vercel Cron HTTP GET auth + 10 jobs, Upstash `OPTIONAL` + Sentry `CONFIGURED` + redaction) | `VERIFIED` |
| V5.1.0 Mega 30 & V5.0.0 Mega 27 | `tests/v510-mega30.test.ts`, `tests/v500-mega27.test.ts` | `5/5 passed` mỗi file (đã cập nhật hợp đồng `OPTIONAL` / `CONFIGURED`) | `VERIFIED` |
| Strict ESM/CJS Smoke Test (3 modes) | `node`, `node --no-experimental-require-module`, `npx tsx` `scripts/runtime-smoke-check.mjs` | `[RUNTIME_SMOKE_PASS] jose@4.15.9 (dual CJS+ESM), firebase-admin chain OK, health isolated, api=12/12` | `VERIFIED` |
| TypeScript & Production Build | `tsc --noEmit` & `compile_applet` | Exit code 0 (0 errors) | `VERIFIED` |
| Local Live Server Probes | `curl http://127.0.0.1:3000/api/*` | `/api/health` 200 (`V5.2.0`), `email_templates` 200 (`mail.nexoone.asia`), `GET automation_cron` & `POST email_webhook` 503 `SECRET_NOT_CONFIGURED`, `POST payment_webhook&provider=payos` 401 `PROVIDER_NOT_CONFIGURED`, unauth `email_inbox`/`automation_scheduler`/`readiness_summary`/`orders`/`leads` 401 | `VERIFIED` |
| Vercel Serverless Count | `find api -type f` | **`12/12`** files | `VERIFIED` |
| Firestore Emulator Rules | `tests/firestore.rules.test.ts` | `13 skipped` locally (`java: not found`; chạy trên GitHub Actions CI Java 21) | `PARTIAL` |
| Dependency Security Audit | `bun audit --audit-level=high` | Đã có trong `.github/workflows/ci.yml`; chưa thực thi cục bộ do thiếu `bun.lock` | `IMPLEMENTED` / `PARTIAL` |

## 2. Xác minh Live trên Vercel (`BLOCKED_OWNER_ACTION`)
- Cần chạy `bun install`, commit `bun.lock`, push `V5.2.0` lên `main` và xác nhận GitHub Actions xanh (`bun audit --audit-level=high` + 13 bài Firestore Emulator).
- Cần xác nhận live trên `https://nexoone.asia` cho PayOS, Resend (`mail.nexoone.asia`), Sentry event delivery và Vercel Cron (`0 2 * * *`).
