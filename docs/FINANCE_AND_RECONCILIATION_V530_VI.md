# TÀI CHÍNH, ĐỐI SOÁT PAYOS & THUẾ/HÓA ĐƠN (V5.3.0)

## 1. Cấu hình PayOS & Khóa an toàn hiện tại
- **Endpoint Webhook chuẩn**: `POST https://nexoone.asia/api/ops?action=payment_webhook&provider=payos`
- **4 biến bắt buộc**: `PAYOS_CLIENT_ID`, `PAYOS_API_KEY`, `PAYOS_CHECKSUM_KEY`, `PAYOS_MERCHANT_ACCOUNT_NUMBER` (+ `WEBHOOK_SIGNING_SECRET`).
- **Trạng thái khóa hiện tại**:
  - `PAYMENT_ENABLED=false`
  - `LIVE_PAYMENT_ENABLED=false`
  - `AUTO_REFUND_ENABLED=false`
  - `REAL_PAYOUT_ENABLED=false`
  - `AUTO_SETTLEMENT_ENABLED=false`
- Không chấp nhận giả lập `demo_sim` trong chế độ `precommercial` hoặc `commercial`.

## 2. Quy trình đối soát thanh toán hằng ngày (khi mở bán)
1. So sánh sổ cái nội bộ (`/admin/finance`) với sao kê PayOS và ngân hàng.
2. Mọi webhook PayOS đều được xác minh chữ ký HMAC, chống replay và chống ghi nhận trùng (idempotency).
3. Các khoản chênh lệch, thanh toán dư/thiếu hoặc webhook lỗi chữ ký được đưa vào hàng đợi kiểm tra thủ công — **không** tự động hoàn tiền.

## 3. Thuế GTGT (VAT) & Hóa đơn điện tử
- Trước khi bật `BUSINESS_MODE=commercial`, kế toán cần chốt:
  - Thuế suất VAT theo từng nhóm sản phẩm/dịch vụ.
  - Hợp đồng & API kết nối đơn vị hóa đơn điện tử (`EINVOICE_PROVIDER_API_KEY`).
  - Quy trình xuất/điều chỉnh/hủy hóa đơn và chứng từ hoàn tiền.
