# NEXO ONE ASIA — FINAL ACCEPTANCE REPORT (V5.3.0)

- **Version**: `V5.3.0` (`package.json`: `5.3.0`)
- **Includes**: Super Mega Prompt 32 FINAL (`V5.3.0`) + Prompt 32.1 Authentication & Logout Hotfix (`AccountMenu` & global `signOutAll`)
- **Reviewed Baseline Commit**: `0134343ac30a411f3df5cd896b0334cd627c9187`
- **Production Domain**: `https://nexoone.asia` (fallback: `https://nexoone-asia.vercel.app`)
- **Current Business Mode**: `precommercial` (SEO: `noindex, nofollow`, `robots.txt`: `Disallow: /`)
- **Final Verdict**: **`READY_FOR_OWNER_COMMERCIAL_APPROVAL`** (KHÔNG phải `COMMERCIAL_ACTIVE` cho tới khi đủ 7 cổng `VERIFIED` và chủ sở hữu ký duyệt)

## 1. Xác minh kỹ thuật cục bộ (Verified Locally)
| Kiểm tra | Kết quả |
| --- | --- |
| `node scripts/runtime-smoke-check.mjs` | PASS (`jose@4.15.9`, `firebase-admin` chain OK, `api=12/12`) |
| `node --no-experimental-require-module scripts/runtime-smoke-check.mjs` | PASS |
| `npx tsx scripts/runtime-smoke-check.mjs` | PASS |
| `npm run test:run` | **27 passed \| 1 skipped (28 files)** · **328 passed \| 13 skipped (341 tests)** |
| `npm run build` (`compile_applet`) | PASS |
| `tsc --noEmit` (`lint_applet`) | PASS (0 lỗi) |
| Ngân sách Serverless API (`find api -type f \| wc -l`) | **`12/12`** |
| Probe `GET /api/health` | `200` (`version: V5.3.0`, `businessMode: precommercial`) |
| Probe `GET/POST /api/ops?action=commercial_approval` | `401` (không xác thực bị chặn) |
| Probe `GET /api/ops?action=automation_cron` | `503` (fail-closed thiếu `CRON_SECRET`) |
| Probe `POST /api/ops?action=email_webhook&provider=resend` | `503` (fail-closed thiếu `RESEND_WEBHOOK_SECRET`) |
| Probe `POST /api/ops?action=payment_webhook&provider=payos` | `401` (fail-closed chữ ký) |
| Probe `GET /api/ops?action=email_inbox`, `/api/orders`, `/api/leads` | `401` |

*Giới hạn môi trường cục bộ*: không có JVM (`java`) nên 13 bài kiểm thử Firestore Emulator skip cục bộ (cần chạy trên GitHub Actions CI sau khi push), và không có `.git`/`bun.lock` cục bộ để chạy `bun audit`.

## 2. Khắc phục Hotfix Prompt 32.1 (Đăng xuất toàn hệ thống)
- **Nguyên nhân gốc**: `src/layouts/PortalLayout.tsx` trước đó không hiển thị nút Đăng xuất hay menu tài khoản.
- **Đã khắc phục**:
  - Thêm `src/components/common/AccountMenu.tsx` (avatar/chữ viết tắt, họ tên, email, badge vai trò, Hồ sơ, Cài đặt, Bảo mật, Trang chủ, Đăng xuất VI/EN, phím `Escape`, hộp thoại xác nhận cho quyền quản trị).
  - Bổ sung nút **Đăng xuất / Logout** cố định cuối sidebar desktop và mobile drawer.
  - Củng cố `signOutAll()` trong `src/contexts/AuthContext.tsx`: Firebase `signOut`, `POST /api/auth/facebook?action=logout`, xóa cache người dùng (`nexo_fb_*`, `nexo_auth_token*`, `nexo_session_*`, `sessionStorage`), reset Zustand role về `visitor`, đồng bộ đa tab (`BroadcastChannel` + `localStorage`), chuyển hướng `replace` về `/auth/login`, và hàm `safeInternalRedirectPath()` chặn open-redirect.

## 3. Trạng thái 7 cổng thương mại bắt buộc
Tất cả 7 cổng (`G16`, `G17`, `G18`, `EMAIL`, `LEGAL_TAX`, `SECURITY`, `OWNER`) **vẫn đang khóa**. Các cờ thanh toán (`PAYMENT_ENABLED`, `LIVE_PAYMENT_ENABLED`, `AUTO_REFUND_ENABLED`, `REAL_PAYOUT_ENABLED`, `AUTO_SETTLEMENT_ENABLED`) tiếp tục là `false`. `OWNER_CONFIRMED` chỉ ghi nhận báo cáo của chủ sở hữu và **không thể** bỏ qua các cổng chưa `VERIFIED`.
