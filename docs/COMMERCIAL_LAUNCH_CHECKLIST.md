# COMMERCIAL LAUNCH CHECKLIST — NEXO ONE ASIA V4.0.1

**Nguyên tắc bắt buộc**: Hàm `evaluateCommercialLaunchGates()` khóa cứng `canActivateCommercial = false` và giữ `BUSINESS_MODE=precommercial`, `<meta name="robots" content="noindex, nofollow" />` cùng toàn bộ 6 cờ thanh toán ở `false` cho tới khi **đủ 7 cổng bắt buộc** đạt `VERIFIED`.

| Hạng mục | Cổng | Trạng thái | Điều kiện mở khóa |
|---|---|---|---|
| Firebase Admin SDK & Named DB `READ_VERIFIED` (`aqueous-zephyr-v4cnq`) | `G16` | `BLOCKED_OWNER_ACTION` | Cấu hình `FIREBASE_SERVICE_ACCOUNT_JSON` & xác minh `/api/health?probe=db` |
| Firestore Rules, Indexes & Scheduled Backups | `G16` | `BLOCKED_OWNER_ACTION` | Sao lưu rules, review `DRAFT_firestore.rules` và bật PITR/backup |
| Push V4.0.1 (`engines.node >=22`) & hết lỗi HTTP 500 Vercel API | `G17` | `FAILED` / `BLOCKED_OWNER_ACTION` | Xác nhận `/api/health`, `/api/ops`, `/api/leads`, `/api/orders` trả HTTP 200 live |
| Redirect 308 `www.nexoone.asia` → `nexoone.asia` & Live UAT J01–J15 / A01–A15 | `G17` | `PARTIAL` / `BLOCKED_OWNER_ACTION` | Kiểm tra trực tiếp trên domain production sau deploy V4.0.1 |
| PayOS KYC + đủ 4 biến `PAYOS_*` + Webhook + Test thật giá trị nhỏ | `G18` | `BLOCKED_OWNER_ACTION` | Giữ toàn bộ 6 cờ thanh toán = `false` cho tới khi hoàn tất G18 |
| Resend Transactional Email + SPF/DKIM/DMARC verified | `EMAIL` | `NOT_CONFIGURED` | Xác minh domain `nexoone.asia` trên Resend & pass Safe Probe |
| Điều khoản, Bảo mật, Hoàn tiền, SLA, VAT & Hóa đơn điện tử | `LEGAL_TAX` | `BLOCKED_OWNER_ACTION` | Luật sư & kế toán duyệt bằng văn bản |
| `SESSION_SECRET`, `ORDER_RECEIPT_SECRET`, `WEBHOOK_SIGNING_SECRET` (khuyến nghị thêm Sentry & Upstash) | `SECURITY` | `BLOCKED_OWNER_ACTION` | Sinh bằng `openssl rand -hex 32` và lưu trên Vercel Production |
| Phê duyệt bằng văn bản của chủ sở hữu | `OWNER` | `BLOCKED_OWNER_ACTION` | Chỉ sau khi đủ 6 cổng trên đạt `VERIFIED` mới đổi `BUSINESS_MODE=commercial` |
