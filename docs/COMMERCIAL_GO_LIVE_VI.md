# Lộ Trình Go-Live Thương Mại — NEXO ONE ASIA (`V5.1.0`)

Hiện tại nền tảng đang khóa an toàn ở chế độ **`BUSINESS_MODE=precommercial`** (`<meta name="robots" content="noindex, nofollow" />`, cả 6 payment flags đều `false`). **Không** tự ý mở thương mại khi chưa hoàn tất 7 cổng kiểm soát bên dưới.

## 1. Điều Kiện Bắt Buộc Của 7 Cổng Thương Mại

| Cổng | Nội dung | Điều kiện mở khóa |
|---|---|---|
| `G16` | Firebase Admin & Firestore Named DB Production | `/api/health?probe=db` trả `READ_VERIFIED` (hoặc `WRITE_VERIFIED`), IAM đúng, backup đã bật |
| `G17` | Release Acceptance `V5.1.0` & CI | `bun.lock` đã commit, GitHub Actions CI XANH (build + `bun audit --audit-level=high` + 13 bài Firestore Emulator) |
| `G18` | PayOS Live Verification | Bằng chứng độc lập: thanh toán đơn thật giá trị nhỏ, webhook HMAC khớp số tiền/đơn hàng, đối soát khớp & hoàn tiền thử (nếu áp dụng) |
| `EMAIL` | Resend `mail.nexoone.asia` + Webhook | `EMAIL_PROVIDER_API_KEY`, `EMAIL_FROM`, `EMAIL_REPLY_TO`, `RESEND_WEBHOOK_SECRET` hoạt động live; gửi/nhận + webhook HTTP `200` xác nhận |
| `LEGAL_TAX` | Pháp lý, Thuế & Hóa đơn điện tử | Doanh nghiệp, điều khoản, chính sách bảo mật/hoàn tiền, thông tin thuế & đối tác HĐĐT hợp lệ |
| `SECURITY` | Bảo mật Production | Đã kiểm toán dependency (`bun audit`), xoay khóa nếu từng lộ, Upstash Redis & Sentry live, RLS/Firestore Rules đã kiểm thử |
| `OWNER` | Phê duyệt cuối của Owner | `taminhnghia.com@gmail.com` (`emailVerified == true`) ký xác nhận kích hoạt từng payment flag |

## 2. Thứ Tự Triển Khai Khuyến Nghị

1. **Bước 1 — Đồng bộ Git & CI:** Chạy `bun install`, commit `bun.lock`, push `V5.1.0` lên `main`, xác nhận CI xanh.
2. **Bước 2 — Hoàn thiện Env Vercel:** `FIREBASE_SERVICE_ACCOUNT_JSON`, `SESSION_SECRET`, `ORDER_RECEIPT_SECRET`, `WEBHOOK_SIGNING_SECRET`, `EMAIL_PROVIDER_API_KEY`, `EMAIL_FROM`, `EMAIL_REPLY_TO`, `RESEND_WEBHOOK_SECRET`, `CRON_SECRET`, `UPSTASH_REDIS_REST_*`, `SENTRY_DSN`, kiểm tra lại bộ 4 biến PayOS.
3. **Bước 3 — Kiểm thử Live Độc lập:** Chạy UAT Google Login, đặt đơn, PayOS webhook, Resend gửi/nhận/webhook, Cron thủ công, kiểm tra Sentry & Upstash.
4. **Bước 4 — Hoàn tất Pháp lý & Vận hành:** Chốt `LEGAL_TAX`, sao lưu Firestore định kỳ, trực hộp thư `EMAIL_REPLY_TO`.
5. **Bước 5 — Mở cổng theo giai đoạn:** Chuyển `BUSINESS_MODE` sang `commercial` có kiểm soát, bật `<meta name="robots" content="index, follow" />` và mở từng payment flag sau khi có phê duyệt của Owner.

## 3. Kế Hoạch Rollback Nhanh

- Đặt lại `BUSINESS_MODE=precommercial` và tắt các payment flags trên Vercel → redeploy.
- Hoặc **Rollback** deployment trước đó trong **Vercel → Deployments**.
- Kiểm tra ngay `GET /api/health` và tạm ngưng nhận thanh toán nếu có sai lệch đối soát.
