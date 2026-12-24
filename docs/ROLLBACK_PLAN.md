# ROLLBACK PLAN — NEXO ONE ASIA V4.0.1

## 1. Rollback Ứng dụng (Vercel)
- Mở **Vercel Dashboard → Deployments** của project `NEXOONE-ASIA`.
- Chọn bản deployment ổn định gần nhất (`V4.0.0` hoặc `V3.9.9`) → nhấn **Promote to Production** (khôi phục ngay lập tức, không cần rebuild).
- Nếu cần revert mã nguồn trên Git:
  ```bash
  git revert <commit_sha>
  git push origin main
  ```

## 2. Rollback Cờ Thanh toán & Thương mại (Khẩn cấp)
Nếu phát hiện bất thường sau khi mở bán:
- Đặt ngay trên Vercel Production và redeploy:
  - `BUSINESS_MODE="precommercial"`
  - `PAYMENT_ENABLED="false"`
  - `LIVE_PAYMENT_ENABLED="false"`
  - `PAYMENT_SANDBOX_ENABLED="false"`
  - `AUTO_REFUND_ENABLED="false"`
  - `REAL_PAYOUT_ENABLED="false"`
  - `AUTO_SETTLEMENT_ENABLED="false"`
- Tất cả đường dẫn thanh toán và cổng kiểm soát `evaluateCommercialLaunchGates()` tự động chuyển về trạng thái khóa an toàn.

## 3. Rollback Firestore Security Rules & Indexes
- Project hiện tại: `aqueous-zephyr-v4cnq` / Named DB: `ai-studio-nexoone-8bb0a5f8-bc10-4757-babf-f06e6b37df91`.
- **Bắt buộc sao lưu rules đang chạy** trước mọi lần thay đổi production rules.
- Nếu rules mới gây lỗi quyền truy cập, khôi phục trực tiếp bản release trước đó tại **Firebase Console → Firestore → Rules → Release History → Rollback**.

## 4. Rollback Database & Dữ liệu
- Bật **Firestore Point-in-Time Recovery / Scheduled Backups** trên Google Cloud trước khi vận hành thương mại.
- Quy trình khôi phục dữ liệu phải thực hiện sang database mới để đối soát trước khi cắt chuyển.
