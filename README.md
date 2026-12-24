# NEXO ONE ASIA — V5.1.0 Final Production Integration & Commercial Acceptance

- **Phiên bản phát hành**: `V5.1.0` (bảo toàn bản vá `ERR_REQUIRE_ESM` từ `V4.0.2`)
- **Kho mã nguồn**: `https://github.com/taminhnghia/NEXOONE-ASIA`
- **Môi trường Vercel**: `https://nexoone-asia.vercel.app`
- **Tên miền chính thức**: `https://nexoone.asia` (redirect 308 từ `www.nexoone.asia`)
- **Domain Email Resend (Owner đã xác minh)**: `mail.nexoone.asia` (`EMAIL_FROM="NEXO ONE ASIA <noreply@mail.nexoone.asia>"`)
- **Firebase Project / Named DB**: `aqueous-zephyr-v4cnq` / `ai-studio-nexoone-8bb0a5f8-bc10-4757-babf-f06e6b37df91`
- **Runtime**: `Node.js >= 22.0.0` · `firebase-admin@13.10.0` (`jwks-rsa@3.2.2` → dual CJS+ESM `jose@4.15.9`)
- **Giới hạn Vercel API**: `12 / 12` serverless function files trong `api/`

## Khóa an toàn Pre-Commercial
- `BUSINESS_MODE=precommercial`, SEO `noindex, nofollow`
- `PAYMENT_ENABLED=false`, `LIVE_PAYMENT_ENABLED=false`, `PAYMENT_SANDBOX_ENABLED=false`, `AUTO_REFUND_ENABLED=false`, `REAL_PAYOUT_ENABLED=false`, `AUTO_SETTLEMENT_ENABLED=false`
- Khóa cứng **7 cổng ra mắt** (`G16`, `G17`, `G18`, `EMAIL`, `LEGAL_TAX`, `SECURITY`, `OWNER`).

## Nâng cấp chính V5.1.0
- **Resend Webhook & Email Center 360**: `POST /api/ops?action=email_webhook&provider=resend` (raw-body Svix HMAC-SHA256, chống replay ±5 phút, idempotency, 9 sự kiện gồm `email.received`, chặn tệp đính kèm nguy hiểm), đồng bộ `mail.nexoone.asia` & hộp thư quản trị 360°.
- **Upstash Redis Scoped Rate Limiting**: 10 scope (`auth`, `domain_check`, `contact`, `leads`, `quotes`, `checkout`, `public_api`, `admin_action`, `ai_recommend`, `webhook_provider`) với fallback `in_memory` an toàn.
- **Sentry HTTP Store Monitoring**: Thuần Node.js, release `nexo-one-asia@5.1.0`, lọc dữ liệu nhạy cảm.
- **Automation Scheduler**: `CRON_SECRET`, 10 tác vụ an toàn, cron hàng ngày Vercel Hobby (`0 2 * * *`), khóa phân tán Firestore transaction & chặn hành động tài chính khi `precommercial`.
- **Production Readiness Center 2.0**: **18 thẻ** kiểm định tại `/admin/production-readiness` (giữ `facebook_oauth` + thêm `resend_inbound`, `resend_webhook`, `automation_scheduler`).
- **CI Dependency Audit**: Thêm bước `bun audit --audit-level=high` trong `.github/workflows/ci.yml`.

## Kiểm thử & Kiểm tra Runtime
```bash
bun install                 # đồng bộ bun.lock cho CI --frozen-lockfile & bun audit
npm run lint
npm run smoke:runtime
npm run test:run
npm run build
```

## Tài liệu V5.1.0
- [docs/FINAL_ACCEPTANCE_V510.md](docs/FINAL_ACCEPTANCE_V510.md)
- [docs/RESEND_WEBHOOK_SETUP_VI.md](docs/RESEND_WEBHOOK_SETUP_VI.md)
- [docs/UPSTASH_SETUP_VI.md](docs/UPSTASH_SETUP_VI.md)
- [docs/SENTRY_SETUP_VI.md](docs/SENTRY_SETUP_VI.md)
- [docs/AUTOMATION_RUNBOOK_VI.md](docs/AUTOMATION_RUNBOOK_VI.md)
- [docs/COMMERCIAL_GO_LIVE_VI.md](docs/COMMERCIAL_GO_LIVE_VI.md)
- [docs/TEST_REPORT.md](docs/TEST_REPORT.md)
- [docs/OWNER_ACTION_CHECKLIST.md](docs/OWNER_ACTION_CHECKLIST.md)
- [docs/COMMERCIAL_LAUNCH_CHECKLIST.md](docs/COMMERCIAL_LAUNCH_CHECKLIST.md)
- [docs/EMAIL_SETUP_GUIDE_VI.md](docs/EMAIL_SETUP_GUIDE_VI.md)
- [docs/PAYOS_SETUP_GUIDE_VI.md](docs/PAYOS_SETUP_GUIDE_VI.md)
- [docs/SECURITY_AUDIT_V500.md](docs/SECURITY_AUDIT_V500.md)
- [docs/INCIDENT_REPORT_V402.md](docs/INCIDENT_REPORT_V402.md)
- [docs/ESM_CJS_COMPATIBILITY_REPORT.md](docs/ESM_CJS_COMPATIBILITY_REPORT.md)
