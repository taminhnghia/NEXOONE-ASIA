# MASTER DATA & ARCHITECTURE REFERENCE — NEXO ONE ASIA V6.0.0

- **Version:** `V6.0.0` (`package.json`: `6.0.0`)
- **Primary Brand:** NEXO ONE ASIA (`https://nexoone.asia`)
- **Fallback URL:** `https://nexoone-asia.vercel.app`
- **Repository:** `https://github.com/taminhnghia/NEXOONE-ASIA`
- **Resend Verified Domain:** `mail.nexoone.asia`
- **Firebase Project:** `aqueous-zephyr-v4cnq`
- **Named Firestore Database:** `ai-studio-nexoone-8bb0a5f8-bc10-4757-babf-f06e6b37df91`

## 1. Business Modes (5 Modes)

1. `development`
2. `demo`
3. `precommercial` *(current default lock)*
4. `commercial` *(requires all 7 gates `VERIFIED` + explicit owner approval)*
5. `maintenance`

## 2. Canonical RBAC Roles (10 Module-Matrix Roles)

`super_admin`, `admin`, `operations`, `sales`, `finance`, `support`, `marketing`, `partner`, `affiliate`, `customer`

- Role source precedence (V6.0.0): `custom_claim` → `admin_record` (`admins/{uid}`) → `legacy_email` (gated by `LEGACY_EMAIL_SUPER_ADMIN_FALLBACK`) → `user_record` → `guest`.

## 3. Serverless API Surface (Strictly `12/12` Files in `/api`)

| Action / Route | Auth / Gate |
|---|---|
| `GET /api/health` | Public liveness (`?probe=db` read-only) |
| `GET /api/ops?action=readiness_summary` | Authenticated Admin (`401` if unauth) |
| `GET /api/ops?action=rbac_matrix` | Authenticated Admin (`401` if unauth) |
| `GET/POST /api/ops?action=commercial_approval` | Authenticated Super Admin (`401` if unauth) |
| `GET /api/ops?action=email_inbox` | Authenticated Admin (`401` if unauth) |
| `GET /api/ops?action=automation_cron` | `Bearer CRON_SECRET` (`503` if unset) |
| `POST /api/ops?action=email_webhook&provider=resend` | Svix HMAC raw-body (`503` if unset) |
| `POST /api/ops?action=payment_webhook&provider=payos` | PayOS HMAC / checksum verification |
| `GET/POST /api/orders`, `/api/leads`, `/api/tickets` | Authenticated (`401` if unauth) |

## 4. Launch Gates (7 Mandatory Gates)

`G16` · `G17` · `G18` · `EMAIL` · `LEGAL_TAX` · `SECURITY` · `OWNER`

Each gate returns: `gate`, `title`, `mandatory`, `status`, `blockerReason`, `verificationEvidence`, `lastCheckedAt`, `responsibleRole`, `requiredOwnerAction`, `blockingIssue`, `recommendedResolution`.

## 5. Server-Only Firestore Collections (9 Deny-All Collections)

`protectionRateLimits`, `protectionLocks`, `protectionIdempotency`, `protectionLeases`, `protectionDedup`, `schedulerLocks`, `schedulerRuns`, `emailWebhookEvents`, `emailThreads`.
