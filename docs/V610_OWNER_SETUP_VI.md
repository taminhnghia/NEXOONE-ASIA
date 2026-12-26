# HƯỚNG DẪN THIẾT LẬP MỘT LẦN CHO CHỦ SỞ HỮU — V6.1.0

Thực hiện tại **`/admin/system-setup`** (**THIẾT LẬP HỆ THỐNG** — 15 mục):

1. **Vercel (01)**: Giữ `NODE_VERSION=22.x`, `BUSINESS_MODE=precommercial`, kiểm tra `/api/health` trả `V6.1.0`.
2. **Firebase Authentication (02)**: Xác nhận Authorized Domains (`nexoone.asia`, `www.nexoone.asia`, `nexoone-asia.vercel.app`) và gán custom claim chủ sở hữu qua `scripts/migrate-owner-custom-claims.mjs`.
3. **Firebase Admin (03)**: Nạp `FIREBASE_SERVICE_ACCOUNT_JSON` (1 dòng JSON) trên Vercel Production rồi bấm **Kiểm tra an toàn**.
4. **Firestore Named Database (04)**: Đặt `FIREBASE_DATABASE_ID=ai-studio-nexoone-8bb0a5f8-bc10-4757-babf-f06e6b37df91`.
5. **Firestore Security Rules (05)**: Sao lưu bản hiện tại, kiểm tra CI xanh (13 bài Emulator), duyệt deploy `firestore.rules`.
6. **PayOS (06)**: Giữ nguyên cấu hình hoạt động tốt; đối chiếu đủ 4 biến `PAYOS_*` + `WEBHOOK_SIGNING_SECRET`, giữ toàn bộ cờ thanh toán = `false` tới khi pass G18.
7. **Resend Outbound (07)**: `EMAIL_PROVIDER=resend`, `EMAIL_FROM="NEXO ONE ASIA <noreply@mail.nexoone.asia>"`, `EMAIL_REPLY_TO` là hộp thư thực.
8. **Resend Inbound (08)**: Đăng ký webhook `https://nexoone.asia/api/ops?action=email_webhook&provider=resend` (9 sự kiện) và lưu `RESEND_WEBHOOK_SECRET`.
9. **Google Authentication (09)**: Xác nhận provider Google đang bật.
10. **Facebook Authentication (10)**: *Tùy chọn* — không chặn go-live.
11. **Domain & DNS (11)**: Bật redirect `www.nexoone.asia` → `nexoone.asia` (`308`) trên Vercel Domains.
12. **Cron Authentication (12)**: Sinh `CRON_SECRET` (`openssl rand -hex 32`) và lưu trên Vercel.
13. **Monitoring (13)**: Kiểm tra `SENTRY_DSN` (chỉ server-side, không thêm `VITE_`), gửi thử Safe Test.
14. **Backup & Recovery (14)**: Bật Scheduled Backups / PITR trên Google Cloud Console.
15. **Commercial Launch (15)**: Chỉ chuyển `BUSINESS_MODE=commercial` tại `/admin/commercial-launch` sau khi **toàn bộ 7 cổng bắt buộc đạt `VERIFIED`**.
