# COMMERCIAL LAUNCH CHECKLIST — NEXO ONE ASIA V5.0.0

**Nguyên tắc bắt buộc**: Giữ `BUSINESS_MODE=precommercial`, `<meta name="robots" content="noindex, nofollow" />` và toàn bộ 6 cờ thanh toán ở `false` cho tới khi **đủ 7 cổng bắt buộc** đạt `VERIFIED`.

| Hạng mục | Cổng | Trạng thái | Điều kiện mở khóa |
|---|---|---|---|
| Push V5.0.0 (`firebase-admin@13.10.0` + `bun.lock`) & hết `ERR_REQUIRE_ESM` trên Vercel | `G17` | `IMPLEMENTED` / `BLOCKED_OWNER_ACTION` | Xác nhận `/api/health`, `/api/ops`, `/api/orders`, `/api/leads` không còn HTTP 500 trên `nexoone.asia` |
| Redirect 308 `www.nexoone.asia` → `nexoone.asia` & Live UAT | `G17` | `PARTIAL` / `BLOCKED_OWNER_ACTION` | Xác nhận trực tiếp sau deploy V5.0.0 |
| Firebase Admin SDK & Named DB `READ_VERIFIED` (`aqueous-zephyr-v4cnq`) | `G16` | `BLOCKED_OWNER_ACTION` | Thêm `FIREBASE_SERVICE_ACCOUNT_JSON` & xác nhận `/api/health?probe=db` = `READ_VERIFIED` |
| Firestore Rules, 13 Emulator Tests (CI) & Scheduled Backups | `G16` | `BLOCKED_OWNER_ACTION` | Pass CI Java 21, sao lưu, duyệt production rules & bật Scheduled Export/PITR |
| PayOS KYC + đủ 4 biến `PAYOS_*` + Webhook + Test thật nhỏ | `G18` | `BLOCKED_OWNER_ACTION` | Giữ 6 cờ thanh toán = `false` cho tới khi hoàn tất G18 |
| Resend Email (18 mẫu VI/EN) + SPF/DKIM/DMARC verified | `EMAIL` | `NOT_CONFIGURED` | Xác minh domain `nexoone.asia`, nạp `EMAIL_PROVIDER_API_KEY` + `EMAIL_FROM` và pass Safe Probe |
| Điều khoản, Bảo mật, Hoàn tiền, VAT & Hóa đơn điện tử | `LEGAL_TAX` | `BLOCKED_OWNER_ACTION` | Luật sư & kế toán duyệt bằng văn bản |
| `SESSION_SECRET`, `ORDER_RECEIPT_SECRET`, `WEBHOOK_SIGNING_SECRET`, lockfile audit | `SECURITY` | `BLOCKED_OWNER_ACTION` | Thiết lập trên Vercel Production & xác nhận CI audit xanh |
| Phê duyệt bằng văn bản của chủ sở hữu | `OWNER` | `BLOCKED_OWNER_ACTION` | Chỉ mở `BUSINESS_MODE=commercial` sau khi đủ 6 cổng trên đạt `VERIFIED` |

