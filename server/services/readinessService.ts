import {
  getPublicRuntimeConfig,
  getServerIntegrationBooleans,
  getServerPaymentFeatureFlags,
  isValidPayOsMerchantAccountNumber,
} from '../envConfig.js';
import { getFirebaseConfigStatus } from '../lib/firebaseConfig.js';
import { probeUpstashConnection } from '../lib/monitoring.js';
import {
  EMAIL_DNS_REQUIREMENTS,
  EMAIL_TEMPLATE_REGISTRY,
  getEmailProviderConfig,
  isConfiguredEmailSecret,
  probeEmailProviderConnection,
} from './emailService.js';

export type ReadinessStatusLabel =
  | 'IMPLEMENTED'
  | 'VERIFIED'
  | 'PARTIAL'
  | 'BLOCKED_OWNER_ACTION'
  | 'NOT_CONFIGURED'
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
  | 'dns_https'
  | 'sentry'
  | 'upstash'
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
    implemented: number;
    partial: number;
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
    fbStatus.databaseMismatchWarning ||
    fbStatus.invalidJsonWarning ||
    fbStatus.invalidPrivateKeyWarning;

  const gates: LaunchGateResult[] = [
    {
      gate: 'G16',
      title: 'Database Production Acceptance (Named Firestore DB)',
      mandatory: true,
      status: dbWarning
        ? 'FAILED'
        : ints.firebaseAdminConfigured
          ? 'PARTIAL'
          : 'BLOCKED_OWNER_ACTION',
      blockerReason: dbWarning
        ? dbWarning
        : ints.firebaseAdminConfigured
          ? 'Cần xác minh READ_VERIFIED trên /api/health?probe=db và duyệt deploy live rules/indexes.'
          : 'Thiếu FIREBASE_SERVICE_ACCOUNT_JSON trên Vercel Production.',
    },
    {
      gate: 'G17',
      title: 'Live Deployment & Domain Acceptance (J01–J15 / A01–A15)',
      mandatory: true,
      status: 'BLOCKED_OWNER_ACTION',
      blockerReason:
        'Cần push bản V4.0.1 lên GitHub/Vercel để xử lý lỗi HTTP 500 trên các API dùng firebase-admin (Node >=22) và cấu hình redirect www -> apex.',
    },
    {
      gate: 'G18',
      title: 'PayOS & Live Payment Acceptance',
      mandatory: true,
      status: ints.payosConfigured ? 'PARTIAL' : 'BLOCKED_OWNER_ACTION',
      blockerReason:
        'Giữ PAYMENT_ENABLED=false và LIVE_PAYMENT_ENABLED=false cho tới khi hoàn tất KYC, đủ 4 biến PAYOS_*, webhook và nghiệm thu giao dịch thật giá trị nhỏ.',
    },
    {
      gate: 'EMAIL',
      title: 'Transactional Email Acceptance (Resend + SPF/DKIM/DMARC)',
      mandatory: true,
      status: emailCfg.configured ? 'PARTIAL' : 'NOT_CONFIGURED',
      blockerReason: emailCfg.configured
        ? 'Cần chạy Safe Test Resend để xác nhận domain nexoone.asia đã verified.'
        : 'Chưa cấu hình EMAIL_PROVIDER_API_KEY và EMAIL_FROM trên máy chủ.',
    },
    {
      gate: 'LEGAL_TAX',
      title: 'Legal, Privacy & E-Invoice / VAT Approval',
      mandatory: true,
      status: ints.einvoiceConfigured ? 'PARTIAL' : 'BLOCKED_OWNER_ACTION',
      blockerReason:
        'Cần luật sư rà soát điều khoản/bảo mật/hoàn tiền và kế toán duyệt VAT + nhà cung cấp hóa đơn điện tử.',
    },
    {
      gate: 'SECURITY',
      title: 'Security & Signing Secrets Acceptance',
      mandatory: true,
      status: ints.sessionSecretConfigured ? 'PARTIAL' : 'BLOCKED_OWNER_ACTION',
      blockerReason: ints.sessionSecretConfigured
        ? 'Khóa ký đã có; khuyến nghị bổ sung Upstash Redis & Sentry trước khi mở bán.'
        : 'Thiếu SESSION_SECRET / ORDER_RECEIPT_SECRET trên Vercel Production.',
    },
    {
      gate: 'OWNER',
      title: 'Explicit Owner Launch Approval',
      mandatory: true,
      status: 'BLOCKED_OWNER_ACTION',
      blockerReason:
        'Chủ sở hữu chỉ ký duyệt chuyển BUSINESS_MODE=commercial sau khi toàn bộ 6 cổng trên đạt VERIFIED.',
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
    fbStatus.databaseMismatchWarning ||
    fbStatus.invalidJsonWarning ||
    fbStatus.invalidPrivateKeyWarning;

  const fbAdminMissing = ints.firebaseAdminConfigured
    ? []
    : findMissingEnvVars(['FIREBASE_SERVICE_ACCOUNT_JSON']);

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
        'Push commit V4.0.1 lên nhánh main của taminhnghia/NEXOONE-ASIA.',
        'Kiểm tra Vercel Settings → Node.js Version = 22.x (khớp package.json engines).',
        'Xác nhận build thành công bằng npm install && npm run build (không cần --legacy-peer-deps).',
        'Gọi lại https://nexoone.asia/api/health xác nhận HTTP 200 (hết FUNCTION_INVOCATION_FAILED).',
      ],
      verificationResult: `Runtime=${cfg.runtime} · Version=${cfg.version} · API Budget=12/12`,
      lastCheckedAt: checkedAt,
      safeTestKey: 'vercel',
      ownerAction: 'Push V4.0.1 và xác minh log deploy Vercel.',
      commercialImpact: 'BLOCKER',
      commercialBlocker: true,
    },
    {
      id: 'firebase_admin',
      name: 'Firebase Admin SDK (G16)',
      category: 'database',
      status: dbWarning ? 'FAILED' : ints.firebaseAdminConfigured ? 'PARTIAL' : 'BLOCKED_OWNER_ACTION',
      requiredEnvVars: ['FIREBASE_SERVICE_ACCOUNT_JSON', 'FIREBASE_PROJECT_ID', 'FIREBASE_CLIENT_EMAIL', 'FIREBASE_PRIVATE_KEY'],
      missingEnvVars: fbAdminMissing,
      consoleUrl: `https://console.firebase.google.com/project/${fbStatus.projectId || 'aqueous-zephyr-v4cnq'}/settings/serviceaccounts/adminsdk`,
      instructions: 'Cấp Service Account tối thiểu (roles/datastore.user) và dán 1 dòng JSON vào Vercel.',
      stepsVi: [
        'Mở Firebase Console → Project Settings → Service accounts → Generate new private key.',
        'Đảm bảo service account có quyền Cloud Datastore User trên project hiện hành.',
        'Lưu nội dung JSON vào biến môi trường FIREBASE_SERVICE_ACCOUNT_JSON trên Vercel Production.',
        'Redeploy và bấm nút Kiểm tra kết nối an toàn để xác nhận READ_VERIFIED.',
      ],
      verificationResult: dbWarning
        ? dbWarning
        : ints.firebaseAdminConfigured
          ? 'Đã phát hiện biến môi trường Admin SDK; cần chạy probe đọc.'
          : 'Chưa cấu hình khóa Service Account trên máy chủ.',
      lastCheckedAt: checkedAt,
      safeTestKey: 'firebase_admin',
      ownerAction: 'Thêm FIREBASE_SERVICE_ACCOUNT_JSON lên Vercel Production.',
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
      name: 'Resend Transactional Email',
      category: 'communications',
      status: emailCfg.configured ? 'PARTIAL' : 'NOT_CONFIGURED',
      requiredEnvVars: ['EMAIL_PROVIDER', 'EMAIL_PROVIDER_API_KEY', 'EMAIL_FROM', 'EMAIL_REPLY_TO'],
      missingEnvVars: findMissingEnvVars(['EMAIL_PROVIDER_API_KEY', 'EMAIL_FROM']),
      consoleUrl: 'https://resend.com/domains',
      instructions: 'Ưu tiên Resend làm nhà cung cấp email giao dịch; yêu cầu xác minh SPF/DKIM/DMARC cho nexoone.asia.',
      stepsVi: [
        'Tạo tài khoản Resend và thêm tên miền nexoone.asia.',
        'Cấu hình đầy đủ bản ghi DNS SPF, DKIM và DMARC theo tab Email Center.',
        'Tạo API key chỉ quyền Sending access và lưu vào EMAIL_PROVIDER_API_KEY trên Vercel.',
        'Đặt EMAIL_PROVIDER=resend và EMAIL_FROM=noreply@nexoone.asia rồi bấm Kiểm tra an toàn.',
      ],
      verificationResult: `Provider=${emailCfg.provider} · Templates=${EMAIL_TEMPLATE_REGISTRY.length} · DNSRecords=${EMAIL_DNS_REQUIREMENTS.length}`,
      lastCheckedAt: checkedAt,
      safeTestKey: 'resend',
      ownerAction: 'Xác minh domain nexoone.asia trên Resend và thêm API key.',
      commercialImpact: 'BLOCKER',
      commercialBlocker: true,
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
      status: ints.sentryConfigured ? 'PARTIAL' : 'NOT_CONFIGURED',
      requiredEnvVars: ['SENTRY_DSN'],
      missingEnvVars: findMissingEnvVars(['SENTRY_DSN']),
      consoleUrl: 'https://sentry.io',
      instructions: 'Giám sát lỗi runtime trên cả frontend và serverless functions.',
      stepsVi: [
        'Tạo project React/Node trên Sentry.',
        'Sao chép DSN vào biến SENTRY_DSN trên Vercel Production.',
        'Thiết lập cảnh báo email/Telegram cho lỗi HTTP 5xx.',
      ],
      verificationResult: `Status=${ints.sentryConfigured ? 'configured' : 'not_configured'}`,
      lastCheckedAt: checkedAt,
      safeTestKey: 'sentry',
      ownerAction: 'Khuyến nghị thêm SENTRY_DSN trước khi mở bán rộng rãi.',
      commercialImpact: 'RECOMMENDED',
      commercialBlocker: false,
    },
    {
      id: 'upstash',
      name: 'Upstash Redis (Distributed Rate Limit)',
      category: 'operations',
      status: ints.redisRateLimitConfigured ? 'PARTIAL' : 'NOT_CONFIGURED',
      requiredEnvVars: ['UPSTASH_REDIS_REST_URL', 'UPSTASH_REDIS_REST_TOKEN'],
      missingEnvVars: findMissingEnvVars(['UPSTASH_REDIS_REST_URL', 'UPSTASH_REDIS_REST_TOKEN']),
      consoleUrl: 'https://console.upstash.com',
      instructions: 'Giới hạn tốc độ đồng bộ xuyên nhiều instance serverless (đang fallback in-memory).',
      stepsVi: [
        'Tạo database Redis vùng Singapore (ap-southeast-1) trên Upstash.',
        'Sao chép REST URL và REST Token vào Vercel Production.',
        'Kiểm tra trạng thái distributedRateLimit trên /api/health.',
      ],
      verificationResult: `Mode=${ints.redisRateLimitConfigured ? 'redis' : 'in_memory_fallback'}`,
      lastCheckedAt: checkedAt,
      safeTestKey: 'upstash',
      ownerAction: 'Khuyến nghị cấu hình khi lưu lượng tăng cao.',
      commercialImpact: 'RECOMMENDED',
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
    implemented: integrations.filter((i) => i.status === 'IMPLEMENTED').length,
    partial: integrations.filter((i) => i.status === 'PARTIAL').length,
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
export async function runSafeReadinessTest(testKey: SafeTestKey): Promise<{
  testKey: SafeTestKey;
  ok: boolean;
  status: ReadinessStatusLabel;
  message: string;
  checkedAt: string;
}> {
  const checkedAt = new Date().toISOString();
  const ints = getServerIntegrationBooleans();
  const fbStatus = getFirebaseConfigStatus();

  switch (testKey) {
    case 'firebase_admin':
    case 'firestore_named_db': {
      if (fbStatus.databaseMismatchWarning) {
        return { testKey, ok: false, status: 'FAILED', message: fbStatus.databaseMismatchWarning, checkedAt };
      }
      if (!ints.firebaseAdminConfigured) {
        return {
          testKey,
          ok: false,
          status: 'BLOCKED_OWNER_ACTION',
          message: 'Thiếu FIREBASE_SERVICE_ACCOUNT_JSON trên máy chủ để thực hiện read probe.',
          checkedAt,
        };
      }
      const { getAdminDbAsync } = await import('../lib/firebaseAdmin.js');
      const db = await getAdminDbAsync();
      if (!db) {
        return { testKey, ok: false, status: 'FAILED', message: 'Không khởi tạo được Admin Firestore handle.', checkedAt };
      }
      try {
        await db.collection('_health_probe').limit(1).get();
        return {
          testKey,
          ok: true,
          status: 'VERIFIED',
          message: `READ_VERIFIED trên database ${fbStatus.databaseId} (read-only probe, không ghi dữ liệu).`,
          checkedAt,
        };
      } catch (err) {
        return {
          testKey,
          ok: false,
          status: 'FAILED',
          message: `Probe đọc thất bại: ${err instanceof Error ? err.message.slice(0, 120) : 'UNKNOWN_ERROR'}`,
          checkedAt,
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
          message: `Thiếu biến PayOS bắt buộc: ${missing.join(', ')}. Không gọi API giao dịch thật.`,
          checkedAt,
        };
      }
      const validMerchant = isValidPayOsMerchantAccountNumber(process.env.PAYOS_MERCHANT_ACCOUNT_NUMBER);
      return {
        testKey,
        ok: validMerchant,
        status: validMerchant ? 'PARTIAL' : 'FAILED',
        message: validMerchant
          ? 'Đủ 4 biến PAYOS_* hợp lệ. Vẫn giữ khóa LIVE_PAYMENT_ENABLED=false cho tới khi nghiệm thu G18.'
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

    case 'sentry':
      return {
        testKey,
        ok: ints.sentryConfigured,
        status: ints.sentryConfigured ? 'PARTIAL' : 'NOT_CONFIGURED',
        message: ints.sentryConfigured ? 'Đã nhận biến SENTRY_DSN.' : 'Chưa cấu hình SENTRY_DSN (tùy chọn khuyến nghị).',
        checkedAt,
      };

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
