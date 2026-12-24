# NEXO ONE ASIA — V4.0.1 Production Acceptance

- **Phiên bản phát hành**: `V4.0.1` (từ baseline `V4.0.0`)
- **Kho mã nguồn**: `https://github.com/taminhnghia/NEXOONE-ASIA`
- **Môi trường Vercel**: `https://nexoone-asia.vercel.app`
- **Tên miền thương mại chính thức**: `https://nexoone.asia` (redirect 308 từ `www.nexoone.asia`)
- **Firebase Project / Named DB**: `aqueous-zephyr-v4cnq` / `ai-studio-nexoone-8bb0a5f8-bc10-4757-babf-f06e6b37df91`
- **Chế độ vận hành mặc định**: `APP_ENV=production`, `BUSINESS_MODE=precommercial`, SEO `noindex, nofollow`
- **Runtime**: `Node.js >= 22.0.0` (`package.json` `engines.node`) · `esbuild ^0.28.0`
- **Giới hạn Vercel API**: `12 / 12` serverless function files trong `api/`

## Khóa an toàn Pre-Commercial
- `PAYMENT_ENABLED=false`
- `LIVE_PAYMENT_ENABLED=false`
- `PAYMENT_SANDBOX_ENABLED=false`
- `AUTO_REFUND_ENABLED=false`
- `REAL_PAYOUT_ENABLED=false`
- `AUTO_SETTLEMENT_ENABLED=false`
- Hệ thống **khóa cứng 7 cổng ra mắt** (`G16`, `G17`, `G18`, `EMAIL`, `LEGAL_TAX`, `SECURITY`, `OWNER`); không thể kích hoạt chế độ commercial khi bất kỳ cổng bắt buộc nào chưa đạt `VERIFIED`.

## Các API chính (dùng chung giữa Express và Vercel Serverless)
- `GET /api/health` (`?probe=db` thực hiện read probe không ghi dữ liệu)
- `GET /api/config/public` — Cấu hình công khai, feature flags, trạng thái tích hợp (không trả về secret)
- `GET /api/domain-check?domain=...` — Tra cứu tên miền **LIVE** qua RDAP/DoH
- `POST /api/contact`, `/api/leads`, `/api/quotes`, `/api/orders`, `/api/tickets` — Quy trình kinh doanh kiểm tra quyền & xác thực dữ liệu phía server
- `POST /api/ai/recommend` — Tư vấn giải pháp dual-mode (Gemini server-side hoặc fallback Rule-based)
- `ALL /api/ops?action=...` — Router hợp nhất (`kpis`, `verify_referral`, `automation*`, `email_templates`, `email_logs`, `email_preview`, `readiness_summary`, `readiness_test`, `payment_*`)
- `GET /api/auth/facebook/*`, `GET /auth/callback` — Facebook OAuth 2.0 stateless HMAC cookie (tùy chọn)

## Trung tâm Cấu hình & Kiểm soát Ra mắt (`/admin/production-readiness`)
- **12 thẻ tích hợp độc lập**: `Vercel`, `Firebase Admin`, `Firestore Named Database`, `Firebase Authentication`, `PayOS`, `Resend`, `DNS and HTTPS`, `Sentry`, `Upstash`, `Electronic Invoice`, `Domain Registrar`, `Facebook OAuth`.
- Mỗi thẻ hiển thị trạng thái, biến môi trường yêu cầu & còn thiếu (**chỉ tên biến**), hướng dẫn tiếng Việt, tác động thương mại, đường dẫn console, thời điểm kiểm tra gần nhất và nút **Kiểm tra kết nối an toàn** (`POST /api/ops?action=readiness_test`, không ghi DB, không gửi email/thanh toán thật).

## Kiểm thử & Build
```bash
npm install
npm run lint
npm run test:run
npm run build
```

## Bộ tài liệu V4.0.1
- [CHANGELOG.md](CHANGELOG.md)
- [docs/PRODUCTION_READINESS.md](docs/PRODUCTION_READINESS.md)
- [docs/OWNER_ACTION_CHECKLIST.md](docs/OWNER_ACTION_CHECKLIST.md)
- [docs/INTEGRATION_STATUS.md](docs/INTEGRATION_STATUS.md)
- [docs/TEST_REPORT.md](docs/TEST_REPORT.md)
- [docs/COMMERCIAL_LAUNCH_CHECKLIST.md](docs/COMMERCIAL_LAUNCH_CHECKLIST.md)
- [docs/DEPLOYMENT_GUIDE.md](docs/DEPLOYMENT_GUIDE.md)
- [docs/SECURITY_AUDIT.md](docs/SECURITY_AUDIT.md)
- [docs/ROLLBACK_PLAN.md](docs/ROLLBACK_PLAN.md)
