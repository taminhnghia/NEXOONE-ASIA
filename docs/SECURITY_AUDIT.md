# SECURITY AUDIT — NEXO ONE ASIA V4.0.0

Ngày rà soát: `2026-12-24`  
Phạm vi: `src/`, `server/`, `api/`, `server.ts`, `package.json`, `vercel.json`, `DRAFT_firestore.rules`

## Các lớp bảo vệ đã xác minh
- **Bí mật & Khóa API**: Quét toàn bộ `src/`, `server/`, `api/`, `server.ts` — `0` khóa cứng (`AIzaSy...`, `sk-...`, `ghp_...`). Toàn bộ khóa nhạy cảm chỉ đọc từ server-side `process.env`. `readinessService.ts` chỉ trả tên biến và boolean/status.
- **Chống XSS & HTML Injection**: `0` chỗ dùng `dangerouslySetInnerHTML`, `innerHTML`, `outerHTML`, `document.write`, `eval`, `new Function`, `child_process`. Toàn bộ mẫu email trong `emailService.ts` mã hóa HTML qua `escapeHtml()` và lọc giao thức URL (`http:`/`https:` only).
- **Xác thực & Phân quyền (RBAC)**: Các action quản trị mới (`email_logs`, `email_preview`, `readiness_summary`) bắt buộc `requireAuth(req)` + kiểm tra `isGlobalAdminActor` hoặc `hasPermission(actor.role, 'audit:read')` (đã kiểm chứng HTTP 401 khi thiếu auth).
- **Cookie & OAuth Security**: Facebook OAuth dùng cookie `HttpOnly; Secure; SameSite=None; Partitioned`, xác minh state/nonce chống CSRF bằng HMAC-SHA256 và `crypto.timingSafeEqual`.
- **Rate Limiting & Input Validation**: `checkRateLimit` bảo vệ các endpoint công khai; Zod + `parseDocIdParam` + `rejectSpoofedRoleClaim` ngăn chặn gán quyền giả và đầu vào sai định dạng.
- **Chống Gian lận Affiliate & Thanh toán**: Chống tự giới thiệu trong `verifyReferralCodeFromServer`; khóa cứng fail-closed toàn bộ 6 cờ thanh toán ở `false`; không chấp nhận fallback `COMPANY_BANK_ACCOUNT` cho PayOS.
- **Headers An toàn**: `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Cache-Control: no-store` trên API; `Permissions-Policy` trên `vercel.json`.

## Giới hạn & Khuyến nghị trước khi thương mại hóa
- **Rate Limiting phân tán**: Hiện fallback in-memory trên từng instance Vercel; khuyến nghị cấu hình `UPSTASH_REDIS_REST_URL` & `UPSTASH_REDIS_REST_TOKEN` trước khi chạy chiến dịch lớn.
- **Giám sát lỗi**: Khuyến nghị cấu hình `SENTRY_DSN` trước khi mở bán.
- **Rà soát pháp lý**: Tài liệu này là rà soát kỹ thuật, **không thay thế tư vấn pháp lý** cho điều khoản dịch vụ, chính sách bảo mật (NĐ 13/2023/NĐ-CP) hay hóa đơn điện tử.
