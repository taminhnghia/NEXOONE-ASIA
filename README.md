# NEXO ONE ASIA — V4.0.2 Backend Runtime Recovery

- **Phiên bản phát hành**: `V4.0.2` (khắc phục sự cố `ERR_REQUIRE_ESM` từ `V4.0.1`)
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

## Kiểm thử & Kiểm tra Runtime
```bash
npm install
npm run lint
npm run smoke:runtime
npm run test:run
npm run build
```

## Tài liệu V4.0.2
- [docs/INCIDENT_REPORT_V402.md](docs/INCIDENT_REPORT_V402.md)
- [docs/ESM_CJS_COMPATIBILITY_REPORT.md](docs/ESM_CJS_COMPATIBILITY_REPORT.md)
- [docs/PRODUCTION_RUNTIME_VERIFICATION.md](docs/PRODUCTION_RUNTIME_VERIFICATION.md)
- [docs/TEST_REPORT.md](docs/TEST_REPORT.md)
- [docs/INTEGRATION_STATUS.md](docs/INTEGRATION_STATUS.md)
- [docs/OWNER_ACTION_CHECKLIST.md](docs/OWNER_ACTION_CHECKLIST.md)
- [docs/COMMERCIAL_LAUNCH_CHECKLIST.md](docs/COMMERCIAL_LAUNCH_CHECKLIST.md)
