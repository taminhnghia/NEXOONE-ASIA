# HƯỚNG DẪN CẤU HÌNH EMAIL GIAO DỊCH (RESEND) — V5.1.0

Hệ thống **NEXO ONE ASIA V5.1.0** sử dụng domain gửi **đã được Owner xác minh: `mail.nexoone.asia`**, tích hợp sẵn **18 mẫu email giao dịch song ngữ Việt / Anh (`locale: 'vi' | 'en'`)**, **Resend Webhook (9 sự kiện)** và **Email Center 360** (xem thêm `docs/RESEND_WEBHOOK_SETUP_VI.md`).

---

## 1. Biến môi trường trên Vercel (KHÔNG ghi đè key đang chạy tốt)

```env
EMAIL_PROVIDER=resend
EMAIL_PROVIDER_API_KEY=<re_xxxxxxxxxxxxxxxxx>
EMAIL_FROM="NEXO ONE ASIA <noreply@mail.nexoone.asia>"
EMAIL_REPLY_TO=<hop_thu_that_co_nguoi_truc>
RESEND_WEBHOOK_SECRET=<whsec_xxxxxxxxxxxxxxxxx>
```

> Redeploy Vercel sau khi thêm hoặc cập nhật biến mới. Không dùng `VITE_` prefix cho secret.

---

## 2. Bản ghi DNS cho `mail.nexoone.asia`

| Type | Host / Name | Value | Mục đích |
|---|---|---|---|
| `MX` / `TXT` | `send.mail` | Theo Resend Domains console | SPF & envelope return-path |
| `TXT` | `resend._domainkey.mail` | `p=<DKIM_PUBLIC_KEY_TỪ_RESEND>` | DKIM cho `mail.nexoone.asia` |
| `TXT` | `_dmarc` | `v=DMARC1; p=quarantine; rua=mailto:dmarc@nexoone.asia` | DMARC |

*(Nếu dùng nhận thư Inbound trên `mail.nexoone.asia`, bật **Receiving** trong Resend và thêm MX inbound theo hướng dẫn trên Resend.)*

---

## 3. Webhook & Email Center 360

- Endpoint: `POST https://nexoone.asia/api/ops?action=email_webhook&provider=resend`
- Đủ 9 sự kiện: `email.sent`, `email.delivered`, `email.delivery_delayed`, `email.bounced`, `email.complained`, `email.opened`, `email.clicked`, `email.failed`, `email.received`.
- Bảo vệ: raw-body Svix HMAC-SHA256, replay guard ±5 phút, dedup bền vững, lọc tệp đính kèm nguy hiểm (≤10 MB).

---

## 4. Danh sách 18 mẫu email giao dịch

1. `welcome` — Chào mừng tài khoản mới
2. `email_verification` — Xác minh địa chỉ email
3. `password_reset` — Đặt lại mật khẩu
4. `quotation_confirmation` — Xác nhận yêu cầu báo giá
5. `order_confirmation` — Xác nhận đơn hàng
6. `payment_confirmation` — Xác nhận thanh toán thành công
7. `payment_failure` — Thông báo thanh toán chưa thành công
8. `service_activation` — Kích hoạt dịch vụ
9. `domain_registration_confirmation` — Xác nhận đăng ký tên miền
10. `domain_expiration_reminder` — Cảnh báo sắp hết hạn tên miền
11. `renewal_reminder` — Nhắc gia hạn dịch vụ
12. `invoice_notification` — Thông báo hóa đơn & chứng từ
13. `refund_notification` — Thông báo xử lý hoàn tiền
14. `support_ticket_update` — Cập nhật phiếu hỗ trợ
15. `partner_registration` — Xác nhận đăng ký đối tác
16. `partner_onboarding` — Hướng dẫn khởi động đối tác
17. `affiliate_commission_update` — Cập nhật hoa hồng Affiliate
18. `admin_alert` — Cảnh báo quản trị hệ thống

---

## 5. Kiểm chứng an toàn

1. Mở `/admin/production-readiness` → kiểm tra 3 thẻ **`resend`**, **`resend_inbound`**, **`resend_webhook`**.
2. Kiểm tra `/api/ops?action=email_templates` trả `"verifiedDomain": "mail.nexoone.asia"`.
3. Test gửi webhook từ Resend Console → xác nhận HTTP `200`.
