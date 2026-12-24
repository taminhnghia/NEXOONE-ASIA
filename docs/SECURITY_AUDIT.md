# SECURITY AUDIT — NEXO ONE ASIA V4.0.1

- **Ngày rà soát**: `2026-12-24`
- **Phạm vi**: `src/`, `server/`, `api/`, `server.ts`, `package.json`, `vercel.json`, `DRAFT_firestore.rules`

## 1. Các lớp bảo vệ đã xác minh
- **Bí mật & Khóa API**: Quét tĩnh sạch (`CLEAN_STATIC_SCAN`). `buildProductionReadinessSummary()` và `runSafeReadinessTest()` tuyệt đối **không trả về giá trị secret**, kể cả khi dummy secret được gán trong unit test.
- **Chống XSS & HTML Injection**: `0` chỗ dùng `dangerouslySetInnerHTML`, `innerHTML`, `outerHTML`, `document.write`, `eval`, `new Function`, `child_process`. Toàn bộ mẫu email trong `emailService.ts` mã hóa HTML qua `escapeHtml()` và lọc giao thức URL (`http:`/`https:` only).
- **Xác thực & Phân quyền (RBAC)**: Tất cả action quản trị (`email_logs`, `email_preview`, `readiness_summary`, `readiness_test`) bắt buộc `requireAuth(req)` + `isGlobalAdminActor` hoặc `hasPermission(actor.role, 'audit:read')` + `rejectSpoofedRoleClaim(body)` + allowlist nghiêm ngặt `ALLOWED_SAFE_TEST_KEYS` (đã xác minh HTTP 401 khi thiếu auth).
- **Chống gửi trùng & Safe Probes**: `emailService.ts` chống gửi lặp bằng `idempotencyKey` (TTL 24h) và `probeEmailProviderConnection()` chỉ gọi `GET https://api.resend.com/domains` (không gửi email). `runSafeReadinessTest()` không bao giờ giả lập thành công khi thiếu cấu hình.
- **Khóa thương mại fail-closed**: `evaluateCommercialLaunchGates()` khóa cứng 7 cổng; 6 cờ thanh toán giữ `false`; không fallback sang `COMPANY_BANK_ACCOUNT` cho PayOS.
- **Cookie & OAuth Security**: Facebook OAuth dùng cookie `HttpOnly; Secure; SameSite=None; Partitioned`, xác minh state/nonce chống CSRF bằng HMAC-SHA256 và `crypto.timingSafeEqual`.
- **Headers & Input Validation**: `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Cache-Control: no-store` trên API; Zod + `parseDocIdParam` + rate limiting.

## 2. Giới hạn & Khuyến nghị trước khi thương mại hóa
- **Lockfile & Dependency Audit**: Workspace không chứa `package-lock.json` (`npm audit` trả `ENOLOCK`); chủ sở hữu nên chạy `npm audit --omit=dev` trên repo local có lockfile và bật Dependabot trên GitHub.
- **Distributed Rate Limiting & Monitoring**: Khuyến nghị cấu hình Upstash Redis (`UPSTASH_REDIS_REST_*`) và Sentry (`SENTRY_DSN`) trước khi mở chiến dịch lớn.
- **Rà soát pháp lý**: Báo cáo này chỉ là rà soát kỹ thuật, **không thay thế tư vấn pháp lý** (Điều khoản, Bảo mật NĐ 13/2023/NĐ-CP, Thuế/Hóa đơn GTGT).
