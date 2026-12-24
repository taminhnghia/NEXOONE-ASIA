# Sổ Tay Vận Hành Production — NEXO ONE ASIA (`V5.2.0`)

## 1. Các Endpoint Kiểm Tra & Webhook Chính Thức

| Mục đích | Method & URL | Xác thực |
|---|---|---|
| Health check (cô lập, không load Firebase Admin) | `GET https://nexoone.asia/api/health` | Công khai |
| Database read probe | `GET https://nexoone.asia/api/health?probe=db` | Công khai (chỉ trả metadata, không lộ secret) |
| Vercel Cron Automation (`0 2 * * *` = 09:00 GMT+7) | `GET https://nexoone.asia/api/ops?action=automation_cron` | `Authorization: Bearer <CRON_SECRET>` |
| Resend Webhook (`mail.nexoone.asia`, 9 sự kiện) | `POST https://nexoone.asia/api/ops?action=email_webhook&provider=resend` | Svix raw-body HMAC (`RESEND_WEBHOOK_SECRET`) |
| PayOS Webhook | `POST https://nexoone.asia/api/ops?action=payment_webhook&provider=payos` | Checksum HMAC (`PAYOS_CHECKSUM_KEY`) |
| Email Center 360 / Scheduler / Readiness 3.0 | `/api/ops?action=email_inbox` · `automation_scheduler` · `readiness_summary` | Admin ID Token (`emailVerified == true`) |

## 2. Xử Lý Sự Cố Thường Gặp

- **Cron trả `503 SECRET_NOT_CONFIGURED`:** Kiểm tra biến `CRON_SECRET` (≥16 ký tự) trên Vercel Production rồi redeploy.
- **Cron trả `401 UNAUTHENTICATED`:** Header `Authorization: Bearer ...` không khớp `CRON_SECRET`.
- **Resend Webhook trả `503` / `401`:** Kiểm tra `RESEND_WEBHOOK_SECRET` (`whsec_...`) và đảm bảo không có proxy chỉnh sửa raw request body.
- **PayOS Webhook trả `401 PROVIDER_NOT_CONFIGURED`:** Kiểm tra `PAYOS_CHECKSUM_KEY` đã tồn tại ở đúng môi trường (Production vs Preview).
- **Lỗi `ERR_REQUIRE_ESM` sau deploy mới:** Chạy ngay `npm run smoke:runtime` cục bộ và kiểm tra `npm ls jose jwks-rsa firebase-admin` (bắt buộc giữ `firebase-admin@13.10.0` → `jwks-rsa@3.2.2` → `jose@4.15.9`).

## 3. Khôi Phục Nhanh (Rollback)

1. Trong **Vercel → Deployments**, chọn bản deployment ổn định gần nhất → **Promote to Production / Rollback**.
2. Nếu cần khóa khẩn cấp thương mại: đặt `BUSINESS_MODE=precommercial` và tắt cả 6 cờ thanh toán → redeploy.
3. Đối chiếu `GET /api/health` và lịch sử `schedulerRuns` / `emailWebhookEvents`.
