# V6.1.0 RELEASE NOTES — NEXO ONE ASIA

- **Version:** `V6.1.0` (`package.json`: `6.1.0`)
- **Baseline:** `V6.0.0` (`af1e7e55d3f8c3c1433bd9a3feadd0c2ccd2f5f8`, CI Run #13: SUCCESS)
- **Target State:** **`READY FOR OWNER ACCEPTANCE`** (Commercial Lock ACTIVE — NO live transactions enabled)

## Highlights

1. **Owner Operations Center (`/admin/operations-center` — TRUNG TÂM ĐIỀU HÀNH)**: 17 clickable cards reading real authorized API endpoints with honest zero/empty states.
2. **One-Time Service Setup Wizard (`/admin/system-setup` — THIẾT LẬP HỆ THỐNG)**: 15 numbered setup sections (`01. Vercel` → `15. Commercial Launch`) with safe read-only tests, Vietnamese steps, official dashboard links, and zero secret exposure.
3. **Payment Reconciliation (`/admin/finance/reconciliation`)**: `Asia/Ho_Chi_Minh` range presets, VND formatting, exception flagging, and CSV export.
4. **Separated Order / Payment / Service State Machines**: Added `StandardOrderState`, `StandardPaymentState`, `StandardServiceState`, transition validators, and backward-compatible `mapLegacyOrderLifecycle()` in `server/lib/orderLifecycle.ts`.
5. **Owner Custom-Claims Migration Script**: `scripts/migrate-owner-custom-claims.mjs` (`npm run claims:dry-run`) — safe dry-run by default with double opt-in required for production writes.
6. **Renewal & Automation Dry-Run**: Default intervals `[30, 15, 7, 3, 1]` days and `dryRun` preview mode in `server/services/automationScheduler.ts` (zero external sends during dry-run).
7. **Commercial Readiness 16 Independent Categories**: Evidence-backed `VERIFIED | FAILED | PENDING | BLOCKED | OPTIONAL` grid on `/admin/commercial-launch` without misleading score math.
8. **PWA Fallback Hardening**: Expanded `navigateFallbackDenylist` in `vite.config.ts` across all 9 private prefixes (verified directly in generated `dist/sw.js`).
9. **ESLint v10 Separation**: `npm run lint` (`eslint .`) cleanly separated from `npm run typecheck` (`tsc --noEmit`).
