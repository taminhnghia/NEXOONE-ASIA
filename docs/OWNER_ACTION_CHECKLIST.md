# OWNER ACTION CHECKLIST — NEXO ONE ASIA V5.2.0

## 1. Biến Môi Trường Owner Đã Nạp (Phân biệt `CONFIGURED` vs `VERIFIED`)
- **PayOS (`CONFIGURED`):** `PAYOS_CLIENT_ID`, `PAYOS_API_KEY`, `PAYOS_CHECKSUM_KEY`, `PAYOS_MERCHANT_ACCOUNT_NUMBER` *(không cần tạo lại)*.
- **Resend (`CONFIGURED`):** `EMAIL_PROVIDER`, `EMAIL_PROVIDER_API_KEY`, `EMAIL_FROM`, `EMAIL_REPLY_TO` trên domain đã xác minh `mail.nexoone.asia` *(không cần tạo lại)*.
- **Sentry (`CONFIGURED`):** `SENTRY_DSN` *(cần chạy Safe Test trong Readiness Center 3.0 & xác nhận event hiện trên Sentry Dashboard)*.
- **Upstash Redis (`OPTIONAL`):** **Không bắt buộc gắn thẻ tín dụng.** Hệ thống đã dùng Firestore Distributed Protection Engine.

## 2. Việc Cần Làm Tiếp Theo (`BLOCKED_OWNER_ACTION`)
- [ ] Chạy `bun install`, commit `bun.lock` và push `V5.2.0` lên `main`; xác nhận GitHub Actions CI xanh (**`bun audit --audit-level=high`**, **`runtime-smoke-check.mjs`**, **13 bài Firestore Emulator**).
- [ ] Xác minh trên Vercel Production đã có:
  - `CRON_SECRET` (`openssl rand -hex 32`) cho `GET /api/ops?action=automation_cron` (`0 2 * * *` = 09:00 `Asia/Ho_Chi_Minh`).
  - `RESEND_WEBHOOK_SECRET` (`whsec_...`) cho `POST /api/ops?action=email_webhook&provider=resend`.
  - `FIREBASE_SERVICE_ACCOUNT_JSON` (đảm bảo `/api/health?probe=db` trả `READ_VERIFIED`).
- [ ] Kiểm tra webhook PayOS trên PayOS Console trỏ đúng URL chính thức: **`https://nexoone.asia/api/ops?action=payment_webhook&provider=payos`**.
- [ ] Trong `/admin/production-readiness` (Readiness Center 3.0), chạy Safe Test cho **Firebase**, **Sentry**, **Resend**, **PayOS**, **Automation Scheduler**.
- [ ] Deploy `firestore.rules` mới (khóa rõ ràng 9 collection nội bộ) **chỉ sau khi** bạn duyệt.
- [ ] Hoàn tất hồ sơ `LEGAL_TAX` trước khi phê duyệt mở khóa thương mại.
