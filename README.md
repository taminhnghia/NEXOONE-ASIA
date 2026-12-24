# NEXO ONE ASIA — V5.2.0 Production Stabilization & Cost Optimization

- **Phiên bản phát hành**: `V5.2.0` (bảo toàn bản vá `ERR_REQUIRE_ESM` từ `V4.0.2`)
- **Kho mã nguồn**: `https://github.com/taminhnghia/NEXOONE-ASIA`
- **Tên miền chính thức**: `https://nexoone.asia` (redirect 308 từ `www.nexoone.asia`)
- **Domain Email Resend (đã xác minh)**: `mail.nexoone.asia` (`EMAIL_FROM="NEXO ONE ASIA <noreply@mail.nexoone.asia>"`)
- **Firebase Project / Named DB**: `aqueous-zephyr-v4cnq` / `ai-studio-nexoone-8bb0a5f8-bc10-4757-babf-f06e6b37df91`
- **Runtime**: `Node.js >= 22.0.0` · `firebase-admin@13.10.0` (`jwks-rsa@3.2.2` → dual CJS+ESM `jose@4.15.9`)
- **Giới hạn Vercel API**: **`12 / 12`** serverless function files trong `api/`

## Khóa an toàn Pre-Commercial
- `BUSINESS_MODE=precommercial`, SEO `noindex, nofollow`
- `PAYMENT_ENABLED=false`, `LIVE_PAYMENT_ENABLED=false`, `PAYMENT_SANDBOX_ENABLED=false`, `AUTO_REFUND_ENABLED=false`, `REAL_PAYOUT_ENABLED=false`, `AUTO_SETTLEMENT_ENABLED=false`
- Khóa cứng **7 cổng ra mắt** (`G16`, `G17`, `G18`, `EMAIL`, `LEGAL_TAX`, `SECURITY`, `OWNER`).

## Nâng cấp chính V5.2.0
- **Firestore Distributed Protection Engine** (`server/services/firestoreProtection.ts`): Atomic partitioned rate limiting, distributed locks, job leases, persistent idempotency, transaction dedup & bounded TTL cleanup (Upstash Redis là **`OPTIONAL`**, không cần thẻ tín dụng).
- **Hardened `firestore.rules`**: Khóa rõ ràng `allow read, write: if false;` cho toàn bộ 9 collection nội bộ (protection, scheduler, webhook).
- **Sentry HTTP Store API**: Release `nexo-one-asia@5.2.0`, sampling bảo thủ, lọc email/SĐT/bank/token/secret & Safe Verification Event.
- **Vercel Cron Automation**: `GET /api/ops?action=automation_cron` (`0 2 * * *` = `09:00 Asia/Ho_Chi_Minh`), 10 job an toàn + job lease + TTL cleanup.
- **Production Readiness Center 3.0**: **18 thẻ** tách biệt rõ `CONFIGURED`, `VERIFIED`, `IMPLEMENTED`, `PARTIAL`, `NOT_CONFIGURED`, `OPTIONAL`, `BLOCKED_OWNER_ACTION`, `FAILED`.

## Kiểm thử & Kiểm tra Runtime
```bash
bun install                 # đồng bộ bun.lock cho CI --frozen-lockfile & bun audit
npm run lint
npm run smoke:runtime
npm run test:run
npm run build
```

## Tài liệu V5.2.0
- [docs/FINAL_ACCEPTANCE_V520.md](docs/FINAL_ACCEPTANCE_V520.md)
- [docs/FIRESTORE_PROTECTION_ENGINE_V520.md](docs/FIRESTORE_PROTECTION_ENGINE_V520.md)
- [docs/PRODUCTION_COST_OPTIMIZATION.md](docs/PRODUCTION_COST_OPTIMIZATION.md)
- [docs/PRODUCTION_RUNBOOK_V520_VI.md](docs/PRODUCTION_RUNBOOK_V520_VI.md)
- [docs/COMMERCIAL_LAUNCH_V520_VI.md](docs/COMMERCIAL_LAUNCH_V520_VI.md)
- [docs/TEST_REPORT.md](docs/TEST_REPORT.md)
- [docs/OWNER_ACTION_CHECKLIST.md](docs/OWNER_ACTION_CHECKLIST.md)
- [docs/COMMERCIAL_LAUNCH_CHECKLIST.md](docs/COMMERCIAL_LAUNCH_CHECKLIST.md)
- [docs/RESEND_WEBHOOK_SETUP_VI.md](docs/RESEND_WEBHOOK_SETUP_VI.md)
- [docs/PAYOS_SETUP_GUIDE_VI.md](docs/PAYOS_SETUP_GUIDE_VI.md)
- [docs/SENTRY_SETUP_VI.md](docs/SENTRY_SETUP_VI.md)
- [docs/AUTOMATION_RUNBOOK_VI.md](docs/AUTOMATION_RUNBOOK_VI.md)
- [docs/SECURITY_AUDIT_V500.md](docs/SECURITY_AUDIT_V500.md)
