# Hướng Dẫn Cấu Hình Upstash Redis Rate Limiting (`V5.1.0`)

Upstash Redis REST API được dùng để giới hạn tốc độ yêu cầu phân tán (distributed rate limiting) trên nhiều instance Serverless Vercel, tránh vượt hạn mức hoặc bị tấn công dò quét.

## 1. Biến Môi Trường Trên Vercel

| Biến môi trường | Nguồn lấy |
|---|---|
| `UPSTASH_REDIS_REST_URL` | Upstash Console → Database → **REST API → UPSTASH_REDIS_REST_URL** |
| `UPSTASH_REDIS_REST_TOKEN` | Upstash Console → Database → **REST API → UPSTASH_REDIS_REST_TOKEN** |

## 2. 10 Scope Rate Limit Đã Triển Khai

| Scope | Endpoint / Nhóm áp dụng | Ghi chú |
|---|---|---|
| `auth` | Đăng nhập / xác thực / session | Bảo vệ chống brute-force |
| `domain_check` | `GET /api/domain-check` | Bảo vệ quota WHOIS/RDAP |
| `contact` | `POST /api/contact` | Chống spam form liên hệ |
| `leads` | `POST /api/leads` | Chống spam lead |
| `quotes` | `POST /api/quotes` | Bảo vệ tạo báo giá |
| `checkout` | `POST /api/orders` | Chống spam tạo đơn |
| `public_api` | Các API công khai | Bảo vệ băng thông |
| `admin_action` | Tác vụ quản trị | Giới hạn tần suất thao tác |
| `ai_recommend` | `POST /api/ai/recommend` | Bảo vệ quota AI |
| `webhook_provider` | `POST /api/ops?action=email_webhook&provider=resend` | Chống flood webhook |

Khi chưa cấu hình Upstash, hệ thống tự động fallback về bộ đếm `in_memory` trên từng instance (trạng thái `NOT_CONFIGURED` / `in_memory_fallback` trong `/api/health`).

## 3. Các Bước Tạo Database Upstash (Free Tier)

1. Đăng nhập **https://console.upstash.com** → **Create Database**.
2. Chọn vùng gần Việt Nam / Vercel iad1 hoặc **ap-southeast-1 (Singapore)** tùy kiến trúc chính.
3. Sao chép `UPSTASH_REDIS_REST_URL` và `UPSTASH_REDIS_REST_TOKEN`.
4. Thêm vào **Vercel → Project Settings → Environment Variables** (Production & Preview).
5. Redeploy và mở **Admin → Production Readiness Center 2.0 → Thẻ `upstash`** → chạy kiểm tra an toàn (safe test).
6. Xác nhận `/api/health` trả `"distributedRateLimit": "upstash"` (hoặc `"upstash_redis"`) thay vì `"in_memory_fallback"`.

## 4. Lưu Ý Vận Hành

- Không chia sẻ `UPSTASH_REDIS_REST_TOKEN` lên client hoặc prefix `VITE_`.
- Theo dõi chỉ số lệnh/ngày trên Upstash Console nếu lưu lượng tăng cao.
