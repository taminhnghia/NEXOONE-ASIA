# PRODUCTION READINESS — NEXO ONE ASIA V5.0.0

- **Ngày cập nhật**: `2026-12-24`
- **Baseline**: `V4.0.2` → **Release**: `V5.0.0 Commercial Production Ready`
- **Trạng thái tổng thể**: **`PARTIAL` — `BLOCKED_OWNER_ACTION` (Commercial Launch Lock Active)**
- **Firebase Project / Named DB**: `aqueous-zephyr-v4cnq` / `ai-studio-nexoone-8bb0a5f8-bc10-4757-babf-f06e6b37df91`

## 1. Unified 7-Gate Commercial Launch Control

Hệ thống thực thi `evaluateCommercialLaunchGates()` fail-closed: `canActivateCommercial` chỉ chuyển `true` khi **cả 7 cổng bắt buộc** đạt `VERIFIED`.

| Cổng | Nội dung | Bắt buộc | Trạng thái | Lý do chặn hiện tại |
|---|---|---|---|---|
| `G16` | Database Production Acceptance (Named Firestore DB) | Có | `BLOCKED_OWNER_ACTION` | Thiếu `FIREBASE_SERVICE_ACCOUNT_JSON` trên Vercel Production & chưa xác minh `READ_VERIFIED` live. |
| `G17` | Live Deployment & Domain Acceptance | Có | `IMPLEMENTED` / `BLOCKED_OWNER_ACTION` | Đã vá `ERR_REQUIRE_ESM` (`firebase-admin@13.10.0` → `jose@4.15.9`) & redirect 308 `www`; chờ push kèm `bun.lock` và xác minh live. |
| `G18` | PayOS & Live Payment Acceptance | Có | `BLOCKED_OWNER_ACTION` | Giữ `PAYMENT_ENABLED=false` và `LIVE_PAYMENT_ENABLED=false` chờ KYC, 4 biến `PAYOS_*`, webhook và giao dịch test nhỏ. |
| `EMAIL` | Transactional Email (Resend + SPF/DKIM/DMARC) | Có | `NOT_CONFIGURED` | Thiếu `EMAIL_PROVIDER_API_KEY` và `EMAIL_FROM` + chưa xác minh DNS domain `nexoone.asia`. |
| `LEGAL_TAX` | Legal, Privacy & E-Invoice / VAT Approval | Có | `BLOCKED_OWNER_ACTION` | Chờ luật sư duyệt điều khoản/bảo mật/hoàn tiền và kế toán duyệt VAT/hóa đơn điện tử. |
| `SECURITY` | Security & Signing Secrets Acceptance | Có | `BLOCKED_OWNER_ACTION` | Chưa xác nhận `SESSION_SECRET` / `ORDER_RECEIPT_SECRET` / `WEBHOOK_SIGNING_SECRET` trên Vercel Production & audit lockfile trên CI. |
| `OWNER` | Explicit Owner Launch Approval | Có | `BLOCKED_OWNER_ACTION` | Chủ sở hữu chỉ ký duyệt sau khi đủ 6 cổng trên đạt `VERIFIED`. |

## 2. Trạng thái kỹ thuật nổi bật V5.0.0
- **15 thẻ tích hợp độc lập** tại `/admin/production-readiness` kèm nút **Kiểm tra kết nối an toàn** (`POST /api/ops?action=readiness_test`, HTTP 401 khi chưa đăng nhập, zero secret leaked, không bao giờ báo `VERIFIED` chỉ từ env var).
- **Email Center**: **18 mẫu song ngữ VI/EN** HTML-escaped, ưu tiên Resend, chống gửi lặp qua `idempotencyKey` (TTL 24h), probe đọc `GET /domains` không gửi email thật.
- **Order Lifecycle 360**: 11 trạng thái chuẩn (`server/lib/orderLifecycle.ts`).
- **Monitoring**: Pure-Node optional hooks cho Sentry & Upstash Redis (`server/lib/monitoring.ts`).
- **Khóa an toàn**: `BUSINESS_MODE=precommercial`, `<meta name="robots" content="noindex, nofollow" />`, toàn bộ 6 cờ thanh toán = `false`, `api/` = `12/12`.

