# ROLLBACK RUNBOOK — NEXO ONE ASIA V6.0.0

## 1. Emergency Commercial Lock (Under 2 Minutes)

Nếu phát hiện sự cố thanh toán, webhook, dữ liệu hoặc bảo mật sau khi mở bán:

1. **Vercel → Project Settings → Environment Variables**, đặt ngay:
   - `BUSINESS_MODE=precommercial` (hoặc `maintenance` để tạm dừng nhận đơn)
   - `PAYMENT_ENABLED=false`
   - `LIVE_PAYMENT_ENABLED=false`
   - `PAYMENT_SANDBOX_ENABLED=false`
   - `AUTO_REFUND_ENABLED=false`
   - `REAL_PAYOUT_ENABLED=false`
   - `AUTO_SETTLEMENT_ENABLED=false`
2. **Redeploy** hoặc **Promote** bản deployment ổn định gần nhất (`V5.3.2` / `V6.0.0` trước thay đổi).
3. Ghi nhận quyết định khẩn cấp tại `/admin/commercial-launch` (`decision: EMERGENCY_ROLLBACK`).

## 2. RBAC Custom-Claims Rollback

Nếu chủ sở hữu gặp lỗi mất quyền Super Admin sau khi đặt `LEGACY_EMAIL_SUPER_ADMIN_FALLBACK="false"`:

1. Đặt lại `LEGACY_EMAIL_SUPER_ADMIN_FALLBACK="true"` trên Vercel Production và redeploy.
2. Kiểm tra lại custom claims `{ super_admin: true, role: 'super_admin' }` trên Firebase Auth và yêu cầu đăng xuất/đăng nhập lại để làm mới ID Token.
3. Chỉ đặt lại `"false"` sau khi xác nhận đăng nhập claim-based thành công.

## 3. Firestore Rules & Database Recovery

- Khôi phục bản `firestore.rules` trước đó từ lịch sử Git/Firebase Console.
- Sử dụng **Scheduled Backups / Point-in-Time Recovery (PITR)** trên Google Cloud Console (khôi phục sang database phụ trước để đối chiếu dữ liệu, **không ghi đè trực tiếp production**).

## 4. PWA Service Worker Recovery

- Bản `V6.0.0` dùng `registerType: 'prompt'` và `3` rule `NetworkOnly` nên dữ liệu API/tài chính/quản trị **không bao giờ lưu cache**.
- Nếu client bị kẹt bundle tĩnh cũ: deploy bản mới để đổi hash precache; người dùng bấm **"Cập nhật ngay"** trên banner `PWAUpdatePrompt`.
