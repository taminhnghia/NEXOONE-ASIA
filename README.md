# NEXO ONE ASIA — V6.1.0

Nền tảng Công nghệ, Hạ tầng số, ERP & Digital Business Superstore cho doanh nghiệp (chuẩn TIM Technology Standard: **CODE FIRST → SERVICES LAST → ONE-TIME SETUP → GO LIVE**).

- **Official Domain:** `https://nexoone.asia`
- **Vercel Fallback:** `https://nexoone-asia.vercel.app`
- **Repository:** `https://github.com/taminhnghia/NEXOONE-ASIA`
- **Baseline:** `V6.0.0` (commit `af1e7e55d3f8c3c1433bd9a3feadd0c2ccd2f5f8`, CI Run #13: SUCCESS)
- **Current Version:** `V6.1.0` (`package.json`: `6.1.0`)
- **Current Target Status:** **`READY FOR OWNER ACCEPTANCE`** (Pre-Commercial Safety Lock **ACTIVE**)

## Key Additions in V6.1.0 (Ultra Prompt 34)

- **Owner Operations Center (`/admin/operations-center` — TRUNG TÂM ĐIỀU HÀNH)**: 17 real-data clickable cards linked directly to authorized modules, displaying `0` / empty states when no records exist.
- **One-Time Service Setup Wizard (`/admin/system-setup` — THIẾT LẬP HỆ THỐNG)**: Consolidated 15-section wizard (`01. Vercel` → `15. Commercial Launch`) with live read-only safe tests, missing env var names only, zero secret exposure.
- **Payment Reconciliation (`/admin/finance/reconciliation`)**: `Asia/Ho_Chi_Minh` date filters (`Today` → `Custom`), VND formatting, exception detection, and CSV export.
- **Separated Order / Payment / Service State Machines (`server/lib/orderLifecycle.ts`)**: Backward-compatible transition validators + legacy mapper.
- **Owner Custom-Claims Migration Script (`scripts/migrate-owner-custom-claims.mjs`)**: Safe `--dry-run` default (`npm run claims:dry-run`), double opt-in required for `--apply --confirm-production`.
- **Automation Renewal Intervals & Dry-Run (`server/services/automationScheduler.ts`)**: `[30, 15, 7, 3, 1]` days default + `dryRun` preview mode via existing `/api/ops?action=automation_scheduler`.
- **Commercial Readiness 16 Categories (`/admin/commercial-launch`)**: Independent `VERIFIED | FAILED | PENDING | BLOCKED | OPTIONAL` categories with evidence — no misleading score when mandatory evidence is missing.
- **PWA Navigation Fallback Hardening (`vite.config.ts`)**: Expanded `navigateFallbackDenylist` for `/api`, `/admin`, `/super-admin`, `/account`, `/partner`, `/workspace`, `/payment`, `/checkout`, `/auth` + 3 `NetworkOnly` runtime rules.
- **ESLint v10 Separation (`eslint.config.mjs`)**: `npm run lint` runs `eslint .`; `npm run typecheck` runs `tsc --noEmit` separately.

## Verification

```bash
npm run lint
npm run typecheck
npm run smoke:runtime
npm run test:run
npm run build
npm run claims:dry-run -- --email=taminhnghia.com@gmail.com
```

## V6.1.0 Documentation

- [CHANGELOG.md](./CHANGELOG.md)
- [docs/V600_REQUIREMENT_TRACEABILITY.md](./docs/V600_REQUIREMENT_TRACEABILITY.md)
- [docs/V610_RELEASE_NOTES.md](./docs/V610_RELEASE_NOTES.md)
- [docs/V610_REQUIREMENT_TRACEABILITY.md](./docs/V610_REQUIREMENT_TRACEABILITY.md)
- [docs/V610_TEST_REPORT.md](./docs/V610_TEST_REPORT.md)
- [docs/V610_E2E_REPORT.md](./docs/V610_E2E_REPORT.md)
- [docs/V610_OWNER_SETUP_VI.md](./docs/V610_OWNER_SETUP_VI.md)
- [docs/V610_SERVICE_MATRIX.md](./docs/V610_SERVICE_MATRIX.md)
- [docs/V610_PAYOS_ACCEPTANCE_VI.md](./docs/V610_PAYOS_ACCEPTANCE_VI.md)
- [docs/V610_EMAIL_ACCEPTANCE_VI.md](./docs/V610_EMAIL_ACCEPTANCE_VI.md)
- [docs/V610_RBAC_MIGRATION_VI.md](./docs/V610_RBAC_MIGRATION_VI.md)
- [docs/V610_COMMERCIAL_READINESS.md](./docs/V610_COMMERCIAL_READINESS.md)
- [docs/V610_ROLLBACK.md](./docs/V610_ROLLBACK.md)
