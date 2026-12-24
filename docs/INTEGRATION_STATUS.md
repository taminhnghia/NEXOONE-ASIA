# INTEGRATION STATUS — NEXO ONE ASIA V4.0.0

| Tích hợp | Trạng thái | Biến môi trường cần thiết | Ghi chú |
|---|---|---|---|
| Domain Lookup (RDAP / DoH) | `VERIFIED` | (Không yêu cầu) | Chạy trực tiếp trên `GET /api/domain-check`. |
| Firebase Client SDK | `IMPLEMENTED` | `firebase-applet-config.json` | Đã cấu hình sẵn; cần xác minh Authorized Domains trên domain live. |
| Firebase Admin SDK & Named DB | `BLOCKED_OWNER_ACTION` | `FIREBASE_SERVICE_ACCOUNT_JSON`, `FIREBASE_DATABASE_ID` | An toàn fail-closed; báo `NOT_CONFIGURED` hoặc `DATABASE_MISMATCH` rõ ràng. |
| Gemini AI Advisor | `IMPLEMENTED` | `GEMINI_API_KEY` | Tự động dùng server-side proxy nếu có khóa; fallback Rule-based Engine nếu không có. |
| Facebook OAuth 2.0 | `NOT_CONFIGURED` | `FACEBOOK_CLIENT_ID`, `FACEBOOK_CLIENT_SECRET`, `SESSION_SECRET` | Tùy chọn; stateless HMAC cookie an toàn (`HttpOnly; Secure; SameSite=None; Partitioned`). |
| Transactional Email (Resend) | `NOT_CONFIGURED` | `EMAIL_PROVIDER`, `EMAIL_PROVIDER_API_KEY`, `EMAIL_FROM`, `EMAIL_REPLY_TO` | 11 template sẵn sàng; tuyệt đối không giả lập gửi thành công. |
| PayOS Payment Gateway | `BLOCKED_OWNER_ACTION` | `PAYOS_CLIENT_ID`, `PAYOS_API_KEY`, `PAYOS_CHECKSUM_KEY`, `PAYOS_MERCHANT_ACCOUNT_NUMBER`, `WEBHOOK_SIGNING_SECRET` | Khóa cứng `LIVE_PAYMENT_ENABLED=false` cho tới khi hoàn tất G18. |
| VietQR / Bank Transfer Fallback | `NOT_CONFIGURED` | `COMPANY_BANK_ACCOUNT`, `VIETQR_BANK_BIN`, `VIETQR_ACCOUNT_NAME` | Chỉ đối soát thủ công maker-checker. |
| VNPay / MoMo / ZaloPay / Stripe / PayPal | `NOT_CONFIGURED` | Xem `.env.example` | Tùy chọn mở rộng giai đoạn sau. |
| E-Invoice Provider | `BLOCKED_OWNER_ACTION` | `EINVOICE_PROVIDER_API_KEY` | Chờ hợp đồng nhà cung cấp & rà soát thuế. |
| Domain Registrar Live API | `NOT_CONFIGURED` | `DOMAIN_REGISTRAR_API_KEY`, `DOMAIN_REGISTRAR_ENDPOINT` | Đang áp dụng cấp phát thủ công. |
| Sentry / Upstash Redis | `NOT_CONFIGURED` | `SENTRY_DSN`, `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | Fallback an toàn sang in-memory rate limit. |
