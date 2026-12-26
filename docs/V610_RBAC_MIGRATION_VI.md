# HƯỚNG DẪN CHUYỂN ĐỔI RBAC CUSTOM CLAIMS — V6.1.0

## 1. Nguyên tắc an toàn

- **Không bao giờ** xóa quyền truy cập của chủ sở hữu trước khi custom claims đã được gán và xác minh đăng nhập thành công.
- Thứ tự ưu tiên hiện tại trong `server/lib/auth.ts`:
  1. Firebase Auth Custom Claims (`super_admin === true` hoặc `role === 'super_admin'`)
  2. Bản ghi bảo vệ `admins/{uid}` (`role === 'super_admin'`)
  3. Transitional email allowlist (chỉ khi `LEGACY_EMAIL_SUPER_ADMIN_FALLBACK !== 'false'`)

## 2. Chạy Dry-Run trước (Bắt buộc)

```bash
npm run claims:dry-run -- --email=taminhnghia.com@gmail.com
```

Script mặc định chỉ đọc / xem trước payload (`{ super_admin: true, role: 'super_admin' }`), **không sửa dữ liệu production**.

## 3. Áp dụng Production (Chỉ khi có phê duyệt của chủ sở hữu)

```bash
FIREBASE_SERVICE_ACCOUNT_JSON='<json-1-dong>' \
  node scripts/migrate-owner-custom-claims.mjs \
  --email=taminhnghia.com@gmail.com \
  --apply \
  --confirm-production
```

## 4. Xác minh & Đóng Legacy Fallback

1. Chủ sở hữu đăng xuất và đăng nhập lại để làm mới ID Token.
2. Truy cập `/admin/operations-center` và `/admin/system-setup` để xác nhận đầy đủ quyền Super Admin.
3. Chạy kiểm thử toàn bộ 7 vai trò (`Super Admin`, `Admin`, `Staff`, `Partner`, `Affiliate`, `Customer`, `Anonymous visitor`).
4. Sau khi đã xác nhận 100%, đặt `LEGACY_EMAIL_SUPER_ADMIN_FALLBACK="false"` trên Vercel Production và redeploy.
5. **Khôi phục khẩn cấp:** nếu mất quyền, đặt lại `LEGACY_EMAIL_SUPER_ADMIN_FALLBACK="true"` và redeploy, hoặc dùng `--revoke --confirm-production` để hoàn tác claim.
