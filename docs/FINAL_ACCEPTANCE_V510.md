# Báo Cáo Nghiệm Thu Cuối — NEXO ONE ASIA V5.1.0

**Phiên bản:** `V5.1.0` (`package.json`: `5.1.0`)
**Baseline trước đó:** `V5.0.0` (commit tham chiếu do Owner cung cấp: `851a1835729dfc7822df1d2fddf4905cccbdaf46`)
**Chế độ hiện tại:** `BUSINESS_MODE=precommercial` (Fail-Closed · `<meta name="robots" content="noindex, nofollow" />`)
**Ngân sách Vercel Serverless Functions:** **12/12** (`find api -type f | wc -l` = `12`)
**Chủ sở hữu hệ thống:** `taminhnghia.com@gmail.com` (`super_admin`, yêu cầu `emailVerified == true`)

> Tài liệu này **không** công bố PASS giả lập cho các kiểm thử yêu cầu môi trường Production, khóa bí mật thật, Java/Firestore Emulator, hoặc mạng ngoài.

## 1. Bảng Trạng Thái Hạng Mục V5.1.0

| Hạng mục | Trạng thái | Bằng chứng / Ghi chú |
|---|---|---|
| Đồng bộ V5.1.0 & bảo vệ V4.0.2 (`jose@4.15.9`, lazy import, `/api/health` cô lập) | **VERIFIED** | `runtime-smoke-check.mjs` PASS cả 3 chế độ (Node v22.24.0, `--no-experimental-require-module`, `npx tsx`) |
| Build TypeScript + Vite + `tsc --noEmit` | **VERIFIED** | `compile_applet` thành công; `lint_applet` (`tsc --noEmit`) exit code 0 |
| Bộ kiểm thử tự động (Vitest) | **VERIFIED** | **25 passed \| 1 skipped (26 files)** · **318 passed \| 13 skipped (331 tests)** |
| 13 kiểm thử Firestore Emulator Rules | **PARTIAL** | Bỏ qua tại máy trạm cục bộ do thiếu Java (`java: not found`); cần chạy trên GitHub Actions CI |
| Vercel API budget ≤ 12 | **VERIFIED** | `find api -type f` = **12** file |
| Đồng bộ domain Resend `mail.nexoone.asia` trong mã nguồn & tài liệu | **IMPLEMENTED** | `VERIFIED_RESEND_DOMAIN = 'mail.nexoone.asia'`, `EMAIL_FROM="NEXO ONE ASIA <noreply@mail.nexoone.asia>"` |
| Resend Webhook (`POST /api/ops?action=email_webhook&provider=resend`) & Email Center 360 | **IMPLEMENTED** | Raw-body Svix HMAC-SHA256, chống replay ±5 phút, dedup bền vững, đủ 9 event (kể cả `email.received`), chặn tệp đính kèm nguy hiểm; local trả `503 SECRET_NOT_CONFIGURED` khi thiếu `RESEND_WEBHOOK_SECRET` |
| Upstash Redis Scoped Rate Limit (10 scopes) | **IMPLEMENTED** | Hỗ trợ 10 scope (`auth`, `domain_check`, `contact`, `leads`, `quotes`, `checkout`, `public_api`, `admin_action`, `ai_recommend`, `webhook_provider`); fallback `in_memory` an toàn khi chưa cấu hình `UPSTASH_REDIS_REST_*` |
| Sentry HTTP Store Ingestion + Redaction | **IMPLEMENTED** | Thuần Node.js, release `nexo-one-asia@5.1.0`, lọc secret/PII, chưa có `SENTRY_DSN` trên Production nên chưa kiểm chứng nhận event thật |
| Automation Scheduler (`CRON_SECRET`, 10 job, Vercel Hobby daily cron) | **IMPLEMENTED** | Khóa phân tán Firestore transaction (fallback in-memory), chặn hành động tài chính khi `precommercial`, lịch cron `0 2 * * *` trong `vercel.json`; local trả `503 SECRET_NOT_CONFIGURED` |
| Production Readiness Center 2.0 (18 thẻ) | **VERIFIED** | Đủ 18 thẻ (giữ `facebook_oauth` + thêm `resend_inbound`, `resend_webhook`, `automation_scheduler`), không lộ secret |
| Dependency Audit (`bun audit --audit-level=high`) trong CI | **IMPLEMENTED** | Đã thêm step vào `.github/workflows/ci.yml`; chưa thực thi do workspace không có `.git` / `bun.lock` |
| Resend Live Sending & Webhook Delivery (`mail.nexoone.asia`) | **BLOCKED_OWNER_ACTION** | Owner báo đã xác minh domain; cần thêm `EMAIL_PROVIDER_API_KEY`, `EMAIL_REPLY_TO`, `RESEND_WEBHOOK_SECRET` trên Vercel & test gửi/nhận thật |
| PayOS Live Verification | **BLOCKED_OWNER_ACTION** | Owner báo đã cấu hình và nghiệm thu, nhưng chưa có bằng chứng kiểm chứng độc lập trên Production (chưa tự động nâng lên `VERIFIED`) |
| Upstash Redis Live & Sentry Live | **NOT_CONFIGURED** | Chưa xác nhận có `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`, `SENTRY_DSN` trên Vercel Production |
| 13 bài Firestore Emulator + `bun install --frozen-lockfile` + CI GitHub | **BLOCKED_OWNER_ACTION** | Cần chạy `bun install`, commit `bun.lock` và push lên nhánh `main` để GitHub Actions chạy đủ các job |
| 7 Cổng mở bán thương mại (`G16`, `G17`, `G18`, `EMAIL`, `LEGAL_TAX`, `SECURITY`, `OWNER`) | **BLOCKED_OWNER_ACTION** | Toàn bộ 7 cổng vẫn đang **khóa**; cả 6 payment flags giữ `false` |

## 2. Kết Quả Probe Cục Bộ (`http://127.0.0.1:3000`)

| Endpoint | HTTP | Kết quả thực tế |
|---|---|---|
| `GET /api/health` | `200` | `version: "V5.1.0"`, `businessMode: "precommercial"`, `databaseState: "NOT_CONFIGURED"` |
| `GET /api/health?probe=db` | `200` | `databaseState: "NOT_CONFIGURED"` (project `aqueous-zephyr-v4cnq`) |
| `GET /api/ops?action=email_templates` | `200` | `verifiedDomain: "mail.nexoone.asia"`, `configured: false` |
| `GET /api/ops?action=automation_templates` | `200` | Trả danh sách template automation |
| `GET /api/ops?action=email_inbox` (unauth) | `401` | `UNAUTHENTICATED` |
| `GET /api/ops?action=automation_scheduler` (unauth) | `401` | `UNAUTHENTICATED` |
| `POST /api/ops?action=automation_cron` (no secret) | `503` | `SECRET_NOT_CONFIGURED` |
| `POST /api/ops?action=email_webhook&provider=resend` (no secret) | `503` | `SECRET_NOT_CONFIGURED` |
| `GET /api/orders` (unauth) | `401` | `UNAUTHENTICATED` |
| `GET /api/leads` (unauth) | `401` | `UNAUTHENTICATED` |
| `POST /api/ops?action=readiness_test` (unauth) | `401` | `UNAUTHENTICATED` |

## 3. Rủi Ro & Bước Tiếp Theo Để Đạt Production Verified

1. Owner chạy `bun install`, commit `bun.lock` và push để CI chạy `bun audit --audit-level=high` + 13 bài Firestore Emulator.
2. Cấu hình các biến môi trường Production còn thiếu trên Vercel (`RESEND_WEBHOOK_SECRET`, `CRON_SECRET`, `EMAIL_REPLY_TO`, `UPSTASH_REDIS_REST_*`, `SENTRY_DSN`, kiểm tra `FIREBASE_SERVICE_ACCOUNT_JSON`).
3. Thực hiện bài kiểm thử live độc lập cho PayOS (1 đơn nhỏ + webhook + đối soát) và Resend (`mail.nexoone.asia` outbound + inbound + webhook).
4. Hoàn tất hồ sơ pháp lý/thuế (`LEGAL_TAX`) trước khi Owner phê duyệt mở từng cổng trong 7 cổng thương mại.
