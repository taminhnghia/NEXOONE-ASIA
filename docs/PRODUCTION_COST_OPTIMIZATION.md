# Tối Ưu Chi Phí Hạ Tầng Production (`V5.2.0`)

## 1. Chiến Lược Zero-Extra-Subscription

Tái sử dụng hoàn toàn các dịch vụ đã có (không yêu cầu mua gói trả phí mới, không bắt buộc thẻ tín dụng Upstash):

| Thành phần | Dịch vụ dùng | Chi phí giai đoạn đầu | Ghi chú |
|---|---|---|---|
| Hosting & Serverless API (`12/12`) | Vercel Hobby | $0 / tháng | Giữ đúng `12/12` function & cron `0 2 * * *` (1x/ngày) |
| Database, Auth & Protection Engine | Firebase / Firestore (Spark/Blaze hiện có) | Tối thiểu theo usage | Partitioned keys + bounded retries + TTL cleanup 50 docs/ngày |
| Email gửi/nhận & Webhook | Resend (`mail.nexoone.asia`) | Free tier / gói hiện có | Giới hạn retry tối đa 3 lần |
| Thanh toán | PayOS | Theo phí giao dịch thực tế | Chỉ thu phí khi mở cổng live |
| Giám sát lỗi | Sentry (HTTP Store API) | Free tier | Sampling bảo thủ (`SENTRY_SAMPLE_RATE=0.2` cho warning/info; `1.0` cho error) |
| Upstash Redis | **Tùy chọn (`OPTIONAL`)** | $0 (chưa cần dùng) | Chỉ bật lại khi lưu lượng lớn |

## 2. Ước Lượng Tài Nguyên Theo Mức Lưu Lượng

| Chỉ số | Thấp (~1k visit/tháng) | Trung bình (~30k visit/tháng) | Cao (~300k+ visit/tháng) |
|---|---|---|---|
| Firestore reads/writes (Protection + app) | Nằm trong Free Tier hàng ngày | Cần theo dõi Blaze usage (~vài USD/tháng) | Cân nhắc bật **Upstash Redis** để giảm ghi Firestore cho rate limiting |
| Vercel Cron | 30 lần/tháng (Hobby đủ) | 30 lần/tháng (Hobby đủ) | Cân nhắc Vercel Pro nếu cần cron mỗi 5–15 phút |
| Sentry events | <500 events/tháng | 1k–3k events/tháng | Giảm `SENTRY_SAMPLE_RATE` xuống `0.05`–`0.1` |
| Resend emails | <500 emails/tháng | 2k–3k emails/tháng | Nâng gói gửi khi vượt hạn mức free tier |

## 3. Các Cơ Chế Chống Lãng Phí Đã Tích Hợp

- Phân trang & giới hạn query (`limit` mặc định 50, tối đa 200).
- Cleanup TTL có trần (`50 doc/collection/lượt`).
- Ngân sách thời gian cho Cron (`RUN_TIME_BUDGET_MS = 8_000ms`), hoãn an toàn các job vượt trần thay vì retry ồ ạt.
- Chặn retry vô hạn (tối đa 3 lần).
- **Không** tự động nâng cấp gói trả phí hoặc tăng tần suất cron.
