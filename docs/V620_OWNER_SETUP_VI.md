# Hướng Dẫn Thiết Lập Một Lần Dành Cho Chủ Sở Hữu (V6.2.0)

> Tuân thủ nguyên tắc **CODE FIRST → SERVICES LAST → ONE-TIME SETUP → GO LIVE**.  
> Không tạo lại tài khoản hay xoay khóa cho các dịch vụ đang hoạt động (PayOS, Resend `mail.nexoone.asia`, Sentry, Vercel).

## Thứ Tự Thực Hiện Đề Xuất

1. **Đồng bộ mã nguồn & chạy CI GitHub Actions (Java 21)**
   - Push mã nguồn `V6.2.0` lên nhánh `main` của `https://github.com/taminhnghia/NEXOONE-ASIA`.
   - Xác nhận workflow chạy qua: `bun audit --audit-level=high`, `bun run lint` (ESLint + `lint-ts-security.mjs`), `typecheck`, `test:run`, `build`, API cap `<=12`, 3 runtime smoke checks, và **13 bài kiểm thử Firestore Emulator** (chạy trong Java 21).

2. **Kiểm tra cấu hình trên Vercel (tách biệt Production / Preview / Development)**
   - Không dán secret thật vào Git hoặc môi trường Preview không cần thiết.
   - Các biến bắt buộc cần kiểm tra trên **Vercel Production**:
     - `FIREBASE_SERVICE_ACCOUNT_JSON` (hoặc bộ 4 biến rời `FIREBASE_PROJECT_ID`, `FIREBASE_DATABASE_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`)
     - `SESSION_SECRET` và `ORDER_RECEIPT_SECRET` (`openssl rand -hex 32`)
     - `CRON_SECRET` (`openssl rand -hex 32` — để `/api/ops?action=automation_cron` không trả `503`)
     - `RESEND_WEBHOOK_SECRET` (webhook inbound `mail.nexoone.asia`)
     - Đã có sẵn theo báo cáo chủ sở hữu: `PAYOS_CLIENT_ID`, `PAYOS_API_KEY`, `PAYOS_CHECKSUM_KEY`, `PAYOS_MERCHANT_ACCOUNT_NUMBER`, `EMAIL_PROVIDER`, `EMAIL_PROVIDER_API_KEY`, `EMAIL_FROM`, `EMAIL_REPLY_TO`, `SENTRY_DSN`.

3. **Cấp Custom Claims cho tài khoản Super Admin (an toàn)**
   - Chạy thử dry-run trước (không ghi dữ liệu):
     ```bash
     npm run claims:dry-run -- --email=taminhnghia.com@gmail.com
     ```
   - Khi đã có `FIREBASE_SERVICE_ACCOUNT_JSON` hợp lệ ở máy local an toàn, mới chạy áp dụng thật:
     ```bash
     node scripts/migrate-owner-custom-claims.mjs --apply --confirm-production --email=taminhnghia.com@gmail.com
     ```
   - Đăng xuất & đăng nhập lại, kiểm tra `/admin/operations-center` hoạt động bình thường, sau đó mới đổi `LEGACY_EMAIL_SUPER_ADMIN_FALLBACK="false"`.

4. **Hoàn tất pháp lý & nghiệm thu thủ công**
   - Luật sư/kế toán rà soát 5 trang dự thảo: `/legal`, `/terms`, `/privacy`, `/refund-policy`, `/sla` (hiện đang gắn nhãn *Chờ rà soát chuyên môn*).
   - Kiểm tra trực tiếp trên trình duyệt tại `https://nexoone.asia` (đăng nhập, đăng xuất, tra cứu tên miền, gửi yêu cầu báo giá, kiểm tra 15 mục tại `/admin/system-setup` và đối soát tại `/admin/finance/reconciliation`).

5. **Chỉ mở bán thương mại sau khi vượt qua toàn bộ 7 cổng ở `/admin/commercial-launch`**
   - Không bật `BUSINESS_MODE="commercial"` hoặc các cờ thanh toán khi còn bất kỳ mục bắt buộc nào ở trạng thái `PENDING` / `BLOCKED`.
