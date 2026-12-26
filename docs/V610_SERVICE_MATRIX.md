# SERVICE MATRIX — NEXO ONE ASIA V6.1.0

| # | Service | Role | Required for Go-Live | Current Local Status | Vercel / External Env |
|---|---|---|---|---|---|
| 01 | Vercel | Hosting & 12/12 API Functions | Yes | `CONFIGURED` | `APP_ENV`, `BUSINESS_MODE`, `APP_URL`, `OFFICIAL_SITE_URL`, `VERCEL_FALLBACK_URL` |
| 02 | Firebase Auth | Identity & Custom Claims | Yes | `PENDING_OWNER` | `SESSION_SECRET`, `ORDER_RECEIPT_SECRET`, `LEGACY_EMAIL_SUPER_ADMIN_FALLBACK` |
| 03 | Firebase Admin | Server Token Verify & DB | Yes | `NOT_CONFIGURED` | `FIREBASE_SERVICE_ACCOUNT_JSON` |
| 04 | Firestore Named DB | Primary Data Store | Yes | `PENDING_OWNER` | `FIREBASE_DATABASE_ID` |
| 05 | Firestore Rules | Access & Deny-All Guards | Yes | `PENDING_OWNER` | `firestore.rules` (CI 13 Emulator tests) |
| 06 | PayOS | Payment Gateway (G18) | Yes | `PENDING_OWNER` | `PAYOS_CLIENT_ID`, `PAYOS_API_KEY`, `PAYOS_CHECKSUM_KEY`, `PAYOS_MERCHANT_ACCOUNT_NUMBER`, `WEBHOOK_SIGNING_SECRET` |
| 07 | Resend Outbound | Transactional Email | Yes | `CONFIGURED` | `EMAIL_PROVIDER`, `EMAIL_PROVIDER_API_KEY`, `EMAIL_FROM`, `EMAIL_REPLY_TO` |
| 08 | Resend Inbound | Inbound & Svix Webhook | Yes | `NOT_CONFIGURED` | `RESEND_WEBHOOK_SECRET` |
| 09 | Google Auth | Social Sign-In | Yes | `CONFIGURED` | Firebase Sign-in Method |
| 10 | Facebook Auth | Optional OAuth 2.0 | No | `OPTIONAL` | `FACEBOOK_CLIENT_ID`, `FACEBOOK_CLIENT_SECRET` |
| 11 | Domain & DNS | `nexoone.asia` + 308 | Yes | `PENDING_OWNER` | Vercel Domains (`www` → apex) |
| 12 | Cron Auth | Daily 02:00 UTC (10 jobs) | Recommended | `NOT_CONFIGURED` | `CRON_SECRET` |
| 13 | Sentry | Server Error Tracking | Recommended | `CONFIGURED` | `SENTRY_DSN` (no `VITE_` prefix) |
| 14 | Upstash Redis | Optional Accelerator | No | `OPTIONAL` | `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` |
| 15 | Backup & PITR | Disaster Recovery | Yes | `PENDING_OWNER` | Google Cloud Firestore Backups |
| 16 | E-Invoice / VAT | Legal & Tax (LEGAL_TAX) | Yes | `NOT_CONFIGURED` | `EINVOICE_PROVIDER_API_KEY` |
