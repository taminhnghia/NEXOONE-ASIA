# HƯỚNG DẪN THIẾT LẬP DỊCH VỤ MỘT LẦN (ONE-TIME SETUP) — V6.0.0

Thực hiện theo nguyên tắc TIM Technology Standard: **CODE FIRST → SERVICES LAST → ONE-TIME SETUP → GO LIVE**.

> **Lưu ý:** Không tạo lại tài khoản hoặc xoay khóa PayOS/Resend đang hoạt động tốt. Chỉ bổ sung các biến còn thiếu hoặc nâng cấp custom claims.

## 1. Ma trận Biến Môi trường (Environment Variable Matrix)

| Biến môi trường | Phân loại | Bắt buộc cho Go-Live? | Ghi chú / Giá trị khuyến nghị |
|---|---|---|---|
| `APP_ENV` | Core | Có | `production` |
| `BUSINESS_MODE` | Core | Có | Giữ `precommercial` tới khi đủ 7 cổng `VERIFIED` |
| `APP_URL` | Core | Có | `https://nexoone-asia.vercel.app` |
| `OFFICIAL_SITE_URL` | Core | Có | `https://nexoone.asia` |
| `VERCEL_FALLBACK_URL` | Core | Có | `https://nexoone-asia.vercel.app` |
| `SESSION_SECRET` | Security | **Có** | `openssl rand -hex 32` |
| `ORDER_RECEIPT_SECRET` | Security | **Có** | `openssl rand -hex 32` |
| `LEGACY_EMAIL_SUPER_ADMIN_FALLBACK` | RBAC Migration | Có (chuyển tiếp) | Giữ `"true"` tới khi gán custom claim xong, sau đó đặt `"false"` |
| `FIREBASE_SERVICE_ACCOUNT_JSON` | Database (G16) | **Có** | 1 dòng JSON Service Account (quyền tối thiểu `roles/datastore.user`) |
| `FIREBASE_PROJECT_ID` | Database (G16) | Có (nếu dùng biến rời) | ID project Firebase production |
| `FIREBASE_DATABASE_ID` | Database (G16) | **Có** | Khớp named database (`ai-studio-nexoone-8bb0a5f8-bc10-4757-babf-f06e6b37df91`) |
| `FIREBASE_CLIENT_EMAIL` | Database (G16) | Có (nếu dùng biến rời) | Email Service Account |
| `FIREBASE_PRIVATE_KEY` | Database (G16) | Có (nếu dùng biến rời) | Private key (giữ `\n`) |
| `PAYMENT_ENABLED` | Payment Safety | Khóa | Giữ `false` tới khi pass G18 |
| `LIVE_PAYMENT_ENABLED` | Payment Safety | Khóa | Giữ `false` tới khi pass G18 |
| `PAYMENT_SANDBOX_ENABLED` | Payment Safety | Khóa | Giữ `false` |
| `AUTO_REFUND_ENABLED` | Payment Safety | Khóa | Giữ `false` |
| `REAL_PAYOUT_ENABLED` | Payment Safety | Khóa | Giữ `false` |
| `AUTO_SETTLEMENT_ENABLED` | Payment Safety | Khóa | Giữ `false` |
| `PAYOS_CLIENT_ID` | PayOS (G18) | **Có** | Owner đã cấu hình trên Vercel |
| `PAYOS_API_KEY` | PayOS (G18) | **Có** | Owner đã cấu hình trên Vercel |
| `PAYOS_CHECKSUM_KEY` | PayOS (G18) | **Có** | Owner đã cấu hình trên Vercel |
| `PAYOS_MERCHANT_ACCOUNT_NUMBER` | PayOS (G18) | **Có** | Số tài khoản định danh thật (không dùng fallback) |
| `WEBHOOK_SIGNING_SECRET` | PayOS Webhook | **Có** | `openssl rand -hex 32` |
| `EMAIL_PROVIDER` | Resend (EMAIL) | **Có** | `resend` |
| `EMAIL_PROVIDER_API_KEY` | Resend (EMAIL) | **Có** | API key Sending access |
| `EMAIL_FROM` | Resend (EMAIL) | **Có** | `NEXO ONE ASIA <noreply@mail.nexoone.asia>` |
| `EMAIL_REPLY_TO` | Resend (EMAIL) | **Có** | Hộp thư thực có người trực |
| `RESEND_WEBHOOK_SECRET` | Resend Webhook | **Có** | `whsec_...` từ Resend Webhooks |
| `CRON_SECRET` | Automation | Khuyến nghị | `openssl rand -hex 32` |
| `SENTRY_DSN` | Observability | Khuyến nghị | Server-only (KHÔNG thêm prefix `VITE_`) |
| `EINVOICE_PROVIDER_API_KEY` | Legal/Tax | **Có** | API key hóa đơn điện tử VAT |
| `UPSTASH_REDIS_REST_URL` | Accelerator | **Tùy chọn** | Không bắt buộc (Firestore Protection Engine thay thế) |
| `UPSTASH_REDIS_REST_TOKEN` | Accelerator | **Tùy chọn** | Không bắt buộc |
| `FACEBOOK_CLIENT_ID` | OAuth | Tùy chọn | Chỉ thêm nếu mở Facebook Login |
| `FACEBOOK_CLIENT_SECRET` | OAuth | Tùy chọn | Chỉ thêm nếu mở Facebook Login |
| `DOMAIN_REGISTRAR_API_KEY` | Domains | Tùy chọn | Tra cứu RDAP/DoH chạy live không cần key |
| `GEMINI_API_KEY` | AI Advisor | Tùy chọn | Fallback rule-based nếu bỏ trống |

## 2. Quy trình nâng cấp Firebase Custom Claims (RBAC V6.0.0)

1. Xác định UID tài khoản chủ sở hữu (`taminhnghia.com@gmail.com`) trong Firebase Console → Authentication.
2. Dùng Firebase Admin SDK (script chạy local bảo mật, **không commit key**) gán:
   ```js
   await admin.auth().setCustomUserClaims(OWNER_UID, {
     super_admin: true,
     role: 'super_admin',
   });
   ```
3. Đăng xuất & đăng nhập lại để làm mới ID Token.
4. Kiểm chứng truy cập `/admin/production-readiness` và `/api/ops?action=rbac_matrix`.
5. Rà soát & duyệt deploy `firestore.rules` (đã thêm `hasSuperAdminClaim()`).
6. Đặt `LEGACY_EMAIL_SUPER_ADMIN_FALLBACK="false"` trên Vercel Production và redeploy.
