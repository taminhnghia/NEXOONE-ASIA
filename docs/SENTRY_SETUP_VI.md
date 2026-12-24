# Hướng Dẫn Cấu Hình Sentry Error Monitoring (`V5.1.0`)

NEXO ONE ASIA V5.1.0 sử dụng **Sentry HTTP Store API thuần Node.js** (không thêm dependency npm nặng, giữ an toàn cho V4.0.2 runtime & cold start Vercel).

- **Release tag mặc định:** `nexo-one-asia@5.1.0`
- **Tự động ẩn danh / lọc dữ liệu nhạy cảm (redaction):** mật khẩu, token, cookie, header `authorization`, API key, secret webhook, chuỗi giống key bí mật.
- **Chế độ kiểm thử:** Tự động bỏ qua outbound HTTP khi chạy Vitest (`NODE_ENV=test` / `VITEST`).

## 1. Biến Môi Trường Trên Vercel

| Biến môi trường | Nguồn lấy |
|---|---|
| `SENTRY_DSN` | Sentry → Project Settings → **Client Keys (DSN)** |

## 2. Thiết Lập Dự Án Sentry

1. Đăng nhập **https://sentry.io** → tạo Project mới chọn platform **Node.js**.
2. Sao chép **DSN** dạng `https://<publicKey>@<host>/<projectId>`.
3. Thêm biến `SENTRY_DSN` vào **Vercel → Settings → Environment Variables** (chỉ server-side, **không** dùng `VITE_SENTRY_DSN`).
4. Redeploy ứng dụng.
5. Vào **Admin → Production Readiness Center 2.0 → Thẻ `sentry`** để chạy kiểm tra cấu hình DSN (không gửi dữ liệu nhạy cảm).

## 3. Cấu Hình Cảnh Báo (Alerts) Khuyến Nghị

- Cảnh báo ngay (Slack / Email) khi có lỗi HTTP `5xx` mới hoặc tỷ lệ lỗi vượt ngưỡng.
- Thiết lập rule lọc lỗi theo `release: nexo-one-asia@5.1.0` và `environment: production`.
- Định kỳ rà soát **Data Scrubbing** trong Sentry Settings để đảm bảo không lưu PII hoặc secret không cần thiết.

## 4. Nghiệm Thu

Chỉ đánh dấu thẻ `sentry` là `VERIFIED` sau khi bạn xác nhận đã nhìn thấy ít nhất 1 event thử nghiệm (đã lọc dữ liệu nhạy cảm) xuất hiện thật trên Sentry Issues Dashboard.
