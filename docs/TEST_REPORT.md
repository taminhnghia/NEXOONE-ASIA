# TEST REPORT — NEXO ONE ASIA V4.0.1

- **Ngày kiểm thử**: `2026-12-24`
- **Commit SHA local**: `NO_LOCAL_GIT` (workspace AI Studio không chứa thư mục `.git`; cần ghi nhận SHA thực tế khi push lên `taminhnghia/NEXOONE-ASIA`)
- **Môi trường**: Local workspace (`node v22.24.0`, `npm 10.9.9`, `Vitest 5.1.2`, `java: not found`)

## 1. Kết quả tự động (ĐÃ CHẠY THỰC TẾ)

| Hạng mục | Lệnh / Công cụ | Kết quả | Trạng thái |
|---|---|---|---|
| Full Regression Suite | `npm run test:run` | `22 passed \| 1 skipped (23 files)` · `303 passed \| 13 skipped (316 tests)` (~13.00s) | `VERIFIED` |
| V4.0.1 Mega 25 Suite | `tests/v401-mega25.test.ts` | `6/6 passed` (version V4.0.1, `engines.node >=22`, `www` redirect, `api <= 12`, 12 cards zero-secret, 7-gate launch lock, email dedupe, safe probes, HTTP 401 RBAC) | `VERIFIED` |
| V4.0.0 Mega 24 Suite | `tests/v400-mega24.test.ts` | `9/9 passed` (updated to assert 7 unified launch gates) | `VERIFIED` |
| Firestore Emulator Rules | `tests/firestore.rules.test.ts` | `13 skipped` locally (`java: not found`; bắt buộc chạy trong GitHub Actions CI) | `PARTIAL` |
| Vercel API Function Budget | `find api -type f` | `12 / 12` serverless files | `VERIFIED` |
| Dependency Audit | `npm audit --omit=dev` | `ENOLOCK` (không có `package-lock.json` trong workspace; cần chạy trên repo local có lockfile) | `PARTIAL` |
| Static Safety Scan | `grep` scan across `src/`, `server/`, `api/`, `server.ts` | `CLEAN_STATIC_SCAN` (`0` unsafe HTML/eval/child_process patterns) | `VERIFIED` |

## 2. Kết quả Probe Live Thực Tế (Trước khi push V4.0.1)

| URL / Endpoint | Phản hồi thực tế | Trạng thái |
|---|---|---|
| `GET https://nexoone-asia.vercel.app/` | `HTTP/2 200` · có `<meta name="robots" content="noindex, nofollow" />` | `VERIFIED` |
| `GET https://nexoone.asia/` | `HTTP/2 200` · có `<meta name="robots" content="noindex, nofollow" />` | `VERIFIED` |
| `GET https://www.nexoone.asia/` | `HTTP/2 200` (chưa redirect 308 → đã thêm rule redirect trong `vercel.json`) | `PARTIAL` |
| `GET https://nexoone.asia/domains` | `HTTP/2 200` (SPA rewrite hoạt động) | `VERIFIED` |
| `GET https://nexoone.asia/api/config/public` | `HTTP 200` (đang chạy `V4.0.0`) | `VERIFIED` |
| `GET https://nexoone.asia/api/domain-check?domain=google.com` | `HTTP 200` (RDAP/DoH live) | `VERIFIED` |
| `GET https://nexoone.asia/api/auth/facebook/status` | `HTTP 200` | `VERIFIED` |
| `GET https://nexoone.asia/api/health`, `/api/ops`, `/api/leads`, `/api/orders` | `HTTP 500 FUNCTION_INVOCATION_FAILED` (nghi do thiếu `engines.node >=22` cho `firebase-admin@14.7.0`; đã vá `package.json`, cần push V4.0.1 & kiểm tra Vercel logs) | `FAILED` |

## 3. Hạng mục chưa xác minh live (KHÔNG đánh dấu Verified)
- **Live Browser UAT (J01–J15 & A01–A15)** sau khi vá HTTP 500 API → `BLOCKED_OWNER_ACTION` (G17).
- **Live Firestore Read Probe** (`GET /api/health?probe=db` trên Vercel) → `BLOCKED_OWNER_ACTION` (G16).
- **Live PayOS & Webhook** → `BLOCKED_OWNER_ACTION` (G18).
- **GitHub Actions CI & 13 Firestore Emulator Tests** trên commit V4.0.1 → `BLOCKED_OWNER_ACTION`.
