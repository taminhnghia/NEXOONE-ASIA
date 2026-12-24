# TEST REPORT — NEXO ONE ASIA V5.3.2

- **Ngày kiểm thử**: `2026-12-24`
- **Môi trường**: Local workspace (`node v22.24.0`, `npm 10.9.9`, `java: not found`, `NO_LOCAL_GIT`)

## 1. Kết quả tự động (ĐÃ CHẠY THỰC TẾ)

| Hạng mục | Lệnh / Công cụ | Kết quả | Trạng thái |
|---|---|---|---|
| Full Regression Suite | `npm run test:run` | **`28 passed \| 1 skipped (29 files)` · `332 passed \| 13 skipped (345 tests)`** (~14.29s) | `VERIFIED` |
| V5.3.2 Mega 32.2 Suite | `tests/v532-mega322.test.ts` | `4/4 passed` (PWA manifest/icons/iOS meta + `vite-plugin-pwa`, 10-role RBAC matrix & privilege-escalation guard, `401` on unauth `rbac_matrix` + `api=12/12`, Account Center / WorkspaceSwitcher / Command Search / Settings / 7-group Admin Nav) | `VERIFIED` |
| V5.3.0 Mega 32 & Prompt 32.1 Suite | `tests/v530-mega32.test.ts` | `5/5 passed` (8-step launch workflow, `safeInternalRedirectPath`, `OWNER_CONFIRMED` ≠ `VERIFIED`, `401` `commercial_approval`) | `VERIFIED` |
| Strict ESM/CJS Smoke Test (3 modes) | `node`, `node --no-experimental-require-module`, `npx tsx` `scripts/runtime-smoke-check.mjs` | `[RUNTIME_SMOKE_PASS] jose@4.15.9 (dual CJS+ESM), firebase-admin chain OK, health isolated, api=12/12` | `VERIFIED` |
| TypeScript Validation | `tsc --noEmit` (`lint_applet`) | Exit code 0 (0 errors) | `VERIFIED` |
| Production Build + PWA Bundle | `vite build` (`compile_applet`) | Exit code 0 — generated `dist/manifest.webmanifest` & `dist/sw.js` | `VERIFIED` |
| Local Live Server Probes | `curl http://127.0.0.1:3000/*` | `/api/health` `200` (`V5.3.2`, `precommercial`), `rbac_matrix` `401`, `commercial_approval` `401`, `automation_cron` `503`, `/pwa-192x192.png` `200`, `/apple-touch-icon.png` `200` | `VERIFIED` |
| Vercel Serverless Budget | `find api -type f` | **`12/12`** files | `VERIFIED` |
| Firestore Emulator Rules | `tests/firestore.rules.test.ts` | `13 skipped` locally (`java: not found`; chạy trên GitHub Actions CI Java 21) | `PARTIAL` |
| Dependency Security Audit | `bun audit --audit-level=high` | Đã tích hợp trong `.github/workflows/ci.yml`; chưa thực thi cục bộ do thiếu `.git`/`bun.lock` | `IMPLEMENTED` / `PARTIAL` |

## 2. Xác minh cần chủ sở hữu thực hiện trên Live (`BLOCKED_OWNER_ACTION`)
- Push `V5.3.2` lên `main` và xác nhận GitHub Actions CI xanh (`bun audit --audit-level=high` + 13 bài Firestore Emulator).
- Kiểm tra cài đặt App (PWA) thực tế trên Android Chrome & iPhone Safari tại `https://nexoone.asia`.
- Xác minh thủ công toàn bộ luồng Auth (đăng ký, Google, xác thực email, quên mật khẩu, đăng xuất đa tab, nút Back) trên bản live.
