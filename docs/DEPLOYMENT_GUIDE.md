# DEPLOYMENT GUIDE — NEXO ONE ASIA V6.3.1

## 1. Triển khai trên Vercel
- **Repository**: `https://github.com/taminhnghia/NEXOONE-ASIA`
- **Branch**: `main`
- **Node.js Runtime**: **`22.x`** (bắt buộc — khớp `"engines": { "node": ">=22.0.0" }` trong `package.json` và `firebase-admin@13.10.0`)
- **Install Command**: `npm install` (hoặc `bun install` — dự án dùng `bun.lock`, chưa có `package-lock.json`)
- **Build Command**: `npm run build`
- **Output Directory**: `dist`
- **Canonical Redirect**: `vercel.json` tự động redirect vĩnh viễn (`308`) từ `www.nexoone.asia` về `https://nexoone.asia/:path*`.
- **Serverless Function Budget**: Tối đa **12** file trong `api/` (hiện tại: **12/12**). Mọi endpoint mới phải đặt vào `server/handlers/opsApi.ts` dưới `/api/ops?action=...`.

## 2. Biến môi trường bắt buộc cho Pre-Commercial
Sao chép tên biến từ `.env.example` vào **Vercel → Project Settings → Environment Variables** (Production):
- `APP_ENV=production`
- `BUSINESS_MODE=precommercial`
- `APP_URL=https://nexoone.asia`
- `OFFICIAL_SITE_URL=https://nexoone.asia`
- `VERCEL_FALLBACK_URL=https://nexoone-asia.vercel.app`
- `SESSION_SECRET`, `ORDER_RECEIPT_SECRET`, `WEBHOOK_SIGNING_SECRET`
- `FIREBASE_SERVICE_ACCOUNT_JSON` + `FIREBASE_DATABASE_ID=ai-studio-nexoone-8bb0a5f8-bc10-4757-babf-f06e6b37df91`
- `PAYOS_CLIENT_ID`, `PAYOS_API_KEY`, `PAYOS_CHECKSUM_KEY` (giữ nguyên thông tin hiện có)
- `EMAIL_PROVIDER=resend` + `RESEND_API_KEY` + `RESEND_WEBHOOK_SECRET` + `EMAIL_FROM` (sau khi verify `mail.nexoone.asia`)
- Tùy chọn: `CRON_SECRET`, `SENTRY_DSN`
- Giữ toàn bộ 6 cờ thanh toán = `"false"` cho đến khi hoàn tất nghiệm thu chủ sở hữu.

## 3. Deploy Firestore Rules & PayOS Webhook
1. Rà soát thay đổi `firestore.rules` (`data.provider in ['google', 'facebook', 'password']`), sau đó deploy vào named DB `ai-studio-nexoone-8bb0a5f8-bc10-4757-babf-f06e6b37df91`.
2. Cấu hình URL webhook trên PayOS Dashboard:
   `https://nexoone.asia/api/ops?action=payment_webhook&provider=payos&env=live`
3. Chạy thử quyền Owner custom claims (chỉ xem trước, không ghi):
   `npm run claims:dry-run -- --email=taminhnghia.com@gmail.com`

## 4. Kiểm tra sau khi deploy V6.3.1
1. `GET https://nexoone.asia/api/health` → **HTTP 200**, `version: "V6.3.1"`, `businessMode: "precommercial"`.
2. `GET https://nexoone.asia/api/health?probe=db` → xác nhận `databaseState: "READ_VERIFIED"` và `databaseMeta.authCompat: "plain_object_compat"`.
3. Truy cập `/admin/system-setup` (mục `04. Firestore Named Database`), bấm **Đồng bộ trạng thái** và **Kiểm tra Ghi + Dọn dẹp** → xác nhận cả 7 chặng (`vercel_oidc` → `firestore_sdk_write_cleanup`) đều **PASS** và document thử nghiệm trong `_health_probe` được dọn sạch.
4. `curl -I https://www.nexoone.asia/` → xác nhận HTTP `308` redirect sang `https://nexoone.asia/`.
5. `GET https://nexoone.asia/api/config/public` → xác nhận `version: "V6.3.1"`, `allowSeoIndexing: false` và tất cả 6 payment flags `false`.
6. Kiểm tra `<meta name="robots" content="noindex, nofollow" />` trong HTML nguồn và `public/robots.txt` (`Disallow: /`).
7. Xác nhận GitHub Actions CI xanh (bao gồm `bun run lint`, `bun audit --audit-level=high`, và **14/14** Firestore Emulator tests với Java 21).

