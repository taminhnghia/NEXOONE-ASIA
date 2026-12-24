# Sổ Tay Vận Hành Automation Scheduler (`V5.1.0`)

## 1. Tổng Quan Kiến Trúc

- **Endpoint Cron:** `GET/POST /api/ops?action=automation_cron`
- **Endpoint Quản trị:** `GET /api/ops?action=automation_scheduler` (Admin), `POST /api/ops?action=automation_scheduler` (Super Admin chạy thủ công)
- **Lịch chạy trong `vercel.json` (tương thích Vercel Hobby):** `"0 2 * * *"` (02:00 UTC hàng ngày = 09:00 sáng GMT+7)
- **Ngân sách Vercel Functions:** Không thêm file mới trong `/api/` (vẫn giữ **12/12**)

## 2. Biến Môi Trường Bảo Mật

| Biến môi trường | Cách tạo |
|---|---|
| `CRON_SECRET` | Sinh chuỗi ngẫu nhiên ≥ 32 byte (ví dụ `openssl rand -hex 32`) và lưu trên Vercel |

Vercel Cron sẽ tự động gửi header `Authorization: Bearer <CRON_SECRET>`. Máy chủ kiểm tra bằng `crypto.timingSafeEqual`. Khi chưa cấu hình `CRON_SECRET`, endpoint trả **`503 SECRET_NOT_CONFIGURED`** (fail-closed).

## 3. Danh Sách 10 Tác Vụ An Toàn

1. `domain_expiration_reminders` — nhắc gia hạn tên miền
2. `service_renewal_reminders` — nhắc gia hạn dịch vụ
3. `pending_payment_reminders` — nhắc thanh toán chờ xử lý
4. `expired_payment_cleanup` — dọn phiên thanh toán hết hạn
5. `failed_email_retries` — xếp lịch gửi lại email lỗi
6. `failed_fulfillment_retries` — kiểm tra & retry fulfillment lỗi
7. `payment_reconciliation_check` — đối soát giao dịch (chỉ kiểm tra, không tự trừ/hoàn tiền)
8. `support_sla_escalation` — cảnh báo SLA hỗ trợ
9. `affiliate_commission_review` — rà soát hoa hồng (không tự chi trả)
10. `daily_operational_summary` — tổng hợp báo cáo vận hành ngày

## 4. Khóa Phân Tán & An Toàn `precommercial`

- **Khóa phân tán (Distributed Lock):** Dùng Firestore transaction trên collection `schedulerLocks` (fallback bộ nhớ trong tiến trình nếu Admin DB chưa sẵn sàng) để chống chạy chồng chéo.
- **Lịch sử & DLQ:** Ghi kết quả vào `schedulerRuns`.
- **Chặn hành động tài chính:** Trong chế độ `BUSINESS_MODE=precommercial`, mọi tác vụ có `financialAction` hoặc `externalChannel` đều bị bỏ qua theo chính sách (`SKIPPED_BY_POLICY`), không tự động thu tiền, hoàn tiền, chi hoa hồng hoặc gửi thư ra ngoài trái phép.

## 5. Xử Lý Sự Cố

- **`HTTP 503 SECRET_NOT_CONFIGURED`:** Thiếu `CRON_SECRET` trên Vercel → thêm biến và redeploy.
- **`HTTP 401 UNAUTHENTICATED`:** Header `Authorization: Bearer ...` sai hoặc bị thiếu.
- **`SKIPPED_LOCKED`:** Đang có một lần chạy khác giữ lock TTL chưa hết hạn → chờ tối đa vài phút rồi thử lại.
- **Chưa có lịch sử trên Firestore:** Kiểm tra `FIREBASE_SERVICE_ACCOUNT_JSON` và trạng thái `/api/health?probe=db`.
