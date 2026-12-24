# OWNER ACTION CHECKLIST — NEXO ONE ASIA V4.0.1

Danh sách việc chỉ **chủ sở hữu** mới có quyền thực hiện (cần tài khoản, khóa bí mật, KYC hoặc phê duyệt pháp lý). Không lưu bất kỳ giá trị bí mật nào vào Git hoặc trình duyệt.

## 1. Kho mã nguồn, Node 22 & Sửa lỗi HTTP 500 trên Vercel (`BLOCKED_OWNER_ACTION`)
- [ ] Push bản cập nhật `V4.0.1` (bao gồm `engines.node >=22.0.0`, `esbuild: "^0.28.0"`, và redirect `www.nexoone.asia` trong `vercel.json`) lên `https://github.com/taminhnghia/NEXOONE-ASIA` nhánh `main`.
- [ ] Trong **Vercel → Project Settings → General → Node.js Version**, xác nhận chọn **22.x**.
- [ ] Tạo/cập nhật `package-lock.json` trong repo local rồi chạy `npm audit --omit=dev` và xác nhận GitHub Actions CI chạy xanh đủ **13 bài test Firestore Emulator**.
- [ ] Sau khi deploy V4.0.1, mở **Vercel Logs** và kiểm tra `GET https://nexoone.asia/api/health` trả **HTTP 200** (xác nhận hết lỗi `FUNCTION_INVOCATION_FAILED` trên `/api/health`, `/api/ops`, `/api/leads`, `/api/orders`).
- [ ] Trong **Vercel → Domains**, xác nhận `www.nexoone.asia` chuyển hướng **308 Permanent Redirect** sang `https://nexoone.asia`.
- [ ] Cấu hình các biến cơ bản trên Vercel: `APP_ENV=production`, `BUSINESS_MODE=precommercial`, `APP_URL`, `OFFICIAL_SITE_URL`, `VERCEL_FALLBACK_URL`, `SESSION_SECRET`, `ORDER_RECEIPT_SECRET`, `WEBHOOK_SIGNING_SECRET`.

## 2. Firebase & Database — Gate G16 (`BLOCKED_OWNER_ACTION`)
- [ ] Cấp Service Account tối thiểu (`roles/datastore.user`) cho project **`aqueous-zephyr-v4cnq`**.
- [ ] Đặt `FIREBASE_SERVICE_ACCOUNT_JSON` và `FIREBASE_DATABASE_ID=ai-studio-nexoone-8bb0a5f8-bc10-4757-babf-f06e6b37df91` trên Vercel Production.
- [ ] Gọi `GET https://nexoone.asia/api/health?probe=db` và xác nhận `databaseState: "READ_VERIFIED"`.
- [ ] Sao lưu rules hiện tại, bật Scheduled Backups/PITR trước khi mở bán, rà soát diff `DRAFT_firestore.rules` rồi mới duyệt triển khai production.
- [ ] Vào **Firebase Auth → Settings → Authorized Domains**, thêm: `nexoone.asia`, `www.nexoone.asia`, `nexoone-asia.vercel.app`.

## 3. Resend Email Center (`NOT_CONFIGURED`)
- [ ] Tạo tài khoản Resend và xác minh tên miền `nexoone.asia`.
- [ ] Thêm bản ghi DNS `SPF`, `DKIM`, `DMARC` theo mẫu tại `/admin/production-readiness` (tab Email Center).
- [ ] Đặt `EMAIL_PROVIDER=resend`, `EMAIL_PROVIDER_API_KEY`, `EMAIL_FROM=noreply@nexoone.asia`, `EMAIL_REPLY_TO` trên Vercel.
- [ ] Bấm **Kiểm tra kết nối an toàn** trên thẻ Resend tại `/admin/production-readiness` (probe chỉ đọc `GET /domains`, không gửi email thật).

## 4. PayOS & Thanh toán — Gate G18 (`BLOCKED_OWNER_ACTION`)
- [ ] Hoàn tất KYC doanh nghiệp với PayOS và tạo kênh thanh toán chính thức.
- [ ] Cấu hình đủ 4 biến: `PAYOS_CLIENT_ID`, `PAYOS_API_KEY`, `PAYOS_CHECKSUM_KEY`, `PAYOS_MERCHANT_ACCOUNT_NUMBER`.
- [ ] Đăng ký webhook: `https://nexoone.asia/api/ops?action=payment_webhook&provider=payos`.
- [ ] Giữ toàn bộ 6 cờ thanh toán = `"false"` cho tới khi test giao dịch thật giá trị nhỏ có chủ sở hữu phê duyệt.

## 5. Vận hành khuyến nghị & Pháp lý (`BLOCKED_OWNER_ACTION`)
- [ ] (Khuyến nghị) Thêm `SENTRY_DSN`, `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` trên Vercel.
- [ ] (Tùy chọn) Thêm `FACEBOOK_CLIENT_ID`/`FACEBOOK_CLIENT_SECRET` hoặc `DOMAIN_REGISTRAR_API_KEY`.
- [ ] Luật sư rà soát Điều khoản, Chính sách bảo mật (NĐ 13/2023/NĐ-CP), Chính sách hoàn tiền, SLA.
- [ ] Kế toán/thuế duyệt VAT và kết nối nhà cung cấp hóa đơn điện tử (`EINVOICE_PROVIDER_API_KEY`).
- [ ] Hoàn tất UAT live (G17) và chỉ ký duyệt chuyển `BUSINESS_MODE=commercial` khi **cả 7 cổng** đạt `VERIFIED`.
