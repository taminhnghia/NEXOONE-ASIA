# QUY TRÌNH SAO LƯU & KHÔI PHỤC DỮ LIỆU (V5.3.0)

## 1. Named Firestore Database đang sử dụng
- **Firebase Project**: `aqueous-zephyr-v4cnq`
- **Firestore Database ID**: `ai-studio-nexoone-8bb0a5f8-bc10-4757-babf-f06e6b37df91`
- **Biến môi trường khớp trên Vercel**: `FIREBASE_DATABASE_ID` (phải trùng khớp tuyệt đối để tránh lệch database).

## 2. Thiết lập Sao lưu định kỳ (Chủ sở hữu thực hiện trên GCP)
1. Mở Google Cloud Console → Firestore → chọn đúng database `ai-studio-nexoone-8bb0a5f8-bc10-4757-babf-f06e6b37df91` → **Backups**.
2. Bật **Scheduled Backups** hằng ngày (khuyến nghị lưu tối thiểu 7–30 ngày).
3. Cân nhắc bật **Point-in-Time Recovery (PITR)** trước khi nhận thanh toán thật.
4. Luôn sao lưu bản `firestore.rules` đang chạy trước mỗi lần triển khai rules mới.

## 3. Quy trình khôi phục & Diễn tập
- **Khôi phục dữ liệu**: Restore vào một database phụ mới để kiểm tra toàn vẹn đơn hàng/hóa đơn/audit log trước khi chuyển `FIREBASE_DATABASE_ID`.
- **Khôi phục mã nguồn & dịch vụ**: Promote lại bản deployment ổn định trên Vercel hoặc đặt `BUSINESS_MODE=maintenance` + tắt toàn bộ cờ thanh toán.
- **Bảo vệ dữ liệu nhạy cảm**: 9 collection hệ thống phía máy chủ vẫn bị khóa đọc/ghi trực tiếp từ client trong `firestore.rules`.
