# Kiến Trúc Firestore Distributed Protection Engine (`V5.2.0`)

Để **không bắt buộc gắn thẻ tín dụng vào Upstash Redis**, `V5.2.0` triển khai bộ bảo vệ phân tán dựa trên giao dịch nguyên tử của Firestore (`server/services/firestoreProtection.ts`), hoàn toàn không thêm dependency npm mới (bảo toàn sửa lỗi `V4.0.2`).

## 1. Thứ Tự Ưu Tiên Provider

1. **`upstash_redis`** — *Tùy chọn (`OPTIONAL`)*: Tự động kích hoạt khi cấu hình đủ `UPSTASH_REDIS_REST_URL` & `UPSTASH_REDIS_REST_TOKEN` (tăng tốc rate limit khi lưu lượng rất cao).
2. **`firestore`** — *Mặc định Production (`V5.2.0`)*: Bảo vệ nguyên tử xuyên nhiều Serverless instance bằng Firestore Transactions.
3. **`in_memory_fallback`** — *Chỉ cho dev / tác vụ rủi ro thấp*: **Không** dùng làm đảm bảo duy nhất cho tài chính hoặc bảo mật quan trọng. Khi bật `STRICT_DISTRIBUTED_PROTECTION=true`, các scope nhạy cảm (`auth`, `checkout`, `admin_action`) sẽ **fail-closed** (`allowed: false`) nếu DB không sẵn sàng.

## 2. 5 Collection Nội Bộ (Cấm Truy Cập Từ Client)

Đã khóa cứng `allow read, write: if false;` trong `firestore.rules` (chỉ Admin SDK phía máy chủ truy cập):

| Collection | Chức năng |
|---|---|
| `protectionRateLimits` | Đếm giới hạn tốc độ theo khóa băm phân mảnh SHA-256 (`scope:identifier:windowBucket`) |
| `protectionLocks` | Khóa phân tán kèm `owner` token & TTL (chống instance khác xóa nhầm lock) |
| `protectionIdempotency` | Chống xử lý trùng lặp kèm `payloadHash` (phát hiện xung đột `CONFLICT_PAYLOAD_MISMATCH`) |
| `protectionLeases` | Lease thực thi tác vụ nền kèm `attempt` counter & thời hạn hết hạn |
| `protectionDedup` | Chống trùng mã giao dịch / sự kiện webhook (`recordTransactionDedup`) |

*(Cùng với `schedulerLocks`, `schedulerRuns`, `emailWebhookEvents`, `emailThreads` đều đã khóa client.)*

## 3. Đánh Giá Contention, Quota, Độ Trễ & Chi Phí

- **Key partitioning:** Băm SHA-256 theo `(scope, identifier, windowBucket)` giúp phân tán ghi đều, tránh nghẽn hotspot trên 1 document.
- **Bounded retries:** Giới hạn tối đa **3 lần thử lại transaction** (`DEFAULT_MAX_TX_RETRIES = 3`) để tránh vòng lặp vô hạn làm tăng chi phí.
- **TTL cleanup có giới hạn:** `cleanupExpiredProtectionRecords(50)` xóa tối đa **50 doc/collection** mỗi ngày trong cron `0 2 * * *` (giữ chi phí delete cực thấp).
- **Khi nào nên cân nhắc Upstash Redis:** Chỉ khi lưu lượng đạt hàng trăm nghìn request/ngày khiến chi phí ghi/đọc Firestore cho rate limiting tăng vượt ngưỡng miễn phí/ngân sách.
