# INTEGRATION STATUS — NEXO ONE ASIA V4.0.2

| # | Tích hợp | Trạng thái | Ghi chú thực tế |
|---|---|---|---|
| 1 | Vercel Hosting & Serverless API (`<=12`) | `PARTIAL` | Đã vá gốc rễ `ERR_REQUIRE_ESM` (`firebase-admin@13.10.0` → dual CJS+ESM `jose@4.15.9`), `health` độc lập, **12/12** bundle pass local `--no-experimental-require-module`. Chờ push + cập nhật `bun.lock` để xác minh live. |
| 2 | Firebase Admin SDK (G16) | `BLOCKED_OWNER_ACTION` | Đã chuyển sang lazy dynamic `import()`; chờ thêm `FIREBASE_SERVICE_ACCOUNT_JSON` trên Vercel Production. |
| 3 | Firestore Named Database & Rules | `PARTIAL` | Project `aqueous-zephyr-v4cnq` / DB `ai-studio-nexoone-8bb0a5f8-bc10-4757-babf-f06e6b37df91` đã deploy rules từ AI Studio; chờ xác minh probe đọc live trên Vercel. |
| 4 | Firebase Authentication (Google & Email) | `PARTIAL` | Google Sign-In hoạt động; chờ thêm Authorized Domains & khóa ký HMAC trên Vercel. |
| 5 | PayOS Payment Gateway (G18) | `BLOCKED_OWNER_ACTION` | Khóa cứng 6 cờ thanh toán = `false`. |
| 6 | Resend Transactional Email | `NOT_CONFIGURED` | 11 mẫu HTML-escaped, chống gửi lặp 24h, probe chỉ đọc `GET /domains`. |
| 7 | DNS, HTTPS & Canonical Redirect | `PARTIAL` | Đã thêm redirect 308 `www.nexoone.asia` → `nexoone.asia` trong `vercel.json`. |
| 8 | Sentry Error Monitoring | `NOT_CONFIGURED` | Khuyến nghị trước khi mở bán. |
| 9 | Upstash Redis (Distributed Rate Limit) | `NOT_CONFIGURED` | Đang fallback an toàn sang in-memory rate limit. |
| 10 | Electronic Invoice & Tax (VAT) | `BLOCKED_OWNER_ACTION` | Chờ hợp đồng nhà cung cấp & rà soát thuế/kế toán. |
| 11 | Domain Registrar API | `NOT_CONFIGURED` | Tra cứu RDAP/DoH **LIVE** (`VERIFIED`); cấp phát dùng fallback thủ công. |
| 12 | Facebook OAuth 2.0 | `NOT_CONFIGURED` | Tùy chọn; cookie HMAC an toàn. |
