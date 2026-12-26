# NEXO ONE ASIA — V6.2.0 Remaining Blockers & Honest Limits

This file tracks every unresolved item preventing `COMMERCIAL_ACTIVE` without exaggeration.

| # | Item | Type | Severity | Owner / Next Step |
|---|---|---|---|---|
| 1 | 13 Firestore Emulator tests skipped locally | Sandbox limit (`JAVA=NONE`) | Medium | Runs automatically in GitHub Actions CI with Java 21 (`REQUIRE_FIRESTORE_EMULATOR=1`) after push |
| 2 | Automated Playwright visual E2E not executed in sandbox | Sandbox limit (`NO_PLAYWRIGHT_BROWSER`) | Medium | Run manual click-through or CI Playwright check on `https://nexoone-asia.vercel.app` |
| 3 | Git commit/push not executed from sandbox | Environment limit (`NO_GIT_DIR`) | Medium | Export/sync V6.2.0 files to GitHub `taminhnghia/NEXOONE-ASIA` `main` branch |
| 4 | `FIREBASE_SERVICE_ACCOUNT_JSON` / `CRON_SECRET` / `RESEND_WEBHOOK_SECRET` / `SESSION_SECRET` / `ORDER_RECEIPT_SECRET` | Owner setup (Vercel Production) | High | Confirm values in Vercel Production env without exposing secrets |
| 5 | Owner Firebase custom claims migration | Owner action | High | Run `--dry-run`, then `--apply --confirm-production`, then set `LEGACY_EMAIL_SUPER_ADMIN_FALLBACK="false"` |
| 6 | Legal, privacy (Decree 13/2023), refund, SLA & VAT/e-invoice review | Legal / Finance | High | Review & replace editable drafts at `/legal`, `/terms`, `/privacy`, `/refund-policy`, `/sla` |
| 7 | Upstream registrar / hosting / cloud provisioning APIs | Vendor integration | Medium | Operate with `MANUAL_REQUIRED` / `PROVIDER_PENDING` workflow until contracted |
| 8 | 4 moderate transitive dependency advisories (`glob`, `minimatch`, `uuid`) | Transitive deps | Low–Medium | Track upstream releases; do NOT blindly force-upgrade `firebase-admin@13.10.0` |
| 9 | Production acceptance of PayOS live webhook & Resend `mail.nexoone.asia` delivery | Owner verification | High | Verify on Vercel Production after syncing V6.2.0 |
