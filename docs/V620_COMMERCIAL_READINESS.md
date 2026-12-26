# NEXO ONE ASIA — V6.2.0 Commercial Readiness Snapshot

- **Current Version:** `V6.2.0`
- **Business Mode:** **`precommercial`** (Safety lock **ACTIVE**)
- **Commercial State:** **`NOT COMMERCIAL_ACTIVE`** — **`READY FOR OWNER ACCEPTANCE`**

## Readiness Classification

### `VERIFIED` (Code & Sandbox)
- ESLint + TS/TSX static security & API cap (`172` files, `8` rules, `api=12/12`)
- TypeScript `tsc --noEmit` PASS
- Production build `vite build` PASS (`dist/sw.js` 3 `NetworkOnly` rules, clean assets)
- Node/TSX ESM/CJS runtime smoke checks (3/3 PASS)
- Vitest unit & behavioral suite (`31 passed | 1 skipped (32)` · `347 passed | 13 skipped (360)`)
- `bun audit --audit-level=high` (`0 critical`, `0 high`, `4 moderate` transitive)
- Isolated PayOS fixture suite (7/7 scenarios + HMAC timing-safe check)
- Bilingual legal draft routes wired (`/legal`, `/terms`, `/privacy`, `/refund-policy`, `/sla`)
- Live HTTP probes (`200` on public/admin/manifest/robots, `401` on protected ops, `503` on unconfigured cron)
- Payment safety locks: 6/6 flags `"false"`, `noindex, nofollow`, `robots.txt` `Disallow: /`

### `FAILED`
- None in code/build/unit tests/lint/runtime smoke checks.

### `PENDING` (Requires CI or Owner Action)
- Push `V6.2.0` to GitHub `main` and verify CI Run (including **13 Firestore Emulator tests** on Java 21)
- Verify `FIREBASE_SERVICE_ACCOUNT_JSON`, `CRON_SECRET`, `RESEND_WEBHOOK_SECRET`, `SESSION_SECRET`, `ORDER_RECEIPT_SECRET` on Vercel Production
- Run `migrate-owner-custom-claims.mjs --apply --confirm-production` for `taminhnghia.com@gmail.com` and then disable `LEGACY_EMAIL_SUPER_ADMIN_FALLBACK`
- Real production acceptance of PayOS webhook & Resend `mail.nexoone.asia` delivery (with owner credentials)

### `BLOCKED` (Environment / External Sign-Off)
- Local execution of 13 Firestore Emulator tests (`JAVA=NONE` in sandbox)
- Automated Playwright browser E2E (`NO_PLAYWRIGHT_BROWSER` in sandbox)
- Formal legal/tax sign-off on `/legal`, `/terms`, `/privacy`, `/refund-policy`, `/sla` (Decree 13/2023, VAT/e-invoice)
- Live automated domain registration / cloud / hosting provisioning APIs (currently `MANUAL_REQUIRED` / `PROVIDER_PENDING`)

### `OPTIONAL`
- Upstash Redis distributed rate limiting (`in_memory_fallback` active)
- E-invoice provider API (`EINVOICE_PROVIDER_API_KEY`)
- Third-party payment gateways beyond PayOS (VNPay/MoMo/ZaloPay/Stripe/PayPal)
- Resolving 4 moderate transitive advisories when upstream packages (`vite-plugin-pwa`, `eslint`, `firebase-admin`) ship non-breaking major updates
