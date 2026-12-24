# INTEGRATION STATUS — NEXO ONE ASIA V5.0.0

> Toàn bộ 15 thẻ kiểm định tại `/admin/production-readiness` tuân thủ nguyên tắc: **không bao giờ báo `VERIFIED` chỉ vì biến môi trường tồn tại**.

| # | Thẻ Readiness / Tích hợp | Trạng thái | Ghi chú thực tế |
|---|---|---|---|
| 1 | `vercel` — Vercel Hosting & Serverless API (`12/12`) | `PARTIAL` | Bảo toàn bản vá `ERR_REQUIRE_ESM` (`firebase-admin@13.10.0` → `jose@4.15.9`), `health` độc lập, smoke check 3 chế độ PASS. Chờ push + cập nhật `bun.lock` để xác minh live. |
| 2 | `firebase_admin` — Firebase Admin SDK (`G16`) | `BLOCKED_OWNER_ACTION` | Lazy dynamic `import()` hoàn tất; chờ thêm `FIREBASE_SERVICE_ACCOUNT_JSON` trên Vercel Production. |
| 3 | `firestore_named_db` — Firestore Named Database & Rules | `PARTIAL` | Project `aqueous-zephyr-v4cnq` / DB `ai-studio-nexoone-8bb0a5f8-bc10-4757-babf-f06e6b37df91` đã deploy rules từ AI Studio; chờ probe đọc live & 13 Emulator tests trên CI. |
| 4 | `firebase_auth` — Firebase Auth (Google & Email) | `PARTIAL` | Google Sign-In hoạt động; chờ thêm Authorized Domains & `SESSION_SECRET` / `ORDER_RECEIPT_SECRET` trên Vercel. |
| 5 | `payos` — PayOS Payment Gateway (`G18`) | `BLOCKED_OWNER_ACTION` | Khóa cứng 6 cờ thanh toán = `false`; chờ KYC & đủ 4 biến `PAYOS_*`. |
| 6 | `resend` — Resend Transactional Email (`EMAIL`) | `NOT_CONFIGURED` | **18 mẫu song ngữ VI/EN** HTML-escaped, idempotency 24h TTL, probe chỉ đọc `GET /domains`. Chờ `EMAIL_PROVIDER_API_KEY`, `EMAIL_FROM` & DNS. |
| 7 | `dns_https` — DNS, HTTPS & Canonical Redirect | `PARTIAL` | Đã thêm redirect 308 `www.nexoone.asia` → `nexoone.asia` trong `vercel.json`; chờ deploy & kiểm tra live. |
| 8 | `sentry` — Sentry Error Monitoring | `NOT_CONFIGURED` | Đã có pure-Node hook `reportServerErrorToSentry()` (`server/lib/monitoring.ts`); chờ `SENTRY_DSN`. |
| 9 | `upstash` — Upstash Redis (Distributed Rate Limit) | `NOT_CONFIGURED` | Đã có pure-Node hook `checkDistributedRateLimit()` & `probeUpstashConnection()`; tự động fallback in-memory. |
| 10 | `einvoice` — Electronic Invoice & Tax (VAT) | `BLOCKED_OWNER_ACTION` | Chờ hợp đồng nhà cung cấp & rà soát thuế/kế toán. |
| 11 | `domain_registrar` — Domain Registrar API | `NOT_CONFIGURED` | Tra cứu RDAP/DoH **LIVE** (`VERIFIED`); cấp phát dùng fallback thủ công. |
| 12 | `facebook_oauth` — Facebook OAuth 2.0 | `NOT_CONFIGURED` | Tùy chọn; cookie HMAC an toàn (`FACEBOOK_CLIENT_ID`, `FACEBOOK_CLIENT_SECRET`, `SESSION_SECRET`). |
| 13 | `webhook` — Webhook Verification & Idempotency | `NOT_CONFIGURED` | Chờ `WEBHOOK_SIGNING_SECRET` và `PAYOS_CHECKSUM_KEY` kèm test replay thực tế. |
| 14 | `backup_recovery` — Scheduled Backups & Rollback | `BLOCKED_OWNER_ACTION` | Đã có `docs/ROLLBACK_PLAN_V500.md`; chờ bật Firestore Scheduled Export / PITR trên GCP. |
| 15 | `legal_commercial` — Legal, Privacy & Commercial Docs | `BLOCKED_OWNER_ACTION` | Chờ luật sư duyệt điều khoản/bảo mật/hoàn tiền và chủ sở hữu duyệt pháp nhân/MST. |

