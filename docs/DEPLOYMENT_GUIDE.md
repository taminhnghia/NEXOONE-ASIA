# DEPLOYMENT GUIDE — NEXO ONE ASIA V4.0.1

## 1. Triển khai trên Vercel
- **Repository**: `https://github.com/taminhnghia/NEXOONE-ASIA`
- **Branch**: `main`
- **Node.js Runtime**: **`22.x`** (bắt buộc — khớp `"engines": { "node": ">=22.0.0" }` trong `package.json` và yêu cầu của `firebase-admin@14.7.0`)
- **Install Command**: `npm install` (`esbuild: "^0.28.0"` tương thích `vite@8` và `tsx` mà không cần `--legacy-peer-deps`)
- **Build Command**: `npm run build`
- **Output Directory**: `dist`
- **Canonical Redirect**: `vercel.json` tự động redirect vĩnh viễn (`308`) từ `www.nexoone.asia` về `https://nexoone.asia/:path*`.
- **Serverless Function Budget**: Tối đa **12** file trong `api/` (hiện tại: **12/12**). Mọi endpoint mới phải đặt vào `server/handlers/opsApi.ts` dưới `/api/ops?action=...`.

## 2. Biến môi trường bắt buộc cho Pre-Commercial
Sao chép tên biến từ `.env.example` vào **Vercel → Project Settings → Environment Variables**:
- `APP_ENV=production`
- `BUSINESS_MODE=precommercial`
- `APP_URL=https://nexoone-asia.vercel.app` (hoặc `https://nexoone.asia` khi vận hành chính thức)
- `OFFICIAL_SITE_URL=https://nexoone.asia`
- `VERCEL_FALLBACK_URL=https://nexoone-asia.vercel.app`
- `SESSION_SECRET`, `ORDER_RECEIPT_SECRET`, `WEBHOOK_SIGNING_SECRET`
- `FIREBASE_SERVICE_ACCOUNT_JSON` + `FIREBASE_DATABASE_ID=ai-studio-nexoone-8bb0a5f8-bc10-4757-babf-f06e6b37df91`
- `EMAIL_PROVIDER=resend` (thêm `EMAIL_PROVIDER_API_KEY`, `EMAIL_FROM` sau khi verify domain)
- Giữ toàn bộ 6 cờ thanh toán = `"false"`.

## 3. Kiểm tra sau khi deploy V4.0.1
1. `GET https://nexoone.asia/api/health` → **HTTP 200**, `version: "V4.0.1"`, `businessMode: "precommercial"` (nếu còn 500 `FUNCTION_INVOCATION_FAILED`, kiểm tra stacktrace trong Vercel Runtime Logs — xem xét dynamic import `firebase-admin` nếu cần).
2. `GET https://nexoone.asia/api/health?probe=db` → xác nhận `databaseState: "READ_VERIFIED"` sau khi đặt Firebase Admin SDK.
3. `curl -I https://www.nexoone.asia/` → xác nhận HTTP `308` redirect sang `https://nexoone.asia/`.
4. `GET https://nexoone.asia/api/config/public` → xác nhận `version: "V4.0.1"`, `allowSeoIndexing: false` và tất cả 6 payment flags `false`.
5. Truy cập `/admin/production-readiness`, kiểm tra 12 thẻ tích hợp, banner khóa 7 cổng và thử nút **Kiểm tra kết nối an toàn**.
6. Kiểm tra `<meta name="robots" content="noindex, nofollow" />` trong HTML nguồn.
