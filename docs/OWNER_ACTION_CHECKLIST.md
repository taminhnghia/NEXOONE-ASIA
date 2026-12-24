# OWNER ACTION CHECKLIST — NEXO ONE ASIA V5.3.0

*Xem bản hướng dẫn chi tiết tại [docs/OWNER_FINAL_CHECKLIST_V530_VI.md](OWNER_FINAL_CHECKLIST_V530_VI.md).*

## 1. Biến Môi Trường Owner Đã Nạp (Phân biệt `CONFIGURED` / `OWNER_CONFIRMED` vs `VERIFIED`)
- **PayOS (`CONFIGURED`):** `PAYOS_CLIENT_ID`, `PAYOS_API_KEY`, `PAYOS_CHECKSUM_KEY`, `PAYOS_MERCHANT_ACCOUNT_NUMBER` *(không cần tạo lại)*.
- **Resend (`CONFIGURED`):** `EMAIL_PROVIDER`, `EMAIL_PROVIDER_API_KEY`, `EMAIL_FROM`, `EMAIL_REPLY_TO` trên domain đã xác minh `mail.nexoone.asia`.
- **Sentry (`CONFIGURED`):** `SENTRY_DSN` *(cần chạy Safe Test trong Readiness Center & xác nhận event hiện trên Sentry Dashboard)*.
- **Upstash Redis (`OPTIONAL`):** Không bắt buộc gắn thẻ tín dụng — đã có Firestore Distributed Protection Engine.

## 2. Việc Cần Làm Tiếp Theo (`BLOCKED_OWNER_ACTION`)
- [ ] Push `V5.3.0` lên `main`, xác nhận GitHub Actions CI xanh (`bun audit --audit-level=high` + 13 bài Firestore Emulator).
- [ ] Đăng nhập `https://nexoone.asia/admin` kiểm tra nút **Đăng xuất / Logout** ở menu tài khoản góc phải trên, cuối sidebar desktop và menu mobile.
- [ ] Xác minh `CRON_SECRET`, `RESEND_WEBHOOK_SECRET`, `FIREBASE_SERVICE_ACCOUNT_JSON` (`/api/health?probe=db` = `READ_VERIFIED`) và webhook PayOS (`POST /api/ops?action=payment_webhook&provider=payos`).
- [ ] Duyệt triển khai `firestore.rules` và bật Scheduled Backups / PITR trên Google Cloud Console.
- [ ] Hoàn tất rà soát `LEGAL_TAX` (luật sư + kế toán + hóa đơn điện tử) trước khi mở bán tại `/admin/commercial-launch`.
