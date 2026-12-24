# NEXO ONE ASIA — V4.0.0 Commercial Readiness

- **Phiên bản phát hành**: `V4.0.0` (từ baseline `V3.9.9 Final Prompt 23`)
- **Kho mã nguồn**: `https://github.com/taminhnghia/NEXOONE-ASIA`
- **Môi trường Vercel**: `https://nexoone-asia.vercel.app`
- **Tên miền thương mại mục tiêu**: `https://nexoone.asia`
- **Chế độ vận hành mặc định**: `APP_ENV=production`, `BUSINESS_MODE=precommercial`, SEO `noindex, nofollow`
- **Giới hạn Vercel API**: `12 / 12` serverless function files trong `api/`

## Khóa an toàn Pre-Commercial
- `PAYMENT_ENABLED=false`
- `LIVE_PAYMENT_ENABLED=false`
- `PAYMENT_SANDBOX_ENABLED=false`
- `AUTO_REFUND_ENABLED=false`
- `REAL_PAYOUT_ENABLED=false`
- `AUTO_SETTLEMENT_ENABLED=false`
- Không giả lập thanh toán thành công, gửi email thành công hoặc kết nối cơ sở dữ liệu live.

## Các API chính (dùng chung giữa Express và Vercel Serverless)
- `GET /api/health` (`?probe=db` thực hiện read probe không ghi dữ liệu)
- `GET /api/config/public` — Cấu hình công khai, feature flags, trạng thái tích hợp (không trả về secret)
- `GET /api/domain-check?domain=...` — Tra cứu tên miền **LIVE** qua RDAP/DoH
- `POST /api/contact`, `/api/leads`, `/api/quotes`, `/api/orders`, `/api/tickets` — Quy trình kinh doanh kiểm tra quyền & xác thực dữ liệu phía server
- `POST /api/ai/recommend` — Tư vấn giải pháp dual-mode (Gemini server-side hoặc fallback Rule-based)
- `ALL /api/ops?action=...` — Router hợp nhất (`kpis`, `verify_referral`, `automation*`, `email_templates`, `email_logs`, `email_preview`, `readiness_summary`, `payment_*`)
- `GET /api/auth/facebook/*`, `GET /auth/callback` — Facebook OAuth 2.0 stateless HMAC cookie (khi cấu hình đủ biến môi trường)

## Trung tâm Quản trị Sẵn sàng (Owner Action Center)
- Truy cập: `/admin/production-readiness` (bổ sung cho `/admin/system/readiness`)
- Hiển thị trạng thái tích hợp, danh sách tên biến môi trường, hướng dẫn, đường dẫn console và các nút chặn G16–G18 (tuyệt đối không hiển thị giá trị secret).

## Kiểm thử & Build
```bash
npm install
npm run typecheck
npm run test:run
npm run build
```

## Bộ tài liệu V4.0.0
- [CHANGELOG.md](CHANGELOG.md)
- [docs/PRODUCTION_READINESS.md](docs/PRODUCTION_READINESS.md)
- [docs/OWNER_ACTION_CHECKLIST.md](docs/OWNER_ACTION_CHECKLIST.md)
- [docs/INTEGRATION_STATUS.md](docs/INTEGRATION_STATUS.md)
- [docs/TEST_REPORT.md](docs/TEST_REPORT.md)
- [docs/COMMERCIAL_LAUNCH_CHECKLIST.md](docs/COMMERCIAL_LAUNCH_CHECKLIST.md)
- [docs/DEPLOYMENT_GUIDE.md](docs/DEPLOYMENT_GUIDE.md)
- [docs/SECURITY_AUDIT.md](docs/SECURITY_AUDIT.md)
- [docs/ROLLBACK_PLAN.md](docs/ROLLBACK_PLAN.md)
