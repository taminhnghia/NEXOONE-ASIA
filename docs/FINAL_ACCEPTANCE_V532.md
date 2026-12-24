# FINAL ACCEPTANCE REPORT — NEXO ONE ASIA V5.3.2

- **Version**: `V5.3.2` (`package.json`: `5.3.2`)
- **Includes**: `V5.2.0` + Prompt 32 (`V5.3.0`) + Prompt 32.1 (Logout Hotfix) + **Mega Prompt 32.2** + **App Install (PWA)**
- **Production Domain**: `https://nexoone.asia`
- **Business Mode**: `precommercial` (`noindex, nofollow`, `robots.txt`: `Disallow: /`, toàn bộ 6 cờ thanh toán = `false`, 7 cổng thương mại đang khóa)
- **Final Verdict**: **`READY_FOR_OWNER_COMMERCIAL_APPROVAL`** *(KHÔNG phải `COMMERCIAL_ACTIVE`)*

## 1. Hạng mục hoàn thành trong V5.3.2
1. **Cài đặt App (PWA)**: `vite-plugin-pwa` (Workbox, `registerType: 'autoUpdate'`, `navigateFallbackDenylist: [/^\/api\//]`), manifest chuẩn (`id: '/'`, `short_name: 'NEXO ONE'`, `display: 'standalone'`), bộ icon PNG chuẩn (`pwa-192x192.png`, `pwa-512x512.png`, `pwa-maskable-512x512.png`, `apple-touch-icon.png` 180×180), nút `PWAInstallButton` (1 chạm trên Chrome/Edge/Android + hướng dẫn Safari iOS), và `OfflineIndicator`.
2. **Global Account Center** (`/<portal>/profile`): Hồ sơ cá nhân, doanh nghiệp/MST/hóa đơn, mật khẩu/bảo mật/email xác thực, tùy chọn thông báo, ngôn ngữ (`VI/EN/ZH/JP`), giao diện sáng/tối, quyền riêng tư, cài đặt App và Đăng xuất.
3. **Admin Navigation Optimization**: Tổ chức lại `ADMIN_NAV` thành đúng **7 nhóm** (`Tổng quan`, `Thương mại`, `Vận hành`, `Đối tác`, `Tài chính`, `Hệ thống`, `Tài khoản`) tái sử dụng 100% route sẵn có và tự ẩn mục không đủ quyền.
4. **Workspace Switcher & Global Command Search (`Ctrl+K`)**: Chuyển không gian làm việc an toàn (không bao giờ nâng quyền) và tìm kiếm giới hạn/theo quyền across Orders, Customers, Products, Tickets, Partners + Quick Actions.
5. **Notification Center**: Tab lọc theo danh mục (`Tất cả`, `Đơn hàng`, `Thanh toán`, `Hỗ trợ`, `Đối tác`, `Hệ thống`), đánh dấu đã đọc/đọc hết, phím `Escape`, link cấu hình thông báo.
6. **System Settings Center (`/admin/settings`)**: Tổng hợp trạng thái công ty, tiền tệ, thanh toán, email (`mail.nexoone.asia`), cron, bảo trì & PWA — **không** lộ secret, ghi rõ thay đổi env Vercel phải làm thủ công.
7. **Granular RBAC Matrix**: Ma trận 10 vai trò × 8 module × 7 hành động trong `server/lib/permissions.ts`, chặn leo thang quyền `super_admin` (`canAssignRole`), API xác thực `GET /api/ops?action=rbac_matrix`.

## 2. Bảo toàn an toàn sản xuất
- Giữ nguyên `firebase-admin@13.10.0` → `jwks-rsa@3.2.2` → `jose@4.15.9`, `api/` = **`12/12`**, Firestore Protection Engine (Upstash = `OPTIONAL`), Resend `mail.nexoone.asia`, PayOS, Sentry, Vercel Cron (`0 2 * * *`).
- Xem bằng chứng kiểm thử chi tiết tại [docs/TEST_REPORT.md](TEST_REPORT.md).
