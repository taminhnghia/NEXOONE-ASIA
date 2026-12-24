# NEXO ONE ASIA — SECURITY AUDIT (V5.0.0)

**Phiên bản:** `V5.0.0` · **Phạm vi:** Backend Serverless (12/12 files), Firebase Rules, Auth/RBAC, Email XSS, Order Lifecycle, Dependency Chain, Env & Logging.

---

## 1. Dependency Chain & ESM/CJS Hardening

| Gói | Phiên bản V5.0.0 | Trạng thái | Ghi chú |
|---|---|---|---|
| `firebase-admin` | `13.10.0` | `VERIFIED` | Ghim phiên bản tương thích CommonJS/ESM, tránh regression từ `14.7.0` |
| `jwks-rsa` | `3.2.2` | `VERIFIED` | Kéo `jose@4.15.9` hỗ trợ dual CJS+ESM |
| `jose` | `4.15.9` | `VERIFIED` | Kiểm chứng bằng `node --no-experimental-require-module` |

**Lưu ý kiểm tra lỗ hổng (`npm audit`):** Workspace hiện không chứa `package-lock.json` (CI chuẩn dùng `bun.lock`). Chạy `bun audit` / `npm audit` sau khi đồng bộ lockfile trên máy chủ sở hữu hoặc GitHub Actions trước khi Go-Live.

---

## 2. Kiểm soát xác thực & phân quyền (Auth & RBAC)

- **Owner / Super Admin:** `taminhnghia.com@gmail.com` — bắt buộc `emailVerified == true` cả ở Client (`AuthContext.tsx`), Server (`server/lib/auth.ts`) và `firestore.rules`.
- **Fail-closed mặc định:** Mọi endpoint nghiệp vụ (`/api/orders`, `/api/leads`, `/api/quotes`, `/api/tickets`, `/api/ops` mutating & `readiness_test`) trả về HTTP `401 UNAUTHENTICATED` khi thiếu/sai ID token.
- **Role escalation protection:** Client không thể tự nâng quyền `role` hoặc `super_admin`.
- **Readiness probes an toàn:** `POST /api/ops?action=readiness_test` yêu cầu quyền admin, chỉ kiểm tra trong danh sách allowlist 15 khóa, **không** gửi email thật, **không** tạo thanh toán thật, **không** ghi dữ liệu production.

---

## 3. Zero-Secret & Error Redaction

- Không hardcode API keys, private keys, service account JSON hoặc webhook secret trong source code.
- Lỗi chưa bắt được ghi log theo cấu trúc JSON (`api_unhandled_error`) chỉ gồm `requestId`, `code` và thông điệp đã lọc — không bao giờ trả stack trace hoặc env values về HTTP response.
- Hook `reportServerErrorToSentry()` trong `server/lib/monitoring.ts` chỉ gửi metadata đã lọc (`requestId`, `route`, `code`, `message`) qua `fetch()` khi có `SENTRY_DSN`.
- Env var existence **không** bao giờ được nâng thành `VERIFIED` trên `/admin/production-readiness`.

---

## 4. Chống XSS, Replay & Gian lận giao dịch

- **Email Templates (18 mẫu song ngữ VI/EN):** Tất cả biến nội suy đi qua `escapeHtml()` trong `renderEmailTemplate()`.
- **Email Idempotency:** Deduplication TTL 24 giờ tránh gửi lặp giao dịch.
- **Order Lifecycle 360:** Kiểm soát chuyển đổi hợp lệ giữa 11 trạng thái (`assertValidOrderTransition`).
- **Pre-commercial Payment Lock:** Toàn bộ 6 cờ thanh toán (`PAYMENT_ENABLED`, `LIVE_PAYMENT_ENABLED`, `PAYMENT_SANDBOX_ENABLED`, `AUTO_REFUND_ENABLED`, `REAL_PAYOUT_ENABLED`, `AUTO_SETTLEMENT_ENABLED`) khóa cứng ở `false`.
- **Honeypot & Input Validation:** `/api/contact` lọc bot bằng honeypot; các API nghiệp vụ validate payload bằng `zod`.

---

## 5. Rủi ro còn mở (Cần đóng trước khi Go-Live)

1. **`BLOCKED_OWNER_ACTION` — 13 Firestore Emulator Tests:** Cần chạy trên GitHub Actions (Java 21) sau khi commit `bun.lock`.
2. **`BLOCKED_OWNER_ACTION` — Live Vercel Probe:** Xác nhận 0 lỗi `ERR_REQUIRE_ESM` sau khi push V5.0.0 lên `main`.
3. **`PARTIAL` — Distributed Rate Limiting:** Đã có hook `checkDistributedRateLimit()` cho Upstash Redis; hiện đang fallback in-memory trên từng serverless instance cho tới khi nạp `UPSTASH_REDIS_REST_URL` & `UPSTASH_REDIS_REST_TOKEN`.
4. **`NOT_CONFIGURED` — Sentry Live Alerting:** Cần nạp `SENTRY_DSN` trên Vercel để nhận cảnh báo lỗi thời gian thực.
5. **`PARTIAL` — Dependency Security Audit:** Cần chạy audit trên lockfile canonical (`bun.lock`) trong CI.
