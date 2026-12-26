# ROLLBACK RUNBOOK — NEXO ONE ASIA V6.1.0

## 1. Rollback Khẩn cấp Thương mại (< 2 phút)

1. Vào **Vercel → Environment Variables** và đặt:
   - `BUSINESS_MODE=precommercial` (hoặc `maintenance`)
   - `PAYMENT_ENABLED=false`, `LIVE_PAYMENT_ENABLED=false`, `PAYMENT_SANDBOX_ENABLED=false`
   - `AUTO_REFUND_ENABLED=false`, `REAL_PAYOUT_ENABLED=false`, `AUTO_SETTLEMENT_ENABLED=false`
2. Promote bản deployment ổn định gần nhất (`V6.0.0` commit `af1e7e55d3f8c3c1433bd9a3feadd0c2ccd2f5f8`) hoặc redeploy.
3. Ghi log `EMERGENCY_ROLLBACK` tại `/admin/commercial-launch`.

## 2. Rollback Quyền RBAC Custom Claims

- Nếu chủ sở hữu gặp sự cố mất quyền sau khi tắt fallback:
  - Đặt lại `LEGACY_EMAIL_SUPER_ADMIN_FALLBACK="true"` trên Vercel và redeploy ngay.
  - Nếu cần gỡ claim đã gán: chạy `node scripts/migrate-owner-custom-claims.mjs --email=<owner-email> --revoke --confirm-production`.

## 3. Rollback Firestore Rules & Dữ liệu

- Khôi phục bản `firestore.rules` đã sao lưu trước đó từ Git/Firebase Console.
- Phục hồi dữ liệu qua **Scheduled Backups / PITR** sang database phụ để đối chiếu (không ghi đè trực tiếp production).

## 4. Rollback PWA Service Worker

- V6.1.0 sử dụng `registerType: 'prompt'`, `3` rule `NetworkOnly` và `navigateFallbackDenylist` cho cả 9 prefix nhạy cảm nên không có dữ liệu riêng tư trong cache.
- Khi promote bản trước đó, người dùng sẽ nhận banner `PWAUpdatePrompt` để tải lại bản mới nhất.
