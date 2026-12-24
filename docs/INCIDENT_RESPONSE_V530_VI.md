# QUY TRÌNH ỨNG PHÓ SỰ CỐ (INCIDENT RESPONSE — V5.3.0)

## 1. Phân mức độ sự cố
- **SEV-1 (Khẩn cấp)**: Lỗi 500 diện rộng, nghi ngờ lộ khóa bí mật, sai lệch thanh toán/webhook, hoặc lỗ hổng phân quyền.
- **SEV-2 (Cao)**: Lỗi đăng nhập/đăng xuất, mất kết nối Firestore probe, lỗi gửi email giao dịch, hoặc Sentry tăng đột biến lỗi 5xx.
- **SEV-3 (Trung bình/Thấp)**: Lỗi giao diện cục bộ, cảnh báo rate-limit hoặc scheduler bỏ qua một tác vụ không thiết yếu.

## 2. Thao tác cô lập khẩn cấp (< 5 phút)
1. Trên Vercel → Environment Variables: chuyển **`BUSINESS_MODE=maintenance`** (hoặc `precommercial`).
2. Tắt toàn bộ cờ tài chính: `PAYMENT_ENABLED=false`, `LIVE_PAYMENT_ENABLED=false`, `AUTO_REFUND_ENABLED=false`, `REAL_PAYOUT_ENABLED=false`, `AUTO_SETTLEMENT_ENABLED=false`.
3. Redeploy hoặc **Promote** lại bản deployment ổn định gần nhất.
4. Nếu nghi ngờ lộ khóa (`SESSION_SECRET`, `FIREBASE_SERVICE_ACCOUNT_JSON`, `PAYOS_*`, `EMAIL_PROVIDER_API_KEY`, `CRON_SECRET`, `RESEND_WEBHOOK_SECRET`), xoay vòng ngay lập tức trên console gốc và cập nhật Vercel.

## 3. Công cụ chẩn đoán nhanh
- `GET https://nexoone.asia/api/health` (kiểm tra sống, version, mode — tách biệt khỏi Firebase Admin).
- `GET https://nexoone.asia/api/health?probe=db` (chỉ đọc, kiểm tra kết nối named DB).
- Kiểm tra log lỗi đã lọc PII/secret trên **Sentry Dashboard** và Vercel Function Logs.
- Giữ vững tương thích runtime V4.0.2 (`firebase-admin@13.10.0` → `jwks-rsa@3.2.2` → `jose@4.15.9`, `api=12/12`).
