# COMMERCIAL LAUNCH CHECKLIST — NEXO ONE ASIA V5.2.0

**Nguyên tắc bắt buộc:** Giữ `BUSINESS_MODE=precommercial`, `<meta name="robots" content="noindex, nofollow" />` và toàn bộ 6 cờ thanh toán ở `false` cho tới khi **đủ 7 cổng bắt buộc** đạt `VERIFIED`.

| Hạng mục | Cổng | Trạng thái | Điều kiện mở khóa |
|---|---|---|---|
| Push V5.2.0 (`bun.lock` + `bun audit` + 13 Emulator) & hết `ERR_REQUIRE_ESM` | `G17` | `IMPLEMENTED` / `BLOCKED_OWNER_ACTION` | GitHub Actions xanh & live probe trên `nexoone.asia` thành công |
| Firebase Admin SDK & Named DB `READ_VERIFIED` + `firestore.rules` (khóa 9 collection) | `G16` | `BLOCKED_OWNER_ACTION` | `/api/health?probe=db` = `READ_VERIFIED` & bật Scheduled Backups/PITR |
| PayOS Live Verification (`POST /api/ops?action=payment_webhook&provider=payos`) | `G18` | `CONFIGURED` / `BLOCKED_OWNER_ACTION` | Owner đã nạp 4 biến `PAYOS_*`; cần bằng chứng kiểm chứng độc lập webhook HMAC + đối soát |
| Resend `mail.nexoone.asia` + `RESEND_WEBHOOK_SECRET` (9 sự kiện) | `EMAIL` | `CONFIGURED` / `BLOCKED_OWNER_ACTION` | Xác nhận live send, inbound & webhook HTTP `200` trên Production |
| Vercel Cron (`GET /api/ops?action=automation_cron`, `0 2 * * *`) | `G17` | `IMPLEMENTED` / `BLOCKED_OWNER_ACTION` | Xác nhận có `CRON_SECRET` & lần chạy đầu tiên thành công |
| Firestore Protection Engine & Sentry (`SENTRY_DSN`) | `SECURITY` | `CONFIGURED` / `PARTIAL` | Xác nhận `bun audit` CI & thấy event thật trên Sentry Dashboard *(Upstash = `OPTIONAL`)* |
| Điều khoản, Bảo mật, Hoàn tiền, VAT & Hóa đơn điện tử | `LEGAL_TAX` | `BLOCKED_OWNER_ACTION` | Luật sư & kế toán duyệt bằng văn bản |
| Phê duyệt bằng văn bản của chủ sở hữu (`taminhnghia.com@gmail.com`) | `OWNER` | `BLOCKED_OWNER_ACTION` | Chỉ mở `BUSINESS_MODE=commercial` sau khi đủ 6 cổng trên đạt `VERIFIED` |
