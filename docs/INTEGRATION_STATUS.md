# INTEGRATION STATUS — NEXO ONE ASIA V4.0.1

| # | Tích hợp | Trạng thái | Biến môi trường cần thiết | Ghi chú thực tế |
|---|---|---|---|---|
| 1 | Vercel Hosting & Serverless API | `PARTIAL` | `APP_ENV`, `BUSINESS_MODE`, `APP_URL`, `OFFICIAL_SITE_URL`, `VERCEL_FALLBACK_URL` | Website/config/domain-check/facebook-status trả HTTP 200 live; các route dùng `firebase-admin` lỗi HTTP 500 trước khi push `engines.node >=22`. `api/` = 12/12. |
| 2 | Firebase Admin SDK (G16) | `BLOCKED_OWNER_ACTION` | `FIREBASE_SERVICE_ACCOUNT_JSON` (hoặc 4 biến tách rời) | Chưa cấu hình trên Vercel Production. |
| 3 | Firestore Named Database & Rules | `PARTIAL` | `FIREBASE_DATABASE_ID` | AI Studio project `aqueous-zephyr-v4cnq` / DB `ai-studio-nexoone-8bb0a5f8-bc10-4757-babf-f06e6b37df91` đã deploy rules. Chưa xác minh probe đọc live trên Vercel. |
| 4 | Firebase Authentication (Google & Email) | `PARTIAL` | `SESSION_SECRET`, `ORDER_RECEIPT_SECRET` | Google Sign-In đã cấp cho project `aqueous-zephyr-v4cnq`; cần xác nhận Authorized Domains (`nexoone.asia`, `www.nexoone.asia`, `nexoone-asia.vercel.app`) và khóa ký HMAC trên Vercel. |
| 5 | PayOS Payment Gateway (G18) | `BLOCKED_OWNER_ACTION` | `PAYOS_CLIENT_ID`, `PAYOS_API_KEY`, `PAYOS_CHECKSUM_KEY`, `PAYOS_MERCHANT_ACCOUNT_NUMBER`, `WEBHOOK_SIGNING_SECRET` | Khóa cứng toàn bộ 6 cờ thanh toán = `false`. Không fallback sang `COMPANY_BANK_ACCOUNT`. |
| 6 | Resend Transactional Email | `NOT_CONFIGURED` | `EMAIL_PROVIDER`, `EMAIL_PROVIDER_API_KEY`, `EMAIL_FROM`, `EMAIL_REPLY_TO` | Đã có 11 mẫu HTML-escaped, chống gửi trùng `idempotencyKey` (TTL 24h) và probe đọc `GET /domains` (không gửi email thật). |
| 7 | DNS, HTTPS & Canonical Redirect | `PARTIAL` | `OFFICIAL_SITE_URL`, `VERCEL_FALLBACK_URL` | `nexoone.asia` có HTTPS & `noindex, nofollow`. `www.nexoone.asia` đang trả HTTP 200; đã thêm redirect 308 vào `vercel.json` chờ push. |
| 8 | Sentry Error Monitoring | `NOT_CONFIGURED` | `SENTRY_DSN` | Khuyến nghị cấu hình trước khi mở bán rộng rãi. |
| 9 | Upstash Redis (Distributed Rate Limit) | `NOT_CONFIGURED` | `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | Đang fallback an toàn sang in-memory rate limit. |
| 10 | Electronic Invoice & Tax (VAT) | `BLOCKED_OWNER_ACTION` | `EINVOICE_PROVIDER_API_KEY` | Chờ hợp đồng nhà cung cấp hóa đơn điện tử & rà soát thuế/kế toán. |
| 11 | Domain Registrar API | `NOT_CONFIGURED` | `DOMAIN_REGISTRAR_API_KEY`, `DOMAIN_REGISTRAR_ENDPOINT` | Tra cứu RDAP/DoH **LIVE** (`VERIFIED` trên `nexoone.asia`); cấp phát dùng fallback thủ công. |
| 12 | Facebook OAuth 2.0 | `NOT_CONFIGURED` | `FACEBOOK_CLIENT_ID`, `FACEBOOK_CLIENT_SECRET`, `SESSION_SECRET` | Tùy chọn; cookie HMAC `HttpOnly; Secure; SameSite=None; Partitioned`. |
