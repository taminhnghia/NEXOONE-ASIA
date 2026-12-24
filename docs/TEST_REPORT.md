# TEST REPORT — NEXO ONE ASIA V5.3.0

- **Ngày kiểm thử**: `2026-12-24`
- **Môi trường**: Local workspace (`node v22.24.0`, `npm 10.9.9`, `java: not found`, `NO_LOCAL_GIT`)

## 1. Kết quả tự động (ĐÃ CHẠY THỰC TẾ)

| Hạng mục | Lệnh / Công cụ | Kết quả | Trạng thái |
|---|---|---|---|
| Full Regression Suite | `npm run test:run` | **`27 passed \| 1 skipped (28 files)` · `328 passed \| 13 skipped (341 tests)`** (~12.50s) | `VERIFIED` |
| V5.3.0 Mega 32 & Prompt 32.1 Suite | `tests/v530-mega32.test.ts` | `5/5 passed` (V5.3.0 sync + 5 modes + `api=12/12` + `robots.txt` + `AccountMenu`/`PortalLayout` logout, `safeInternalRedirectPath` anti-open-redirect, 8-step Controlled Launch blocking premature `REQUEST_COMMERCIAL`, `401` on unauth `commercial_approval`, `OWNER_CONFIRMED` ≠ `VERIFIED`) | `VERIFIED` |
| Strict ESM/CJS Smoke Test (3 modes) | `node`, `node --no-experimental-require-module`, `npx tsx` `scripts/runtime-smoke-check.mjs` | `[RUNTIME_SMOKE_PASS] jose@4.15.9 (dual CJS+ESM), firebase-admin chain OK, health isolated, api=12/12` | `VERIFIED` |
| TypeScript & Production Build | `tsc --noEmit` & `compile_applet` | Exit code 0 (0 errors) | `VERIFIED` |
| Local Live Server Probes | `curl http://127.0.0.1:3000/api/*` | `/api/health` `200` (`V5.3.0`, `precommercial`), `GET/POST commercial_approval` `401`, `GET automation_cron` `503`, `POST email_webhook&provider=resend` `503`, `POST payment_webhook&provider=payos` `401`, unauth `email_inbox`/`orders`/`leads` `401` | `VERIFIED` |
| Vercel Serverless Count | `find api -type f` | **`12/12`** files | `VERIFIED` |
| Firestore Emulator Rules | `tests/firestore.rules.test.ts` | `13 skipped` locally (`java: not found`; chạy trên GitHub Actions CI Java 21) | `PARTIAL` |
| Dependency Security Audit | `bun audit --audit-level=high` | Đã tích hợp trong `.github/workflows/ci.yml`; chưa thực thi cục bộ do thiếu `.git`/`bun.lock` | `IMPLEMENTED` / `PARTIAL` |

## 2. Xác minh Live trên Vercel (`BLOCKED_OWNER_ACTION`)
- Push `V5.3.0` lên `main` và xác nhận GitHub Actions CI xanh (`bun audit --audit-level=high` + 13 bài Firestore Emulator).
- Kiểm tra live trên `https://nexoone.asia`: nút **Đăng xuất / Logout** trên Admin/Partner/Workspace/Account, `/api/health?probe=db`, PayOS, Resend (`mail.nexoone.asia`), Sentry event delivery và Vercel Cron (`0 2 * * *`).
