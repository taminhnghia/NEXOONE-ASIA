# COMMERCIAL LAUNCH CHECKLIST — NEXO ONE ASIA V4.0.0

**Nguyên tắc bắt buộc**: Giữ `BUSINESS_MODE=precommercial`, `<meta name="robots" content="noindex, nofollow" />` và toàn bộ 6 cờ thanh toán ở `false` cho tới khi tất cả mục dưới đây đạt `VERIFIED`.

| Hạng mục | Gate | Trạng thái | Điều kiện mở khóa |
|---|---|---|---|
| Repo & Vercel `NEXOONE-ASIA` deploy xanh | G17 | `BLOCKED_OWNER_ACTION` | Push V4.0.0 (kèm `esbuild ^0.28.0`) và xác nhận build PASS trên Vercel |
| DNS / HTTPS / redirect `www` → `nexoone.asia` | G17 | `BLOCKED_OWNER_ACTION` | Kiểm tra thực tế HTTPS, deep-link refresh & OAuth callback |
| Firebase Admin SDK & Named DB `READ_VERIFIED` | G16 | `BLOCKED_OWNER_ACTION` | Cấu hình `FIREBASE_SERVICE_ACCOUNT_JSON` & xác minh `/api/health?probe=db` |
| Firestore Rules & Indexes live | G16 | `BLOCKED_OWNER_ACTION` | Chủ sở hữu sao lưu, review và deploy `DRAFT_firestore.rules` |
| Auth Authorized Domains | G17 | `BLOCKED_OWNER_ACTION` | Thêm `nexoone.asia`, `www.nexoone.asia`, `nexoone-asia.vercel.app` |
| Khóa ký `SESSION_SECRET`, `ORDER_RECEIPT_SECRET`, `WEBHOOK_SIGNING_SECRET` | G16 | `BLOCKED_OWNER_ACTION` | Sinh bằng `openssl rand -hex 32` và lưu trên Vercel Production |
| Email giao dịch + SPF/DKIM/DMARC | Pre-Launch | `NOT_CONFIGURED` | Xác minh domain trên Resend/SendGrid và gửi test nội bộ |
| PayOS KYC + 4 biến `PAYOS_*` + Webhook | G18 | `BLOCKED_OWNER_ACTION` | Test webhook & giao dịch thật giá trị nhỏ có chủ sở hữu duyệt |
| Hóa đơn điện tử & VAT | Legal | `BLOCKED_OWNER_ACTION` | Kế toán/luật sư xác nhận mẫu hóa đơn GTGT và quy trình hoàn tiền |
| Điều khoản, Bảo mật, Hoàn tiền, SLA | Legal | `BLOCKED_OWNER_ACTION` | Rà soát pháp lý chuyên môn (không tự tuyên bố tuân thủ pháp lý) |
| Live UAT J01–J15 & A01–A15 | G17 | `BLOCKED_OWNER_ACTION` | Ghi nhận bằng chứng thực tế trên domain production |
| Phê duyệt bằng văn bản của chủ sở hữu | Launch | `BLOCKED_OWNER_ACTION` | Chỉ sau đó mới đổi `BUSINESS_MODE=commercial` và bật SEO indexing |
