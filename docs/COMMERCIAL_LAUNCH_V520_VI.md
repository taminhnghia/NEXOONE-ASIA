# Quy Trình Mở Bán Thương Mại — NEXO ONE ASIA (`V5.2.0`)

Hiện tại hệ thống **giữ nguyên chế độ an toàn `BUSINESS_MODE=precommercial`**, `<meta name="robots" content="noindex, nofollow" />` và cả 6 cờ thanh toán ở `false`.

## 1. 7 Cổng Mở Bán Bắt Buộc

1. **`G16` — Database Production:** `GET /api/health?probe=db` trả `READ_VERIFIED`, đã bật Scheduled Backups/PITR trên GCP, đã deploy `firestore.rules` (gồm khóa 9 collection bảo vệ/nội bộ).
2. **`G17` — Release & CI (`V5.2.0`):** `bun.lock` đã commit, GitHub Actions CI xanh (`bun audit --audit-level=high` + 13 bài Firestore Emulator + `runtime-smoke-check.mjs`), 0 lỗi `ERR_REQUIRE_ESM` trên Vercel.
3. **`G18` — PayOS Live Verification:** Xác nhận bằng chứng kiểm chứng độc lập webhook `POST /api/ops?action=payment_webhook&provider=payos`, khớp số tiền/mã đơn, idempotency chống trùng & đối soát kế toán.
4. **`EMAIL` — Resend (`mail.nexoone.asia`):** Xác nhận gửi outbound, nhận inbound (nếu dùng) và webhook HTTP `200` với `RESEND_WEBHOOK_SECRET`.
5. **`LEGAL_TAX` — Pháp lý & Thuế:** Hoàn tất điều khoản, chính sách bảo mật (NĐ 13/2023/NĐ-CP), hoàn tiền, VAT và hóa đơn điện tử.
6. **`SECURITY` — Bảo mật Production:** Đã xác nhận `bun audit`, `SESSION_SECRET`, `ORDER_RECEIPT_SECRET`, `WEBHOOK_SIGNING_SECRET`, `CRON_SECRET`, Sentry event thực tế *(Upstash Redis là `OPTIONAL`, không chặn mở bán)*.
7. **`OWNER` — Phê duyệt cuối:** Chủ sở hữu (`taminhnghia.com@gmail.com`) ký duyệt mở bán theo giai đoạn.

## 2. Kích Hoạt Có Kiểm Soát (Chỉ Sau Khi Đủ 7 Cổng)

1. Mở **`PAYMENT_ENABLED=true`**, kiểm tra 1 giao dịch giá trị nhỏ có giám sát.
2. Chuyển **`BUSINESS_MODE=commercial`** và bật **`LIVE_PAYMENT_ENABLED=true`** (giữ `AUTO_REFUND_ENABLED`, `REAL_PAYOUT_ENABLED`, `AUTO_SETTLEMENT_ENABLED` ở `false` cho tới giai đoạn 2).
3. Chỉ bật `<meta name="robots" content="index, follow" />` sau khi hoàn tất kiểm tra SEO & pháp lý.
4. Lưu sẵn thao tác Rollback: chuyển lại `BUSINESS_MODE=precommercial` & redeploy (xem `docs/PRODUCTION_RUNBOOK_V520_VI.md`).
