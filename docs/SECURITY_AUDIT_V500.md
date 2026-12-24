# NEXO ONE ASIA — SECURITY AUDIT (V5.0.0 → V5.1.0)

**Phiên bản:** `V5.1.0` · **Phạm vi:** Backend Serverless (`12/12` files), Firebase Rules, Auth/RBAC, Resend Webhook (Svix), Email Center 360, Automation Scheduler, Monitoring/Rate Limit, Dependency Chain.

---

## 1. Dependency Chain & CI Security Audit

| Gói | Phiên bản V5.1.0 | Trạng thái | Ghi chú |
|---|---|---|---|
| `firebase-admin` | `13.10.0` | `VERIFIED` | Ghim tương thích CommonJS/ESM, tránh regression từ `14.7.0` |
| `jwks-rsa` | `3.2.2` | `VERIFIED` | Kéo `jose@4.15.9` hỗ trợ dual CJS+ESM |
| `jose` | `4.15.9` | `VERIFIED` | Kiểm chứng 3 chế độ bằng `runtime-smoke-check.mjs` |
| `bun audit --audit-level=high` | Trong `.github/workflows/ci.yml` | `IMPLEMENTED` / `PARTIAL` | Đã tích hợp vào CI; chưa chạy cục bộ do thiếu `bun.lock` |

---

## 2. Kiểm soát xác thực, phân quyền & Cron

- **Owner / Super Admin:** `taminhnghia.com@gmail.com` — bắt buộc `emailVerified == true` ở Client, Server và `firestore.rules`.
- **Fail-closed mặc định:** `/api/orders`, `/api/leads`, `/api/quotes`, `/api/tickets`, `/api/ops?action=email_inbox`, `email_inbound_detail`, `email_status`, `email_reply`, `automation_scheduler`, `readiness_test` đều trả `HTTP 401 UNAUTHENTICATED` khi thiếu/sai token.
- **Cron Endpoint (`automation_cron`):** Yêu cầu `Authorization: Bearer <CRON_SECRET>` so sánh hằng thời gian (`crypto.timingSafeEqual`); thiếu `CRON_SECRET` trả **`503 SECRET_NOT_CONFIGURED`**.
- **Readiness Probes an toàn:** Allowlist **18 khóa** trên `/api/ops?action=readiness_test`, không gửi email/thanh toán thật, không trả secret.

---

## 3. Resend Webhook & Email Center 360 Security

- **Raw-body Preservation:** `server.ts` giữ nguyên `req.rawBody` `Buffer` (giới hạn `256kb`).
- **Xác thực Svix HMAC-SHA256:** Kiểm tra `svix-id`, `svix-timestamp`, `svix-signature` với `RESEND_WEBHOOK_SECRET`, so sánh `crypto.timingSafeEqual`.
- **Chống Replay & Trùng lặp:** Từ chối timestamp lệch quá **±5 phút**; lưu `emailWebhookEvents` trên Firestore (fallback in-memory).
- **Bảo vệ tệp đính kèm Inbound:** Giới hạn **10 MB**, chặn các đuôi nguy hiểm (`.exe`, `.bat`, `.cmd`, `.com`, `.scr`, `.msi`, `.dll`, `.js`, `.mjs`, `.cjs`, `.vbs`, `.ps1`, `.sh`, `.php`, `.py`, `.rb`, `.jar`, `.html`, `.htm`, `.svg`).
- **Chống XSS:** Mọi biến nội suy trong 18 mẫu email đi qua `escapeHtml()`.

---

## 4. Monitoring, Rate Limiting & Zero-Secret

- **Upstash Redis Scoped Rate Limiting:** 10 scope (`auth`, `domain_check`, `contact`, `leads`, `quotes`, `checkout`, `public_api`, `admin_action`, `ai_recommend`, `webhook_provider`), fallback `in_memory` khi chưa cấu hình.
- **Sentry HTTP Store API:** Release `nexo-one-asia@5.1.0`, lọc sạch secret/token/header nhạy cảm trước khi gửi.
- **Pre-commercial Locks:** Giữ nguyên `BUSINESS_MODE=precommercial`, `<meta name="robots" content="noindex, nofollow" />`, cả 6 cờ thanh toán = `false` và 7 cổng mở bán đang khóa.

---

## 5. Rủi ro còn mở trước Go-Live

1. **`BLOCKED_OWNER_ACTION` — CI & Lockfile Audit:** Chạy `bun install`, commit `bun.lock` để thực thi `bun audit --audit-level=high` + 13 bài Firestore Emulator.
2. **`BLOCKED_OWNER_ACTION` — Live Verification:** Chưa có kiểm chứng độc lập trên Production cho PayOS, Resend webhook (`mail.nexoone.asia`) và `/api/health?probe=db`.
3. **`NOT_CONFIGURED` — Upstash Live, Sentry Live & `CRON_SECRET`:** Cần nạp trên Vercel Production trước khi mở thương mại.
