# OWNER ACTION CHECKLIST — NEXO ONE ASIA V4.0.0

Danh sách các việc chỉ **chủ sở hữu** mới có quyền thực hiện (cần tài khoản, khóa bí mật, KYC hoặc phê duyệt pháp lý). Không lưu bất kỳ giá trị bí mật nào vào Git hoặc trình duyệt.

## 1. Kho mã nguồn & Vercel (`BLOCKED_OWNER_ACTION`)
- [ ] Push bản cập nhật `V4.0.0` (bao gồm `esbuild: "^0.28.0"`) lên `https://github.com/taminhnghia/NEXOONE-ASIA` nhánh `main`.
- [ ] Kiểm tra Vercel project trỏ đúng repo `NEXOONE-ASIA`, domain `nexoone-asia.vercel.app` và `nexoone.asia`.
- [ ] Cấu hình các biến môi trường cơ bản: `APP_ENV=production`, `BUSINESS_MODE=precommercial`, `APP_URL`, `OFFICIAL_SITE_URL`, `VERCEL_FALLBACK_URL`, `SESSION_SECRET`, `ORDER_RECEIPT_SECRET`, `WEBHOOK_SIGNING_SECRET`.
- [ ] Giữ toàn bộ 6 cờ thanh toán ở giá trị `"false"`.

## 2. Firebase & Database — Gate G16 (`BLOCKED_OWNER_ACTION`)
- [ ] Tạo/cấp Service Account với quyền tối thiểu (`roles/datastore.user`) cho project `aqueous-zephyr-v4cnq`.
- [ ] Đặt `FIREBASE_SERVICE_ACCOUNT_JSON` (hoặc 4 biến tách rời) và `FIREBASE_DATABASE_ID=ai-studio-nexoone-8bb0a5f8-bc10-4757-babf-f06e6b37df91` trên Vercel.
- [ ] Gọi `GET /api/health?probe=db` và xác nhận `databaseState: "READ_VERIFIED"`.
- [ ] Sao lưu rules hiện tại, rà soát diff `DRAFT_firestore.rules` và `database/firestore.indexes.json` rồi mới deploy khi bạn phê duyệt.
- [ ] Vào Firebase Auth → Settings → Authorized Domains, thêm: `nexoone.asia`, `www.nexoone.asia`, `nexoone-asia.vercel.app`.

## 3. Email giao dịch (`NOT_CONFIGURED`)
- [ ] Tạo tài khoản Resend / SendGrid và xác minh domain `nexoone.asia`.
- [ ] Thêm bản ghi DNS `SPF`, `DKIM`, `DMARC` theo mẫu tại `/admin/production-readiness` (tab Email Center).
- [ ] Cấu hình `EMAIL_PROVIDER`, `EMAIL_PROVIDER_API_KEY`, `EMAIL_FROM`, `EMAIL_REPLY_TO` trên Vercel.

## 4. PayOS & Thanh toán — Gate G18 (`BLOCKED_OWNER_ACTION`)
- [ ] Hoàn tất KYC doanh nghiệp với PayOS / ngân hàng.
- [ ] Cấu hình đủ 4 biến: `PAYOS_CLIENT_ID`, `PAYOS_API_KEY`, `PAYOS_CHECKSUM_KEY`, `PAYOS_MERCHANT_ACCOUNT_NUMBER`.
- [ ] Đăng ký webhook: `https://nexoone.asia/api/ops?action=payment_webhook&provider=payos`.
- [ ] Thực hiện kiểm thử giao dịch thật giá trị nhỏ có chủ sở hữu giám sát & phê duyệt.
- [ ] Cung cấp `COMPANY_BANK_ACCOUNT`, `VIETQR_BANK_BIN`, `VIETQR_ACCOUNT_NAME` cho đối soát thủ công maker-checker.

## 5. Pháp lý & Khai trương thương mại (`BLOCKED_OWNER_ACTION`)
- [ ] Luật sư rà soát Điều khoản dịch vụ, Chính sách bảo mật, Chính sách hoàn tiền, SLA.
- [ ] Kế toán/thuế xác nhận cấu hình VAT và tích hợp hóa đơn điện tử (`EINVOICE_PROVIDER_API_KEY`).
- [ ] Hoàn tất UAT live (G17): J01–J15 & A01–A15 trên URL thật.
- [ ] Chỉ ký duyệt đổi `BUSINESS_MODE=commercial`, bật SEO indexing và mở cờ thanh toán khi tất cả cổng G16–G18 đạt.
