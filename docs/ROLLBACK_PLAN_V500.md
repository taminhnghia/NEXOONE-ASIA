# KẾ HOẠCH HOÀN NGUYÊN & KHÔI PHỤC (ROLLBACK PLAN) — V5.0.0

---

## 1. Hoàn nguyên ứng dụng trên Vercel (RTO < 5 phút)

1. Vào **Vercel Dashboard** → project **nexoone-asia** → tab **Deployments**.
2. Chọn bản triển khai ổn định gần nhất đã kiểm chứng (`/api/health` HTTP `200`).
3. Nhấn menu `...` → **Promote to Production** (hoặc **Instant Rollback**).
4. Kiểm tra lại ngay sau khi rollback:
   - `https://nexoone.asia` (HTTP `200`)
   - `https://nexoone.asia/api/health` (HTTP `200`)
   - `https://nexoone.asia/api/orders` (HTTP `401` khi chưa đăng nhập)

---

## 2. Hoàn nguyên khẩn cấp thanh toán (Kill Switch)

Nếu có lỗi đối soát, webhook sai hoặc nghi ngờ gian lận:
1. Đặt tất cả cờ sau về `false` trên Vercel Environment Variables:
   - `BUSINESS_MODE=precommercial`
   - `PAYMENT_ENABLED=false`
   - `LIVE_PAYMENT_ENABLED=false`
   - `PAYMENT_SANDBOX_ENABLED=false`
   - `AUTO_REFUND_ENABLED=false`
   - `REAL_PAYOUT_ENABLED=false`
   - `AUTO_SETTLEMENT_ENABLED=false`
2. Trigger **Redeploy** bản production hiện tại để áp dụng env mới.
3. Đối soát thủ công các giao dịch `PENDING_PAYMENT` / `REFUND_PENDING` trước khi mở lại.

---

## 3. Hoàn nguyên Firestore Rules & Dữ liệu

### Firestore Security Rules
- Lưu bản backup rules cũ trước mỗi lần deploy (`DRAFT_firestore.rules` và lịch sử Git).
- Nếu phát sinh lỗi chặn truy cập hợp lệ, khôi phục phiên bản rules trước đó qua Firebase Console → Firestore → Rules → History (chọn đúng Named DB `ai-studio-nexoone-8bb0a5f8-bc10-4757-babf-f06e6b37df91`).
- Không bao giờ mở rule `allow read, write: if true;`.

### Sao lưu & khôi phục dữ liệu (Backup & Recovery)
- **Mục tiêu trước Go-Live:** Bật lịch **Firestore Scheduled Export** ra bucket Cloud Storage cùng region và kiểm thử khôi phục sang database thử nghiệm mỗi quý.
- Trạng thái hiện tại của thẻ `backup_recovery` là `BLOCKED_OWNER_ACTION` / `NOT_CONFIGURED` cho tới khi owner kích hoạt lịch export tự động trên GCP.

---

## 4. Hoàn nguyên Git & Lockfile

```bash
# Nếu cần quay lại commit ổn định trước đó trên nhánh main
git revert <BAD_COMMIT_SHA>
bun install
git push origin main
```

Lưu ý: Không dùng `git push --force` trên `main` và luôn chạy `node --no-experimental-require-module scripts/runtime-smoke-check.mjs` + `npm run test:run` trước khi đẩy lại.
