# HƯỚNG DẪN SỬ DỤNG QUẢN TRỊ VIÊN — NEXO ONE ASIA (V5.3.2)

## 1. Cấu trúc điều hướng Admin (7 nhóm)
- **Tổng quan**: Điều hành tổng quan (`/admin`), Data Quality Center (`/admin/data-quality`).
- **Thương mại**: Sản phẩm & Dịch vụ, Đơn hàng & Đợt TT, Khách hàng & Tổ chức, Mã giảm giá, CMS Trang chủ, Nội dung & Tri thức.
- **Vận hành**: Service Network, Automation Center, Listings / Duyệt / Đơn hàng Marketplace.
- **Đối tác**: Partner Dashboard, Hồ sơ đối tác, Đối tác & Đối soát, Chính sách hoa hồng.
- **Tài chính** *(chỉ hiển thị với Finance / Admin / Super Admin)*: Finance & Payment Center, Phí & Quyết toán sàn, Nhà cung cấp & PO, Lợi nhuận dự án.
- **Hệ thống**: Cài đặt Hệ thống (`/admin/settings`), Master Data, Tích hợp API, Hệ thống & Audit Log *(Super Admin)*, Production Readiness, Commercial Launch (`/admin/commercial-launch`), Readiness Center.
- **Tài khoản**: Tài khoản của tôi (`/admin/profile`).

## 2. Thao tác nhanh trên thanh công cụ
- **Tìm kiếm nhanh (`Ctrl+K` / `⌘K`)**: Tìm đơn hàng, khách hàng, sản phẩm, ticket, đối tác theo đúng phạm vi quyền.
- **Workspace Switcher**: Chuyển giữa Website chính, Customer Portal, Partner Portal, Employee Workspace, Admin/Super Admin mà không thay đổi quyền hạn.
- **Chuông thông báo**: Lọc theo danh mục (`Đơn hàng`, `Thanh toán`, `Hỗ trợ`, `Đối tác`, `Hệ thống`), bấm **Đọc hết** hoặc icon bánh răng để tùy chỉnh.
- **Menu Tài khoản (góc phải trên)**: Truy cập Hồ sơ, Cài đặt, Bảo mật, Trang chủ và **Đăng xuất / Logout** (có hộp thoại xác nhận cho quyền quản trị).

## 3. Cài đặt App (PWA) trên điện thoại & máy tính
- **Android / Chrome / Edge**: Nhấn nút **Cài đặt App / Install** ở thanh tiêu đề hoặc cuối thanh bên để thêm thẳng vào màn hình chính.
- **iPhone / iPad (Safari)**: Nhấn nút **Cài đặt App**, sau đó làm theo hướng dẫn 3 bước (**Chia sẻ → Thêm vào Màn hình chính**).
- Ứng dụng tự động ẩn nút cài đặt khi đã chạy ở chế độ cửa sổ độc lập (`standalone`) và hiện thanh báo khi mất mạng.

## 4. Nguyên tắc an toàn
- Luôn bấm **Đăng xuất / Logout** khi rời máy dùng chung; hệ thống tự đồng bộ thoát khỏi mọi tab đang mở.
- Các biến môi trường Production (`BUSINESS_MODE`, `PAYMENT_ENABLED`, `CRON_SECRET`, `RESEND_WEBHOOK_SECRET`, `PAYOS_*`) chỉ cập nhật thủ công trên Vercel Environment Variables.
