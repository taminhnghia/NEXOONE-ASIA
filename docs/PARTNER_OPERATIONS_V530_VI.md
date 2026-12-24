# SỔ TAY VẬN HÀNH ĐỐI TÁC & AFFILIATE (V5.3.0)

## 1. Cổng Đối tác & Affiliate (`/partner`)
- Mọi vai trò Partner/Affiliate đều có menu tài khoản **AccountMenu** và nút **Đăng xuất / Logout** cố định cuối sidebar và menu di động.
- Dữ liệu hoa hồng, đơn giới thiệu và công nợ được cách ly nghiêm ngặt theo tài khoản đối tác.

## 2. Quy tắc kiểm duyệt giới thiệu & Chống gian lận
- Mã giới thiệu được xác thực phía máy chủ (`GET /api/ops?action=verify_referral`).
- Hệ thống tự động gắn cờ nghi vấn tự giới thiệu qua `WF018` (`referral.self_flag`) và tạo tác vụ kiểm duyệt cho quản trị viên.
- Mọi trường hợp gian lận quảng cáo thương hiệu hoặc đơn hoàn hủy đều không được tính hoa hồng.

## 3. Chính sách chi trả giai đoạn hiện tại
- Ở chế độ `precommercial`, các cờ **`AUTO_SETTLEMENT_ENABLED=false`** và **`REAL_PAYOUT_ENABLED=false`** luôn bị khóa.
- Sau khi mở bán thương mại, hoa hồng chỉ được chốt sau khi đơn hàng đã thu tiền thật, qua thời gian đối soát/hoàn hủy và được bộ phận Tài chính phê duyệt thủ công theo hợp đồng đối tác.
