# ROLE & PERMISSION MATRIX — NEXO ONE ASIA (V5.3.2)

*Nguồn thực thi máy chủ: `server/lib/permissions.ts` (`MODULE_PERMISSION_MATRIX`, `canAssignRole`, `normalizeRole`). Endpoint đọc có xác thực: `GET /api/ops?action=rbac_matrix`.*

**Ký hiệu hành động:** `V` = View · `C` = Create · `E` = Edit · `D` = Delete · `A` = Approve · `X` = Export · `M` = Manage

| Vai trò | Overview | Commercial | Operations | Partners | Finance | System | Audit | Account |
|---|---|---|---|---|---|---|---|---|
| **Super Admin** | V, X, M | V, C, E, D, A, X, M | V, C, E, D, A, X, M | V, C, E, D, A, X, M | V, C, E, D, A, X, M | V, C, E, D, A, X, M | V, X | V, E |
| **Admin** | V, X | V, C, E, D, A, X, M | V, C, E, A, X, M | V, C, E, A, X, M | V, X | V, E | V | V, E |
| **Operations** | V | V, E | V, C, E, A, M | V, E | — | — | V | V, E |
| **Sales** | V | V, C, E, X | V, C | — | — | — | — | V, E |
| **Finance** | V | V, X | — | V, A, X | V, C, E, A, X, M | — | V, X | V, E |
| **Support** | V | V | V, C, E | — | — | — | — | V, E |
| **Marketing** | V | V, C, E | — | — | — | — | — | V, E |
| **Partner** | — | V, C | — | V, C, E | — | — | — | V, E |
| **Affiliate** | — | — | — | V, C | — | — | — | V, E |
| **Customer** | — | V, C | V, C | — | — | — | — | V, E |

## Quy tắc chống leo thang quyền (Privilege Escalation Guards)
1. **Chỉ `super_admin`** mới được gán vai trò `super_admin` (`canAssignRole()`).
2. **Phê duyệt tài chính (`finance:approve`)** chỉ dành cho `super_admin` và `finance` (không cấp cho `admin`, `sales`, `support`, `marketing`, `partner`, `affiliate`, `customer`).
3. **Phê duyệt mở bán thương mại (`POST /api/ops?action=commercial_approval`)** chỉ chấp nhận `actor.role === 'super_admin'`.
4. **Ẩn menu trên UI** chỉ hỗ trợ trải nghiệm; mọi kiểm tra quyền đều được thực thi lại phía máy chủ (`requireAuth` + `hasPermission` + `isGlobalAdminActor`).
