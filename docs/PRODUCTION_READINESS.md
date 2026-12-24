# PRODUCTION READINESS — NEXO ONE ASIA V4.0.0

Ngày cập nhật: `2026-12-24`  
Baseline: `V3.9.9 (Final Prompt 23)` → Release: `V4.0.0 Commercial Readiness`  
Trạng thái tổng thể: **PARTIAL — BLOCKED_OWNER_ACTION (Pre-Commercial Lock Active)**

## Ma trận trạng thái 13 Phase

| Phase | Hạng mục | Trạng thái | Ghi chú thực tế |
|---|---|---|---|
| 01 | Repository Migration (`NEXOONE-ASIA` & `nexoone-asia.vercel.app`) | `VERIFIED` | Đã thay toàn bộ URL cũ trong runtime/config/tests; hỗ trợ tùy chọn `LEGACY_ALLOWED_ORIGINS`. Đã sửa `esbuild ^0.28.0` để qua `npm install` trên Vercel. |
| 02 | Database Production Acceptance (G16) | `BLOCKED_OWNER_ACTION` | Probe đọc không ghi (`GET /api/health?probe=db`) & phân loại lỗi đã sẵn sàng; thiếu `FIREBASE_SERVICE_ACCOUNT_JSON` và phê duyệt deploy live rules/indexes. |
| 03 | Authentication & Account Center | `PARTIAL` | Google Login, Email/Password, xác thực email, quên/đặt lại mật khẩu, Facebook OAuth (tùy chọn) đã có; cần xác minh Authorized Domains trên URL live. |
| 04 | Commercial Service Catalog | `IMPLEMENTED` | Đầy đủ nhóm tên miền, hosting, VPS/cloud, email, website, ERP/CRM, AI, marketing, tư vấn, bảo trì. Không bịa trạng thái tồn kho nhà cung cấp. |
| 05 | Order Management & Service Fulfillment | `IMPLEMENTED` | Vòng đời Inquiry → Lead → Quote → Order → Payment → Verify → Provision → Activate → Renew → Support có định giá server-side & fallback thủ công. |
| 06 | PayOS & Payment Integration (G18) | `BLOCKED_OWNER_ACTION` | Hợp đồng adapter, webhook HMAC, idempotency, maker-checker bank transfer đã sẵn sàng; toàn bộ 6 cờ thanh toán khóa `false` chờ KYC và phê duyệt. |
| 07 | Email & Notification Center | `IMPLEMENTED` | Đã thêm `server/services/emailService.ts` với 11 mẫu HTML-escaped, retry tối đa 3 lần, log che email, tùy chọn opt-out và cấu hình SPF/DKIM/DMARC. Chờ `EMAIL_PROVIDER_API_KEY`. |
| 08 | Partner & Affiliate Center | `IMPLEMENTED` | Đã có đăng ký đối tác, referral code/link, chống tự giới thiệu (`verifyReferralCodeFromServer`), quy tắc hoa hồng, ví đối soát và dashboard. |
| 09 | Admin Business Control Center | `IMPLEMENTED` | Unified Admin Console + Super Admin Console + Finance + Automation + Data Quality + Master Data + Owner Action Center. |
| 10 | UI/UX & Performance | `PARTIAL` | Lazy-load routes, dark/light support, responsive mobile/desktop, loading/empty/error states đã triển khai; cần kiểm thử browser trực tiếp trên URL deploy thật. |
| 11 | Security & Legal | `PARTIAL` | Không có hardcoded secret, không dùng `dangerouslySetInnerHTML`, rate limit, Zod validation, secure cookies (`HttpOnly; Secure; SameSite=None; Partitioned`). Cần rà soát pháp lý chuyên môn. |
| 12 | Live UAT & Deployment (G17) | `BLOCKED_OWNER_ACTION` | Automated suite đạt `297 passed | 13 skipped` (310 tổng), TypeScript & production build xanh; cần chạy UAT live J01–J15 & A01–A15 trên `nexoone-asia.vercel.app` và `nexoone.asia`. |
| 13 | Owner Action Center (`/admin/production-readiness`) | `IMPLEMENTED` | Đã tạo trang `/admin/production-readiness` và API admin-only `/api/ops?action=readiness_summary` (0 secret leaked). |

## Khóa bảo vệ đang bật
- `BUSINESS_MODE=precommercial`
- `<meta name="robots" content="noindex, nofollow" />`
- `PAYMENT_ENABLED=false`, `LIVE_PAYMENT_ENABLED=false`, `PAYMENT_SANDBOX_ENABLED=false`, `AUTO_REFUND_ENABLED=false`, `REAL_PAYOUT_ENABLED=false`, `AUTO_SETTLEMENT_ENABLED=false`
