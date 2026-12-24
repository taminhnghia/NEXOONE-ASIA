# OWNER ACTION CHECKLIST — NEXO ONE ASIA V5.1.0

## 1. Push `V5.1.0` & Lockfile CI (`BLOCKED_OWNER_ACTION`)
- [ ] Kéo/chép mã nguồn `V5.1.0` về repo local `taminhnghia/NEXOONE-ASIA`.
- [ ] Chạy `bun install` để đồng bộ `bun.lock`, rồi commit `bun.lock` cùng mã nguồn.
- [ ] Push lên nhánh `main` và xác nhận **GitHub Actions CI xanh toàn bộ** (gồm `bun audit --audit-level=high`, `Node.js ESM/CJS runtime smoke check` và đủ **13 bài test Firestore Emulator**).
- [ ] Sau khi Vercel deploy `V5.1.0`, chạy kiểm tra live:
  - `GET https://nexoone.asia/api/health` → **HTTP 200**, `version: "V5.1.0"`
  - `GET https://nexoone.asia/api/health?probe=db` → **HTTP 200**
  - `GET https://nexoone.asia/api/ops?action=email_templates` → **HTTP 200**, `verifiedDomain: "mail.nexoone.asia"`
  - `GET https://nexoone.asia/api/ops?action=email_inbox` (không token) → **HTTP 401**
  - `POST https://nexoone.asia/api/ops?action=automation_cron` (không secret) → **HTTP 401** hoặc **503**
  - `GET https://nexoone.asia/api/orders` & `/api/leads` (không token) → **HTTP 401**
  - `curl -I https://www.nexoone.asia/` → **HTTP 308** sang `https://nexoone.asia/`

## 2. Firebase & Database — Gate G16 (`BLOCKED_OWNER_ACTION`)
- [ ] Xác nhận `FIREBASE_SERVICE_ACCOUNT_JSON` (project `aqueous-zephyr-v4cnq`) và `FIREBASE_DATABASE_ID=ai-studio-nexoone-8bb0a5f8-bc10-4757-babf-f06e6b37df91` trên Vercel Production.
- [ ] Xác nhận `GET https://nexoone.asia/api/health?probe=db` trả `READ_VERIFIED`.
- [ ] Bật Scheduled Exports / PITR trên GCP trước khi mở bán.

## 3. Resend (`mail.nexoone.asia`), Webhook & Email Center 360 (`BLOCKED_OWNER_ACTION`)
- [ ] Domain `mail.nexoone.asia` đã được Owner xác minh; giữ nguyên key đang hoạt động (không cần tạo lại).
- [ ] Đảm bảo có đủ trên Vercel: `EMAIL_PROVIDER=resend`, `EMAIL_PROVIDER_API_KEY`, `EMAIL_FROM="NEXO ONE ASIA <noreply@mail.nexoone.asia>"`, `EMAIL_REPLY_TO=<mailbox_that_co_nguoi_truc>`, `RESEND_WEBHOOK_SECRET`.
- [ ] Tạo Webhook Resend trỏ về `https://nexoone.asia/api/ops?action=email_webhook&provider=resend` với đủ 9 event (xem `docs/RESEND_WEBHOOK_SETUP_VI.md`).

## 4. PayOS (G18), Automation Cron, Upstash, Sentry & Pháp lý (`BLOCKED_OWNER_ACTION`)
- [ ] PayOS: Owner báo đã cấu hình và nghiệm thu, **không** cần tạo lại tài khoản/key. Cần bổ sung bằng chứng kiểm chứng độc lập (receipt/webhook log đã che secret) để nâng trạng thái sang `VERIFIED`.
- [ ] Thêm `CRON_SECRET` (`openssl rand -hex 32`) trên Vercel cho Automation Scheduler (`0 2 * * *`).
- [ ] Thêm `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` (xem `docs/UPSTASH_SETUP_VI.md`) và `SENTRY_DSN` (xem `docs/SENTRY_SETUP_VI.md`).
- [ ] Hoàn tất hồ sơ pháp lý/thuế (`LEGAL_TAX`) trước khi phê duyệt mở `BUSINESS_MODE=commercial` và gỡ `noindex, nofollow`.
