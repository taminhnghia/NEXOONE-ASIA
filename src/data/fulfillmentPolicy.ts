/**
 * NEXO ONE ASIA V6.3.0 — Canonical Service Fulfillment Policy Matrix
 * Explicitly distinguishes live automated fulfillment from manual fallback.
 * Never claims successful provisioning without verified provider confirmation.
 */

export type FulfillmentMode = 'AUTOMATED_LIVE' | 'MANUAL_REQUIRED' | 'PROVIDER_PENDING';

export interface ServiceFulfillmentPolicy {
  category: string;
  labelVi: string;
  labelEn: string;
  lookupMode: FulfillmentMode;
  provisioningMode: FulfillmentMode;
  providerRequired: string;
  confirmationRuleVi: string;
}

export const SERVICE_FULFILLMENT_MATRIX: ReadonlyArray<ServiceFulfillmentPolicy> = [
  {
    category: 'domains',
    labelVi: 'Tên miền (.vn, .com, .asia...)',
    labelEn: 'Domains (.vn, .com, .asia...)',
    lookupMode: 'AUTOMATED_LIVE',
    provisioningMode: 'MANUAL_REQUIRED',
    providerRequired: 'DOMAIN_REGISTRAR_API_KEY + DOMAIN_REGISTRAR_ENDPOINT',
    confirmationRuleVi: 'Tra cứu RDAP/DoH chạy LIVE. Đăng ký chính thức yêu cầu xác nhận từ nhà đăng ký hoặc nhân viên vận hành.',
  },
  {
    category: 'hosting',
    labelVi: 'Hosting Doanh nghiệp',
    labelEn: 'Business Hosting',
    lookupMode: 'AUTOMATED_LIVE',
    provisioningMode: 'MANUAL_REQUIRED',
    providerRequired: 'Hosting Control Panel API (Pending)',
    confirmationRuleVi: 'Chỉ chuyển ACTIVE sau khi hoàn tất cấp phát tài khoản và ghi nhận bằng chứng truy cập.',
  },
  {
    category: 'cloud',
    labelVi: 'Cloud / VPS Server',
    labelEn: 'Cloud / VPS Server',
    lookupMode: 'AUTOMATED_LIVE',
    provisioningMode: 'PROVIDER_PENDING',
    providerRequired: 'Cloud Infrastructure API (Pending)',
    confirmationRuleVi: 'Xử lý qua Work Order vận hành; không tự giả lập khởi tạo máy chủ.',
  },
  {
    category: 'email',
    labelVi: 'Email Doanh nghiệp',
    labelEn: 'Business Email',
    lookupMode: 'AUTOMATED_LIVE',
    provisioningMode: 'MANUAL_REQUIRED',
    providerRequired: 'Google Workspace / M365 / Mail Server Provisioning',
    confirmationRuleVi: 'Xác minh bản ghi DNS (MX, SPF, DKIM, DMARC) trước khi đóng tác vụ cấp phát.',
  },
  {
    category: 'erp',
    labelVi: 'Hệ thống ERP / Quản trị doanh nghiệp',
    labelEn: 'ERP & Enterprise Operations',
    lookupMode: 'AUTOMATED_LIVE',
    provisioningMode: 'MANUAL_REQUIRED',
    providerRequired: 'Project Implementation Team',
    confirmationRuleVi: 'Triển khai theo mốc dự án, nghiệm thu bàn giao cùng khách hàng.',
  },
  {
    category: 'software',
    labelVi: 'Bản quyền phần mềm & SaaS',
    labelEn: 'Software Licenses & SaaS',
    lookupMode: 'AUTOMATED_LIVE',
    provisioningMode: 'MANUAL_REQUIRED',
    providerRequired: 'Distributor License Portal',
    confirmationRuleVi: 'Ghi nhận mã hợp đồng/license thực từ hãng trước khi giao cho khách hàng.',
  },
  {
    category: 'digital_services',
    labelVi: 'Dịch vụ số, Thiết kế & Marketing',
    labelEn: 'Digital, Creative & Marketing Services',
    lookupMode: 'AUTOMATED_LIVE',
    provisioningMode: 'MANUAL_REQUIRED',
    providerRequired: 'Internal / Partner Service Network',
    confirmationRuleVi: 'Giao việc qua Job Board / Work Order và xác nhận hoàn tất khi khách duyệt deliverable.',
  },
];
