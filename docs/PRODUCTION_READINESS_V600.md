# PRODUCTION READINESS — NEXO ONE ASIA V6.0.0

- **Release:** `V6.0.0`
- **Business Mode:** `precommercial`
- **Launch Control Verdict:** **`LOCKED (7/7 gates pending live VERIFIED proof)`**
- **Allowed Status Labels:** `NOT_CONFIGURED`, `CONFIGURED`, `OWNER_CONFIRMED`, `VERIFIED`, `FAILED`, `OPTIONAL`

## 1. Seven Mandatory Launch Gates

| Gate | Title | Default Local Status | Responsible Role | Blocking Issue |
|---|---|---|---|---|
| **G16** | Database Production Acceptance (Named Firestore DB) | `NOT_CONFIGURED` (or `CONFIGURED` if env set) | Platform Engineering / Super Admin | Thiếu bằng chứng `READ_VERIFIED` live & deploy rules/indexes có phê duyệt |
| **G17** | Live Deployment & Domain Acceptance (J01–J15 / A01–A15) | `NOT_CONFIGURED` | Release Manager / DevOps | Chưa push `V6.0.0` lên GitHub/Vercel, chưa xác nhận CI xanh & redirect `www → apex` (308) |
| **G18** | PayOS & Live Payment Acceptance | `OWNER_CONFIRMED` (khi đủ env) / `NOT_CONFIGURED` | Finance Lead / Super Admin | Chưa đối chiếu độc lập 4 biến `PAYOS_*`, webhook & 1 giao dịch thật giá trị nhỏ |
| **EMAIL** | Transactional Email (`mail.nexoone.asia` + Webhook) | `OWNER_CONFIRMED` (khi đủ env) / `NOT_CONFIGURED` | Operations / Super Admin | Cần Safe Test Resend, `RESEND_WEBHOOK_SECRET` & bằng chứng webhook live |
| **LEGAL_TAX** | Legal, Privacy & E-Invoice / VAT Approval | `NOT_CONFIGURED` (or `CONFIGURED`) | Legal & Accounting | Thiếu duyệt pháp lý (NĐ 13/2023/NĐ-CP) & hợp đồng hóa đơn điện tử VAT |
| **SECURITY** | Security & Signing Secrets Acceptance | `CONFIGURED` (khi có session secret) / `NOT_CONFIGURED` | Security Lead / Super Admin | Cần gán custom claim `super_admin: true`, tắt legacy fallback, xác nhận `bun audit` & Sentry |
| **OWNER** | Explicit Owner Launch Approval | `NOT_CONFIGURED` | Business Owner / Super Admin | Chỉ mở `BUSINESS_MODE=commercial` khi 6 cổng trên đạt `VERIFIED` |

## 2. Fail-Closed Payment Flags (ALL `false`)

- `PAYMENT_ENABLED=false`
- `LIVE_PAYMENT_ENABLED=false`
- `PAYMENT_SANDBOX_ENABLED=false`
- `AUTO_REFUND_ENABLED=false`
- `REAL_PAYOUT_ENABLED=false`
- `AUTO_SETTLEMENT_ENABLED=false`

## 3. Infrastructure & Optional Services

- **Vercel Hobby Compatible:** `api/` = **`12/12`**, Cron chạy 1 lần/ngày (`02:00 UTC`).
- **Firestore Distributed Protection Engine:** Thay thế hoàn toàn Upstash Redis ở giai đoạn đầu (rate limit, lock, lease, idempotency, dedup).
- **Upstash Redis:** `OPTIONAL` (không chặn go-live).
