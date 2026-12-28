# NEXO ONE ASIA — V6.3.1

Nền tảng Công nghệ, Hạ tầng số, ERP & Digital Business Superstore cho doanh nghiệp (chuẩn TIM Technology Standard: **CODE FIRST → SERVICES LAST → ONE-TIME SETUP → GO LIVE**).

- **Official Domain:** `https://nexoone.asia`
- **Vercel Fallback:** `https://nexoone-asia.vercel.app`
- **Repository:** `https://github.com/taminhnghia/NEXOONE-ASIA`
- **Baseline:** `V6.3.0` (`8186779`)
- **Current Version:** `V6.3.1` (`package.json`: `6.3.1`)
- **Current Status:** **`READY FOR OWNER ACCEPTANCE`** (Pre-Commercial Safety Lock **ACTIVE** — NOT `COMMERCIAL_ACTIVE`; see [PRODUCTION_READINESS.md](./PRODUCTION_READINESS.md))

## Key Additions in V6.2.0 (Final Production Hardening & Go-Live Accelerator)

- **Real TS/TSX Static Quality & Security Linter (`scripts/lint-ts-security.mjs`)**: Runs alongside `eslint .` via `npm run lint` and GitHub Actions CI (`bun run lint`), scanning 172 TS/TSX files across `src/`, `server/`, and `api/` for security anti-patterns and enforcing the strict `api/` ≤ `12` Vercel budget.
- **Isolated PayOS Sandbox Fixtures (`server/services/payosSandboxFixtures.ts`)**: Deterministic test helper covering 7 reconciliation scenarios (valid, duplicate, amount mismatch, delayed, expired, cancelled, refund) plus HMAC-SHA256 signing & timing-safe verification — tagged `ISOLATED_TEST_FIXTURE`, zero live money movement.
- **Canonical Service Fulfillment Matrix (`src/data/fulfillmentPolicy.ts`)**: Explicitly separates `AUTOMATED_LIVE` (domain RDAP/DoH lookup) from `MANUAL_REQUIRED` / `PROVIDER_PENDING` provisioning across all 7 categories.
- **Editable Bilingual Legal Policy Draft Routes (`src/pages/public/LegalPoliciesPage.tsx`)**: Wires `/legal`, `/terms`, `/privacy`, `/refund-policy`, and `/sla` (previously hitting 404), clearly marked *Pending Professional Review / Chờ rà soát chuyên môn*.
- **Operations Center & System Setup Polish**: Adds live `lastRefreshedAt` ICT timestamp on `/admin/operations-center` (`Chuẩn V6.2.0 Hardening`) and clarifies Production vs Preview/Development env separation on `/admin/system-setup`.
- **Regression Suite (`tests/v620-final.test.ts`)**: 5 automated tests verifying V6.2.0 sync, precommercial safety locks, 7 PayOS fixture scenarios, fulfillment honesty, legal routes, and CI lint enforcement.

## Verification

```bash
npm run lint
npm run typecheck
npm run smoke:runtime
npm run test:run
npm run build
bun audit --audit-level=high
npm run claims:dry-run -- --email=taminhnghia.com@gmail.com
```

## V6.2.0 Documentation

- [CHANGELOG.md](./CHANGELOG.md)
- [docs/V620_RELEASE_NOTES.md](./docs/V620_RELEASE_NOTES.md)
- [docs/V620_TEST_REPORT.md](./docs/V620_TEST_REPORT.md)
- [docs/V620_E2E_REPORT.md](./docs/V620_E2E_REPORT.md)
- [docs/V620_OWNER_SETUP_VI.md](./docs/V620_OWNER_SETUP_VI.md)
- [docs/V620_SERVICE_MATRIX.md](./docs/V620_SERVICE_MATRIX.md)
- [docs/V620_COMMERCIAL_READINESS.md](./docs/V620_COMMERCIAL_READINESS.md)
- [docs/V620_ROLLBACK.md](./docs/V620_ROLLBACK.md)
- [docs/V620_REMAINING_BLOCKERS.md](./docs/V620_REMAINING_BLOCKERS.md)
