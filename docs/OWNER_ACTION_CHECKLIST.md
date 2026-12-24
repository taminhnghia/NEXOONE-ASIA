# OWNER ACTION CHECKLIST — NEXO ONE ASIA V4.0.2

## 1. Push bản vá `ERR_REQUIRE_ESM` (`V4.0.2`) & Lockfile (`BLOCKED_OWNER_ACTION`)
- [ ] Kéo/chép mã nguồn `V4.0.2` về repo local `taminhnghia/NEXOONE-ASIA`.
- [ ] **Quan trọng**: Chạy `bun install` (vì CI dùng `bun install --frozen-lockfile`) để cập nhật `bun.lock` theo `firebase-admin@13.10.0` (chuyển từ `jwks-rsa@4`/`jose@6` sang `jwks-rsa@3`/`jose@4` dual CJS+ESM), rồi commit `bun.lock` cùng code.
- [ ] Push lên nhánh `main` và xác nhận **GitHub Actions CI xanh toàn bộ** (gồm bước mới `Node.js ESM/CJS runtime smoke check` và đủ **13 bài test Firestore Emulator**).
- [ ] Sau khi Vercel deploy xong `V4.0.2`, chạy kiểm tra live theo `docs/PRODUCTION_RUNTIME_VERIFICATION.md`:
  - `GET https://nexoone.asia/api/health` → **HTTP 200**, `version: "V4.0.2"`
  - `GET https://nexoone.asia/api/health?probe=db` → **HTTP 200**
  - `GET https://nexoone.asia/api/orders` & `/api/leads` (không token) → **HTTP 401** (không còn 500 `FUNCTION_INVOCATION_FAILED`)
  - `POST https://nexoone.asia/api/ops?action=readiness_test` (không token) → **HTTP 401**
  - `curl -I https://www.nexoone.asia/` → **HTTP 308** sang `https://nexoone.asia/`
- [ ] Kiểm tra **Vercel Runtime Logs** mới xác nhận **0 dòng `ERR_REQUIRE_ESM`**.

## 2. Firebase & Database — Gate G16 (`BLOCKED_OWNER_ACTION`)
- [ ] Thêm `FIREBASE_SERVICE_ACCOUNT_JSON` (Service Account của project `aqueous-zephyr-v4cnq`) và `FIREBASE_DATABASE_ID=ai-studio-nexoone-8bb0a5f8-bc10-4757-babf-f06e6b37df91` trên Vercel Production.
- [ ] Xác nhận `GET https://nexoone.asia/api/health?probe=db` trả `READ_VERIFIED`.
- [ ] Thêm `nexoone.asia`, `www.nexoone.asia`, `nexoone-asia.vercel.app` vào **Firebase Auth → Authorized Domains**.
- [ ] Bật Scheduled Backups / PITR trước khi mở bán.

## 3. Resend Email, PayOS (G18), Bảo mật & Pháp lý (`BLOCKED_OWNER_ACTION`)
- [ ] Xác minh domain `nexoone.asia` trên Resend (SPF/DKIM/DMARC), thêm `EMAIL_PROVIDER_API_KEY`, `EMAIL_FROM`.
- [ ] Hoàn tất KYC PayOS, thêm 4 biến `PAYOS_*`, webhook, giữ toàn bộ 6 cờ thanh toán = `false` tới khi test thật giá trị nhỏ có phê duyệt.
- [ ] Cấu hình `SESSION_SECRET`, `ORDER_RECEIPT_SECRET`, `WEBHOOK_SIGNING_SECRET` (khuyến nghị thêm `SENTRY_DSN`, `UPSTASH_REDIS_REST_*`).
- [ ] Hoàn tất rà soát pháp lý, thuế VAT, hóa đơn điện tử và phê duyệt bằng văn bản trước khi chuyển `BUSINESS_MODE=commercial`.
