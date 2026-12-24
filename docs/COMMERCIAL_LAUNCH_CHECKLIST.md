# COMMERCIAL LAUNCH CHECKLIST — NEXO ONE ASIA V5.1.0

**Nguyên tắc bắt buộc**: Giữ `BUSINESS_MODE=precommercial`, `<meta name="robots" content="noindex, nofollow" />` và toàn bộ 6 cờ thanh toán ở `false` cho tới khi **đủ 7 cổng bắt buộc** đạt `VERIFIED`.

| Hạng mục | Cổng | Trạng thái | Điều kiện mở khóa |
|---|---|---|---|
| Push V5.1.0 (`bun.lock` + CI `bun audit --audit-level=high` + 13 Emulator) | `G17` | `IMPLEMENTED` / `BLOCKED_OWNER_ACTION` | GitHub Actions xanh trên commit V5.1.0 & hết `ERR_REQUIRE_ESM` trên Vercel |
| Redirect 308 `www.nexoone.asia` → `nexoone.asia` & Live UAT | `G17` | `PARTIAL` / `BLOCKED_OWNER_ACTION` | Xác nhận trực tiếp sau deploy V5.1.0 |
| Firebase Admin SDK & Named DB `READ_VERIFIED` (`aqueous-zephyr-v4cnq`) | `G16` | `BLOCKED_OWNER_ACTION` | Xác nhận `/api/health?probe=db` = `READ_VERIFIED` & bật Scheduled Export/PITR |
| PayOS Live Verification (Owner báo đã cấu hình, chờ bằng chứng độc lập) | `G18` | `BLOCKED_OWNER_ACTION` | Có bằng chứng kiểm chứng độc lập webhook HMAC + đối soát; giữ 6 cờ thanh toán = `false` |
| Resend `mail.nexoone.asia` + Webhook 9 event + `EMAIL_REPLY_TO` thật | `EMAIL` | `IMPLEMENTED` / `BLOCKED_OWNER_ACTION` | Xác nhận live send, inbound & webhook HTTP `200` trên Production |
| Automation Scheduler (`CRON_SECRET`, 10 job an toàn, cron `0 2 * * *`) | `G17` | `IMPLEMENTED` / `NOT_CONFIGURED` | Nạp `CRON_SECRET` trên Vercel & xác nhận lần chạy đầu tiên |
| Upstash Redis (10 scopes) & Sentry (`nexo-one-asia@5.1.0`) | `SECURITY` | `IMPLEMENTED` / `NOT_CONFIGURED` | Nạp `UPSTASH_REDIS_REST_*` & `SENTRY_DSN` trên Vercel & kiểm chứng event thật |
| Điều khoản, Bảo mật, Hoàn tiền, VAT & Hóa đơn điện tử | `LEGAL_TAX` | `BLOCKED_OWNER_ACTION` | Luật sư & kế toán duyệt bằng văn bản |
| Phê duyệt bằng văn bản của chủ sở hữu (`taminhnghia.com@gmail.com`) | `OWNER` | `BLOCKED_OWNER_ACTION` | Chỉ mở `BUSINESS_MODE=commercial` sau khi đủ 6 cổng trên đạt `VERIFIED` |
