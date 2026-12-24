import { escapeHtml } from '../oauthHelpers.js';

export type EmailTemplateKey =
  | 'account_verification'
  | 'welcome'
  | 'password_reset'
  | 'quotation_confirmation'
  | 'order_confirmation'
  | 'payment_confirmation'
  | 'service_activation'
  | 'renewal_reminder'
  | 'support_ticket_update'
  | 'partner_registration'
  | 'affiliate_commission_update';

export type EmailProviderType = 'resend' | 'sendgrid' | 'smtp' | 'none';

export type EmailDeliveryStatus =
  | 'NOT_CONFIGURED'
  | 'QUEUED'
  | 'SENT'
  | 'FAILED'
  | 'SKIPPED_PREFERENCE';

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
}

const MAX_LOG_ENTRIES = 200;
const MAX_RETRY_ATTEMPTS = 3;

const globalLogStore = globalThis as typeof globalThis & {
  __nexoEmailLogs?: EmailDeliveryLogEntry[];
};

const deliveryLogs: EmailDeliveryLogEntry[] = globalLogStore.__nexoEmailLogs ?? [];
globalLogStore.__nexoEmailLogs = deliveryLogs;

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
  variables: Record<string, string | undefined>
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

  const actionUrl = sanitizeSafeHref(variables.actionUrl || variables.portalUrl);
  const subject = interpolateTemplate(def.subjectTemplate, safePlain);

  const lines: string[] = [
    `Xin chào ${safeEscaped.recipientName || 'Quý khách'},`,
    def.descriptionVi,
  ];
  if (safeEscaped.referenceCode) lines.push(`Mã tham chiếu: <strong>${safeEscaped.referenceCode}</strong>`);
  if (safeEscaped.serviceName) lines.push(`Dịch vụ: <strong>${safeEscaped.serviceName}</strong>`);
  if (safeEscaped.amountLabel) lines.push(`Giá trị: <strong>${safeEscaped.amountLabel}</strong>`);
  if (safeEscaped.dueDate) lines.push(`Hạn gia hạn: <strong>${safeEscaped.dueDate}</strong>`);
  if (safeEscaped.summary) lines.push(safeEscaped.summary);

  const htmlBody = `<!doctype html>
<html lang="vi">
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
          Mở trung tâm quản lý
        </a>
      </p>
    </div>
    <div style="padding:14px 24px;background:#F7F9FC;border-top:1px solid #E4E7EC;font-size:11px;color:#667085;">
      NEXO ONE ASIA · https://nexoone.asia · Email tự động, vui lòng không trả lời trực tiếp nếu chưa bật Reply-To.
    </div>
  </div>
</body>
</html>`;

  const textBody = [
    'NEXO ONE ASIA',
    def.labelVi,
    '',
    `Xin chào ${safePlain.recipientName || 'Quý khách'},`,
    def.descriptionVi,
    safePlain.referenceCode ? `Mã tham chiếu: ${safePlain.referenceCode}` : '',
    safePlain.serviceName ? `Dịch vụ: ${safePlain.serviceName}` : '',
    safePlain.amountLabel ? `Giá trị: ${safePlain.amountLabel}` : '',
    safePlain.dueDate ? `Hạn gia hạn: ${safePlain.dueDate}` : '',
    safePlain.summary || '',
    '',
    `Liên kết: ${actionUrl}`,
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
}): Promise<EmailDispatchResult> {
  const def = getEmailTemplateByKey(input.templateKey);
  const logId = `emlog_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const attempt = Math.max(1, Math.min(MAX_RETRY_ATTEMPTS, input.attempt ?? 1));
  const recipientMasked = maskEmailAddress(input.toEmail);
  const cfg = getEmailProviderConfig();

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
