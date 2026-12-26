# NEXO ONE ASIA — V6.2.0 Service Fulfillment Matrix

Canonical source: `src/data/fulfillmentPolicy.ts` (`SERVICE_FULFILLMENT_MATRIX`).  
Policy: Never claim automated provisioning without verified upstream provider confirmation.

| Category | Lookup Mode | Provisioning Mode | Required Provider / Mechanism |
|---|---|---|---|
| `domains` | **`AUTOMATED_LIVE`** (RDAP/DoH) | **`MANUAL_REQUIRED`** | `DOMAIN_REGISTRAR_API_KEY` + `DOMAIN_REGISTRAR_ENDPOINT` |
| `hosting` | `AUTOMATED_LIVE` | **`MANUAL_REQUIRED`** | Hosting Control Panel API (Pending) |
| `cloud` | `AUTOMATED_LIVE` | **`PROVIDER_PENDING`** | Cloud Infrastructure API (Pending) |
| `email` | `AUTOMATED_LIVE` | **`MANUAL_REQUIRED`** | Google Workspace / M365 / Mail Server Provisioning (verify MX/SPF/DKIM/DMARC) |
| `erp` | `AUTOMATED_LIVE` | **`MANUAL_REQUIRED`** | Project Implementation Team (milestone sign-off) |
| `software` | `AUTOMATED_LIVE` | **`MANUAL_REQUIRED`** | Distributor License Portal |
| `digital_services` | `AUTOMATED_LIVE` | **`MANUAL_REQUIRED`** | Internal / Partner Service Network |

## External Integration Snapshot (Sandbox Run)

- **Firebase Client Config:** configured (`aqueous-zephyr-v4cnq`)
- **Firebase Admin SDK (Server):** `NOT_CONFIGURED` in sandbox (must be set on Vercel Production)
- **Domain RDAP/DoH Lookup:** `LIVE`
- **PayOS Webhook Fixtures:** `ISOLATED_TEST_FIXTURE` (7/7 scenarios verified locally; live transactions locked)
- **Resend Email:** `not_configured` in sandbox (owner verified domain `mail.nexoone.asia` on Vercel Production)
- **Gemini AI Proxy:** configured in sandbox (optional, falls back to rule-based engine)
- **Domain Registrar / E-Invoice / Upstash Redis:** `PENDING` / `OPTIONAL` until contracted
