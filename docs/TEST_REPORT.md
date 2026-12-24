# TEST REPORT — NEXO ONE ASIA V5.1.0

- **Ngày kiểm thử**: `2026-12-24`
- **Môi trường**: Local workspace (`node v22.24.0`, `npm 10.9.9`, `Vitest 5.1.2`, `java: not found`, `NO_LOCAL_GIT`)

## 1. Kết quả tự động (ĐÃ CHẠY THỰC TẾ)

| Hạng mục | Lệnh / Công cụ | Kết quả | Trạng thái |
|---|---|---|---|
| Full Regression Suite | `npm run test:run` | **`25 passed \| 1 skipped (26 files)` · `318 passed \| 13 skipped (331 tests)`** (~11.37s) | `VERIFIED` |
| V5.1.0 Mega 30 Suite | `tests/v510-mega30.test.ts` | `5/5 passed` (V5.1.0 sync + `mail.nexoone.asia` + cron + `bun audit` + `api<=12`, Svix HMAC raw-body + replay + dedup + 9 events + attachment guard, `CRON_SECRET` + 10 safe jobs + 401, Sentry DSN + redaction + scoped rate-limit policies, 18 Readiness 2.0 cards zero-secret & 401 `email_inbox`) | `VERIFIED` |
| V5.0.0 Mega 27 Suite | `tests/v500-mega27.test.ts` | `5/5 passed` (đã đồng bộ `V5.1.0` & 18 thẻ Readiness) | `VERIFIED` |
| Strict ESM/CJS Smoke Test (3 modes) | `node`, `node --no-experimental-require-module`, `npx tsx` `scripts/runtime-smoke-check.mjs` | `[RUNTIME_SMOKE_PASS] jose@4.15.9 (dual CJS+ESM), firebase-admin chain OK, health isolated, api=12/12` | `VERIFIED` |
| TypeScript & Production Build | `tsc --noEmit` & `compile_applet` (`npm run build`) | Exit code 0 (0 errors) | `VERIFIED` |
| Local Live Server Probes | `curl http://127.0.0.1:3000/api/*` | `/api/health` 200 (`V5.1.0`), `/api/health?probe=db` 200 (`NOT_CONFIGURED`), `/api/ops?action=email_templates` 200 (`verifiedDomain: "mail.nexoone.asia"`), `/api/ops?action=automation_templates` 200, unauth `email_inbox`/`automation_scheduler`/`/api/orders`/`/api/leads`/`readiness_test` **401**, `automation_cron` & `email_webhook` **503 `SECRET_NOT_CONFIGURED`** | `VERIFIED` |
| Dependency Chain | `npm ls jose jwks-rsa firebase-admin --all` | `firebase-admin@13.10.0` → `jwks-rsa@3.2.2` → `jose@4.15.9` | `VERIFIED` |
| Vercel Serverless Count | `find api -type f` | **`12/12`** files | `VERIFIED` |
| Firestore Emulator Rules | `tests/firestore.rules.test.ts` | `13 skipped` locally (`java: not found`; chạy tự động trong GitHub Actions CI Java 21) | `PARTIAL` |
| Dependency Security Audit | `bun audit --audit-level=high` | Đã cấu hình trong `.github/workflows/ci.yml`; chưa thực thi cục bộ (thiếu `bun.lock`) | `IMPLEMENTED` / `PARTIAL` |

## 2. Xác minh Live trên Vercel (`BLOCKED_OWNER_ACTION`)
- Chưa push `V5.1.0` từ workspace lên `https://github.com/taminhnghia/NEXOONE-ASIA`.
- Sau khi chạy `bun install`, commit `bun.lock`, push `main` và xác nhận GitHub Actions CI xanh (`bun audit --audit-level=high` + 13 bài Firestore Emulator), cần thực hiện live probe trên `https://nexoone.asia` và lưu bằng chứng độc lập cho PayOS & Resend (`mail.nexoone.asia`).
