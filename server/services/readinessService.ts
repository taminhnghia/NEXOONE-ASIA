import crypto from 'node:crypto';
import {
  getPublicRuntimeConfig,
  getServerIntegrationBooleans,
  getServerPaymentFeatureFlags,
  isValidPayOsMerchantAccountNumber,
} from '../envConfig.js';
import { getFirebaseConfigStatus, isFirebaseOidcRequested, FIREBASE_OIDC_ENV_VARS } from '../lib/firebaseConfig.js';
import { probeSentryConfiguration, probeUpstashConnection, sendSafeSentryVerificationEvent } from '../lib/monitoring.js';
import { isCronSecretConfigured, SCHEDULED_JOB_REGISTRY } from './automationScheduler.js';
import {
  EMAIL_DNS_REQUIREMENTS,
  EMAIL_TEMPLATE_REGISTRY,
  getEmailProviderConfig,
  isResendWebhookSecretConfigured,
  probeEmailProviderConnection,
  VERIFIED_RESEND_DOMAIN,
} from './emailService.js';

export type ReadinessStatusLabel =
  | 'CONFIGURED'
  | 'OWNER_CONFIRMED'
  | 'VERIFIED'
  | 'IMPLEMENTED'
  | 'PARTIAL'
  | 'NOT_CONFIGURED'
  | 'OPTIONAL'
  | 'BLOCKED_OWNER_ACTION'
  | 'FAILED';

export type CommercialImpactLevel = 'BLOCKER' | 'RECOMMENDED' | 'OPTIONAL';

export type SafeTestKey =
  | 'vercel'
  | 'firebase_admin'
  | 'firestore_named_db'
  | 'firebase_auth'
  | 'payos'
  | 'webhook'
  | 'resend'
  | 'resend_inbound'
  | 'resend_webhook'
  | 'dns_https'
  | 'sentry'
  | 'upstash'
  | 'automation_scheduler'
  | 'einvoice'
  | 'domain_registrar'
  | 'backup_recovery'
  | 'legal_commercial'
  | 'facebook_oauth';

export interface ReadinessIntegrationItem {
  id: SafeTestKey;
  name: string;
  category: 'core' | 'database' | 'auth' | 'payments' | 'communications' | 'operations' | 'legal';
  status: ReadinessStatusLabel;
  requiredEnvVars: string[];
  missingEnvVars: string[];
  consoleUrl: string;
  instructions: string;
  stepsVi: string[];
  verificationResult: string;
  lastCheckedAt: string;
  safeTestKey: SafeTestKey;
  ownerAction: string;
  commercialImpact: CommercialImpactLevel;
  commercialBlocker: boolean;
}

export interface LaunchGateResult {
  gate: 'G16' | 'G17' | 'G18' | 'EMAIL' | 'LEGAL_TAX' | 'SECURITY' | 'OWNER';
  title: string;
  mandatory: boolean;
  status: ReadinessStatusLabel;
  blockerReason: string;
  verificationEvidence: string;
  lastCheckedAt: string;
  responsibleRole: string;
  requiredOwnerAction: string;
  blockingIssue: string;
  recommendedResolution: string;
}

export interface CommercialLaunchControl {
  canActivateCommercial: boolean;
  blockingGates: string[];
  summaryVi: string;
  gates: LaunchGateResult[];
}

export interface ProductionReadinessSummary {
  brand: string;
  version: string;
  repositoryUrl: string;
  vercelUrl: string;
  productionDomain: string;
  businessMode: string;
  seoPolicy: string;
  paymentLocks: Record<string, boolean>;
  checkedAt: string;
  counts: {
    total: number;
    verified: number;
    configured: number;
    implemented: number;
    partial: number;
    optional: number;
    blockedOwnerAction: number;
    notConfigured: number;
    failed: number;
    commercialBlockers: number;
  };
  integrations: ReadinessIntegrationItem[];
  emailSummary: {
    provider: string;
    configured: boolean;
    templateCount: number;
    dnsRecordCount: number;
  };
  launchControl: CommercialLaunchControl;
  gates: LaunchGateResult[];
}

function isEnvSet(name: string): boolean {
  const val = (process.env[name] || '').trim();
  if (!val) return false;
  const upper = val.toUpperCase();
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

function findMissingEnvVars(names: string[]): string[] {
  return names.filter((n) => !isEnvSet(n));
}

/**
 * Evaluates all 7 mandatory commercial launch gates.
 * Always fails closed: canActivateCommercial is strictly false if ANY mandatory gate != VERIFIED.
 */
export function evaluateCommercialLaunchGates(): CommercialLaunchControl {
  const ints = getServerIntegrationBooleans();
  const fbStatus = getFirebaseConfigStatus();
  const emailCfg = getEmailProviderConfig();

  const dbWarning =
    fbStatus.projectMismatchWarning ||
    fbStatus.databaseMismatchWarning ||
    fbStatus.invalidJsonWarning ||
    fbStatus.invalidPrivateKeyWarning;

  const checkedAt = new Date().toISOString();

  const gates: LaunchGateResult[] = [
    {
      gate: 'G16',
      title: 'Database Production Acceptance (Named Firestore DB)',
      mandatory: true,
      status: dbWarning
        ? 'FAILED'
        : ints.firebaseAdminConfigured
          ? 'CONFIGURED'
          : 'NOT_CONFIGURED',
      blockerReason: dbWarning
        ? dbWarning
        : ints.firebaseAdminConfigured
          ? 'Cần xác minh READ_VERIFIED trên /api/health?probe=db và duyệt deploy live rules/indexes.'
          : 'Thiếu cấu hình xác thực Firebase máy chủ trên Vercel Production (OIDC hoặc Service Account).',
      verificationEvidence: dbWarning
        ? `DATABASE_WARNING: ${dbWarning}`
        : ints.firebaseAdminConfigured
          ? `Admin SDK configured for ${fbStatus.expectedDatabaseId} (pending live READ_VERIFIED probe).`
          : 'No server-side Firebase Admin credentials detected in runtime.',
      lastCheckedAt: checkedAt,
      responsibleRole: 'Platform Engineering / Super Admin',
      requiredOwnerAction: 'Cấu hình OIDC hoặc Service Account với quyền giới hạn đúng FIREBASE_DATABASE_ID; duyệt deploy firestore.rules.',
      blockingIssue: dbWarning || (ints.firebaseAdminConfigured ? 'Chưa có bằng chứng READ_VERIFIED live.' : 'Chưa cấu hình xác thực Firebase máy chủ.'),
      recommendedResolution: 'Chạy /api/health?probe=db sau khi cấu hình OIDC hoặc Service Account; kiểm tra sao lưu theo chính sách hiện hành.',
    },
    {
      gate: 'G17',
      title: 'Live Deployment & Domain Acceptance (J01–J15 / A01–A15)',
      mandatory: true,
      status: 'NOT_CONFIGURED',
      blockerReason:
        'Cần push bản V6.3.1 lên GitHub/Vercel, xác nhận CI xanh (bun audit + 13 Emulator), nút Logout toàn portal hoạt động và redirect www -> apex (308).',
      verificationEvidence: 'Local build & smoke checks ready; live GitHub/Vercel production deployment proof pending.',
      lastCheckedAt: checkedAt,
      responsibleRole: 'Release Manager / DevOps',
      requiredOwnerAction: 'Push nhánh main lên GitHub, kiểm tra Vercel Production build xanh và xác nhận redirect www → apex (308).',
      blockingIssue: 'Chưa có biên bản kiểm chứng live sau khi deploy bản V6.3.1.',
      recommendedResolution: 'Chạy checklist J01–J15 / A01–A15 trên https://nexoone.asia và lưu URL deployment xanh.',
    },
    {
      gate: 'G18',
      title: 'PayOS & Live Payment Acceptance',
      mandatory: true,
      status: ints.payosConfigured ? 'OWNER_CONFIRMED' : 'NOT_CONFIGURED',
      blockerReason:
        'Chủ sở hữu báo cáo đã cấu hình PayOS; giữ PAYMENT_ENABLED=false và LIVE_PAYMENT_ENABLED=false cho tới khi đối chiếu độc lập đủ 4 biến PAYOS_*, webhook và biên bản nghiệm thu.',
      verificationEvidence: ints.payosConfigured
        ? '4 PAYOS_* env vars present; live webhook & small-value reconciliation evidence still pending.'
        : 'PayOS env vars not detected in current runtime; owner reported configuring on Vercel.',
      lastCheckedAt: checkedAt,
      responsibleRole: 'Finance Lead / Super Admin',
      requiredOwnerAction: 'Đối chiếu 4 biến PAYOS_*, đăng ký webhook HTTPS và nghiệm thu 1 giao dịch thật giá trị nhỏ có biên bản.',
      blockingIssue: 'Chưa đối chiếu độc lập giao dịch live & webhook PayOS (OWNER_CONFIRMED ≠ VERIFIED).',
      recommendedResolution: 'Giữ PAYMENT_ENABLED=false / LIVE_PAYMENT_ENABLED=false cho đến khi hoàn tất đối soát và ký biên bản G18.',
    },
    {
      gate: 'EMAIL',
      title: `Transactional Email Acceptance (Resend ${VERIFIED_RESEND_DOMAIN} + Webhook)`,
      mandatory: true,
      status: emailCfg.configured ? 'OWNER_CONFIRMED' : 'NOT_CONFIGURED',
      blockerReason: emailCfg.configured
        ? `Chủ sở hữu đã xác minh ${VERIFIED_RESEND_DOMAIN}. Chạy Safe Test Resend & cấu hình RESEND_WEBHOOK_SECRET để nghiệm thu độc lập.`
        : `Chưa nạp EMAIL_PROVIDER_API_KEY và EMAIL_FROM (khuyến nghị noreply@${VERIFIED_RESEND_DOMAIN}) trên Vercel.`,
      verificationEvidence: emailCfg.configured
        ? `EMAIL_PROVIDER=${emailCfg.provider}; domain=${VERIFIED_RESEND_DOMAIN}; webhookSecret=${isResendWebhookSecretConfigured() ? 'CONFIGURED' : 'MISSING'}.`
        : `Verified domain reported by owner (${VERIFIED_RESEND_DOMAIN}), API key not visible in current runtime.`,
      lastCheckedAt: checkedAt,
      responsibleRole: 'Operations / Super Admin',
      requiredOwnerAction: `Chạy Safe Test Resend cho ${VERIFIED_RESEND_DOMAIN} và bổ sung RESEND_WEBHOOK_SECRET trên Vercel.`,
      blockingIssue: isResendWebhookSecretConfigured()
        ? 'Chưa có bằng chứng gửi/nhận email live và sự kiện webhook thực tế.'
        : 'Thiếu RESEND_WEBHOOK_SECRET để xác thực chữ ký Svix.',
      recommendedResolution: 'Đăng ký Resend Webhook về /api/ops?action=email_webhook&provider=resend và kiểm tra 1 email thử nghiệm nội bộ.',
    },
    {
      gate: 'LEGAL_TAX',
      title: 'Legal, Privacy & E-Invoice / VAT Approval',
      mandatory: true,
      status: ints.einvoiceConfigured ? 'CONFIGURED' : 'NOT_CONFIGURED',
      blockerReason:
        'Cần luật sư rà soát điều khoản/bảo mật/hoàn tiền và kế toán duyệt VAT + nhà cung cấp hóa đơn điện tử.',
      verificationEvidence: ints.einvoiceConfigured
        ? 'EINVOICE_PROVIDER_API_KEY present; signed legal/VAT approval record pending.'
        : 'E-invoice provider API key missing; legal/tax sign-off not yet recorded.',
      lastCheckedAt: checkedAt,
      responsibleRole: 'Legal & Accounting',
      requiredOwnerAction: 'Duyệt /terms, /privacy, /refund-policy, /sla và ký hợp đồng hóa đơn điện tử VAT.',
      blockingIssue: 'Thiếu phê duyệt pháp lý (NĐ 13/2023/NĐ-CP) & cấu hình hóa đơn điện tử.',
      recommendedResolution: 'Hoàn tất rà soát hợp đồng mẫu, lưu bản phê duyệt của luật sư/kế toán và nạp EINVOICE_PROVIDER_API_KEY.',
    },
    {
      gate: 'SECURITY',
      title: 'Security & Signing Secrets Acceptance',
      mandatory: true,
      status: ints.sessionSecretConfigured ? 'CONFIGURED' : 'NOT_CONFIGURED',
      blockerReason: ints.sessionSecretConfigured
        ? 'Khóa ký đã có & Firestore Distributed Protection Engine đã tích hợp sẵn (Upstash Redis là tùy chọn). Cần xác nhận bun audit CI & Sentry event thực tế.'
        : 'Thiếu SESSION_SECRET / ORDER_RECEIPT_SECRET trên Vercel Production.',
      verificationEvidence: `sessionSecret=${ints.sessionSecretConfigured}; sentry=${ints.sentryConfigured}; legacyEmailFallback=${(process.env.LEGACY_EMAIL_SUPER_ADMIN_FALLBACK || 'true') !== 'false' ? 'ENABLED_MIGRATION' : 'DISABLED'}.`,
      lastCheckedAt: checkedAt,
      responsibleRole: 'Security Lead / Super Admin',
      requiredOwnerAction: 'Gán custom claim super_admin:true cho tài khoản owner, kiểm tra bun audit CI và gửi thử Safe Test Sentry.',
      blockingIssue: ints.sessionSecretConfigured
        ? 'Chưa hoàn tất chuyển đổi custom claims hoàn toàn và xác nhận Sentry event live.'
        : 'Thiếu SESSION_SECRET / ORDER_RECEIPT_SECRET trên Vercel Production.',
      recommendedResolution: 'Sinh khóa HMAC 32 bytes, gán Firebase custom claims, sau đó đặt LEGACY_EMAIL_SUPER_ADMIN_FALLBACK=false.',
    },
    {
      gate: 'OWNER',
      title: 'Explicit Owner Launch Approval',
      mandatory: true,
      status: 'NOT_CONFIGURED',
      blockerReason:
        'Chủ sở hữu chỉ ký duyệt chuyển BUSINESS_MODE=commercial sau khi toàn bộ 6 cổng trên đạt VERIFIED.',
      verificationEvidence: 'Pending signed owner decision via /api/ops?action=commercial_approval after all 6 prior gates are VERIFIED.',
      lastCheckedAt: checkedAt,
      responsibleRole: 'Business Owner / Super Admin',
      requiredOwnerAction: 'Chỉ phê duyệt chuyển sang BUSINESS_MODE=commercial khi 6/6 cổng kỹ thuật & pháp lý đạt VERIFIED.',
      blockingIssue: 'Khóa an toàn thương mại đang bật (fail-closed) theo chính sách V6.3.1.',
      recommendedResolution: 'Thực hiện quy trình mở bán 8 bước tại /admin/commercial-launch và lưu audit log phê duyệt.',
    },
  ];

  const blockingGates = gates
    .filter((g) => g.mandatory && g.status !== 'VERIFIED')
    .map((g) => g.gate);

  return {
    canActivateCommercial: blockingGates.length === 0,
    blockingGates,
    summaryVi:
      blockingGates.length === 0
        ? 'Tất cả cổng nghiệm thu bắt buộc đã đạt VERIFIED.'
        : `Đang khóa chế độ Pre-Commercial (${blockingGates.length}/${gates.length} cổng chưa hoàn tất: ${blockingGates.join(', ')}).`,
    gates,
  };
}

export interface ControlledLaunchStep {
  step: number;
  titleVi: string;
  descriptionVi: string;
  automated: boolean;
}

export const CONTROLLED_LAUNCH_STEPS: ReadonlyArray<ControlledLaunchStep> = [
  { step: 1, titleVi: 'Kiểm định 7 cổng bắt buộc', descriptionVi: 'Đối chiếu G16, G17, G18, EMAIL, LEGAL_TAX, SECURITY, OWNER.', automated: true },
  { step: 2, titleVi: 'Hiển thị blocker còn mở', descriptionVi: 'Liệt kê minh bạch mọi hạng mục chưa đạt VERIFIED (không bỏ qua).', automated: true },
  { step: 3, titleVi: 'Xem trước tác động mở bán', descriptionVi: 'Hiển thị thay đổi BUSINESS_MODE, SEO indexing và các cờ thanh toán.', automated: true },
  { step: 4, titleVi: 'Xác nhận bởi Super Admin', descriptionVi: 'Chỉ chủ sở hữu email đã xác thực mới được gửi yêu cầu phê duyệt.', automated: true },
  { step: 5, titleVi: 'Ghi nhật ký phê duyệt & bằng chứng', descriptionVi: 'Lưu audit log bất biến về quyết định và thời điểm phê duyệt.', automated: true },
  { step: 6, titleVi: 'Áp dụng biến môi trường trên Vercel', descriptionVi: 'Hệ thống sinh hướng dẫn thủ công chính xác; KHÔNG tự ý ghi đè env production.', automated: false },
  { step: 7, titleVi: 'Kiểm tra sức khỏe sau kích hoạt', descriptionVi: 'Chạy /api/health, /api/health?probe=db, webhook & Sentry sau redeploy.', automated: false },
  { step: 8, titleVi: 'Sẵn sàng Rollback khẩn cấp', descriptionVi: 'Đặt lại BUSINESS_MODE=precommercial hoặc maintenance và tắt cờ thanh toán.', automated: false },
];

export interface OwnerApprovalEntry {
  id: string;
  actorEmail: string;
  targetMode: string;
  decision: 'APPROVED_PILOT' | 'REQUEST_COMMERCIAL' | 'EMERGENCY_ROLLBACK';
  note: string;
  blockingGatesAtTime: string[];
  createdAt: string;
}

const gLaunch = globalThis as typeof globalThis & {
  __nexoOwnerApprovalHistory?: OwnerApprovalEntry[];
};
const ownerApprovalHistory: OwnerApprovalEntry[] = gLaunch.__nexoOwnerApprovalHistory ?? [];
gLaunch.__nexoOwnerApprovalHistory = ownerApprovalHistory;

export function getCommercialApprovalHistory(): OwnerApprovalEntry[] {
  return ownerApprovalHistory.slice(0, 30);
}

export function recordCommercialApprovalDecision(input: {
  actorEmail: string;
  targetMode: string;
  decision: OwnerApprovalEntry['decision'];
  note: string;
}): {
  ok: boolean;
  entry: OwnerApprovalEntry;
  blocked: boolean;
  blockingGates: string[];
  manualVercelInstructions: string[];
} {
  const control = evaluateCommercialLaunchGates();
  const isCommercialRequest = input.decision === 'REQUEST_COMMERCIAL' || input.targetMode === 'commercial';
  const blocked = isCommercialRequest && !control.canActivateCommercial;

  const entry: OwnerApprovalEntry = {
    id: `apr_${Date.now()}`,
    actorEmail: input.actorEmail,
    targetMode: input.targetMode,
    decision: input.decision,
    note: input.note.slice(0, 400),
    blockingGatesAtTime: control.blockingGates,
    createdAt: new Date().toISOString(),
  };
  ownerApprovalHistory.unshift(entry);
  if (ownerApprovalHistory.length > 50) ownerApprovalHistory.length = 50;

  const manualVercelInstructions =
    input.decision === 'EMERGENCY_ROLLBACK'
      ? [
          'Trên Vercel → Environment Variables: đặt BUSINESS_MODE=precommercial (hoặc maintenance).',
          'Đặt PAYMENT_ENABLED=false, LIVE_PAYMENT_ENABLED=false, AUTO_REFUND_ENABLED=false, REAL_PAYOUT_ENABLED=false, AUTO_SETTLEMENT_ENABLED=false.',
          'Redeploy hoặc Promote lại bản deployment ổn định gần nhất.',
        ]
      : blocked
        ? [
            `Chưa thể kích hoạt commercial do còn ${control.blockingGates.length} cổng chặn: ${control.blockingGates.join(', ')}.`,
            'Hoàn tất xác minh độc lập từng cổng và giữ nguyên BUSINESS_MODE=precommercial trên Vercel.',
          ]
        : [
            'Trên Vercel → Environment Variables: đặt BUSINESS_MODE=commercial theo từng giai đoạn.',
            'Chỉ bật PAYMENT_ENABLED=true & LIVE_PAYMENT_ENABLED=true sau khi xác nhận đối soát đơn thật giá trị nhỏ.',
            'Redeploy và chạy ngay kiểm tra /api/health, webhook PayOS/Resend và Sentry.',
          ];

  return {
    ok: !blocked,
    entry,
    blocked,
    blockingGates: control.blockingGates,
    manualVercelInstructions,
  };
}

/**
 * Generates the 12-card Owner Action Center payload for /admin/production-readiness.
 * SECURITY CONTRACT: Never returns secret values, API keys, tokens, or private keys.
 */
export function buildProductionReadinessSummary(): ProductionReadinessSummary {
  const cfg = getPublicRuntimeConfig();
  const ints = getServerIntegrationBooleans();
  const payFlags = getServerPaymentFeatureFlags();
  const fbStatus = getFirebaseConfigStatus();
  const emailCfg = getEmailProviderConfig();
  const checkedAt = cfg.checkedAt;

  const dbWarning =
    fbStatus.projectMismatchWarning ||
    fbStatus.databaseMismatchWarning ||
    fbStatus.invalidJsonWarning ||
    fbStatus.invalidPrivateKeyWarning;

  const fbAdminVars = isFirebaseOidcRequested()
    ? [...FIREBASE_OIDC_ENV_VARS]
    : ['FIREBASE_SERVICE_ACCOUNT_JSON'];
  const fbAdminMissing = ints.firebaseAdminConfigured ? [] : findMissingEnvVars(fbAdminVars);

  const integrations: ReadinessIntegrationItem[] = [
    {
      id: 'vercel',
      name: 'Vercel Hosting & Serverless API (<=12)',
      category: 'core',
      status: 'PARTIAL',
      requiredEnvVars: ['APP_ENV', 'BUSINESS_MODE', 'APP_URL', 'OFFICIAL_SITE_URL', 'VERCEL_FALLBACK_URL'],
      missingEnvVars: findMissingEnvVars(['APP_ENV', 'BUSINESS_MODE', 'APP_URL', 'OFFICIAL_SITE_URL', 'VERCEL_FALLBACK_URL']),
      consoleUrl: 'https://vercel.com/dashboard',
      instructions: 'Liên kết repo NEXOONE-ASIA, Node.js >=22, esbuild ^0.28.0 và <=12 file trong /api.',
      stepsVi: [
        'Push commit V6.3.1 lên nhánh main của taminhnghia/NEXOONE-ASIA.',
        'Kiểm tra Vercel Settings → Node.js Version = 22.x (khớp package.json engines).',
        'Xác nhận build thành công bằng npm install && npm run build (không cần --legacy-peer-deps).',
        'Gọi lại https://nexoone.asia/api/health xác nhận HTTP 200 (hết FUNCTION_INVOCATION_FAILED).',
      ],
      verificationResult: `Runtime=${cfg.runtime} · Version=${cfg.version} · API Budget=12/12`,
      lastCheckedAt: checkedAt,
      safeTestKey: 'vercel',
      ownerAction: 'Push V6.3.1 và xác minh log deploy Vercel.',
      commercialImpact: 'BLOCKER',
      commercialBlocker: true,
    },
    {
      id: 'firebase_admin',
      name: 'Firebase Admin SDK (G16)',
      category: 'database',
      status: dbWarning ? 'FAILED' : ints.firebaseAdminConfigured ? 'PARTIAL' : 'BLOCKED_OWNER_ACTION',
      requiredEnvVars: fbAdminVars,
      missingEnvVars: fbAdminMissing,
      consoleUrl: `https://console.firebase.google.com/project/${fbStatus.projectId || 'aqueous-zephyr-v4cnq'}/settings/serviceaccounts/adminsdk`,
      instructions: 'Ưu tiên OIDC không dùng private key; chỉ cấp roles/datastore.user với điều kiện đúng database NEXO ONE.',
      stepsVi: [
        'Thiết lập Google Cloud Workload Identity Federation giới hạn Vercel NEXO ONE Production.',
        'Gắn service account riêng với Cloud Datastore User giới hạn đúng database.',
        'Cấu hình FIREBASE_AUTH_MODE=oidc và các biến định danh GCP trên Vercel Production.' ,
        'Redeploy và bấm nút Kiểm tra kết nối an toàn để xác nhận READ_VERIFIED.',
      ],
      verificationResult: dbWarning
        ? dbWarning
        : ints.firebaseAdminConfigured
          ? 'Đã phát hiện biến môi trường Admin SDK; cần chạy probe đọc.'
          : 'Chưa cấu hình xác thực Firebase máy chủ.',
      lastCheckedAt: checkedAt,
      safeTestKey: 'firebase_admin',
      ownerAction: 'Kiểm tra cấu hình OIDC hoặc Service Account trên Vercel Production.',
      commercialImpact: 'BLOCKER',
      commercialBlocker: true,
    },
    {
      id: 'firestore_named_db',
      name: 'Firestore Named Database & Rules',
      category: 'database',
      status: fbStatus.databaseMismatchWarning ? 'FAILED' : 'PARTIAL',
      requiredEnvVars: ['FIREBASE_DATABASE_ID'],
      missingEnvVars: findMissingEnvVars(['FIREBASE_DATABASE_ID']),
      consoleUrl: `https://console.firebase.google.com/project/${fbStatus.projectId || 'aqueous-zephyr-v4cnq'}/firestore`,
      instructions: 'Khớp đúng tên named database với firebase-applet-config.json và firebase.json.',
      stepsVi: [
        `Đặt FIREBASE_DATABASE_ID=${fbStatus.expectedDatabaseId} trên Vercel Production.`,
        'Sao lưu firestore.rules hiện tại trước khi thay đổi production.',
        'Rà soát diff giữa firestore.rules và DRAFT_firestore.rules rồi duyệt triển khai.',
        'Bật Scheduled Backups / PITR trên Google Cloud trước khi mở bán.',
      ],
      verificationResult: `Project=${fbStatus.projectId || 'unknown'} · ExpectedDB=${fbStatus.expectedDatabaseId}`,
      lastCheckedAt: checkedAt,
      safeTestKey: 'firestore_named_db',
      ownerAction: 'Đặt đúng FIREBASE_DATABASE_ID và duyệt triển khai indexes/backups.',
      commercialImpact: 'BLOCKER',
      commercialBlocker: true,
    },
    {
      id: 'firebase_auth',
      name: 'Firebase Authentication (Google & Email)',
      category: 'auth',
      status: 'PARTIAL',
      requiredEnvVars: ['SESSION_SECRET', 'ORDER_RECEIPT_SECRET'],
      missingEnvVars: findMissingEnvVars(['SESSION_SECRET', 'ORDER_RECEIPT_SECRET']),
      consoleUrl: `https://console.firebase.google.com/project/${fbStatus.projectId || 'aqueous-zephyr-v4cnq'}/authentication/settings`,
      instructions: 'Bật Google Sign-In, thêm Authorized Domains và cấu hình khóa ký HMAC.',
      stepsVi: [
        'Mở Authentication → Settings → Authorized domains trên Firebase Console.',
        'Thêm: nexoone.asia, www.nexoone.asia, nexoone-asia.vercel.app.',
        'Nếu dùng đăng nhập Email/Mật khẩu, bật thêm provider Email/Password.',
        'Sinh SESSION_SECRET và ORDER_RECEIPT_SECRET bằng openssl rand -hex 32 trên Vercel.',
      ],
      verificationResult: `canVerifyIdTokens=${fbStatus.canVerifyIdTokens} · sessionSigning=${cfg.integrations.sessionSigning}`,
      lastCheckedAt: checkedAt,
      safeTestKey: 'firebase_auth',
      ownerAction: 'Xác nhận Authorized Domains và thiết lập SESSION_SECRET / ORDER_RECEIPT_SECRET.',
      commercialImpact: 'BLOCKER',
      commercialBlocker: true,
    },
    {
      id: 'payos',
      name: 'PayOS Payment Gateway (G18)',
      category: 'payments',
      status: ints.payosConfigured ? 'PARTIAL' : 'BLOCKED_OWNER_ACTION',
      requiredEnvVars: [
        'PAYOS_CLIENT_ID',
        'PAYOS_API_KEY',
        'PAYOS_CHECKSUM_KEY',
        'PAYOS_MERCHANT_ACCOUNT_NUMBER',
        'WEBHOOK_SIGNING_SECRET',
      ],
      missingEnvVars: findMissingEnvVars([
        'PAYOS_CLIENT_ID',
        'PAYOS_API_KEY',
        'PAYOS_CHECKSUM_KEY',
        'PAYOS_MERCHANT_ACCOUNT_NUMBER',
        'WEBHOOK_SIGNING_SECRET',
      ]),
      consoleUrl: 'https://my.payos.vn',
      instructions: 'Đủ 4 biến PAYOS_* (không chấp nhận fallback COMPANY_BANK_ACCOUNT) và khóa cờ cho tới khi pass G18.',
      stepsVi: [
        'Hoàn tất KYC doanh nghiệp trên PayOS và tạo kênh thanh toán chính thức.',
        'Cấu hình đủ 4 biến PAYOS_* + WEBHOOK_SIGNING_SECRET trên Vercel Production.',
        'Đăng ký webhook: https://nexoone.asia/api/ops?action=payment_webhook&provider=payos.',
        'Chạy kiểm thử giao dịch thật giá trị nhỏ có chủ sở hữu phê duyệt trước khi mở live.',
      ],
      verificationResult: `Configured=${ints.payosConfigured} · LIVE_PAYMENT_ENABLED=${payFlags.LIVE_PAYMENT_ENABLED}`,
      lastCheckedAt: checkedAt,
      safeTestKey: 'payos',
      ownerAction: 'Hoàn tất KYC, thêm 4 biến PAYOS_* và giữ các cờ thanh toán = false.',
      commercialImpact: 'BLOCKER',
      commercialBlocker: true,
    },
    {
      id: 'resend',
      name: 'Resend Sending (mail.nexoone.asia)',
      category: 'communications',
      status: emailCfg.configured ? 'PARTIAL' : 'NOT_CONFIGURED',
      requiredEnvVars: ['EMAIL_PROVIDER', 'EMAIL_PROVIDER_API_KEY', 'EMAIL_FROM', 'EMAIL_REPLY_TO'],
      missingEnvVars: findMissingEnvVars(['EMAIL_PROVIDER_API_KEY', 'EMAIL_FROM']),
      consoleUrl: 'https://resend.com/domains',
      instructions: `Chủ sở hữu đã xác minh subdomain ${VERIFIED_RESEND_DOMAIN}. Khuyến nghị EMAIL_FROM="NEXO ONE ASIA <noreply@${VERIFIED_RESEND_DOMAIN}>" và dùng hộp thư thực cho EMAIL_REPLY_TO.`,
      stepsVi: [
        `Giữ nguyên cấu hình domain đã xác minh ${VERIFIED_RESEND_DOMAIN} trên Resend Console.`,
        'Tạo API key chỉ quyền Sending access và lưu vào EMAIL_PROVIDER_API_KEY trên Vercel.',
        `Đặt EMAIL_PROVIDER=resend và EMAIL_FROM="NEXO ONE ASIA <noreply@${VERIFIED_RESEND_DOMAIN}>".`,
        'Bấm Kiểm tra kết nối an toàn (chỉ đọc GET /domains) để xác nhận độc lập.',
      ],
      verificationResult: `VerifiedDomain=${VERIFIED_RESEND_DOMAIN} (owner-reported) · Provider=${emailCfg.provider} · Templates=${EMAIL_TEMPLATE_REGISTRY.length}`,
      lastCheckedAt: checkedAt,
      safeTestKey: 'resend',
      ownerAction: `Nạp EMAIL_PROVIDER_API_KEY và EMAIL_FROM=${VERIFIED_RESEND_DOMAIN} rồi chạy Safe Test.`,
      commercialImpact: 'BLOCKER',
      commercialBlocker: true,
    },
    {
      id: 'resend_inbound',
      name: 'Resend Inbound Email Processing',
      category: 'communications',
      status: isResendWebhookSecretConfigured() && emailCfg.configured ? 'PARTIAL' : 'NOT_CONFIGURED',
      requiredEnvVars: ['RESEND_WEBHOOK_SECRET', 'EMAIL_PROVIDER_API_KEY'],
      missingEnvVars: findMissingEnvVars(['RESEND_WEBHOOK_SECRET', 'EMAIL_PROVIDER_API_KEY']),
      consoleUrl: 'https://resend.com/emails',
      instructions: 'Tiếp nhận email.received, lọc an toàn tệp đính kèm (.exe/.js/.html/.svg bị chặn, tối đa 10 MB), gắn luồng hội thoại & ticket.',
      stepsVi: [
        `Kích hoạt Inbound Receiving trên Resend cho địa chỉ thuộc ${VERIFIED_RESEND_DOMAIN}.`,
        'Đảm bảo quyền API key phù hợp cho sending & đọc nội dung inbound (không cấp quyền dư thừa).',
        'Cấu hình event email.received trỏ về webhook /api/ops?action=email_webhook&provider=resend.',
      ],
      verificationResult: `AttachmentGuard=ACTIVE · WebhookSecret=${isResendWebhookSecretConfigured() ? 'configured_unverified' : 'missing'}`,
      lastCheckedAt: checkedAt,
      safeTestKey: 'resend_inbound',
      ownerAction: 'Bật Resend Inbound và xác nhận sự kiện email.received thực tế.',
      commercialImpact: 'RECOMMENDED',
      commercialBlocker: false,
    },
    {
      id: 'resend_webhook',
      name: 'Resend Webhook (Svix HMAC & Dedup)',
      category: 'communications',
      status: isResendWebhookSecretConfigured() ? 'PARTIAL' : 'NOT_CONFIGURED',
      requiredEnvVars: ['RESEND_WEBHOOK_SECRET'],
      missingEnvVars: findMissingEnvVars(['RESEND_WEBHOOK_SECRET']),
      consoleUrl: 'https://resend.com/webhooks',
      instructions: 'Endpoint: https://nexoone.asia/api/ops?action=email_webhook&provider=resend — xác thực chữ ký Svix trên raw body, chống replay ±5 phút, dedup bền vững.',
      stepsVi: [
        'Mở Resend Console → Webhooks → Add Webhook.',
        'Dán URL: https://nexoone.asia/api/ops?action=email_webhook&provider=resend.',
        'Chọn 9 sự kiện: sent, delivered, delivery_delayed, bounced, complained, failed, opened, clicked, received.',
        'Lưu Signing Secret (whsec_...) vào RESEND_WEBHOOK_SECRET trên Vercel Production.',
      ],
      verificationResult: `EventsSupported=9 · Secret=${isResendWebhookSecretConfigured() ? 'configured_unverified' : 'missing'}`,
      lastCheckedAt: checkedAt,
      safeTestKey: 'resend_webhook',
      ownerAction: 'Đăng ký Resend Webhook và lưu RESEND_WEBHOOK_SECRET trên Vercel.',
      commercialImpact: 'RECOMMENDED',
      commercialBlocker: false,
    },
    {
      id: 'automation_scheduler',
      name: 'Automation Scheduler (Vercel Cron & 10 Jobs)',
      category: 'operations',
      status: isCronSecretConfigured() ? 'PARTIAL' : 'NOT_CONFIGURED',
      requiredEnvVars: ['CRON_SECRET'],
      missingEnvVars: findMissingEnvVars(['CRON_SECRET']),
      consoleUrl: 'https://vercel.com/dashboard',
      instructions: 'Chạy hằng ngày 02:00 UTC (tương thích Vercel Hobby) qua /api/ops?action=automation_cron với Bearer CRON_SECRET và khóa phân tán.',
      stepsVi: [
        'Sinh CRON_SECRET bằng openssl rand -hex 32 và lưu vào Vercel Production Environment Variables.',
        'Xác nhận mục crons trong vercel.json trỏ tới /api/ops?action=automation_cron.',
        'Không tự chạy hành động tài chính khi BUSINESS_MODE=precommercial.',
      ],
      verificationResult: `Jobs=${SCHEDULED_JOB_REGISTRY.length} · CronSecret=${isCronSecretConfigured() ? 'configured_unverified' : 'missing'}`,
      lastCheckedAt: checkedAt,
      safeTestKey: 'automation_scheduler',
      ownerAction: 'Thêm CRON_SECRET trên Vercel Production để xác thực Vercel Cron.',
      commercialImpact: 'RECOMMENDED',
      commercialBlocker: false,
    },
    {
      id: 'dns_https',
      name: 'DNS, HTTPS & Canonical Redirect',
      category: 'core',
      status: 'PARTIAL',
      requiredEnvVars: ['OFFICIAL_SITE_URL', 'VERCEL_FALLBACK_URL'],
      missingEnvVars: findMissingEnvVars(['OFFICIAL_SITE_URL', 'VERCEL_FALLBACK_URL']),
      consoleUrl: 'https://vercel.com/dashboard',
      instructions: 'Kiểm tra HTTPS hợp lệ trên nexoone.asia, redirect 308 từ www.nexoone.asia về apex và giữ noindex.',
      stepsVi: [
        'Trong Vercel → Domains, cấu hình www.nexoone.asia chuyển hướng vĩnh viễn (308) sang nexoone.asia.',
        'Xác nhận SSL chứng chỉ hợp lệ cho cả apex và www.',
        'Kiểm tra HTML trả về vẫn giữ <meta name="robots" content="noindex, nofollow" />.',
      ],
      verificationResult: `Official=${cfg.officialSiteUrl} · SEO=${cfg.allowSeoIndexing ? 'index,follow' : 'noindex,nofollow'}`,
      lastCheckedAt: checkedAt,
      safeTestKey: 'dns_https',
      ownerAction: 'Bật redirect www → nexoone.asia trên Vercel Domains.',
      commercialImpact: 'BLOCKER',
      commercialBlocker: true,
    },
    {
      id: 'sentry',
      name: 'Sentry Error Monitoring',
      category: 'operations',
      status: ints.sentryConfigured ? 'CONFIGURED' : 'NOT_CONFIGURED',
      requiredEnvVars: ['SENTRY_DSN'],
      missingEnvVars: findMissingEnvVars(['SENTRY_DSN']),
      consoleUrl: 'https://sentry.io',
      instructions: 'Giám sát lỗi backend/serverless qua Sentry HTTP Store API (thuần Node.js, lọc secret & PII, release nexo-one-asia@6.3.1).',
      stepsVi: [
        'Owner đã thêm SENTRY_DSN trên Vercel Production (chỉ dùng phía máy chủ, không thêm VITE_ prefix).',
        'Chạy nút Kiểm tra an toàn để gửi event info thử nghiệm (không PII/secret) tới Sentry Store API.',
        'Xác nhận event hiển thị trên Sentry Dashboard trước khi đánh dấu VERIFIED.',
      ],
      verificationResult: `Status=${ints.sentryConfigured ? 'configured_pending_live_event' : 'not_configured'}`,
      lastCheckedAt: checkedAt,
      safeTestKey: 'sentry',
      ownerAction: 'Chạy Safe Test và xác nhận event hiển thị trên Sentry Dashboard.',
      commercialImpact: 'RECOMMENDED',
      commercialBlocker: false,
    },
    {
      id: 'upstash',
      name: 'Upstash Redis (Optional Accelerator)',
      category: 'operations',
      status: ints.redisRateLimitConfigured ? 'CONFIGURED' : 'OPTIONAL',
      requiredEnvVars: ['UPSTASH_REDIS_REST_URL', 'UPSTASH_REDIS_REST_TOKEN'],
      missingEnvVars: findMissingEnvVars(['UPSTASH_REDIS_REST_URL', 'UPSTASH_REDIS_REST_TOKEN']),
      consoleUrl: 'https://console.upstash.com',
      instructions: 'Tùy chọn tăng tốc sau này. Trong V6.3.1, hệ thống dùng Firestore Distributed Protection Engine (rate limit nguyên tử, lock, lease, idempotency, dedup) không cần thẻ tín dụng Upstash.',
      stepsVi: [
        'Không bắt buộc cấu hình để mở bán thương mại giai đoạn đầu.',
        'Khi lưu lượng tăng cao, có thể tạo database Redis trên Upstash và thêm REST URL/Token.',
        'Hệ thống sẽ tự động ưu tiên Upstash Redis khi cấu hình, giữ Firestore cho khóa tài chính.',
      ],
      verificationResult: `Mode=${ints.redisRateLimitConfigured ? 'upstash_redis' : 'firestore_protection_engine'}`,
      lastCheckedAt: checkedAt,
      safeTestKey: 'upstash',
      ownerAction: 'Tùy chọn mở rộng khi lưu lượng lớn (không chặn go-live).',
      commercialImpact: 'OPTIONAL',
      commercialBlocker: false,
    },
    {
      id: 'einvoice',
      name: 'Electronic Invoice & Tax (VAT)',
      category: 'legal',
      status: ints.einvoiceConfigured ? 'PARTIAL' : 'BLOCKED_OWNER_ACTION',
      requiredEnvVars: ['EINVOICE_PROVIDER_API_KEY'],
      missingEnvVars: findMissingEnvVars(['EINVOICE_PROVIDER_API_KEY']),
      consoleUrl: 'https://nexoone.asia/admin/finance',
      instructions: 'Kết nối nhà cung cấp hóa đơn điện tử hợp lệ tại Việt Nam và rà soát kế toán/thuế.',
      stepsVi: [
        'Ký hợp đồng với đơn vị hóa đơn điện tử (VNPT/Viettel/MISA/FPT...).',
        'Rà soát mẫu hóa đơn GTGT và quy trình xuất/điều chỉnh/hủy với kế toán.',
        'Thêm API key vào EINVOICE_PROVIDER_API_KEY trên Vercel khi sẵn sàng.',
      ],
      verificationResult: `Configured=${ints.einvoiceConfigured}`,
      lastCheckedAt: checkedAt,
      safeTestKey: 'einvoice',
      ownerAction: 'Hoàn tất hợp đồng & rà soát thuế/hóa đơn GTGT.',
      commercialImpact: 'BLOCKER',
      commercialBlocker: true,
    },
    {
      id: 'domain_registrar',
      name: 'Domain Registrar API (Auto Provisioning)',
      category: 'operations',
      status: ints.registrarConfigured ? 'PARTIAL' : 'NOT_CONFIGURED',
      requiredEnvVars: ['DOMAIN_REGISTRAR_API_KEY', 'DOMAIN_REGISTRAR_ENDPOINT'],
      missingEnvVars: findMissingEnvVars(['DOMAIN_REGISTRAR_API_KEY', 'DOMAIN_REGISTRAR_ENDPOINT']),
      consoleUrl: 'https://nexoone.asia/admin/integrations',
      instructions: 'Tra cứu tên miền (RDAP/DoH) đang chạy LIVE; đăng ký tự động dùng fallback thủ công.',
      stepsVi: [
        'Ký hợp đồng đại lý tên miền khi có nhu cầu tự động hóa cấp phát.',
        'Cấu hình DOMAIN_REGISTRAR_API_KEY và DOMAIN_REGISTRAR_ENDPOINT trên Vercel.',
        'Trước đó vẫn xử lý đơn tên miền qua quy trình thủ công trong Admin Console.',
      ],
      verificationResult: 'Domain Lookup: LIVE (RDAP + DoH). Provisioning: Manual fallback.',
      lastCheckedAt: checkedAt,
      safeTestKey: 'domain_registrar',
      ownerAction: 'Tùy chọn; có thể dùng quy trình thủ công ở giai đoạn đầu.',
      commercialImpact: 'OPTIONAL',
      commercialBlocker: false,
    },
    {
      id: 'facebook_oauth',
      name: 'Facebook OAuth 2.0 Login',
      category: 'auth',
      status: ints.facebookOauthConfigured ? 'PARTIAL' : 'NOT_CONFIGURED',
      requiredEnvVars: ['FACEBOOK_CLIENT_ID', 'FACEBOOK_CLIENT_SECRET', 'SESSION_SECRET'],
      missingEnvVars: findMissingEnvVars(['FACEBOOK_CLIENT_ID', 'FACEBOOK_CLIENT_SECRET', 'SESSION_SECRET']),
      consoleUrl: 'https://developers.facebook.com/apps/',
      instructions: 'Tùy chọn bổ sung bên cạnh Google Sign-In; cookie HMAC HttpOnly; Secure; SameSite=None; Partitioned.',
      stepsVi: [
        'Tạo ứng dụng tại Meta for Developers và bật Facebook Login.',
        'Thêm Valid OAuth Redirect URI: https://nexoone.asia/auth/callback.',
        'Lưu FACEBOOK_CLIENT_ID và FACEBOOK_CLIENT_SECRET trên Vercel Production.',
      ],
      verificationResult: `Configured=${ints.facebookOauthConfigured}`,
      lastCheckedAt: checkedAt,
      safeTestKey: 'facebook_oauth',
      ownerAction: 'Tùy chọn; cấu hình nếu cần mở đăng nhập bằng Facebook.',
      commercialImpact: 'OPTIONAL',
      commercialBlocker: false,
    },
    {
      id: 'webhook',
      name: 'Payment Webhook Security (HMAC & Idempotency)',
      category: 'payments',
      status: isEnvSet('WEBHOOK_SIGNING_SECRET') ? 'PARTIAL' : 'BLOCKED_OWNER_ACTION',
      requiredEnvVars: ['WEBHOOK_SIGNING_SECRET', 'PAYOS_CHECKSUM_KEY'],
      missingEnvVars: findMissingEnvVars(['WEBHOOK_SIGNING_SECRET', 'PAYOS_CHECKSUM_KEY']),
      consoleUrl: 'https://my.payos.vn',
      instructions: 'Endpoint: https://nexoone.asia/api/ops?action=payment_webhook&provider=payos — xác minh chữ ký HMAC, chống replay & trùng giao dịch.',
      stepsVi: [
        'Sinh WEBHOOK_SIGNING_SECRET bằng openssl rand -hex 32 trên Vercel Production.',
        'Cấu hình PAYOS_CHECKSUM_KEY khớp kênh thanh toán PayOS chính thức.',
        'Đăng ký URL webhook HTTPS và chạy kiểm thử payload ký số hợp lệ/giả mạo trước G18.',
      ],
      verificationResult: `SigningSecret=${isEnvSet('WEBHOOK_SIGNING_SECRET') ? 'configured_unverified' : 'missing'}`,
      lastCheckedAt: checkedAt,
      safeTestKey: 'webhook',
      ownerAction: 'Thiết lập WEBHOOK_SIGNING_SECRET và xác minh chữ ký webhook PayOS thật.',
      commercialImpact: 'BLOCKER',
      commercialBlocker: true,
    },
    {
      id: 'backup_recovery',
      name: 'Backup, PITR & Disaster Recovery',
      category: 'operations',
      status: 'BLOCKED_OWNER_ACTION',
      requiredEnvVars: ['FIREBASE_DATABASE_ID'],
      missingEnvVars: findMissingEnvVars(['FIREBASE_DATABASE_ID']),
      consoleUrl: `https://console.cloud.google.com/firestore/databases/${fbStatus.expectedDatabaseId}/backups?project=${fbStatus.projectId || 'aqueous-zephyr-v4cnq'}`,
      instructions: 'Bật Scheduled Backups / Point-in-Time Recovery trên Google Cloud và thử khôi phục sang database phụ.',
      stepsVi: [
        'Mở Google Cloud Console → Firestore → Backups cho named database hiện tại.',
        'Bật lịch sao lưu tự động hằng ngày (tối thiểu 7–30 ngày lưu trữ).',
        'Sao lưu bản firestore.rules đang chạy trước mỗi lần triển khai.',
      ],
      verificationResult: 'Docs: ROLLBACK_PLAN_V500.md · Live PITR: cần chủ sở hữu xác nhận trên Cloud Console.',
      lastCheckedAt: checkedAt,
      safeTestKey: 'backup_recovery',
      ownerAction: 'Bật Scheduled Backups / PITR và lưu quy trình khôi phục.',
      commercialImpact: 'BLOCKER',
      commercialBlocker: true,
    },
    {
      id: 'legal_commercial',
      name: 'Legal, Privacy, SLA & Commercial Approval',
      category: 'legal',
      status: 'BLOCKED_OWNER_ACTION',
      requiredEnvVars: ['BUSINESS_MODE'],
      missingEnvVars: [],
      consoleUrl: 'https://nexoone.asia/terms',
      instructions: 'Rà soát điều khoản, bảo mật (NĐ 13/2023/NĐ-CP), hoàn tiền, hợp đồng đối tác/affiliate, SLA, VAT và hóa đơn điện tử.',
      stepsVi: [
        'Luật sư rà soát toàn bộ trang /terms, /privacy, /refund-policy, /sla.',
        'Kế toán duyệt quy trình thuế GTGT và hóa đơn điện tử.',
        'Chủ sở hữu ký duyệt văn bản trước khi chuyển BUSINESS_MODE=commercial.',
      ],
      verificationResult: `BusinessMode=${cfg.businessMode} · CommercialLock=ACTIVE`,
      lastCheckedAt: checkedAt,
      safeTestKey: 'legal_commercial',
      ownerAction: 'Hoàn tất rà soát pháp lý, thuế và phê duyệt mở bán chính thức.',
      commercialImpact: 'BLOCKER',
      commercialBlocker: true,
    },
  ];

  const counts = {
    total: integrations.length,
    verified: integrations.filter((i) => i.status === 'VERIFIED').length,
    configured: integrations.filter((i) => i.status === 'CONFIGURED').length,
    implemented: integrations.filter((i) => i.status === 'IMPLEMENTED').length,
    partial: integrations.filter((i) => i.status === 'PARTIAL').length,
    optional: integrations.filter((i) => i.status === 'OPTIONAL').length,
    blockedOwnerAction: integrations.filter((i) => i.status === 'BLOCKED_OWNER_ACTION').length,
    notConfigured: integrations.filter((i) => i.status === 'NOT_CONFIGURED').length,
    failed: integrations.filter((i) => i.status === 'FAILED').length,
    commercialBlockers: integrations.filter(
      (i) => i.commercialBlocker && i.status !== 'VERIFIED'
    ).length,
  };

  const launchControl = evaluateCommercialLaunchGates();

  return {
    brand: 'NEXO ONE ASIA',
    version: cfg.version,
    repositoryUrl: 'https://github.com/taminhnghia/NEXOONE-ASIA',
    vercelUrl: 'https://nexoone-asia.vercel.app',
    productionDomain: 'https://nexoone.asia',
    businessMode: cfg.businessMode,
    seoPolicy: cfg.allowSeoIndexing ? 'index, follow' : 'noindex, nofollow',
    paymentLocks: { ...payFlags },
    checkedAt,
    counts,
    integrations,
    emailSummary: {
      provider: emailCfg.provider,
      configured: emailCfg.configured,
      templateCount: EMAIL_TEMPLATE_REGISTRY.length,
      dnsRecordCount: EMAIL_DNS_REQUIREMENTS.length,
    },
    launchControl,
    gates: launchControl.gates,
  };
}

/**
 * Executes a safe, non-mutating connection/configuration probe for a single integration card.
 * Never exposes secret values, never charges payments, never sends emails, never writes business data.
 */
export async function runSafeReadinessTest(
  testKey: SafeTestKey,
  options: { includeWriteProbe?: boolean } = {},
): Promise<{
  testKey: SafeTestKey;
  ok: boolean;
  status: ReadinessStatusLabel;
  message: string;
  checkedAt: string;
  databaseState?: 'READ_VERIFIED' | 'WRITE_VERIFIED' | 'PERMISSION_DENIED' | 'CONNECTION_FAILED' | 'DATABASE_MISMATCH' | 'NOT_CONFIGURED';
  stages?: Array<{
    stage: string;
    ok: boolean;
    statusCode?: number;
    code?: string;
    reason?: string;
    durationMs: number;
    detail: string;
  }>;
}> {
  const checkedAt = new Date().toISOString();
  const ints = getServerIntegrationBooleans();
  const fbStatus = getFirebaseConfigStatus();

  switch (testKey) {
    case 'firebase_admin':
    case 'firestore_named_db': {
      if (fbStatus.databaseMismatchWarning) {
        return {
          testKey,
          ok: false,
          status: 'FAILED',
          databaseState: 'DATABASE_MISMATCH',
          message: fbStatus.databaseMismatchWarning,
          checkedAt,
        };
      }
      if (!ints.firebaseAdminConfigured) {
        return {
          testKey,
          ok: false,
          status: 'BLOCKED_OWNER_ACTION',
          databaseState: 'NOT_CONFIGURED',
          message: 'Thiếu cấu hình Firebase máy chủ hợp lệ để thực hiện kiểm tra kết nối.',
          checkedAt,
        };
      }
      const { getAdminDbAsync } = await import('../lib/firebaseAdmin.js');
      const db = await getAdminDbAsync();
      if (!db) {
        return {
          testKey,
          ok: false,
          status: 'FAILED',
          databaseState: 'CONNECTION_FAILED',
          message: 'Không khởi tạo được Admin Firestore handle.',
          checkedAt,
        };
      }

      if (fbStatus.credentialSource === 'vercel_oidc') {
        const { getFirebaseOidcConfig } = await import('../lib/firebaseConfig.js');
        const oidcCfg = getFirebaseOidcConfig();
        if (oidcCfg) {
          const { runOidcFirestoreDiagnostics } = await import('../lib/firebaseOidc.js');
          const report = await runOidcFirestoreDiagnostics(oidcCfg, {
            sdkDb: db,
            includeWriteProbe: Boolean(options.includeWriteProbe),
          });
          const summaryState =
            report.ok && report.writeProbeAttempted && report.writeOk && report.cleanupOk
              ? 'WRITE_VERIFIED'
              : report.sdkReadOk
                ? 'READ_VERIFIED'
                : report.stages.some((s) => s.statusCode === 401 || s.statusCode === 403 || s.reason === 'PERMISSION_DENIED' || s.reason === 'IAM_PERMISSION_DENIED')
                  ? 'PERMISSION_DENIED'
                  : 'CONNECTION_FAILED';

          const message = report.ok
            ? report.writeProbeAttempted
              ? `WRITE_VERIFIED trên database ${fbStatus.databaseId} (OIDC + plain-object header compat; REST/SDK đọc & ghi + dọn dẹp _health_probe thành công).`
              : `READ_VERIFIED trên database ${fbStatus.databaseId} (OIDC + plain-object header compat; REST & SDK đọc thành công).`
            : report.mismatchDetected
              ? `Phát hiện lệch kết quả giữa REST (${report.restReadOk ? 'OK' : 'FAIL'}) và SDK (${report.sdkReadOk ? 'OK' : 'FAIL'}) tại bước ${report.primaryFailureStage || 'unknown'}.`
              : `Kiểm tra OIDC Firestore thất bại tại bước ${report.primaryFailureStage || 'unknown'}.`;

          return {
            testKey,
            ok: report.ok,
            status: report.ok ? 'VERIFIED' : 'FAILED',
            databaseState: summaryState,
            message,
            checkedAt: report.checkedAt,
            stages: report.stages,
          };
        }
      }

      const start = Date.now();
      const stages: Array<{
        stage: string;
        ok: boolean;
        statusCode?: number;
        code?: string;
        reason?: string;
        durationMs: number;
        detail: string;
      }> = [];
      try {
        await db.collection('_health_probe').limit(1).get();
        stages.push({
          stage: 'firestore_sdk_read',
          ok: true,
          durationMs: Date.now() - start,
          detail: `Firestore SDK đọc thành công database ${fbStatus.databaseId}.`,
        });

        if (options.includeWriteProbe) {
          const wStart = Date.now();
          const probeId = `v631_probe_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
          const ref = db.collection('_health_probe').doc(probeId);
          let created = false;
          let writeOk = false;
          let cleanupOk = false;
          try {
            const marker = `probe_${Date.now()}`;
            await ref.set({ kind: 'health_probe', version: 'V6.3.1', marker, createdAt: new Date().toISOString() });
            created = true;
            const snap = await ref.get();
            writeOk = snap.exists && snap.data()?.marker === marker;
          } finally {
            if (created) {
              try {
                await ref.delete();
                cleanupOk = true;
              } catch {
                cleanupOk = false;
              }
            }
          }
          const okAll = writeOk && cleanupOk;
          stages.push({
            stage: 'firestore_sdk_write_cleanup',
            ok: okAll,
            reason: okAll ? 'OK' : !writeOk ? 'READBACK_MISMATCH' : 'CLEANUP_FAILED',
            durationMs: Date.now() - wStart,
            detail: okAll
              ? 'Đã ghi, đọc lại và dọn sạch document thử nghiệm trong _health_probe.'
              : !writeOk
                ? 'Ghi hoặc đọc lại document thử nghiệm không khớp.'
                : 'Đã ghi thành công nhưng xóa dọn document thử nghiệm thất bại.',
          });
          return {
            testKey,
            ok: okAll,
            status: okAll ? 'VERIFIED' : 'FAILED',
            databaseState: okAll ? 'WRITE_VERIFIED' : 'CONNECTION_FAILED',
            message: okAll
              ? `WRITE_VERIFIED trên database ${fbStatus.databaseId} (đã ghi, đọc lại và dọn sạch _health_probe).`
              : `Kiểm tra ghi/dọn dẹp trên ${fbStatus.databaseId} chưa hoàn tất.`,
            checkedAt,
            stages,
          };
        }

        return {
          testKey,
          ok: true,
          status: 'VERIFIED',
          databaseState: 'READ_VERIFIED',
          message: `READ_VERIFIED trên database ${fbStatus.databaseId} (read-only probe, không ghi dữ liệu).`,
          checkedAt,
          stages,
        };
      } catch (err) {
        const rawMsg = err instanceof Error ? err.message : 'UNKNOWN_ERROR';
        const isPerm = /PERMISSION_DENIED|UNAUTHENTICATED|403|401/i.test(rawMsg);
        stages.push({
          stage: 'firestore_sdk_read',
          ok: false,
          reason: isPerm ? 'PERMISSION_DENIED' : 'UNCLASSIFIED',
          durationMs: Date.now() - start,
          detail: 'Firestore SDK đọc thất bại.',
        });
        return {
          testKey,
          ok: false,
          status: 'FAILED',
          databaseState: isPerm ? 'PERMISSION_DENIED' : 'CONNECTION_FAILED',
          message: `Probe đọc thất bại: ${rawMsg.slice(0, 120)}`,
          checkedAt,
          stages,
        };
      }
    }

    case 'resend': {
      const probe = await probeEmailProviderConnection();
      return {
        testKey,
        ok: probe.ok,
        status: probe.status,
        message: probe.message,
        checkedAt: probe.checkedAt,
      };
    }

    case 'resend_inbound': {
      const ok = isResendWebhookSecretConfigured() && getEmailProviderConfig().configured;
      return {
        testKey,
        ok,
        status: ok ? 'PARTIAL' : 'NOT_CONFIGURED',
        message: ok
          ? 'Đã có cấu hình Resend API & Webhook Secret; chờ xác nhận email.received thực tế để gắn VERIFIED.'
          : 'Thiếu EMAIL_PROVIDER_API_KEY, EMAIL_FROM hoặc RESEND_WEBHOOK_SECRET cho luồng inbound.',
        checkedAt,
      };
    }

    case 'resend_webhook': {
      const ok = isResendWebhookSecretConfigured();
      return {
        testKey,
        ok,
        status: ok ? 'PARTIAL' : 'NOT_CONFIGURED',
        message: ok
          ? 'RESEND_WEBHOOK_SECRET đã sẵn sàng (Svix HMAC raw-body, ±5 phút chống replay). Chưa tự gắn VERIFIED khi chưa có event live.'
          : 'Chưa cấu hình RESEND_WEBHOOK_SECRET trên máy chủ.',
        checkedAt,
      };
    }

    case 'automation_scheduler': {
      const ok = isCronSecretConfigured();
      return {
        testKey,
        ok,
        status: ok ? 'PARTIAL' : 'NOT_CONFIGURED',
        message: ok
          ? `CRON_SECRET hợp lệ (${SCHEDULED_JOB_REGISTRY.length} jobs an toàn, khóa tài chính ở precommercial).`
          : 'Chưa cấu hình CRON_SECRET (>=16 ký tự) trên Vercel Production.',
        checkedAt,
      };
    }

    case 'payos': {
      const missing = findMissingEnvVars([
        'PAYOS_CLIENT_ID',
        'PAYOS_API_KEY',
        'PAYOS_CHECKSUM_KEY',
        'PAYOS_MERCHANT_ACCOUNT_NUMBER',
      ]);
      if (missing.length > 0) {
        return {
          testKey,
          ok: false,
          status: 'BLOCKED_OWNER_ACTION',
          message: `Chưa phát hiện đủ biến PayOS trong runtime hiện tại (${missing.join(', ')}). Chủ sở hữu báo cáo đã cấu hình — cần xác minh lại trên Vercel Production.`,
          checkedAt,
        };
      }
      const validMerchant = isValidPayOsMerchantAccountNumber(process.env.PAYOS_MERCHANT_ACCOUNT_NUMBER);
      return {
        testKey,
        ok: validMerchant,
        status: validMerchant ? 'PARTIAL' : 'FAILED',
        message: validMerchant
          ? 'Đủ 4 biến PAYOS_* hợp lệ. Vẫn giữ khóa LIVE_PAYMENT_ENABLED=false cho tới khi đối chiếu biên bản nghiệm thu G18.'
          : 'PAYOS_MERCHANT_ACCOUNT_NUMBER không hợp lệ hoặc đang dùng giá trị giả/mặc định.',
        checkedAt,
      };
    }

    case 'firebase_auth':
      return {
        testKey,
        ok: fbStatus.canVerifyIdTokens && ints.sessionSecretConfigured,
        status: fbStatus.canVerifyIdTokens && ints.sessionSecretConfigured ? 'PARTIAL' : 'BLOCKED_OWNER_ACTION',
        message: `Verify ID Tokens=${fbStatus.canVerifyIdTokens} · SESSION_SECRET=${ints.sessionSecretConfigured ? 'configured' : 'missing'}.`,
        checkedAt,
      };

    case 'vercel':
      return {
        testKey,
        ok: true,
        status: 'PARTIAL',
        message: `Máy chủ đang phản hồi bình thường (${getPublicRuntimeConfig().runtime} · ${getPublicRuntimeConfig().version}).`,
        checkedAt,
      };

    case 'dns_https':
      return {
        testKey,
        ok: true,
        status: 'PARTIAL',
        message: 'Cấu hình redirect www -> nexoone.asia (308) đã sẵn sàng trong vercel.json; giữ noindex, nofollow.',
        checkedAt,
      };

    case 'sentry': {
      const s = probeSentryConfiguration();
      if (!s.ok) {
        return { testKey, ok: false, status: s.status, message: s.message, checkedAt };
      }
      const delivery = await sendSafeSentryVerificationEvent(`readiness_${Date.now()}`);
      return {
        testKey,
        ok: delivery.ok,
        status: delivery.status,
        message: delivery.message,
        checkedAt,
      };
    }

    case 'upstash': {
      const up = await probeUpstashConnection();
      return {
        testKey,
        ok: up.ok,
        status: up.status,
        message: up.message,
        checkedAt,
      };
    }

    case 'webhook': {
      const missing = findMissingEnvVars(['WEBHOOK_SIGNING_SECRET', 'PAYOS_CHECKSUM_KEY']);
      return {
        testKey,
        ok: missing.length === 0,
        status: missing.length === 0 ? 'PARTIAL' : 'BLOCKED_OWNER_ACTION',
        message:
          missing.length === 0
            ? 'Đủ khóa ký webhook. Vẫn cần kiểm thử webhook thật đã ký số trước G18 (chưa tự đánh dấu VERIFIED).'
            : `Thiếu biến ký webhook: ${missing.join(', ')}.`,
        checkedAt,
      };
    }

    case 'backup_recovery':
      return {
        testKey,
        ok: false,
        status: 'BLOCKED_OWNER_ACTION',
        message: 'Cần chủ sở hữu xác nhận đã bật Scheduled Backups / PITR trên Google Cloud Console.',
        checkedAt,
      };

    case 'legal_commercial':
      return {
        testKey,
        ok: false,
        status: 'BLOCKED_OWNER_ACTION',
        message: 'Cần luật sư/kế toán duyệt điều khoản, bảo mật, hoàn tiền, VAT và chữ ký duyệt của chủ sở hữu.',
        checkedAt,
      };

    case 'einvoice':
      return {
        testKey,
        ok: ints.einvoiceConfigured,
        status: ints.einvoiceConfigured ? 'PARTIAL' : 'BLOCKED_OWNER_ACTION',
        message: ints.einvoiceConfigured
          ? 'Đã nhận khóa EINVOICE_PROVIDER_API_KEY.'
          : 'Chưa cấu hình nhà cung cấp hóa đơn điện tử.',
        checkedAt,
      };

    case 'domain_registrar':
      return {
        testKey,
        ok: true,
        status: ints.registrarConfigured ? 'PARTIAL' : 'NOT_CONFIGURED',
        message: ints.registrarConfigured
          ? 'Đã nhận cấu hình API nhà đăng ký tên miền.'
          : 'Tra cứu RDAP/DoH đang LIVE; đăng ký tự động dùng fallback thủ công.',
        checkedAt,
      };

    case 'facebook_oauth':
      return {
        testKey,
        ok: ints.facebookOauthConfigured,
        status: ints.facebookOauthConfigured ? 'PARTIAL' : 'NOT_CONFIGURED',
        message: ints.facebookOauthConfigured
          ? 'Đã nhận FACEBOOK_CLIENT_ID & FACEBOOK_CLIENT_SECRET.'
          : 'Chưa cấu hình Facebook OAuth (tùy chọn).',
        checkedAt,
      };
  }
}
