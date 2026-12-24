# SỔ TAY VẬN HÀNH (OPERATIONAL RUNBOOK) — V5.0.0

**Hệ thống:** NEXO ONE ASIA (`https://nexoone.asia`)
**Chủ sở hữu kỹ thuật / Super Admin:** `taminhnghia.com@gmail.com`

---

## 1. Kiểm tra sức khỏe định kỳ

| Endpoint / Trang | Mục đích | Kỳ vọng chuẩn |
|---|---|---|
| `GET /api/health` | Liveness cô lập (không tải Firebase Admin / Jose) | HTTP `200`, `version: "V5.0.0"`, `liveness: "healthy"` |
| `GET /api/health?probe=db` | Kiểm tra cấu hình & kết nối Named Firestore DB | HTTP `200` (`NOT_CONFIGURED` nếu chưa nạp env; `CONNECTED_VERIFIED` khi đã kết nối) |
| `GET /api/ops?action=email_templates` | Kiểm tra registry 18 mẫu email | HTTP `200`, `count: 18` |
| `/admin/production-readiness` | Trung tâm 15 thẻ kiểm định (chỉ admin) | Không lộ secret, không báo `VERIFIED` chỉ từ env var |

---

## 2. Xử lý sự cố thường gặp

### A. Lỗi HTTP 500 `ERR_REQUIRE_ESM` trên Vercel
1. Mở Vercel Function Logs, tìm `requestId` và module gây lỗi.
2. Chạy cục bộ: `node --no-experimental-require-module scripts/runtime-smoke-check.mjs`.
3. Xác nhận `npm ls jose jwks-rsa firebase-admin --all` hiển thị `firebase-admin@13.10.0` → `jwks-rsa@3.2.2` → `jose@4.15.9`.
4. Kiểm tra `bun.lock` đã đồng bộ bằng `bun install` trước khi push.

### B. Lỗi `SERVER_DB_NOT_CONFIGURED` / `CONNECTED_FAILED`
1. Kiểm tra Vercel Environment Variables có đủ `FIREBASE_SERVICE_ACCOUNT_JSON` (hoặc `CLIENT_EMAIL` + `PRIVATE_KEY`), `FIREBASE_PROJECT_ID=aqueous-zephyr-v4cnq`, `FIREBASE_DATABASE_ID=ai-studio-nexoone-8bb0a5f8-bc10-4757-babf-f06e6b37df91`.
2. Kiểm tra JSON 1 dòng không bị mất ký tự `\n` trong `private_key`.
3. Kiểm tra IAM của Service Account có quyền truy cập Firestore trên Named DB.

### C. Lỗi Webhook / Trạng thái đơn hàng bất thường
1. Đối chiếu trạng thái đơn theo 11 trạng thái chuẩn (`server/lib/orderLifecycle.ts`).
2. Không sửa trực tiếp trạng thái `PAID`/`REFUNDED` trong Firestore nếu chưa có mã giao dịch ngân hàng đối soát.
3. Nếu nghi ngờ lỗi hệ thống thanh toán, đặt ngay `PAYMENT_ENABLED=false` và `LIVE_PAYMENT_ENABLED=false` trên Vercel rồi Redeploy.

### D. Lỗi gửi Email giao dịch
1. Kiểm tra Resend Dashboard (Deliverability / Bounces / Complaints).
2. Xác minh DNS SPF/DKIM/DMARC cho `nexoone.asia`.
3. Kiểm tra idempotency key (TTL 24h) nếu khách hàng báo chưa nhận email.

---

## 3. Giám sát & Cảnh báo (Tùy chọn)

- **Sentry (`SENTRY_DSN`):** Khi nạp biến môi trường, các lỗi nghiêm trọng phía server sẽ được gửi qua `reportServerErrorToSentry()` kèm `requestId` (không kèm secret).
- **Upstash Redis (`UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`):** Kích hoạt rate-limit phân tán; tự động fallback về bộ nhớ cục bộ nếu tạm ngắt kết nối.

---

## 4. Liên hệ & Escalation

1. Tạm khóa cờ thanh toán nếu có rủi ro tài chính.
2. Thu thập `requestId`, timestamp UTC, endpoint và status code (tuyệt đối không gửi secret/token vào ticket).
3. Thực hiện quy trình khôi phục tại `docs/ROLLBACK_PLAN_V500.md`.
