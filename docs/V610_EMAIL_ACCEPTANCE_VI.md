# NGHIỆM THU EMAIL & HỖ TRỢ (RESEND) — V6.1.0

- **Domain đã xác minh:** `mail.nexoone.asia`
- **Sender khuyến nghị:** `NEXO ONE ASIA <noreply@mail.nexoone.asia>`
- **Reply-To:** Hộp thư thực có người trực (cấu hình qua `EMAIL_REPLY_TO`)
- **Webhook Endpoint:** `https://nexoone.asia/api/ops?action=email_webhook&provider=resend`

## 1. Hạng mục kiểm định

- Gửi email giao dịch: xác nhận đơn hàng, thông báo thanh toán, kích hoạt dịch vụ, nhắc gia hạn (`30/15/7/3/1` ngày), ticket hỗ trợ, hồ sơ đối tác, hoa hồng.
- Tiếp nhận email phản hồi (`email.received`), lọc tệp đính kèm nguy hiểm (chặn `.exe`, `.js`, `.html`, `.svg`, giới hạn 10 MB), gom luồng hội thoại & gắn ticket.
- Xác thực chữ ký **Svix HMAC trên raw body**, chống replay ±5 phút và chống xử lý trùng.
- Thử lại tối đa 3 lần khi lỗi mạng/HTTP 5xx; không gửi email thật trong automated tests hoặc dry-run mode.

## 2. Bước nghiệm thu thực tế

1. Chạy Safe Test Resend (`GET /domains`) trong `/admin/system-setup` (Mục 07).
2. Lưu `RESEND_WEBHOOK_SECRET` (`whsec_...`) trên Vercel Production (Mục 08).
3. Gửi 1 email thử nghiệm nội bộ và xác nhận log webhook xuất hiện trong Email Center 360.
