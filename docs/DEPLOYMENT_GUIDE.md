# DEPLOYMENT GUIDE — NEXO ONE ASIA V4.0.0

## 1. Triển khai trên Vercel
- **Repository**: `https://github.com/taminhnghia/NEXOONE-ASIA`
- **Branch**: `main`
- **Install Command**: `npm install` (đã sửa `esbuild: "^0.28.0"` để giải quyết xung đột peer dependency với `vite@8` và `tsx` mà không cần `--legacy-peer-deps`).
- **Build Command**: `npm run build`
- **Output Directory**: `dist`
- **Serverless Function Budget**: Tối đa **12** file trong `api/` (hiện tại: **12/12**). Mọi endpoint mới phải đặt vào `server/handlers/opsApi.ts` dưới `/api/ops?action=...`.

## 2. Biến môi trường bắt buộc cho Pre-Commercial
Sao chép tên biến từ `.env.example` vào **Vercel → Project Settings → Environment Variables**:
- `APP_ENV=production`
- `BUSINESS_MODE=precommercial`
- `APP_URL=https://nexoone-asia.vercel.app` (chuyển sang `https://nexoone.asia` khi cắt chuyển domain)
- `OFFICIAL_SITE_URL=https://nexoone.asia`
- `VERCEL_FALLBACK_URL=https://nexoone-asia.vercel.app`
- `SESSION_SECRET`, `ORDER_RECEIPT_SECRET`, `WEBHOOK_SIGNING_SECRET`
- `FIREBASE_SERVICE_ACCOUNT_JSON` (hoặc 4 biến tách rời) + `FIREBASE_DATABASE_ID=ai-studio-nexoone-ac2a666b-ec39-4955-b444-a47733b4e1d3`
- Giữ toàn bộ 6 cờ thanh toán = `"false"`.

## 3. Tương thích chuyển tiếp domain cũ
Nếu còn lưu lượng hoặc bookmark từ URL cũ trong thời gian chuyển đổi, đặt tạm:
`LEGACY_ALLOWED_ORIGINS="https://nexo-one-drab.vercel.app"`

## 4. Kiểm tra sau khi deploy
1. `GET /api/health` → HTTP 200, `version: "V4.0.0"`, `businessMode: "precommercial"`.
2. `GET /api/health?probe=db` → xác nhận `databaseState: "READ_VERIFIED"` sau khi đặt Firebase Admin SDK.
3. `GET /api/config/public` → xác nhận `allowSeoIndexing: false` và tất cả payment flags `false`.
4. Truy cập `/admin/production-readiness` và kiểm tra tab Tích hợp / Email / Gates.
5. Refresh trực tiếp các deep link (`/domains`, `/pricing`, `/partners`, `/account`, `/admin/production-readiness`) để xác nhận SPA rewrite hoạt động.
6. Kiểm tra `<meta name="robots" content="noindex, nofollow" />` trong HTML nguồn.
