# Hướng Dẫn Cấu Hình Resend Webhook & Email Center 360 (`mail.nexoone.asia`)

**Domain Resend đã xác minh (theo Owner):** `mail.nexoone.asia`
**Địa chỉ gửi khuyến nghị:** `EMAIL_FROM=NEXO ONE ASIA <noreply@mail.nexoone.asia>`
**Endpoint Webhook:** `POST https://nexoone.asia/api/ops?action=email_webhook&provider=resend`

## 1. Biến Môi Trường Cần Thiết Trên Vercel (Production)

| Biến môi trường | Giá trị / Hướng dẫn | Bắt buộc |
|---|---|---|
| `EMAIL_PROVIDER` | `resend` | Có |
| `EMAIL_PROVIDER_API_KEY` | API key Resend (`re_...`, quyền Full hoặc Send/Receiving) | Có |
| `EMAIL_FROM` | `NEXO ONE ASIA <noreply@mail.nexoone.asia>` | Có |
| `EMAIL_REPLY_TO` | Hộp thư thật có người trực (ví dụ `support@nexoone.asia` hoặc mailbox CSKH) | Khuyến nghị cao |
| `RESEND_WEBHOOK_SECRET` | Signing Secret từ Resend Webhook (`whsec_...`) | Có (cho Webhook & Email 360) |

> Không dán bất kỳ secret nào vào mã nguồn hoặc Git. Nếu biến đã tồn tại trên Vercel và hoạt động tốt, **không** cần tạo lại.

## 2. Bản Ghi DNS Khuyến Nghị Cho `mail.nexoone.asia`

- **SPF/MX gửi đi:** `send.mail.nexoone.asia` (MX & TXT do Resend cấp trong bảng Domains)
- **DKIM:** `resend._domainkey.mail.nexoone.asia` (TXT do Resend cấp)
- **DMARC:** `_dmarc.nexoone.asia` → `v=DMARC1; p=quarantine; rua=mailto:dmarc@nexoone.asia`
- **Inbound Email (nếu nhận thư trên `mail.nexoone.asia`):** bật tính năng Receiving của Resend và cấu hình bản ghi MX inbound theo hướng dẫn trực tiếp trong trang Resend Domains.

## 3. Tạo Webhook Trên Resend Dashboard

1. Truy cập **Resend → Webhooks → Add Webhook**.
2. Nhập **Endpoint URL**:
   `https://nexoone.asia/api/ops?action=email_webhook&provider=resend`
3. Chọn đủ **9 sự kiện** được hệ thống hỗ trợ:
   - `email.sent`
   - `email.delivered`
   - `email.delivery_delayed`
   - `email.bounced`
   - `email.complained`
   - `email.opened`
   - `email.clicked`
   - `email.failed`
   - `email.received` (inbound email vào hộp thư Email Center 360)
4. Sao chép **Signing Secret** (`whsec_...`) → thêm vào Vercel env var `RESEND_WEBHOOK_SECRET`.
5. **Redeploy** bản Production (nếu vừa thêm biến mới).

## 4. Cơ Chế Bảo Mật Đã Tích Hợp

- Xác thực **raw body HMAC-SHA256** theo chuẩn Svix (`svix-id`, `svix-timestamp`, `svix-signature`).
- Chống tấn công phát lại (replay guard): từ chối timestamp lệch quá **±5 phút**.
- So sánh chữ ký hằng thời gian (`crypto.timingSafeEqual`).
- Chống xử lý trùng lặp (idempotency): lưu `emailWebhookEvents` trên Firestore (fallback in-memory khi thiếu Admin DB).
- Kiểm soát tệp đính kèm inbound: tối đa **10 MB**, chặn các đuôi nguy hiểm (`.exe`, `.bat`, `.cmd`, `.com`, `.scr`, `.msi`, `.dll`, `.js`, `.mjs`, `.cjs`, `.vbs`, `.ps1`, `.sh`, `.php`, `.py`, `.rb`, `.jar`, `.html`, `.htm`, `.svg`).
- Email Center 360 (`email_inbox`, `email_inbound_detail`, `email_status`, `email_reply`) yêu cầu quyền Admin đã đăng nhập (`401` nếu chưa xác thực).

## 5. Kiểm Tra Nghiệm Thu Live

1. Mở **Admin → Production Readiness Center 2.0**, kiểm tra 3 thẻ `resend`, `resend_inbound`, `resend_webhook`.
2. Trên Resend → bấm **Send Test** cho webhook → xác nhận HTTP `200` trong tab Delivery Attempts (không phải `401`/`503`).
3. Gửi 1 email thử tới hộp thư thật và 1 email vào địa chỉ inbound → kiểm tra luồng hội thoại trong Email Center 360.
4. Lưu bằng chứng timestamp & `event_id` (đã che địa chỉ nhạy cảm) trước khi chuyển trạng thái từ `IMPLEMENTED` sang `VERIFIED`.
