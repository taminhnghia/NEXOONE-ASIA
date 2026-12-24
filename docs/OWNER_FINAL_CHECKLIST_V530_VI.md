# DANH MỤC VIỆC CHỦ SỞ HỮU CẦN LÀM CUỐI CÙNG (V5.3.0)

*Không tạo lại tài khoản đã có, không xoay vòng key đang hoạt động nếu không bị lộ.*

## A. Đẩy mã nguồn & Kiểm tra CI/CD (G17)
- [ ] Push bản `V5.3.0` lên nhánh `main` của `https://github.com/taminhnghia/NEXOONE-ASIA`.
- [ ] Xác nhận GitHub Actions CI xanh toàn bộ (bao gồm `bun audit --audit-level=high` và **13 bài Firestore Emulator**).
- [ ] Đăng nhập `https://nexoone.asia/admin` kiểm tra nút **Đăng xuất / Logout** ở menu góc phải trên, cuối sidebar desktop và menu mobile.
- [ ] Xác nhận `https://www.nexoone.asia` chuyển hướng `308` về `https://nexoone.asia`.

## B. Xác minh các tích hợp đã cấu hình (G16, G18, EMAIL, SECURITY)
- [ ] **G16 Database**: Mở `https://nexoone.asia/api/health?probe=db` xác nhận `READ_VERIFIED` trên named DB `ai-studio-nexoone-8bb0a5f8-bc10-4757-babf-f06e6b37df91`, rà soát và deploy `firestore.rules` + Scheduled Backups/PITR.
- [ ] **EMAIL (Resend `mail.nexoone.asia`)**: Đảm bảo `EMAIL_FROM="NEXO ONE ASIA <noreply@mail.nexoone.asia>"`, hộp thư `EMAIL_REPLY_TO` có người trực, bổ sung `RESEND_WEBHOOK_SECRET` trỏ về `POST https://nexoone.asia/api/ops?action=email_webhook&provider=resend`, bấm Safe Test.
- [ ] **PAYOS (G18)**: Xác nhận webhook `POST https://nexoone.asia/api/ops?action=payment_webhook&provider=payos`, đối soát biên bản thanh toán thật giá trị nhỏ; vẫn giữ `PAYMENT_ENABLED=false` và `LIVE_PAYMENT_ENABLED=false` trước khi duyệt cuối.
- [ ] **CRON & SENTRY**: Thêm `CRON_SECRET` (>=16 ký tự ngẫu nhiên) cho lịch `0 2 * * *` (09:00 giờ VN); bấm Safe Test Sentry trên `/admin/production-readiness` xác nhận event hiển thị trên dashboard.
- [ ] **Upstash Redis**: `OPTIONAL` — không cần nhập thẻ tín dụng.

## C. Pháp lý, Thuế & Ký duyệt mở bán (LEGAL_TAX & OWNER)
- [ ] Luật sư rà soát `/terms`, `/privacy` (NĐ 13/2023/NĐ-CP), `/refund-policy`, `/sla`.
- [ ] Kế toán chốt VAT và nhà cung cấp hóa đơn điện tử (`EINVOICE_PROVIDER_API_KEY`).
- [ ] Chỉ khi đủ 6 cổng trên đạt `VERIFIED`, mới vào `/admin/commercial-launch` phê duyệt và đổi `BUSINESS_MODE=commercial` trên Vercel.
