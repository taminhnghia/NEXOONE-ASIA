# ROLLBACK PLAN — NEXO ONE ASIA V4.0.0

## 1. Rollback Ứng dụng (Vercel)
- Mở **Vercel Dashboard → Deployments** của project `NEXOONE-ASIA`.
- Chọn bản deployment ổn định gần nhất (`V3.9.9` hoặc commit trước đó) → nhấn **Promote to Production** (khôi phục ngay lập tức trong vài giây, không cần rebuild).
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
  - `AUTO_REFUND_ENABLED="false"`
  - `REAL_PAYOUT_ENABLED="false"`
  - `AUTO_SETTLEMENT_ENABLED="false"`
- Tất cả đường dẫn thanh toán tự động chuyển về chế độ fail-closed.

## 3. Rollback Firestore Security Rules & Indexes
- **Bắt buộc sao lưu rules đang chạy** trước mọi lần deploy live rules (`firebase firestore:rules` export từ Console hoặc lưu git tag).
- Nếu rules mới gây lỗi quyền truy cập, khôi phục trực tiếp bản release trước đó tại **Firebase Console → Firestore → Rules → Release History → Rollback**.
- Không xóa collection thương mại khi rollback.

## 4. Rollback Database & Dữ liệu
- Bật **Firestore Point-in-Time Recovery / Scheduled Backups** trên Google Cloud trước khi vận hành thương mại.
- Quy trình khôi phục dữ liệu phải thực hiện sang database mới để đối soát trước khi cắt chuyển.
