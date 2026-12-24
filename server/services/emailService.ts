import { escapeHtml } from '../oauthHelpers.js';

export type EmailTemplateKey =
  | 'account_verification'
  | 'welcome'
  | 'password_reset'
  | 'quotation_confirmation'
  | 'order_confirmation'
  | 'payment_confirmation'
  | 'payment_failure'
  | 'service_activation'
  | 'domain_registration_confirmation'
  | 'domain_expiration_reminder'
  | 'renewal_reminder'
  | 'invoice_notification'
  | 'refund_notification'
  | 'support_ticket_update'
  | 'partner_registration'
  | 'partner_onboarding'
  | 'affiliate_commission_update'
  | 'admin_alert';

export type EmailLocale = 'vi' | 'en';

export type EmailProviderType = 'resend' | 'sendgrid' | 'smtp' | 'none';

export type EmailDeliveryStatus =
  | 'NOT_CONFIGURED'
  | 'QUEUED'
  | 'SENT'
  | 'FAILED'
  | 'SKIPPED_PREFERENCE'
  | 'SKIPPED_DUPLICATE';

export interface EmailTemplateDefinition {
  key: EmailTemplateKey;
  labelVi: string;
  category: 'auth' | 'sales' | 'billing' | 'operations' | 'partner';
  subjectTemplate: string;
  requiredVariables: string[];
  descriptionVi: string;
  defaultEnabled: boolean;
  canOptOut: boolean;
}

export interface EmailDnsRecord {
  type: 'TXT' | 'CNAME';
  host: string;
  value: string;
  purpose: 'SPF' | 'DKIM' | 'DMARC';
  noteVi: string;
}

export interface EmailDeliveryLogEntry {
  id: string;
  templateKey: EmailTemplateKey;
  recipientMasked: string;
  provider: EmailProviderType;
  status: EmailDeliveryStatus;
  attempt: number;
  maxAttempts: number;
  nextRetryAt: string | null;
  errorCode: string | null;
  createdAt: string;
}

export interface RenderedEmailPreview {
  templateKey: EmailTemplateKey;
  subject: string;
  htmlBody: string;
  textBody: string;
  providerStatus: 'configured' | 'not_configured';
  provider: EmailProviderType;
}

export interface EmailDispatchResult {
  ok: boolean;
  status: EmailDeliveryStatus;
  provider: EmailProviderType;
  messageId: string | null;
  attempt: number;
  maxAttempts: number;
  reason: string;
  logId: string;
  duplicate?: boolean;
}

const MAX_LOG_ENTRIES = 200;
const MAX_RETRY_ATTEMPTS = 3;
const IDEMPOTENCY_TTL_MS = 24 * 60 * 60 * 1000;

const globalLogStore = globalThis as typeof globalThis & {
  __nexoEmailLogs?: EmailDeliveryLogEntry[];
  __nexoEmailIdempotency?: Map<string, number>;
};

const deliveryLogs: EmailDeliveryLogEntry[] = globalLogStore.__nexoEmailLogs ?? [];
globalLogStore.__nexoEmailLogs = deliveryLogs;
const emailIdempotencyMap: Map<string, number> =
  globalLogStore.__nexoEmailIdempotency ?? new Map<string, number>();
globalLogStore.__nexoEmailIdempotency = emailIdempotencyMap;

export const EMAIL_TEMPLATE_REGISTRY: ReadonlyArray<EmailTemplateDefinition> = [
  {
    key: 'account_verification',
    labelVi: 'Xác thực địa chỉ email tài khoản',
    category: 'auth',
    subjectTemplate: '[NEXO ONE ASIA] Xác thực tài khoản của bạn',
    requiredVariables: ['recipientName', 'actionUrl'],
    descriptionVi: 'Gửi ngay khi người dùng đăng ký tài khoản email/mật khẩu mới.',
    defaultEnabled: true,
    canOptOut: false,
  },
  {
    key: 'welcome',
    labelVi: 'Chào mừng thành viên mới',
    category: 'auth',
    subjectTemplate: 'Chào mừng {{recipientName}} đến với NEXO ONE ASIA',
    requiredVariables: ['recipientName', 'portalUrl'],
    descriptionVi: 'Hướng dẫn bắt đầu sử dụng hệ sinh thái và bảng điều khiển khách hàng.',
    defaultEnabled: true,
    canOptOut: true,
  },
  {
    key: 'password_reset',
    labelVi: 'Đặt lại mật khẩu',
    category: 'auth',
    subjectTemplate: '[NEXO ONE ASIA] Yêu cầu đặt lại mật khẩu',
    requiredVariables: ['recipientName', 'actionUrl'],
    descriptionVi: 'Liên kết bảo mật một lần để khôi phục quyền truy cập tài khoản.',
    defaultEnabled: true,
    canOptOut: false,
  },
  {
    key: 'quotation_confirmation',
    labelVi: 'Xác nhận yêu cầu báo giá',
    category: 'sales',
    subjectTemplate: '[NEXO ONE ASIA] Đã tiếp nhận yêu cầu báo giá {{referenceCode}}',
    requiredVariables: ['recipientName', 'referenceCode', 'summary'],
    descriptionVi: 'Xác nhận mã báo giá NEXO-QT và thời gian phản hồi dự kiến.',
    defaultEnabled: true,
    canOptOut: false,
  },
  {
    key: 'order_confirmation',
    labelVi: 'Xác nhận đơn đặt hàng',
    category: 'sales',
    subjectTemplate: '[NEXO ONE ASIA] Xác nhận đơn hàng {{referenceCode}}',
    requiredVariables: ['recipientName', 'referenceCode', 'amountLabel', 'portalUrl'],
    descriptionVi: 'Thông tin tóm tắt đơn hàng NEXO-ORD và trạng thái xác minh.',
    defaultEnabled: true,
    canOptOut: false,
  },
  {
    key: 'payment_confirmation',
    labelVi: 'Xác nhận thanh toán thành công',
    category: 'billing',
    subjectTemplate: '[NEXO ONE ASIA] Đã ghi nhận thanh toán đơn {{referenceCode}}',
    requiredVariables: ['recipientName', 'referenceCode', 'amountLabel'],
    descriptionVi: 'Chỉ gửi sau khi giao dịch được xác minh server-side / webhook hợp lệ.',
    defaultEnabled: true,
    canOptOut: false,
  },
  {
    key: 'service_activation',
    labelVi: 'Thông báo kích hoạt dịch vụ',
    category: 'operations',
    subjectTemplate: '[NEXO ONE ASIA] Dịch vụ {{serviceName}} đã được kích hoạt',
    requiredVariables: ['recipientName', 'serviceName', 'portalUrl'],
    descriptionVi: 'Thông báo dịch vụ hoàn tất cấp phát và sẵn sàng vận hành.',
    defaultEnabled: true,
    canOptOut: false,
  },
  {
    key: 'renewal_reminder',
    labelVi: 'Nhắc lịch gia hạn dịch vụ',
    category: 'billing',
    subjectTemplate: '[NEXO ONE ASIA] Sắp đến hạn gia hạn {{serviceName}} ({{dueDate}})',
    requiredVariables: ['recipientName', 'serviceName', 'dueDate', 'portalUrl'],
    descriptionVi: 'Gửi trước 30/14/7/3 ngày để tránh gián đoạn tên miền, hosting, VPS hoặc SaaS.',
    defaultEnabled: true,
    canOptOut: true,
  },
  {
    key: 'support_ticket_update',
    labelVi: 'Cập nhật yêu cầu hỗ trợ',
    category: 'operations',
    subjectTemplate: '[NEXO ONE ASIA] Cập nhật phiếu hỗ trợ {{referenceCode}}',
    requiredVariables: ['recipientName', 'referenceCode', 'summary', 'portalUrl'],
    descriptionVi: 'Thông báo khi đội kỹ thuật phản hồi hoặc thay đổi trạng thái ticket.',
    defaultEnabled: true,
    canOptOut: false,
  },
  {
    key: 'partner_registration',
    labelVi: 'Xác nhận đăng ký đối tác',
    category: 'partner',
    subjectTemplate: '[NEXO ONE ASIA] Đã tiếp nhận hồ sơ đối tác {{referenceCode}}',
    requiredVariables: ['recipientName', 'referenceCode', 'portalUrl'],
    descriptionVi: 'Xác nhận đăng ký đại lý / agency / freelancer / CTV và các bước xét duyệt.',
    defaultEnabled: true,
    canOptOut: false,
  },
  {
    key: 'affiliate_commission_update',
    labelVi: 'Cập nhật hoa hồng Affiliate',
    category: 'partner',
    subjectTemplate: '[NEXO ONE ASIA] Cập nhật hoa hồng {{referenceCode}}',
    requiredVariables: ['recipientName', 'referenceCode', 'amountLabel', 'summary'],
    descriptionVi: 'Thông báo hoa hồng chờ duyệt, đã duyệt hoặc đã chi trả (chỉ sau khi xác minh).',
    defaultEnabled: true,
    canOptOut: true,
  },
  {
    key: 'payment_failure',
    labelVi: 'Thông báo thanh toán chưa thành công',
    category: 'billing',
    subjectTemplate: '[NEXO ONE ASIA] Thanh toán đơn {{referenceCode}} chưa hoàn tất',
    requiredVariables: ['recipientName', 'referenceCode', 'amountLabel', 'portalUrl'],
    descriptionVi: 'Hướng dẫn kiểm tra lại giao dịch hoặc chọn phương thức thanh toán khác.',
    defaultEnabled: true,
    canOptOut: false,
  },
  {
    key: 'domain_registration_confirmation',
    labelVi: 'Xác nhận đăng ký tên miền',
    category: 'operations',
    subjectTemplate: '[NEXO ONE ASIA] Xác nhận đăng ký tên miền {{serviceName}}',
    requiredVariables: ['recipientName', 'serviceName', 'dueDate', 'portalUrl'],
    descriptionVi: 'Chỉ gửi sau khi đăng ký tên miền được xác nhận thành công (thủ công hoặc qua registrar API).',
    defaultEnabled: true,
    canOptOut: false,
  },
  {
    key: 'domain_expiration_reminder',
    labelVi: 'Cảnh báo sắp hết hạn tên miền',
    category: 'billing',
    subjectTemplate: '[NEXO ONE ASIA] Tên miền {{serviceName}} sắp hết hạn ({{dueDate}})',
    requiredVariables: ['recipientName', 'serviceName', 'dueDate', 'portalUrl'],
    descriptionVi: 'Nhắc gia hạn tên miền trước 30/14/7/3/1 ngày để bảo vệ quyền sở hữu.',
    defaultEnabled: true,
    canOptOut: false,
  },
  {
    key: 'invoice_notification',
    labelVi: 'Thông báo hóa đơn & chứng từ',
    category: 'billing',
    subjectTemplate: '[NEXO ONE ASIA] Thông báo chứng từ đơn {{referenceCode}}',
    requiredVariables: ['recipientName', 'referenceCode', 'amountLabel', 'portalUrl'],
    descriptionVi: 'Thông tin hóa đơn GTGT điện tử (chỉ phát hành khi nhà cung cấp hóa đơn được cấu hình).',
    defaultEnabled: true,
    canOptOut: false,
  },
  {
    key: 'refund_notification',
    labelVi: 'Thông báo xử lý hoàn tiền',
    category: 'billing',
    subjectTemplate: '[NEXO ONE ASIA] Cập nhật hoàn tiền đơn {{referenceCode}}',
    requiredVariables: ['recipientName', 'referenceCode', 'amountLabel', 'summary'],
    descriptionVi: 'Thông báo trạng thái REFUND_PENDING hoặc REFUNDED sau đối soát kế toán.',
    defaultEnabled: true,
    canOptOut: false,
  },
  {
    key: 'partner_onboarding',
    labelVi: 'Hướng dẫn khởi động Đối tác',
    category: 'partner',
    subjectTemplate: '[NEXO ONE ASIA] Chào mừng Đối tác {{recipientName}}',
    requiredVariables: ['recipientName', 'referenceCode', 'portalUrl'],
    descriptionVi: 'Gửi sau khi hồ sơ đối tác được phê duyệt kèm mã giới thiệu và tài liệu vận hành.',
    defaultEnabled: true,
    canOptOut: true,
  },
  {
    key: 'admin_alert',
    labelVi: 'Cảnh báo quản trị hệ thống',
    category: 'operations',
    subjectTemplate: '[NEXO ADMIN ALERT] {{referenceCode}} — {{summary}}',
    requiredVariables: ['referenceCode', 'summary', 'portalUrl'],
    descriptionVi: 'Cảnh báo bảo mật, webhook lỗi, yêu cầu hoàn tiền hoặc lỗi hệ thống cho đội quản trị.',
    defaultEnabled: true,
    canOptOut: false,
  },
];

export const EMAIL_DNS_REQUIREMENTS: ReadonlyArray<EmailDnsRecord> = [
  {
    type: 'TXT',
    host: '@',
    value: 'v=spf1 include:_spf.resend.com ~all',
    purpose: 'SPF',
    noteVi: 'Thay include phù hợp nhà cung cấp thực tế (Resend/SendGrid/Google Workspace). Chỉ duy trì một bản ghi SPF duy nhất trên apex.',
  },
  {
    type: 'TXT',
    host: 'resend._domainkey',
    value: 'p=<DKIM_PUBLIC_KEY_FROM_PROVIDER_CONSOLE>',
    purpose: 'DKIM',
    noteVi: 'Sao chép giá trị khóa công khai chính xác từ Resend / SendGrid Console sau khi xác minh domain nexoone.asia.',
  },
  {
    type: 'TXT',
    host: '_dmarc',
    value: 'v=DMARC1; p=quarantine; rua=mailto:dmarc@nexoone.asia; pct=100; adkim=s; aspf=s',
    purpose: 'DMARC',
    noteVi: 'Khởi đầu bằng p=none trong 14 ngày để giám sát báo cáo, sau đó nâng lên p=quarantine hoặc p=reject.',
  },
];

export function isConfiguredEmailSecret(val: string | undefined): boolean {
  const trimmed = (val || '').trim();
  if (!trimmed) return false;
  const upper = trimmed.toUpperCase();
  if (
    upper.startsWith('MY_') ||
    upper === 'REPLACE_ME' ||
    upper === 'CHANGEME' ||
    upper === 'YOUR_KEY_HERE' ||
    upper.includes('PLACEHOLDER')
  ) {
    return false;
  }
  return true;
}

export function getEmailProviderConfig(): {
  provider: EmailProviderType;
  configured: boolean;
  fromDomain: string | null;
  hasReplyTo: boolean;
  maxRetryAttempts: number;
} {
  const apiKeyOk = isConfiguredEmailSecret(process.env.EMAIL_PROVIDER_API_KEY);
  const fromRaw = (process.env.EMAIL_FROM || '').trim();
  const fromOk = isConfiguredEmailSecret(fromRaw) && fromRaw.includes('@');
  const rawProvider = (process.env.EMAIL_PROVIDER || 'resend').trim().toLowerCase();
  const provider: EmailProviderType =
    !apiKeyOk || !fromOk
      ? 'none'
      : rawProvider === 'sendgrid'
        ? 'sendgrid'
        : rawProvider === 'smtp'
          ? 'smtp'
          : 'resend';

  const domainPart = fromOk ? fromRaw.split('@')[1]?.replace(/[>\s]/g, '') || null : null;
  return {
    provider,
    configured: apiKeyOk && fromOk,
    fromDomain: domainPart,
    hasReplyTo: isConfiguredEmailSecret(process.env.EMAIL_REPLY_TO),
    maxRetryAttempts: MAX_RETRY_ATTEMPTS,
  };
}

export function maskEmailAddress(email: string): string {
  const trimmed = email.trim().toLowerCase();
  const atIdx = trimmed.indexOf('@');
  if (atIdx <= 0) return '***';
  const local = trimmed.slice(0, atIdx);
  const domain = trimmed.slice(atIdx + 1);
  const visible = local.length <= 2 ? local[0] : local.slice(0, 2);
  return `${visible}***@${domain}`;
}

function sanitizeSafeHref(url: string | undefined): string {
  if (!url) return 'https://nexoone.asia';
  try {
    const parsed = new URL(url);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    // fallback below
  }
  return 'https://nexoone.asia';
}

function interpolateTemplate(template: string, vars: Record<string, string>): string {
  return template.replace(/\{\{(\w+)\}\}/g, (_m, key: string) => vars[key] ?? '');
}

export function getEmailTemplateByKey(key: string): EmailTemplateDefinition | undefined {
  return EMAIL_TEMPLATE_REGISTRY.find((t) => t.key === key);
}

export function renderEmailTemplate(
  templateKey: EmailTemplateKey,
  variables: Record<string, string | undefined>,
  locale: EmailLocale = 'vi'
): RenderedEmailPreview {
  const def = getEmailTemplateByKey(templateKey);
  if (!def) {
    throw new Error(`Unknown email template key: ${templateKey}`);
  }
  const cfg = getEmailProviderConfig();

  const safePlain: Record<string, string> = {};
  const safeEscaped: Record<string, string> = {};
  for (const [k, v] of Object.entries(variables)) {
    const clean = (v ?? '').toString().slice(0, 500).replace(/[\r\n]+/g, ' ').trim();
    safePlain[k] = clean;
    safeEscaped[k] = escapeHtml(clean);
  }

  const isEn = locale === 'en';
  const actionUrl = sanitizeSafeHref(variables.actionUrl || variables.portalUrl);
  const subject = interpolateTemplate(def.subjectTemplate, safePlain);

  const lines: string[] = [
    isEn
      ? `Hello ${safeEscaped.recipientName || 'Customer'},`
      : `Xin chào ${safeEscaped.recipientName || 'Quý khách'},`,
    escapeHtml(def.descriptionVi),
  ];
  if (safeEscaped.referenceCode) {
    lines.push(
      `${isEn ? 'Reference' : 'Mã tham chiếu'}: <strong>${safeEscaped.referenceCode}</strong>`
    );
  }
  if (safeEscaped.serviceName) {
    lines.push(`${isEn ? 'Service' : 'Dịch vụ'}: <strong>${safeEscaped.serviceName}</strong>`);
  }
  if (safeEscaped.amountLabel) {
    lines.push(`${isEn ? 'Amount' : 'Giá trị'}: <strong>${safeEscaped.amountLabel}</strong>`);
  }
  if (safeEscaped.dueDate) {
    lines.push(`${isEn ? 'Due date' : 'Hạn gia hạn'}: <strong>${safeEscaped.dueDate}</strong>`);
  }
  if (safeEscaped.summary) lines.push(safeEscaped.summary);

  const ctaLabel = isEn ? 'Open Management Portal' : 'Mở trung tâm quản lý';
  const footerText = isEn
    ? 'NEXO ONE ASIA · https://nexoone.asia · Automated notification email.'
    : 'NEXO ONE ASIA · https://nexoone.asia · Email tự động, vui lòng không trả lời trực tiếp nếu chưa bật Reply-To.';

  const htmlBody = `<!doctype html>
<html lang="${isEn ? 'en' : 'vi'}">
<head><meta charset="UTF-8" /><title>${escapeHtml(subject)}</title></head>
<body style="margin:0;padding:24px;background:#F7F9FC;font-family:'Be Vietnam Pro',system-ui,sans-serif;color:#101828;">
  <div style="max-width:560px;margin:0 auto;background:#FFFFFF;border:1px solid #E4E7EC;border-radius:10px;overflow:hidden;">
    <div style="background:#081B33;color:#FFFFFF;padding:18px 24px;font-weight:700;font-size:15px;">
      NEXO ONE ASIA
    </div>
    <div style="padding:24px;font-size:14px;line-height:1.6;">
      <h1 style="font-size:18px;margin:0 0 12px;color:#081B33;">${escapeHtml(def.labelVi)}</h1>
      ${lines.map((l) => `<p style="margin:0 0 10px;">${l}</p>`).join('\n      ')}
      <p style="margin:20px 0 0;">
        <a href="${escapeHtml(actionUrl)}" style="display:inline-block;background:#155EEF;color:#FFFFFF;text-decoration:none;padding:10px 18px;border-radius:6px;font-weight:600;font-size:13px;">
          ${ctaLabel}
        </a>
      </p>
    </div>
    <div style="padding:14px 24px;background:#F7F9FC;border-top:1px solid #E4E7EC;font-size:11px;color:#667085;">
      ${footerText}
    </div>
  </div>
</body>
</html>`;

  const textBody = [
    'NEXO ONE ASIA',
    def.labelVi,
    '',
    isEn
      ? `Hello ${safePlain.recipientName || 'Customer'},`
      : `Xin chào ${safePlain.recipientName || 'Quý khách'},`,
    def.descriptionVi,
    safePlain.referenceCode ? `${isEn ? 'Reference' : 'Mã tham chiếu'}: ${safePlain.referenceCode}` : '',
    safePlain.serviceName ? `${isEn ? 'Service' : 'Dịch vụ'}: ${safePlain.serviceName}` : '',
    safePlain.amountLabel ? `${isEn ? 'Amount' : 'Giá trị'}: ${safePlain.amountLabel}` : '',
    safePlain.dueDate ? `${isEn ? 'Due date' : 'Hạn gia hạn'}: ${safePlain.dueDate}` : '',
    safePlain.summary || '',
    '',
    `${isEn ? 'Link' : 'Liên kết'}: ${actionUrl}`,
  ]
    .filter(Boolean)
    .join('\n');

  return {
    templateKey,
    subject,
    htmlBody,
    textBody,
    providerStatus: cfg.configured ? 'configured' : 'not_configured',
    provider: cfg.provider,
  };
}

function appendDeliveryLog(entry: EmailDeliveryLogEntry): void {
  deliveryLogs.unshift(entry);
  if (deliveryLogs.length > MAX_LOG_ENTRIES) {
    deliveryLogs.length = MAX_LOG_ENTRIES;
  }
}

export function listEmailDeliveryLogs(limit = 50): EmailDeliveryLogEntry[] {
  const safeLimit = Math.max(1, Math.min(200, Number.isFinite(limit) ? limit : 50));
  return deliveryLogs.slice(0, safeLimit);
}

export function clearEmailDeliveryLogsForTest(): void {
  deliveryLogs.length = 0;
  emailIdempotencyMap.clear();
}

function checkAndRememberIdempotencyKey(key: string | undefined): boolean {
  if (!key) return false;
  const cleaned = key.trim().slice(0, 128);
  if (!cleaned) return false;
  const now = Date.now();
  if (emailIdempotencyMap.size > 2000) {
    for (const [k, exp] of emailIdempotencyMap.entries()) {
      if (exp <= now) emailIdempotencyMap.delete(k);
    }
  }
  const existingExp = emailIdempotencyMap.get(cleaned);
  if (existingExp && existingExp > now) {
    return true;
  }
  emailIdempotencyMap.set(cleaned, now + IDEMPOTENCY_TTL_MS);
  return false;
}

/**
 * Safe read-only Resend connectivity probe (never sends an email or exposes API key).
 */
export async function probeEmailProviderConnection(): Promise<{
  ok: boolean;
  status: 'NOT_CONFIGURED' | 'VERIFIED' | 'PARTIAL' | 'FAILED';
  provider: EmailProviderType;
  fromDomain: string | null;
  domainVerified: boolean;
  message: string;
  checkedAt: string;
}> {
  const checkedAt = new Date().toISOString();
  const cfg = getEmailProviderConfig();
  if (!cfg.configured) {
    return {
      ok: false,
      status: 'NOT_CONFIGURED',
      provider: 'none',
      fromDomain: cfg.fromDomain,
      domainVerified: false,
      message: 'Chưa cấu hình EMAIL_PROVIDER_API_KEY và EMAIL_FROM trên máy chủ.',
      checkedAt,
    };
  }
  if (cfg.provider !== 'resend') {
    return {
      ok: false,
      status: 'PARTIAL',
      provider: cfg.provider,
      fromDomain: cfg.fromDomain,
      domainVerified: false,
      message: `Adapter ${cfg.provider} đã nhận biến môi trường; khuyến nghị dùng Resend để kiểm tra trạng thái domain tự động.`,
      checkedAt,
    };
  }
  try {
    const resp = await fetch('https://api.resend.com/domains', {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${process.env.EMAIL_PROVIDER_API_KEY!.trim()}`,
      },
    });
    if (!resp.ok) {
      return {
        ok: false,
        status: 'FAILED',
        provider: 'resend',
        fromDomain: cfg.fromDomain,
        domainVerified: false,
        message: `Resend API từ chối kiểm tra domain (HTTP ${resp.status}). Kiểm tra quyền API key.`,
        checkedAt,
      };
    }
    const json = (await resp.json().catch(() => ({}))) as {
      data?: Array<{ name?: string; status?: string }>;
    };
    const domains = Array.isArray(json.data) ? json.data : [];
    const targetDomain = (cfg.fromDomain || 'nexoone.asia').toLowerCase();
    const matched = domains.find((d) => (d.name || '').toLowerCase() === targetDomain);
    const domainVerified = matched?.status === 'verified';
    return {
      ok: domainVerified,
      status: domainVerified ? 'VERIFIED' : 'PARTIAL',
      provider: 'resend',
      fromDomain: cfg.fromDomain,
      domainVerified,
      message: domainVerified
        ? `Kết nối Resend thành công và domain ${targetDomain} đã xác minh.`
        : matched
          ? `Kết nối Resend thành công nhưng domain ${targetDomain} đang ở trạng thái ${matched.status}.`
          : `Kết nối Resend thành công nhưng chưa tìm thấy domain ${targetDomain} trong tài khoản Resend.`,
      checkedAt,
    };
  } catch {
    return {
      ok: false,
      status: 'FAILED',
      provider: 'resend',
      fromDomain: cfg.fromDomain,
      domainVerified: false,
      message: 'Không thể kết nối tới Resend API từ môi trường máy chủ.',
      checkedAt,
    };
  }
}

/**
 * Honest transactional email dispatcher.
 * Never simulates successful delivery when EMAIL_PROVIDER_API_KEY / EMAIL_FROM are unconfigured.
 */
export async function dispatchTransactionalEmail(input: {
  templateKey: EmailTemplateKey;
  toEmail: string;
  variables: Record<string, string | undefined>;
  attempt?: number;
  userOptedOut?: boolean;
  idempotencyKey?: string;
}): Promise<EmailDispatchResult> {
  const def = getEmailTemplateByKey(input.templateKey);
  const logId = `emlog_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const attempt = Math.max(1, Math.min(MAX_RETRY_ATTEMPTS, input.attempt ?? 1));
  const recipientMasked = maskEmailAddress(input.toEmail);
  const cfg = getEmailProviderConfig();

  if (checkAndRememberIdempotencyKey(input.idempotencyKey)) {
    appendDeliveryLog({
      id: logId,
      templateKey: input.templateKey,
      recipientMasked,
      provider: cfg.provider,
      status: 'SKIPPED_DUPLICATE',
      attempt,
      maxAttempts: MAX_RETRY_ATTEMPTS,
      nextRetryAt: null,
      errorCode: 'DUPLICATE_NOTIFICATION_BLOCKED',
      createdAt: new Date().toISOString(),
    });
    return {
      ok: true,
      status: 'SKIPPED_DUPLICATE',
      provider: cfg.provider,
      messageId: null,
      attempt,
      maxAttempts: MAX_RETRY_ATTEMPTS,
      reason: 'Thông báo trùng idempotencyKey đã được bỏ qua để tránh gửi lặp.',
      logId,
      duplicate: true,
    };
  }

  if (def?.canOptOut && input.userOptedOut) {
    appendDeliveryLog({
      id: logId,
      templateKey: input.templateKey,
      recipientMasked,
      provider: cfg.provider,
      status: 'SKIPPED_PREFERENCE',
      attempt,
      maxAttempts: MAX_RETRY_ATTEMPTS,
      nextRetryAt: null,
      errorCode: null,
      createdAt: new Date().toISOString(),
    });
    return {
      ok: true,
      status: 'SKIPPED_PREFERENCE',
      provider: cfg.provider,
      messageId: null,
      attempt,
      maxAttempts: MAX_RETRY_ATTEMPTS,
      reason: 'Người dùng đã tắt loại thông báo tùy chọn này.',
      logId,
    };
  }

  if (!cfg.configured) {
    appendDeliveryLog({
      id: logId,
      templateKey: input.templateKey,
      recipientMasked,
      provider: 'none',
      status: 'NOT_CONFIGURED',
      attempt,
      maxAttempts: MAX_RETRY_ATTEMPTS,
      nextRetryAt: null,
      errorCode: 'EMAIL_PROVIDER_NOT_CONFIGURED',
      createdAt: new Date().toISOString(),
    });
    return {
      ok: false,
      status: 'NOT_CONFIGURED',
      provider: 'none',
      messageId: null,
      attempt,
      maxAttempts: MAX_RETRY_ATTEMPTS,
      reason: 'Chưa cấu hình EMAIL_PROVIDER_API_KEY và EMAIL_FROM trên máy chủ; không giả lập gửi email thành công.',
      logId,
    };
  }

  const rendered = renderEmailTemplate(input.templateKey, input.variables);
  const apiKey = process.env.EMAIL_PROVIDER_API_KEY!.trim();
  const fromEmail = process.env.EMAIL_FROM!.trim();
  const replyTo = isConfiguredEmailSecret(process.env.EMAIL_REPLY_TO)
    ? process.env.EMAIL_REPLY_TO!.trim()
    : undefined;

  if (cfg.provider === 'resend') {
    try {
      const resp = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: fromEmail,
          to: [input.toEmail.trim()],
          subject: rendered.subject,
          html: rendered.htmlBody,
          text: rendered.textBody,
          ...(replyTo ? { reply_to: replyTo } : {}),
        }),
      });
      if (!resp.ok) {
        const nextRetryAt =
          attempt < MAX_RETRY_ATTEMPTS
            ? new Date(Date.now() + attempt * 60_000).toISOString()
            : null;
        appendDeliveryLog({
          id: logId,
          templateKey: input.templateKey,
          recipientMasked,
          provider: 'resend',
          status: 'FAILED',
          attempt,
          maxAttempts: MAX_RETRY_ATTEMPTS,
          nextRetryAt,
          errorCode: `HTTP_${resp.status}`,
          createdAt: new Date().toISOString(),
        });
        return {
          ok: false,
          status: 'FAILED',
          provider: 'resend',
          messageId: null,
          attempt,
          maxAttempts: MAX_RETRY_ATTEMPTS,
          reason: `Nhà cung cấp email trả về mã HTTP ${resp.status}.`,
          logId,
        };
      }
      const data = (await resp.json().catch(() => ({}))) as { id?: string };
      appendDeliveryLog({
        id: logId,
        templateKey: input.templateKey,
        recipientMasked,
        provider: 'resend',
        status: 'SENT',
        attempt,
        maxAttempts: MAX_RETRY_ATTEMPTS,
        nextRetryAt: null,
        errorCode: null,
        createdAt: new Date().toISOString(),
      });
      return {
        ok: true,
        status: 'SENT',
        provider: 'resend',
        messageId: typeof data.id === 'string' ? data.id : null,
        attempt,
        maxAttempts: MAX_RETRY_ATTEMPTS,
        reason: 'Đã gửi email qua Resend API.',
        logId,
      };
    } catch {
      const nextRetryAt =
        attempt < MAX_RETRY_ATTEMPTS
          ? new Date(Date.now() + attempt * 60_000).toISOString()
          : null;
      appendDeliveryLog({
        id: logId,
        templateKey: input.templateKey,
        recipientMasked,
        provider: 'resend',
        status: 'FAILED',
        attempt,
        maxAttempts: MAX_RETRY_ATTEMPTS,
        nextRetryAt,
        errorCode: 'NETWORK_ERROR',
        createdAt: new Date().toISOString(),
      });
      return {
        ok: false,
        status: 'FAILED',
        provider: 'resend',
        messageId: null,
        attempt,
        maxAttempts: MAX_RETRY_ATTEMPTS,
        reason: 'Lỗi kết nối tới nhà cung cấp email.',
        logId,
      };
    }
  }

  // SendGrid / SMTP adapter stubbed honestly until runtime credentials & SDK transport are verified
  appendDeliveryLog({
    id: logId,
    templateKey: input.templateKey,
    recipientMasked,
    provider: cfg.provider,
    status: 'QUEUED',
    attempt,
    maxAttempts: MAX_RETRY_ATTEMPTS,
    nextRetryAt: null,
    errorCode: 'ADAPTER_PENDING_LIVE_ACCEPTANCE',
    createdAt: new Date().toISOString(),
  });
  return {
    ok: false,
    status: 'QUEUED',
    provider: cfg.provider,
    messageId: null,
    attempt,
    maxAttempts: MAX_RETRY_ATTEMPTS,
    reason: `Adapter ${cfg.provider} cần nghiệm thu kết nối trực tiếp trước khi gửi thực tế.`,
    logId,
  };
}
