# Báo Cáo Nghiệm Thu Cuối — NEXO ONE ASIA V5.2.0

**Phiên bản:** `V5.2.0` (`package.json`: `5.2.0`)
**Commit tham chiếu do Owner cung cấp:** `9269ce31f85764b6da5c8bc9799f23c82c58cfe7`
**Chế độ hiện tại:** `BUSINESS_MODE=precommercial` (`<meta name="robots" content="noindex, nofollow" />`, cả 6 payment flags = `false`)
**Ngân sách Vercel Functions:** **12/12** (`find api -type f | wc -l` = `12`)
**Owner / Super Admin:** `taminhnghia.com@gmail.com` (`emailVerified == true`)

> Tài liệu này chỉ ghi nhận bằng chứng **đã chạy thực tế** tại workspace cục bộ. Mọi hạng mục cần khóa thật trên Vercel Production, Java/Firestore Emulator, mạng ngoài hoặc giao dịch thật đều được tách rõ trạng thái `CONFIGURED`, `PARTIAL`, `NOT_CONFIGURED`, `OPTIONAL` hoặc `BLOCKED_OWNER_ACTION`.

## 1. Bảng Nghiệm Thu Chi Tiết V5.2.0

| Hạng mục | Trạng thái | Bằng chứng thực tế |
|---|---|---|
| Đồng bộ `V5.2.0`, build & typecheck | **VERIFIED** | `compile_applet` thành công; `lint_applet` (`tsc --noEmit`) exit code 0 |
| Bộ kiểm thử tự động (Vitest) | **VERIFIED** | **26 passed \| 1 skipped (27 files)** · **323 passed \| 13 skipped (336 tests)** |
| Chống lỗi `ERR_REQUIRE_ESM` (`V4.0.2`) | **VERIFIED** | `runtime-smoke-check.mjs` PASS cả 3 chế độ (`node`, `--no-experimental-require-module`, `npx tsx`) |
| Firestore Distributed Protection Engine | **VERIFIED** (code + test adapter) / **PARTIAL** (live DB) | `server/services/firestoreProtection.ts` đạt kiểm thử đồng thời rate limit, lock, lease, idempotency conflict, dedup, fail-closed & TTL cleanup; chưa có live Admin DB tại workspace |
| Rules bảo vệ collection nội bộ | **IMPLEMENTED** | `firestore.rules` khóa `allow read, write: if false` rõ ràng cho 9 collection bảo vệ/scheduler/webhook |
| Upstash Redis Optional Architecture | **VERIFIED** (optional) | Trả `OPTIONAL` (`commercialBlocker: false`) khi không cấu hình; không bắt buộc gắn thẻ tín dụng |
| Vercel Cron (`GET /api/ops?action=automation_cron`, `0 2 * * *`) | **VERIFIED** (local) / **BLOCKED_OWNER_ACTION** (live) | Xác thực `Authorization: Bearer CRON_SECRET` bằng `timingSafeEqual`; local trả `503 SECRET_NOT_CONFIGURED` khi thiếu biến, `401` khi sai token, `200` khi hợp lệ (10 job + TTL cleanup) |
| Resend Webhook (`mail.nexoone.asia`) & Email Center 360 | **IMPLEMENTED** / **BLOCKED_OWNER_ACTION** | Owner báo đã nạp `EMAIL_PROVIDER`, `EMAIL_PROVIDER_API_KEY`, `EMAIL_FROM`, `EMAIL_REPLY_TO` trên Vercel; chờ kiểm chứng live send/inbound & `RESEND_WEBHOOK_SECRET` |
| PayOS (`POST /api/ops?action=payment_webhook&provider=payos`) | **CONFIGURED** (owner-reported) / **BLOCKED_OWNER_ACTION** (`G18`) | Đã sửa tài liệu webhook khớp handler thật (`payment_webhook&provider=payos`). Local trả `401 PROVIDER_NOT_CONFIGURED`. Chờ bằng chứng kiểm chứng độc lập trên Production |
| Sentry HTTP Store Ingestion (`SENTRY_DSN`) | **CONFIGURED** (owner-reported) / **IMPLEMENTED** | Nâng cấp release `nexo-one-asia@5.2.0`, sampling bảo thủ, lọc email/SĐT/bank/token/secret và thêm `sendSafeSentryVerificationEvent()`. Chưa tự đánh dấu `VERIFIED` trước khi thấy event thật trên Sentry |
| Production Readiness Center 3.0 (18 thẻ) | **VERIFIED** | Hiển thị tách biệt `CONFIGURED`, `VERIFIED`, `IMPLEMENTED`, `PARTIAL`, `NOT_CONFIGURED`, `OPTIONAL`, `BLOCKED_OWNER_ACTION`, `FAILED` |
| 13 bài Firestore Emulator Rules | **PARTIAL** | Bỏ qua tại workspace cục bộ (thiếu Java); cần chạy trên GitHub Actions CI |
| `bun audit --audit-level=high` | **IMPLEMENTED** / **PARTIAL** | Đã có trong `.github/workflows/ci.yml`; chưa thực thi cục bộ do thiếu `bun.lock` |
| 7 cổng mở bán thương mại | **BLOCKED_OWNER_ACTION** | Giữ khóa đủ 7 cổng (`G16`, `G17`, `G18`, `EMAIL`, `LEGAL_TAX`, `SECURITY`, `OWNER`) |

## 2. Kết Quả Probe Cục Bộ (`http://127.0.0.1:3000`)

| Endpoint | HTTP | Kết quả |
|---|---|---|
| `GET /api/health` | `200` | `version: "V5.2.0"`, `businessMode: "precommercial"`, `databaseState: "NOT_CONFIGURED"` |
| `GET /api/health?probe=db` | `200` | `databaseState: "NOT_CONFIGURED"` |
| `GET /api/ops?action=email_templates` | `200` | `verifiedDomain: "mail.nexoone.asia"` |
| `GET /api/ops?action=automation_cron` (no secret) | `503` | `SECRET_NOT_CONFIGURED` |
| `POST /api/ops?action=email_webhook&provider=resend` (no secret) | `503` | `SECRET_NOT_CONFIGURED` |
| `POST /api/ops?action=payment_webhook&provider=payos` | `401` | `PROVIDER_NOT_CONFIGURED` (`PAYOS_CHECKSUM_KEY not configured.`) |
| `GET /api/ops?action=email_inbox` / `automation_scheduler` / `readiness_summary` / `/api/orders` / `/api/leads` | `401` | `UNAUTHENTICATED` |

## 3. Việc Cần Owner Hoàn Tất Tiếp Theo

1. Chạy `bun install`, commit `bun.lock` và push `V5.2.0` lên `main` để GitHub Actions chạy `bun audit --audit-level=high` + 13 bài Firestore Emulator.
2. Kiểm tra trên Vercel Production đã có `CRON_SECRET`, `RESEND_WEBHOOK_SECRET` và `FIREBASE_SERVICE_ACCOUNT_JSON`.
3. Vào `/admin/production-readiness` chạy Safe Test cho Firebase, Sentry, Resend, PayOS và xác nhận kết quả hiển thị thực tế trên từng dashboard trước khi nâng sang `VERIFIED`.
4. Giữ `BUSINESS_MODE=precommercial` cho tới khi đủ cả 7 cổng đạt `VERIFIED`.
