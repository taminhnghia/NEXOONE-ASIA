# COMMERCIAL READINESS REPORT — NEXO ONE ASIA V6.1.0

- **Version:** `V6.1.0`
- **Business Mode:** `precommercial` *(LOCKED)*
- **Payment Flags:** **6/6 `false`**
- **SEO Indexing:** `noindex, nofollow` / `robots.txt` `Disallow: /`
- **Target Status:** **`READY FOR OWNER ACCEPTANCE`** (NOT `COMMERCIAL_ACTIVE`)

## 16 Independent Readiness Categories (No Misleading Score)

| # | Category | Status | Evidence / Blocker |
|---|---|---|---|
| 1 | Application | `VERIFIED` | Build, ESLint, TypeScript, smoke checks & `342/342` executable tests PASS |
| 2 | Infrastructure | `PENDING` | `12/12` API budget verified locally; live `V6.1.0` Vercel deploy pending push |
| 3 | Authentication | `PENDING` | Dry-run claims script verified; live claim assignment pending owner |
| 4 | Authorization | `PENDING` | Claim-first RBAC implemented; `firestore.rules` deploy & 13 CI Emulator tests pending |
| 5 | Database | `BLOCKED` | Needs `FIREBASE_SERVICE_ACCOUNT_JSON` + live `READ_VERIFIED` probe |
| 6 | Payment | `BLOCKED` | PayOS awaiting independent G18 live webhook & pilot reconciliation |
| 7 | Email | `PENDING` | `mail.nexoone.asia` ready; `RESEND_WEBHOOK_SECRET` & live event pending |
| 8 | Domain | `PENDING` | `nexoone.asia` redirect `308` awaiting live check |
| 9 | Product master data | `VERIFIED` | Server-side pricing & catalog contract enforced |
| 10 | Partner operations | `PENDING` | Workflow ready; commercial commission rates require owner approval |
| 11 | Finance | `PENDING` | `/admin/finance/reconciliation` ready (ICT, VND, CSV) |
| 12 | Customer support | `PENDING` | Tickets & inbound email guards ready; live inbound test pending |
| 13 | Legal information | `BLOCKED` | Legal/privacy (NĐ 13/2023/NĐ-CP) & VAT e-invoice sign-off pending |
| 14 | Backup | `BLOCKED` | Scheduled Backups / PITR confirmation pending on Google Cloud Console |
| 15 | Monitoring | `PENDING` | `SENTRY_DSN` server-only; live event confirmation pending |
| 16 | Owner approval | `BLOCKED` | Fail-closed until all mandatory gates reach `VERIFIED` |
