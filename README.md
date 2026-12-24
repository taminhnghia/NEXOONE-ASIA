# NEXO ONE ASIA — V5.3.0 Commercial Go-Live Control & Global Logout Hotfix

- **Phiên bản phát hành**: `V5.3.0` (tích hợp **Prompt 32.1 Authentication & Logout Hotfix**, bảo toàn bản vá `ERR_REQUIRE_ESM` từ `V4.0.2`)
- **Kho mã nguồn**: `https://github.com/taminhnghia/NEXOONE-ASIA`
- **Tên miền chính thức**: `https://nexoone.asia` (redirect 308 từ `www.nexoone.asia`)
- **Domain Email Resend (đã xác minh)**: `mail.nexoone.asia` (`EMAIL_FROM="NEXO ONE ASIA <noreply@mail.nexoone.asia>"`)
- **Firebase Project / Named DB**: `aqueous-zephyr-v4cnq` / `ai-studio-nexoone-8bb0a5f8-bc10-4757-babf-f06e6b37df91`
- **Runtime**: `Node.js >= 22.0.0` · `firebase-admin@13.10.0` (`jwks-rsa@3.2.2` → dual CJS+ESM `jose@4.15.9`)
- **Giới hạn Vercel API**: **`12 / 12`** serverless function files trong `api/`

## Khắc phục nổi bật & Nâng cấp chính V5.3.0
- **Global Account Menu & Secure Logout (Prompt 32.1)**: Bổ sung `AccountMenu` ở góc phải trên cùng và nút **Đăng xuất / Logout** cố định ở cuối sidebar desktop & menu di động trên tất cả portal (Super Admin, Admin, Workspace, Partner/Affiliate, Customer), hỗ trợ VI/EN, phím `Escape`, xác nhận trước khi đăng xuất quyền quản trị, xóa cache/cookie phiên, reset vai trò và đồng bộ đa tab (`BroadcastChannel` + `localStorage`).
- **Commercial Activation Control Center (`/admin/commercial-launch`)**: 5 chế độ vận hành (`development`, `demo`, `precommercial`, `commercial`, `maintenance`), quy trình mở bán 8 bước có kiểm soát, phân biệt rõ `OWNER_CONFIRMED` với `VERIFIED`, API `GET/POST /api/ops?action=commercial_approval` khóa cứng Super Admin.
- **Bảo vệ SEO & Riêng tư**: `public/robots.txt` giữ `Disallow: /` trong `precommercial` và ghi rõ danh sách loại trừ vĩnh viễn (`/admin/`, `/super-admin/`, `/account/`, `/partner/`, `/workspace/`, `/checkout`, `/payment/`, `/auth/`, `/api/`).
- **Bảo toàn nền tảng V5.2.0**: Firestore Distributed Protection Engine (Upstash Redis là `OPTIONAL`), `firestore.rules` khóa 9 collection máy chủ, Sentry HTTP Store API (`nexo-one-asia@5.3.0`), Vercel Cron (`0 2 * * *`).

## Khóa an toàn hiện tại
- `BUSINESS_MODE=precommercial`, `<meta name="robots" content="noindex, nofollow" />`, toàn bộ 6 cờ thanh toán = `false`, 7 cổng thương mại bắt buộc (`G16`, `G17`, `G18`, `EMAIL`, `LEGAL_TAX`, `SECURITY`, `OWNER`) đang khóa.

## Tài liệu V5.3.0
- [docs/FINAL_ACCEPTANCE_V530.md](docs/FINAL_ACCEPTANCE_V530.md)
- [docs/COMMERCIAL_GO_LIVE_V530_VI.md](docs/COMMERCIAL_GO_LIVE_V530_VI.md)
- [docs/OWNER_FINAL_CHECKLIST_V530_VI.md](docs/OWNER_FINAL_CHECKLIST_V530_VI.md)
- [docs/SALES_OPERATIONS_V530_VI.md](docs/SALES_OPERATIONS_V530_VI.md)
- [docs/PARTNER_OPERATIONS_V530_VI.md](docs/PARTNER_OPERATIONS_V530_VI.md)
- [docs/FINANCE_AND_RECONCILIATION_V530_VI.md](docs/FINANCE_AND_RECONCILIATION_V530_VI.md)
- [docs/BACKUP_RECOVERY_RUNBOOK_V530_VI.md](docs/BACKUP_RECOVERY_RUNBOOK_V530_VI.md)
- [docs/INCIDENT_RESPONSE_V530_VI.md](docs/INCIDENT_RESPONSE_V530_VI.md)
- [docs/PRODUCTION_COST_CONTROL_V530.md](docs/PRODUCTION_COST_CONTROL_V530.md)
- [docs/POST_LAUNCH_30_DAY_PLAN.md](docs/POST_LAUNCH_30_DAY_PLAN.md)
- [docs/TEST_REPORT.md](docs/TEST_REPORT.md)
- [docs/OWNER_ACTION_CHECKLIST.md](docs/OWNER_ACTION_CHECKLIST.md)
- [docs/COMMERCIAL_LAUNCH_CHECKLIST.md](docs/COMMERCIAL_LAUNCH_CHECKLIST.md)
