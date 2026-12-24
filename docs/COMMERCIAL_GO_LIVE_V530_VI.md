# HƯỚNG DẪN MỞ BÁN THƯƠNG MẠI CÓ KIỂM SOÁT (V5.3.0)

Tài liệu mô tả **5 chế độ vận hành** và **quy trình 8 bước** để chuyển NEXO ONE ASIA từ `precommercial` sang `commercial` an toàn.

## 1. 5 chế độ vận hành (`BUSINESS_MODE`)
1. `development`: Phát triển/kiểm thử nội bộ, `noindex, nofollow`, khóa thanh toán thật.
2. `demo`: Trình diễn tính năng (role switcher demo chỉ bật khi cấu hình rõ), khóa thanh toán thật.
3. `precommercial` *(mặc định hiện tại)*: Môi trường tiền thương mại công khai có kiểm soát, `robots.txt` chặn thu thập toàn bộ (`Disallow: /`), 6 cờ thanh toán = `false`.
4. `commercial`: Chỉ kích hoạt thủ công trên Vercel **sau khi** đủ 7 cổng bắt buộc đạt `VERIFIED` và Super Admin ký duyệt.
5. `maintenance`: Tạm dừng nhận giao dịch khẩn cấp, giữ `noindex, nofollow`, ép mọi cờ thanh toán = `false`.

## 2. Quy trình 8 bước Controlled Launch (`/admin/commercial-launch`)
1. **Kiểm định 7 cổng bắt buộc**: `G16`, `G17`, `G18`, `EMAIL`, `LEGAL_TAX`, `SECURITY`, `OWNER`.
2. **Hiển thị blocker còn mở**: Liệt kê trung thực các mục `PARTIAL`, `CONFIGURED`, `OWNER_CONFIRMED`, `BLOCKED_OWNER_ACTION`.
3. **Xem trước tác động mở bán**: Biến đổi SEO (`index, follow` ngoại trừ vùng riêng tư) và cờ thanh toán.
4. **Xác nhận bởi Super Admin**: `POST /api/ops?action=commercial_approval` chỉ cho phép tài khoản `super_admin` đã xác thực email.
5. **Ghi nhật ký phê duyệt**: Lưu vết thời gian, người duyệt, quyết định và danh sách blocker tại thời điểm duyệt.
6. **Cập nhật thủ công biến môi trường Vercel**: Hệ thống **không tự ghi đè** env production mà sinh hướng dẫn chính xác để chủ sở hữu thực hiện.
7. **Kiểm tra sức khỏe sau redeploy**: Gọi `/api/health`, `/api/health?probe=db`, kiểm tra nút Logout, webhook PayOS/Resend và Sentry.
8. **Rollback khẩn cấp**: Đặt `BUSINESS_MODE=precommercial` (hoặc `maintenance`) và tắt toàn bộ cờ thanh toán nếu phát hiện sự cố.

## 3. Phân định trạng thái
- **`CONFIGURED`**: Đã phát hiện biến môi trường, chưa nghiệm thu live.
- **`OWNER_CONFIRMED`**: Chủ sở hữu báo đã hoàn tất thao tác, **không** thay thế xác minh kỹ thuật.
- **`OPTIONAL`**: Không chặn mở bán (ví dụ: Upstash Redis — đã có Firestore Distributed Protection Engine thay thế).
- **`VERIFIED`**: Chỉ gắn sau khi có bằng chứng kiểm thử độc lập thực tế.
