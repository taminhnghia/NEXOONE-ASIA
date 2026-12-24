# HƯỚNG DẪN CẤU HÌNH THANH TOÁN PAYOS — V5.0.0

> **Cảnh báo an toàn:** Trong V5.0.0, **tất cả 6 cờ thanh toán đang khóa cứng ở `false`** (`PAYMENT_ENABLED`, `LIVE_PAYMENT_ENABLED`, `PAYMENT_SANDBOX_ENABLED`, `AUTO_REFUND_ENABLED`, `REAL_PAYOUT_ENABLED`, `AUTO_SETTLEMENT_ENABLED`). Tài liệu này phục vụ giai đoạn owner hoàn tất **G18**.

---

## 1. Điều kiện tiên quyết (Trước khi bật PayOS)

- Pháp nhân / hộ kinh doanh hợp lệ và tài khoản ngân hàng doanh nghiệp nhận tiền.
- Hoàn tất **G16** (Firebase Admin SDK + Named DB đã `CONNECTED_VERIFIED`).
- Đã hoàn tất trang Điều khoản dịch vụ, Chính sách thanh toán, Chính sách hoàn tiền & thông tin liên hệ trên `https://nexoone.asia`.

---

## 2. Lấy thông tin kết nối trên PayOS Console

1. Đăng ký và xác minh tài khoản tại [PayOS](https://my.payos.vn).
2. Liên kết tài khoản ngân hàng nhận tiền VietQR.
3. Tạo kênh thanh toán cho **NEXO ONE ASIA** (`https://nexoone.asia`) và lấy 3 giá trị:
   - `Client ID`
   - `API Key`
   - `Checksum Key`
4. Cấu hình **Webhook URL**:
   `https://nexoone.asia/api/orders?action=payos_webhook` *(xác nhận lại endpoint webhook đang dùng trước khi mở cổng live)*

---

## 3. Biến môi trường trên Vercel (KHÔNG commit vào Git)

```env
PAYOS_CLIENT_ID=<client_id>
PAYOS_API_KEY=<api_key>
PAYOS_CHECKSUM_KEY=<checksum_key>
PAYOS_MERCHANT_ACCOUNT_NUMBER=<so_tai_khoan_ngan_hang_merchant_da_xac_minh>
WEBHOOK_SIGNING_SECRET=<chuoi_ngau_nhien_>=32_bytes>
```

Trong giai đoạn **chỉ cấu hình kiểm thử**, vẫn giữ:
```env
BUSINESS_MODE=precommercial
PAYMENT_ENABLED=false
LIVE_PAYMENT_ENABLED=false
PAYMENT_SANDBOX_ENABLED=false
AUTO_REFUND_ENABLED=false
REAL_PAYOUT_ENABLED=false
AUTO_SETTLEMENT_ENABLED=false
```

---

## 4. Quy trình nghiệm thu G18 (Bắt buộc trước khi bật Live)

1. Kiểm tra thẻ **PayOS** và **Webhook** trên `/admin/production-readiness` (probe an toàn, không tạo giao dịch thật).
2. Chỉ sau khi owner duyệt mở **Sandbox**, chạy test:
   - Tạo đơn hàng → `PENDING_PAYMENT`
   - Thanh toán test → webhook có checksum hợp lệ → `PAID`
   - Webhook sai chữ ký → phải bị từ chối (HTTP `401`/`400`)
   - Webhook gửi lặp (replay) → phải idempotent (không cộng tiền/kích hoạt 2 lần)
   - Thanh toán lỗi / hủy → `FAILED` hoặc `CANCELLED`
   - Hoàn tiền → `REFUND_PENDING` → `REFUNDED`
3. Xác nhận giao dịch thật giá trị nhỏ (10.000đ – 20.000đ), kiểm tra biến động số dư và đối soát kế toán.
4. Lưu biên bản nghiệm thu và chỉ mở `LIVE_PAYMENT_ENABLED=true` khi cả 7 cổng thương mại đều được phê duyệt.
