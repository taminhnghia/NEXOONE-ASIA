# NEXO ONE ASIA — PRODUCTION SETUP GUIDE (V5.0.0)

**Version:** V5.0.0 (`5.0.0`) · **Mode:** `precommercial` (locked) · **Target Domain:** `https://nexoone.asia`
**Repository:** `https://github.com/taminhnghia/NEXOONE-ASIA.git`
**Vercel Staging:** `https://nexoone-asia.vercel.app`
**Owner Admin:** `taminhnghia.com@gmail.com` (`super_admin`, yêu cầu `emailVerified == true`)

> Tài liệu này **không chứa bí mật** (zero secrets). Mọi giá trị biến môi trường nhạy cảm chỉ được nạp trực tiếp vào Vercel Environment Variables hoặc GitHub Secrets.

---

## 1. Prerequisites & Canonical Tooling

| Công cụ | Phiên bản yêu cầu | Ghi chú |
|---|---|---|
| Node.js | `>=22.0.0` | Khớp `package.json#engines.node` và Vercel Runtime |
| Bun | `1.4.5` (CI canonical) | Dùng để cập nhật `bun.lock` khi thay đổi dependencies |
| Java | `21` (chỉ cần cho Firestore Emulator trong CI) | Chạy 13 test bảo mật rules trong `tests/firestore.rules.test.ts` |
| Vercel API Budget | **12/12 files** trong `/api/` | Giới hạn gói Hobby; tuyệt đối không tạo thêm file trong `/api/` |

**Bước bắt buộc trước khi push V5.0.0 lên GitHub:**
```bash
bun install
git add bun.lock
git commit -m "chore(release): sync bun.lock for V5.0.0 (firebase-admin@13.10.0)"
```
Lý do: V4.0.2/V5.0.0 ghim `firebase-admin@13.10.0` → `jwks-rsa@3.2.2` → `jose@4.15.9` (dual CJS+ESM) để triệt tiêu lỗi `ERR_REQUIRE_ESM` trên Vercel. CI chạy `bun install --frozen-lockfile`.

---

## 2. Firebase Project & Named Firestore Database

| Thuộc tính | Giá trị chuẩn |
|---|---|
| `projectId` | `aqueous-zephyr-v4cnq` |
| `firestoreDatabaseId` | `ai-studio-nexoone-8bb0a5f8-bc10-4757-babf-f06e6b37df91` |
| Named Database Rule | Mọi truy vấn Client & Admin SDK bắt buộc trỏ đúng Named DB ID |
| Super Admin Email | `taminhnghia.com@gmail.com` (yêu cầu xác thực email Google / Firebase) |

### Cấu hình biến môi trường Firebase (Server)
- `FIREBASE_PROJECT_ID=aqueous-zephyr-v4cnq`
- `FIREBASE_DATABASE_ID=ai-studio-nexoone-8bb0a5f8-bc10-4757-babf-f06e6b37df91`
- `FIREBASE_SERVICE_ACCOUNT_JSON=<JSON_1_DÒNG_CỦA_SERVICE_ACCOUNT>`
  *(hoặc bộ 3 biến: `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`, `FIREBASE_PROJECT_ID`)*
- `SESSION_SECRET=<chuỗi_ngẫu_nhiên_>=32_bytes>`
- `ORDER_RECEIPT_SECRET=<chuỗi_ngẫu_nhiên_>=32_bytes>`
- `WEBHOOK_SIGNING_SECRET=<chuỗi_ngẫu_nhiên_>=32_bytes>`

> Không bao giờ commit Service Account JSON vào Git hoặc dán vào chat.

---

## 3. Khóa an toàn Pre-Commercial (bắt buộc giữ nguyên cho tới khi mở cổng)

```env
BUSINESS_MODE=precommercial
PAYMENT_ENABLED=false
LIVE_PAYMENT_ENABLED=false
PAYMENT_SANDBOX_ENABLED=false
AUTO_REFUND_ENABLED=false
REAL_PAYOUT_ENABLED=false
AUTO_SETTLEMENT_ENABLED=false
```

Và trong `index.html`:
```html
<meta name="robots" content="noindex, nofollow" />
```

---

## 4. Dịch vụ tích hợp & Trạng thái hiện tại

| Thành phần (15 Readiness Cards) | Env Variables chính | Ghi chú triển khai |
|---|---|---|
| `vercel` | `APP_ENV`, `APP_URL`, `VERCEL_ENV` | Kiểm tra redirect `www.nexoone.asia` → `https://nexoone.asia` (HTTP 308) |
| `firebase_admin` | `FIREBASE_SERVICE_ACCOUNT_JSON` hoặc email+private_key | Lazy dynamic import (`server/lib/firebaseAdmin.ts`) |
| `firestore_named_db` | `FIREBASE_DATABASE_ID` | Probe chỉ đọc (read-only), không sửa dữ liệu thật |
| `firebase_auth` | `VITE_FIREBASE_*` | Bật Google Sign-In, Email/Password, Authorized Domains (`nexoone.asia`, `nexoone-asia.vercel.app`) |
| `payos` | `PAYOS_CLIENT_ID`, `PAYOS_API_KEY`, `PAYOS_CHECKSUM_KEY`, `PAYOS_MERCHANT_ACCOUNT_NUMBER` | Xem `docs/PAYOS_SETUP_GUIDE_VI.md` (không chấp nhận fallback `COMPANY_BANK_ACCOUNT`) |
| `resend` | `EMAIL_PROVIDER`, `EMAIL_PROVIDER_API_KEY`, `EMAIL_FROM`, `EMAIL_REPLY_TO` | Xem `docs/EMAIL_SETUP_GUIDE_VI.md` |
| `dns_https` | Domain `nexoone.asia` | A/CNAME Vercel + HSTS/TLS + SPF/DKIM/DMARC |
| `sentry` | `SENTRY_DSN` (tùy chọn) | Pure Node.js `fetch()` hook (`server/lib/monitoring.ts`) |
| `upstash` | `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` (tùy chọn) | Rate-limit phân tán; tự động fallback in-memory nếu chưa cấu hình |
| `einvoice` | Theo nhà cung cấp hóa đơn GTGT VN (MISA/VNPT/Viettel) | Chưa kết nối nhà cung cấp |
| `domain_registrar` | Theo nhà đăng ký tên miền (Mắt Bão/iNET/PA/ResellerClub) | Hiện dùng tra cứu WHOIS/RDAP thực; cấp phát thủ công |
| `facebook_oauth` | `FACEBOOK_CLIENT_ID`, `FACEBOOK_CLIENT_SECRET`, `SESSION_SECRET` | Tùy chọn |
| `webhook` | `WEBHOOK_SIGNING_SECRET`, `PAYOS_CHECKSUM_KEY` | Kiểm tra chữ ký HMAC/checksum server-side & idempotency |
| `backup_recovery` | Lịch export GCS / PITR | Xem `docs/ROLLBACK_PLAN_V500.md` |
| `legal_commercial` | Thông tin doanh nghiệp, MST, điều khoản, chính sách hoàn tiền | Xem `docs/COMMERCIAL_ACCEPTANCE_V500.md` |

---

## 5. Quy trình xác minh sau khi triển khai Vercel

```bash
# 1. Runtime & ESM/CJS guard cục bộ
node scripts/runtime-smoke-check.mjs
node --no-experimental-require-module scripts/runtime-smoke-check.mjs
npx tsx scripts/runtime-smoke-check.mjs

# 2. Live probes sau khi deploy https://nexoone.asia
curl -i https://nexoone.asia/api/health
curl -i "https://nexoone.asia/api/health?probe=db"
curl -i "https://nexoone.asia/api/ops?action=email_templates"
curl -i https://nexoone.asia/api/orders     # Kỳ vọng HTTP 401
curl -i https://nexoone.asia/api/leads      # Kỳ vọng HTTP 401
curl -i https://www.nexoone.asia            # Kỳ vọng HTTP 308 -> https://nexoone.asia
```

Nguyên tắc bất biến của **Production Configuration Center (`/admin/production-readiness`)**:
- Không bao giờ báo `VERIFIED` chỉ vì đã tồn tại biến môi trường.
- Mọi nút test trong `/admin/production-readiness` gọi `POST /api/ops?action=readiness_test` (chỉ đọc, không gửi email thật, không tạo giao dịch thật, không lộ secret).
