# NEXO ONE ASIA — V6.0.0

Nền tảng Công nghệ, Hạ tầng số, ERP & Digital Business Superstore cho doanh nghiệp (chuẩn TIM Technology Standard: **CODE FIRST → SERVICES LAST → ONE-TIME SETUP → GO LIVE**).

- **Official Domain:** `https://nexoone.asia`
- **Vercel Fallback:** `https://nexoone-asia.vercel.app`
- **Repository:** `https://github.com/taminhnghia/NEXOONE-ASIA`
- **Current Version:** `V6.0.0` (`package.json`: `6.0.0`)
- **Current Release State:** `READY_FOR_OWNER_COMMERCIAL_APPROVAL` (Pre-Commercial Safety Lock **ACTIVE** — NOT `COMMERCIAL_ACTIVE`)

## Highlights in V6.0.0 (Ultra Prompt 33)

1. **RBAC Custom-Claims Migration (`server/lib/auth.ts`, `firestore.rules`, `src/contexts/AuthContext.tsx`)**
   - Ưu tiên **Firebase Auth custom claims** (`super_admin === true` hoặc `role === 'super_admin'`) và bản ghi `admins/{uid}` (`role === 'super_admin'`).
   - Giữ fallback email legacy **tạm thời** được kiểm soát bởi biến môi trường `LEGACY_EMAIL_SUPER_ADMIN_FALLBACK` (mặc định `true` để không khóa quyền chủ sở hữu trước khi gán custom claim).
   - Cập nhật `firestore.rules` (chưa auto-deploy live) giữ nguyên toàn bộ 9 collection server-only deny-all.
2. **PWA Production Hardening (`vite.config.ts`, `src/components/common/PWAUpdatePrompt.tsx`, `src/contexts/AuthContext.tsx`)**
   - Workbox `runtimeCaching` với `3` quy tắc **`NetworkOnly`** cho `/api/*`, Firebase/Firestore/Auth endpoints và các route riêng tư/quản trị/thanh toán (`/admin`, `/super-admin`, `/account`, `/partner`, `/workspace`, `/payment`, `/checkout`).
   - Xóa runtime Cache Storage (trừ precache tĩnh) khi `signOutAll()` / remote-tab logout.
   - Chuyển `registerType` sang `'prompt'` kèm banner thông báo cập nhật phiên bản (`PWAUpdatePrompt.tsx`, VI/EN).
3. **Commercial Activation Control Center Upgrade (`server/services/readinessService.ts`, `src/pages/admin/AdminProductionReadinessPage.tsx`)**
   - Toàn bộ 7 cổng bắt buộc (`G16`, `G17`, `G18`, `EMAIL`, `LEGAL_TAX`, `SECURITY`, `OWNER`) bổ sung đầy đủ: `verificationEvidence`, `lastCheckedAt`, `responsibleRole`, `requiredOwnerAction`, `blockingIssue`, `recommendedResolution`.
   - Phân biệt minh bạch `NOT_CONFIGURED`, `CONFIGURED`, `OWNER_CONFIRMED`, `VERIFIED`, `FAILED`.
4. **Serverless Stability & Safety Locks**
   - Giữ nguyên giới hạn Vercel Hobby **`12/12`** files trong `/api`.
   - Bảo toàn bản vá V4.0.2 `ERR_REQUIRE_ESM` (`firebase-admin` / `jwks-rsa` / `jose`).
   - Khóa toàn bộ 6 cờ thanh toán = `false`, `BUSINESS_MODE=precommercial`, `<meta name="robots" content="noindex, nofollow" />`, `robots.txt` `Disallow: /`.

## Verification Commands

```bash
npm run typecheck
npm run smoke:runtime
node scripts/runtime-smoke-check.mjs
npx tsx scripts/runtime-smoke-check.mjs
npm run test:run
npm run build
```

## Documentation Index (V6.0.0)

- [CHANGELOG.md](./CHANGELOG.md)
- [docs/FINAL_ACCEPTANCE_V600.md](./docs/FINAL_ACCEPTANCE_V600.md)
- [docs/PRODUCTION_READINESS_V600.md](./docs/PRODUCTION_READINESS_V600.md)
- [docs/ONE_TIME_SERVICE_SETUP_V600_VI.md](./docs/ONE_TIME_SERVICE_SETUP_V600_VI.md)
- [docs/SECURITY_AUDIT_V600.md](./docs/SECURITY_AUDIT_V600.md)
- [docs/TEST_REPORT_V600.md](./docs/TEST_REPORT_V600.md)
- [docs/GO_LIVE_CHECKLIST_V600_VI.md](./docs/GO_LIVE_CHECKLIST_V600_VI.md)
- [docs/ROLLBACK_RUNBOOK_V600.md](./docs/ROLLBACK_RUNBOOK_V600.md)
- [docs/MASTER_DATA_V600.md](./docs/MASTER_DATA_V600.md)
