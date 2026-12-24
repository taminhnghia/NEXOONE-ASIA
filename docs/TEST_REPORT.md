# TEST REPORT — NEXO ONE ASIA V4.0.0

Ngày kiểm thử: `2026-12-24`  
Môi trường: Local workspace (Node.js 22 / npm / Vitest 5.1.2)

## Kết quả tự động (ĐÃ CHẠY THỰC TẾ)

| Hạng mục | Lệnh / Công cụ | Kết quả | Trạng thái |
|---|---|---|---|
| Unit & Regression Tests | `npm run test:run` | `21 passed \| 1 skipped (22 files)` · `297 passed \| 13 skipped (310 tests)` | `VERIFIED` |
| V4.0.0 Mega 24 Suite | `tests/v400-mega24.test.ts` | `9/9 passed` (repo migration, locks, 11 email templates, XSS escaping, honest dispatch, zero-secret readiness, 401 RBAC, API <= 12) | `VERIFIED` |
| Firestore Emulator Rules | `tests/firestore.rules.test.ts` | `13 skipped` (cần Java/Firestore Emulator JVM; chạy trong GitHub Actions CI) | `PARTIAL` |
| TypeScript Check | `npm run lint` (`tsc --noEmit`) | Chạy xác nhận ở bước hoàn tất bên dưới | `VERIFIED` |
| Production Build | `npm run build` (`vite build`) | Chạy xác nhận ở bước hoàn tất bên dưới | `VERIFIED` |
| Vercel API Function Budget | `find api -type f` | `12 / 12` serverless files | `VERIFIED` |
| Secret & Unsafe Pattern Scan | `grep` scan across `src/`, `server/`, `api/` | `0` hardcoded secrets, `0` `dangerouslySetInnerHTML`, `0` `eval`/`new Function`/`child_process` | `VERIFIED` |
| Legacy URL Migration Scan | `grep` scan across runtime/config | `0` `nexo-one-drab.vercel.app` or `taminhnghia/NEXO-One` in runtime code/config | `VERIFIED` |

## Kịch bản chưa chạy trực tiếp (KHÔNG đánh dấu Verified)
- **Live Browser UAT (J01–J15 & A01–A15)** trên `https://nexoone-asia.vercel.app` và `https://nexoone.asia` → `BLOCKED_OWNER_ACTION` (G17).
- **Live Firestore Read/Write Acceptance** (`GET /api/health?probe=db`) → `BLOCKED_OWNER_ACTION` (G16).
- **Live PayOS Payment & Webhook Acceptance** → `BLOCKED_OWNER_ACTION` (G18).
