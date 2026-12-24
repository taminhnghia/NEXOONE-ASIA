# SỔ TAY VẬN HÀNH BÁN HÀNG (SALES OPERATIONS — V5.3.0)

## 1. Quy trình Lead → Báo giá → Đơn hàng
1. **Tiếp nhận Lead**: Mọi form liên hệ gửi về `POST /api/contact` hoặc CRM tại `/admin/leads`. Không tạo Lead ảo.
2. **Chấm điểm & Phân loại**: Workflow `WF001`–`WF004` tạo thông báo nội bộ; Sales Manager phân công người phụ trách theo sản phẩm (Domain, Hosting, Cloud, Email, Combo SME).
3. **Báo giá (`Quote`)**: Kiểm tra SKU và bảng giá đã duyệt; tránh cam kết tính năng đang khóa trong `precommercial`.
4. **Tạo & Duyệt đơn**: Đơn hàng qua `/api/orders` ghi nhận lịch sử sự kiện đầy đủ; chỉ kích hoạt thu tiền tự động sau khi `PAYMENT_ENABLED=true`.
5. **Bàn giao (`Fulfillment`)**: Dùng checklist onboarding (`WF011`), xác nhận dịch vụ bàn giao và lưu biên bản nghiệm thu.

## 2. Xử lý khách hàng qua Email Center 360
- Mọi email gửi từ địa chỉ xác minh `mail.nexoone.asia` (`noreply@mail.nexoone.asia`).
- Email phản hồi từ khách qua `EMAIL_REPLY_TO` / Inbound Webhook được tự động gắn luồng hội thoại và lọc tệp đính kèm nguy hiểm (chặn `.exe/.js/.html/.svg`, tối đa 10 MB).
- Phản hồi Lead mới trong giờ hành chính mục tiêu `< 2 giờ`; báo giá doanh nghiệp trong `24 giờ làm việc`.

## 3. Bảo mật phiên làm việc nhân viên Sales
- Sau khi hoàn tất ca trực hoặc dùng máy tính dùng chung, bấm **Đăng xuất / Logout** ở góc trên phải hoặc cuối thanh bên. Hệ thống sẽ đồng bộ thoát khỏi mọi tab đang mở.
