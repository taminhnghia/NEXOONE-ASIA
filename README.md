# NEXO ONE ASIA — V5.0.0 Commercial Production Ready

- **Phiên bản phát hành**: `V5.0.0` (bảo toàn bản vá `ERR_REQUIRE_ESM` từ `V4.0.2`)
- **Kho mã nguồn**: `https://github.com/taminhnghia/NEXOONE-ASIA`
- **Môi trường Vercel**: `https://nexoone-asia.vercel.app`
- **Tên miền chính thức**: `https://nexoone.asia` (redirect 308 từ `www.nexoone.asia`)
- **Firebase Project / Named DB**: `aqueous-zephyr-v4cnq` / `ai-studio-nexoone-8bb0a5f8-bc10-4757-babf-f06e6b37df91`
- **Runtime**: `Node.js >= 22.0.0` · `firebase-admin@13.10.0` (`jwks-rsa@3.2.2` → dual CJS+ESM `jose@4.15.9`)
- **Giới hạn Vercel API**: `12 / 12` serverless function files trong `api/`

## Khóa an toàn Pre-Commercial
- `BUSINESS_MODE=precommercial`, SEO `noindex, nofollow`
- `PAYMENT_ENABLED=false`, `LIVE_PAYMENT_ENABLED=false`, `PAYMENT_SANDBOX_ENABLED=false`, `AUTO_REFUND_ENABLED=false`, `REAL_PAYOUT_ENABLED=false`, `AUTO_SETTLEMENT_ENABLED=false`
- Khóa cứng **7 cổng ra mắt** (`G16`, `G17`, `G18`, `EMAIL`, `LEGAL_TAX`, `SECURITY`, `OWNER`).

## Nâng cấp chính V5.0.0
- **Email Center**: 18 mẫu giao dịch song ngữ VI/EN (`escapeHtml`, idempotency 24h TTL, read-only probe).
- **Order Lifecycle 360**: Máy trạng thái chuẩn 11 trạng thái (`server/lib/orderLifecycle.ts`).
- **Monitoring & Distributed Rate-Limit**: Hook pure-Node tùy chọn cho Sentry & Upstash Redis (`server/lib/monitoring.ts`).
- **Production Configuration Center**: 15 thẻ kiểm định tại `/admin/production-readiness` (không bao giờ báo `VERIFIED` chỉ dựa vào sự tồn tại env var).

## Kiểm thử & Kiểm tra Runtime
```bash
bun install                 # đồng bộ bun.lock cho CI --frozen-lockfile
npm run lint
npm run smoke:runtime
npm run test:run
npm run build
```

## Tài liệu V5.0.0
- [docs/PRODUCTION_SETUP_V500.md](docs/PRODUCTION_SETUP_V500.md)
- [docs/COMMERCIAL_ACCEPTANCE_V500.md](docs/COMMERCIAL_ACCEPTANCE_V500.md)
- [docs/SECURITY_AUDIT_V500.md](docs/SECURITY_AUDIT_V500.md)
- [docs/EMAIL_SETUP_GUIDE_VI.md](docs/EMAIL_SETUP_GUIDE_VI.md)
- [docs/PAYOS_SETUP_GUIDE_VI.md](docs/PAYOS_SETUP_GUIDE_VI.md)
- [docs/OPERATIONAL_RUNBOOK_VI.md](docs/OPERATIONAL_RUNBOOK_VI.md)
- [docs/ROLLBACK_PLAN_V500.md](docs/ROLLBACK_PLAN_V500.md)
- [docs/TEST_REPORT.md](docs/TEST_REPORT.md)
- [docs/INTEGRATION_STATUS.md](docs/INTEGRATION_STATUS.md)
- [docs/PRODUCTION_READINESS.md](docs/PRODUCTION_READINESS.md)
- [docs/OWNER_ACTION_CHECKLIST.md](docs/OWNER_ACTION_CHECKLIST.md)
- [docs/COMMERCIAL_LAUNCH_CHECKLIST.md](docs/COMMERCIAL_LAUNCH_CHECKLIST.md)
- [docs/INCIDENT_REPORT_V402.md](docs/INCIDENT_REPORT_V402.md)
- [docs/ESM_CJS_COMPATIBILITY_REPORT.md](docs/ESM_CJS_COMPATIBILITY_REPORT.md)
- [docs/PRODUCTION_RUNTIME_VERIFICATION.md](docs/PRODUCTION_RUNTIME_VERIFICATION.md)

