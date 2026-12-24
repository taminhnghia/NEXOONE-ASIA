# PRODUCTION COST CONTROL (V5.3.0)

## 1. Zero Unnecessary Paid Services
- **Upstash Redis**: **`OPTIONAL`** (no credit card required). Rate limiting, locks, job leases, idempotency, and webhook deduplication run via the **Firestore Distributed Protection Engine** (`server/services/firestoreProtection.ts`).
- **Vercel Serverless Functions**: Kept strictly at **`12/12`** files under `/api` (compatible with Vercel Hobby limits).
- **Vercel Cron**: Single daily schedule `0 2 * * *` (02:00 UTC = 09:00 `Asia/Ho_Chi_Minh`) calling `GET /api/ops?action=automation_cron` with `Authorization: Bearer CRON_SECRET`.

## 2. Firestore & Sentry Cost Guardrails
- **Bounded TTL Cleanup**: Scheduler runs bounded cleanup to prevent unbounded growth of temporary protection/dedup/rate-limit records.
- **No Unnecessary Polling**: Health checks remain lightweight and isolated (`/api/health` does not initialize Firebase Admin unless `?probe=db` is requested).
- **Sentry Sampling & Redaction**: Pure Node.js HTTP Store API with PII/secret scrubbing and sampling controls so quota stays predictable.
- **Billing Alerts**: Owner should configure monthly budget alerts on Google Cloud (Firestore) and Resend/PayOS dashboards prior to switching to `commercial`.
