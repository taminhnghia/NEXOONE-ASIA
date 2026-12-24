# HƯỚNG DẪN CẤU HÌNH EMAIL GIAO DỊCH (RESEND) — V5.0.0

Hệ thống **NEXO ONE ASIA V5.0.0** đã tích hợp sẵn **18 mẫu email giao dịch song ngữ Việt / Anh (`locale: 'vi' | 'en'`)**, chống XSS (`escapeHtml`), chống gửi lặp (idempotency TTL 24h) và probe kiểm tra **chỉ đọc** (không tự ý gửi email thật).

---

## 1. Danh sách 18 mẫu email giao dịch

1. `welcome` — Chào mừng tài khoản mới
2. `email_verification` — Xác minh địa chỉ email
3. `password_reset` — Đặt lại mật khẩu
4. `quotation_confirmation` — Xác nhận yêu cầu báo giá
5. `order_confirmation` — Xác nhận đơn hàng
6. `payment_confirmation` — Xác nhận thanh toán thành công
7. `payment_failure` — Thông báo thanh toán chưa thành công *(mới V5.0.0)*
8. `service_activation` — Kích hoạt dịch vụ
9. `domain_registration_confirmation` — Xác nhận đăng ký tên miền *(mới V5.0.0)*
10. `domain_expiration_reminder` — Cảnh báo sắp hết hạn tên miền *(mới V5.0.0)*
11. `renewal_reminder` — Nhắc gia hạn dịch vụ
12. `invoice_notification` — Thông báo hóa đơn & chứng từ *(mới V5.0.0)*
13. `refund_notification` — Thông báo xử lý hoàn tiền *(mới V5.0.0)*
14. `support_ticket_update` — Cập nhật phiếu hỗ trợ
15. `partner_registration` — Xác nhận đăng ký đối tác
16. `partner_onboarding` — Hướng dẫn khởi động đối tác *(mới V5.0.0)*
17. `affiliate_commission_update` — Cập nhật hoa hồng Affiliate
18. `admin_alert` — Cảnh báo quản trị hệ thống *(mới V5.0.0)*

---

## 2. Các bước thiết lập trên Resend

1. Đăng nhập [Resend Console](https://resend.com) → **Domains** → **Add Domain** → nhập `nexoone.asia`.
2. Thêm đầy đủ bản ghi DNS tại nhà quản lý tên miền của `nexoone.asia`:

| Type | Host / Name | Value | Mục đích |
|---|---|---|---|
| `TXT` | `@` | `v=spf1 include:_spf.resend.com ~all` | SPF *(chỉ duy trì 1 bản ghi SPF duy nhất trên apex)* |
| `TXT` | `resend._domainkey` | `p=<DKIM_PUBLIC_KEY_TỪ_RESEND>` | DKIM |
| `TXT` | `_dmarc` | `v=DMARC1; p=none; rua=mailto:dmarc@nexoone.asia; pct=100` | DMARC *(14 ngày đầu dùng `p=none`, sau đó nâng lên `p=quarantine` / `p=reject`)* |

3. Chờ trạng thái domain trên Resend chuyển sang **Verified**.
4. Vào **API Keys** → tạo key chỉ có quyền **Sending access** cho domain `nexoone.asia`.

---

## 3. Nạp biến môi trường trên Vercel

```env
EMAIL_PROVIDER=resend
EMAIL_PROVIDER_API_KEY=<re_xxxxxxxxxxxxxxxxx>
EMAIL_FROM="NEXO ONE ASIA <noreply@nexoone.asia>"
EMAIL_REPLY_TO="support@nexoone.asia"
```

> Redeploy Vercel sau khi lưu biến môi trường.

---

## 4. Kiểm chứng an toàn sau khi cấu hình

1. Vào `/admin/production-readiness` → thẻ **Resend Email** → nhấn kiểm tra an toàn (read-only probe gọi API Resend không gửi email).
2. Xem trước cả hai ngôn ngữ `vi` và `en` tại `/api/ops?action=email_templates` hoặc tab Email Preview trong Admin.
3. Chỉ gửi thử nghiệm thật tới hộp thư kiểm soát của chủ sở hữu (`taminhnghia.com@gmail.com`) khi đã chủ động xác nhận.
