# CHECKLIST GO-LIVE THƯƠNG MẠI — NEXO ONE ASIA V6.0.0

> Chỉ chuyển `BUSINESS_MODE=commercial` khi **TẤT CẢ 7 cổng (G16, G17, G18, EMAIL, LEGAL_TAX, SECURITY, OWNER)** đạt **`VERIFIED`**.

## Bước 1 — Push & Kiểm định CI (Cổng G17)
- [ ] Push bản `V6.0.0` lên nhánh `main` của `taminhnghia/NEXOONE-ASIA`.
- [ ] GitHub Actions CI xanh toàn bộ (build, tests, `bun audit`, 13 bài Firestore Emulator).
- [ ] Vercel Production deploy xanh (`https://nexoone.asia/api/health` trả `HTTP 200`, `version: "V6.0.0"`).
- [ ] Xác nhận redirect `https://www.nexoone.asia` → `https://nexoone.asia` (`308`).
- [ ] Kiểm tra đăng xuất toàn portal (`AccountMenu`, sidebar, mobile drawer, Customer/Partner/Affiliate).

## Bước 2 — Cơ sở dữ liệu & Backup (Cổng G16)
- [ ] Nạp `FIREBASE_SERVICE_ACCOUNT_JSON` & `FIREBASE_DATABASE_ID` đúng trên Vercel Production.
- [ ] Xác nhận `/api/health?probe=db` trả `READ_VERIFIED`.
- [ ] Rà soát diff & duyệt deploy `firestore.rules` (chứa `hasSuperAdminClaim()`).
- [ ] Bật Scheduled Backups / PITR trên Google Cloud Console.

## Bước 3 — Bảo mật & Custom Claims (Cổng SECURITY)
- [ ] Sinh `SESSION_SECRET` và `ORDER_RECEIPT_SECRET` (`openssl rand -hex 32`).
- [ ] Gán custom claim `{ super_admin: true, role: 'super_admin' }` cho UID chủ sở hữu.
- [ ] Xác nhận đăng nhập lại vẫn vào được `/admin/production-readiness`.
- [ ] Đặt `LEGACY_EMAIL_SUPER_ADMIN_FALLBACK="false"` trên Vercel và redeploy.
- [ ] Chạy Safe Test Sentry và xác nhận event hiển thị trên Sentry Dashboard.

## Bước 4 — Email Giao dịch & Inbound Webhook (Cổng EMAIL)
- [ ] Xác nhận `EMAIL_PROVIDER=resend`, `EMAIL_FROM=NEXO ONE ASIA <noreply@mail.nexoone.asia>`, `EMAIL_REPLY_TO` là hộp thư thực.
- [ ] Chạy Safe Test Resend (read-only domain check).
- [ ] Đăng ký Resend Webhook (`https://nexoone.asia/api/ops?action=email_webhook&provider=resend`) và lưu `RESEND_WEBHOOK_SECRET`.
- [ ] Gửi 1 email thử nghiệm nội bộ và xác nhận log webhook.

## Bước 5 — Thanh toán PayOS (Cổng G18)
- [ ] Đối chiếu độc lập đủ 4 biến `PAYOS_*` + `WEBHOOK_SIGNING_SECRET`.
- [ ] Đăng ký webhook `https://nexoone.asia/api/ops?action=payment_webhook&provider=payos`.
- [ ] Thực hiện 1 giao dịch thật giá trị nhỏ có chủ sở hữu giám sát & đối soát thành công.

## Bước 6 — Pháp lý, Thuế & Hóa đơn điện tử (Cổng LEGAL_TAX)
- [ ] Luật sư duyệt `/terms`, `/privacy`, `/refund-policy`, `/sla` (NĐ 13/2023/NĐ-CP).
- [ ] Kế toán duyệt quy trình thuế GTGT và cấu hình `EINVOICE_PROVIDER_API_KEY`.

## Bước 7 — Phê duyệt Mở bán của Chủ sở hữu (Cổng OWNER)
- [ ] Truy cập `/admin/commercial-launch`, rà soát quy trình 8 bước.
- [ ] Ghi nhật ký phê duyệt qua `POST /api/ops?action=commercial_approval`.
- [ ] Cập nhật thủ công trên Vercel: `BUSINESS_MODE=commercial` (và mở từng cờ thanh toán theo kế hoạch).
- [ ] Gỡ `noindex, nofollow` & mở `robots.txt` **chỉ khi** chủ sở hữu phê duyệt mở SEO công khai.
