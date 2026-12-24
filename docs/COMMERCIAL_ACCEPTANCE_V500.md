# NEXO ONE ASIA — COMMERCIAL ACCEPTANCE REPORT (V5.0.0)

**Phiên bản:** `V5.0.0` · **Ngày kiểm định cục bộ:** `2026-12-24`
**Chế độ hiện tại:** `precommercial` (KHÓA toàn bộ 7 cổng thương mại và 6 cờ thanh toán)

> **Quy tắc đánh giá trung thực:** Chỉ gắn `VERIFIED` khi có bằng chứng chạy thực tế. Các hạng mục chỉ mới cấu hình env hoặc chỉ hoàn thành code mà chưa kiểm chứng trên hạ tầng live được gắn `IMPLEMENTED`, `PARTIAL`, `NOT_CONFIGURED` hoặc `BLOCKED_OWNER_ACTION`.

---

## 1. Ma trận 7 cổng mở thương mại (Commercial Launch Gates)

| Gate | Tên cổng | Trạng thái | Lý do / Điều kiện mở khóa |
|---|---|---|---|
| **G16** | Database Production Acceptance (Firebase Admin + Named DB + Rules + 13 Emulator Tests) | `BLOCKED_OWNER_ACTION` | Code & lazy init đã hoàn tất (`IMPLEMENTED`). Chờ owner nạp `FIREBASE_SERVICE_ACCOUNT_JSON` trên Vercel, push `bun.lock` để GitHub Actions chạy 13 Firestore Emulator tests và xác minh read/write thật. |
| **G17** | Live Deployment & Domain Acceptance (Vercel + Redirect 308 + 0 `ERR_REQUIRE_ESM`) | `BLOCKED_OWNER_ACTION` | Bản vá `firebase-admin@13.10.0` + isolated health + redirect 308 đã pass local (`IMPLEMENTED`). Chờ push V5.0.0 kèm `bun.lock` và xác minh live trên `nexoone.asia`. |
| **G18** | PayOS & Live Payment Acceptance (4 biến `PAYOS_*` + Webhook + Test thật nhỏ) | `BLOCKED_OWNER_ACTION` | 6/6 cờ thanh toán đang `false`. Chờ KYC PayOS, đủ 4 biến `PAYOS_*`, test giao dịch nhỏ & đối soát hoàn tiền. |
| **EMAIL** | Transactional Email Center (Resend + SPF/DKIM/DMARC + 18 Templates VI/EN) | `NOT_CONFIGURED` | Đã hoàn thiện 18 mẫu song ngữ VI/EN, chống XSS, idempotency 24h TTL và probe read-only. Chờ owner xác minh domain `nexoone.asia` trên Resend & nạp `EMAIL_PROVIDER_API_KEY` + `EMAIL_FROM`. |
| **LEGAL_TAX** | Pháp lý, Thuế & Hóa đơn điện tử GTGT | `BLOCKED_OWNER_ACTION` | Chờ xác nhận thông tin pháp nhân, mã số thuế, điều khoản sử dụng, chính sách hoàn tiền và đấu nối nhà cung cấp hóa đơn điện tử. |
| **SECURITY** | Audit bảo mật, RBAC, Rate-limit phân tán & Sentry | `PARTIAL` | RBAC, Zod validation, `firestore.rules`, zero-secret redaction, `ERR_REQUIRE_ESM` guard và pure-Node hooks Sentry/Upstash đã hoàn tất. Chờ push CI chạy `bun install --frozen-lockfile`, 13 Emulator tests và xác minh live Vercel. |
| **OWNER** | Phê duyệt cuối cùng của Chủ sở hữu (`taminhnghia.com@gmail.com`) | `BLOCKED_OWNER_ACTION` | Chờ ký duyệt Go-Live sau khi 6 cổng trên đều đạt `VERIFIED`. |

---

## 2. Kết quả kiểm thử cục bộ V5.0.0 (Bằng chứng thực)

- **Node.js:** `v22.24.0` · **npm:** `10.9.9`
- **Java:** không có trên máy workspace → 13 bài test Firestore Emulator skip cục bộ (phải chạy trên GitHub Actions Java 21).
- **Runtime Smoke Check (3 chế độ):**
  - `node scripts/runtime-smoke-check.mjs` → `PASS` (`jose@4.15.9` dual CJS+ESM, `firebase-admin@13.10.0`, health isolated, `api=12/12`)
  - `node --no-experimental-require-module scripts/runtime-smoke-check.mjs` → `PASS`
  - `npx tsx scripts/runtime-smoke-check.mjs` → `PASS`
- **Regression Suite (`npm run test:run`):**
  - Test Files: **`24 passed | 1 skipped (25)`**
  - Tests: **`313 passed | 13 skipped (326)`**
- **Build & Type-check:**
  - `compile_applet` (`npm run build`): `Build succeeded`
  - `lint_applet` (`tsc --noEmit`): `PASS` (0 errors)
- **Live Local Server Probes (`http://localhost:3000`):**
  - `GET /api/health` → HTTP `200`, `version: "V5.0.0"`, `databaseState: "NOT_CONFIGURED"`
  - `GET /api/health?probe=db` → HTTP `200`, `databaseState: "NOT_CONFIGURED"`
  - `GET /api/ops?action=email_templates` → HTTP `200`, `count: 18`
  - `GET /api/orders` (unauth) → HTTP `401` `UNAUTHENTICATED`
  - `GET /api/leads` (unauth) → HTTP `401` `UNAUTHENTICATED`
  - `POST /api/ops?action=readiness_test` (unauth) → HTTP `401` `UNAUTHENTICATED`

---

## 3. Nghiệm thu 11 trạng thái Order Lifecycle 360

Module `server/lib/orderLifecycle.ts` định nghĩa chính thức máy trạng thái:
`DRAFT` → `PENDING_PAYMENT` → `PAID` → `PROCESSING` → `FULFILLED` → `ACTIVE` → (`EXPIRED` / `CANCELLED` / `REFUND_PENDING` → `REFUNDED` / `FAILED`).
Mọi chuyển đổi trạng thái không hợp lệ bị chặn bởi `assertValidOrderTransition()`.

---

## 4. Điều kiện chuyển từ `precommercial` sang `commercial`

Chỉ thực hiện khi **TẤT CẢ 7 điều kiện** đạt `VERIFIED`:
1. GitHub Actions CI xanh 100% trên commit V5.0.0 (kèm `bun.lock` đã đồng bộ & 13/13 Emulator tests PASS).
2. `https://nexoone.asia/api/health`, `/api/ops`, `/api/orders`, `/api/leads` hết hoàn toàn lỗi HTTP 500 `ERR_REQUIRE_ESM`.
3. `https://www.nexoone.asia` chuyển hướng HTTP `308` về `https://nexoone.asia`.
4. Firebase Admin SDK probe trả về `CONNECTED_VERIFIED` trên đúng Named DB.
5. Resend xác minh SPF/DKIM/DMARC và gửi thử thành công tới hộp thư kiểm thử của chủ sở hữu.
6. PayOS/VNPay hoàn tất kiểm thử sandbox + giao dịch thật giá trị nhỏ + đối soát webhook checksum + hoàn tiền.
7. Hoàn thiện pháp lý/MST/hóa đơn GTGT và gỡ `<meta name="robots" content="noindex, nofollow" />` theo quyết định của chủ sở hữu.
