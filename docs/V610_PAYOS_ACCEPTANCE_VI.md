# NGHIỆM THU THANH TOÁN PAYOS — V6.1.0

> **Nguyên tắc:** Không khởi tạo giao dịch thật khi chưa có sự phê duyệt rõ ràng của chủ sở hữu. Giữ toàn bộ 6 cờ thanh toán = `false` cho đến khi hoàn tất nghiệm thu G18.

## 1. Hạng mục kiểm định bắt buộc

- Đủ 4 biến `PAYOS_CLIENT_ID`, `PAYOS_API_KEY`, `PAYOS_CHECKSUM_KEY`, `PAYOS_MERCHANT_ACCOUNT_NUMBER` (không dùng fallback `COMPANY_BANK_ACCOUNT`).
- Khóa ký webhook `WEBHOOK_SIGNING_SECRET` (32 bytes random).
- Định giá phía máy chủ (server-side pricing) và mã đơn duy nhất.
- Xác minh chữ ký webhook trên raw body, chống gửi trùng (duplicate webhook dedup) và xử lý webhook đến trễ.
- Xử lý hủy thanh toán, hết hạn payment intent và quy trình hoàn tiền có phê duyệt.

## 2. Quy trình đối soát tại `/admin/finance/reconciliation`

1. Chọn bộ lọc thời gian (`Asia/Ho_Chi_Minh`: Hôm nay / Hôm qua / 7 ngày / 30 ngày / Tháng / Quý / Năm / Tùy chọn).
2. So sánh **Mã đơn nội bộ**, **Mã GD đối tác**, **Số tiền dự kiến**, **Số tiền thực nhận**.
3. Mọi bản ghi lệch tiền (`MISMATCH`) hoặc chưa duyệt (`UNRECONCILED`) bắt buộc kế toán xử lý thủ công.
4. Xuất CSV để lưu trữ đối soát kế toán.
5. Khi giao dịch thử nghiệm giá trị nhỏ khớp 100%, lưu biên bản nghiệm thu để cập nhật cổng **G18**.
