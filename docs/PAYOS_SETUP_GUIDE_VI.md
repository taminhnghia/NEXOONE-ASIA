# HƯỚNG DẪN & TRẠNG THÁI THANH TOÁN PAYOS — V5.2.0

> **Trạng thái hiện tại:** Owner đã nạp đủ 4 biến PayOS (`PAYOS_CLIENT_ID`, `PAYOS_API_KEY`, `PAYOS_CHECKSUM_KEY`, `PAYOS_MERCHANT_ACCOUNT_NUMBER`) trên Vercel Production (**`CONFIGURED`**). Hệ thống **chưa tự động đánh dấu `VERIFIED`** cho tới khi có bằng chứng kiểm chứng độc lập trên Production (`G18`). **Không yêu cầu tạo lại tài khoản hoặc xoay lại key đang hoạt động.**
> **An toàn:** Cả 6 cờ thanh toán đang khóa cứng ở `false` (`PAYMENT_ENABLED`, `LIVE_PAYMENT_ENABLED`, `PAYMENT_SANDBOX_ENABLED`, `AUTO_REFUND_ENABLED`, `REAL_PAYOUT_ENABLED`, `AUTO_SETTLEMENT_ENABLED`).

## 1. URL Webhook Chính Thức (ĐÃ SỬA ĐỒNG BỘ VỚI HANDLER)

```text
POST https://nexoone.asia/api/ops?action=payment_webhook&provider=payos
```

*(Xác minh xử lý trong `server/handlers/paymentApi.ts` — kiểm tra `PAYOS_CHECKSUM_KEY`, raw body, chữ ký, khớp `accountNumber` với `PAYOS_MERCHANT_ACCOUNT_NUMBER`, số tiền và idempotency chống trùng.)*

## 2. Biến Môi Trường Chuẩn Trên Vercel

```env
PAYOS_CLIENT_ID=<client_id>
PAYOS_API_KEY=<api_key>
PAYOS_CHECKSUM_KEY=<checksum_key>
PAYOS_MERCHANT_ACCOUNT_NUMBER=<so_tai_khoan_ngan_hang_merchant_da_xac_minh>
WEBHOOK_SIGNING_SECRET=<chuoi_ngau_nhien_>=32_bytes>
```

## 3. Điều Kiện Nghiệm Thu `G18` Lên `VERIFIED`

1. `GET https://nexoone.asia/api/health?probe=db` trả `READ_VERIFIED`.
2. Trên `/admin/production-readiness` (Readiness Center 3.0), thẻ **`payos`** và **`webhook`** chạy Safe Test không lỗi.
3. Bằng chứng kiểm chứng độc lập 1 giao dịch giá trị nhỏ (chỉ khi Owner phê duyệt): webhook chữ ký hợp lệ cập nhật `PAID`, webhook sai chữ ký bị từ chối, webhook trùng bị idempotent, đối soát kế toán khớp số tiền.
4. Giữ nguyên `BUSINESS_MODE=precommercial` và toàn bộ 6 cờ thanh toán = `false` cho tới khi Owner ký duyệt.
