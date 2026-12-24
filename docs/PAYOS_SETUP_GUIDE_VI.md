# HƯỚNG DẪN & TRẠNG THÁI THANH TOÁN PAYOS — V5.1.0

> **Trạng thái hiện tại:** Owner đã thông báo cấu hình PayOS và hoàn tất các bước nghiệm thu; hệ thống **chưa tự động nâng PayOS lên `VERIFIED`** vì chưa có bằng chứng kiểm chứng độc lập trên môi trường Production. **Không yêu cầu tạo lại tài khoản hoặc xoay lại key đang hoạt động.**
> **An toàn:** Cả 6 cờ thanh toán đang khóa cứng ở `false` (`PAYMENT_ENABLED`, `LIVE_PAYMENT_ENABLED`, `PAYMENT_SANDBOX_ENABLED`, `AUTO_REFUND_ENABLED`, `REAL_PAYOUT_ENABLED`, `AUTO_SETTLEMENT_ENABLED`).

---

## 1. Biến môi trường chuẩn trên Vercel (KHÔNG ghi đè nếu đã hoạt động)

```env
PAYOS_CLIENT_ID=<client_id>
PAYOS_API_KEY=<api_key>
PAYOS_CHECKSUM_KEY=<checksum_key>
PAYOS_MERCHANT_ACCOUNT_NUMBER=<so_tai_khoan_ngan_hang_merchant_da_xac_minh>
WEBHOOK_SIGNING_SECRET=<chuoi_ngau_nhien_>=32_bytes>
```

## 2. Điều kiện để nâng PayOS (`G18`) lên `VERIFIED`

Cung cấp/lưu giữ bằng chứng kiểm chứng độc lập (đã che secret & thông tin cá nhân nhạy cảm):
1. `GET https://nexoone.asia/api/health?probe=db` trả `READ_VERIFIED`.
2. Trên `/admin/production-readiness`, thẻ **`payos`** và **`webhook`** chạy safe test không lỗi.
3. Bằng chứng 1 giao dịch thật giá trị nhỏ (mã đơn hàng, timestamp, trạng thái `PAID` trên Firestore, log webhook HMAC hợp lệ & từ chối chữ ký sai).
4. Xác nhận đối soát kế toán khớp số tiền/tài khoản merchant.
5. Phê duyệt mở cờ theo giai đoạn từ Owner (`taminhnghia.com@gmail.com`).

## 3. Webhook URL

`https://nexoone.asia/api/orders?action=payos_webhook` *(xác nhận lại trên PayOS Console khớp URL đang dùng)*

## 4. Khóa Pre-Commercial giữ nguyên

```env
BUSINESS_MODE=precommercial
PAYMENT_ENABLED=false
LIVE_PAYMENT_ENABLED=false
PAYMENT_SANDBOX_ENABLED=false
AUTO_REFUND_ENABLED=false
REAL_PAYOUT_ENABLED=false
AUTO_SETTLEMENT_ENABLED=false
```
