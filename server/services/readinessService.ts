import { getPublicRuntimeConfig, getServerIntegrationBooleans, getServerPaymentFeatureFlags } from '../envConfig.js';
import { getFirebaseAdminStatus } from '../lib/firebaseAdmin.js';
import { getEmailProviderConfig, EMAIL_DNS_REQUIREMENTS, EMAIL_TEMPLATE_REGISTRY } from './emailService.js';

export type ReadinessStatusLabel =
  | 'IMPLEMENTED'
  | 'VERIFIED'
  | 'PARTIAL'
  | 'BLOCKED_OWNER_ACTION'
  | 'NOT_CONFIGURED'
  | 'FAILED';

export interface ReadinessIntegrationItem {
  id: string;
  name: string;
  category: 'core' | 'database' | 'auth' | 'payments' | 'communications' | 'operations' | 'legal';
  status: ReadinessStatusLabel;
  requiredEnvVars: string[];
  instructions: string;
  consoleUrl: string;
  verificationResult: string;
  ownerAction: string;
  commercialBlocker: boolean;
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
  gates: Array<{
    gate: string;
    title: string;
    status: ReadinessStatusLabel;
    blockerReason: string;
  }>;
}

/**
 * Generates the Owner Action Center payload for /admin/production-readiness.
 * SECURITY CONTRACT: Never includes secret values, API keys, tokens, or private keys.
 */
export function buildProductionReadinessSummary(): ProductionReadinessSummary {
  const cfg = getPublicRuntimeConfig();
  const ints = getServerIntegrationBooleans();
  const payFlags = getServerPaymentFeatureFlags();
  const fbStatus = getFirebaseAdminStatus();
  const emailCfg = getEmailProviderConfig();

  const dbWarning =
    fbStatus.databaseMismatchWarning ||
    fbStatus.invalidJsonWarning ||
    fbStatus.invalidPrivateKeyWarning;

  const integrations: ReadinessIntegrationItem[] = [
    {
      id: 'repo_vercel',
      name: 'GitHub & Vercel Deployment (NEXOONE-ASIA)',
      category: 'core',
      status: 'PARTIAL',
      requiredEnvVars: ['APP_ENV', 'BUSINESS_MODE', 'APP_URL', 'OFFICIAL_SITE_URL', 'VERCEL_FALLBACK_URL'],
      instructions:
        'Kết nối Vercel với repo https://github.com/taminhnghia/NEXOONE-ASIA (nhánh main), xác nhận build xanh với esbuild ^0.28.0 và <= 12 API functions.',
      consoleUrl: 'https://vercel.com/dashboard',
      verificationResult: `Runtime=${cfg.runtime} · AppURL=${cfg.appUrl} · Version=${cfg.version}`,
      ownerAction: 'Push mã nguồn V4.0.0 lên NEXOONE-ASIA, xác minh URL https://nexoone-asia.vercel.app & https://nexoone.asia.',
      commercialBlocker: true,
    },
    {
      id: 'firebase_admin_db',
      name: 'Firebase Admin SDK & Named Firestore DB (G16)',
      category: 'database',
      status: dbWarning
        ? 'FAILED'
        : ints.firebaseAdminConfigured
          ? 'PARTIAL'
          : 'BLOCKED_OWNER_ACTION',
      requiredEnvVars: [
        'FIREBASE_SERVICE_ACCOUNT_JSON',
        'FIREBASE_PROJECT_ID',
        'FIREBASE_DATABASE_ID',
        'FIREBASE_CLIENT_EMAIL',
        'FIREBASE_PRIVATE_KEY',
      ],
      instructions:
        'Cấp IAM tối thiểu (roles/datastore.user) cho service account của project aqueous-zephyr-v4cnq và đặt đúng FIREBASE_DATABASE_ID.',
      consoleUrl: 'https://console.firebase.google.com/project/aqueous-zephyr-v4cnq/settings/serviceaccounts/adminsdk',
      verificationResult: dbWarning
        ? dbWarning
        : ints.firebaseAdminConfigured
          ? 'Credentials detected; run GET /api/health?probe=db to verify live read.'
          : 'Admin SDK credentials missing in server environment.',
      ownerAction: 'Thiết lập FIREBASE_SERVICE_ACCOUNT_JSON trên Vercel Production và xác minh GET /api/health?probe=db trả về READ_VERIFIED.',
      commercialBlocker: true,
    },
    {
      id: 'firestore_rules_indexes',
      name: 'Firestore Security Rules & Indexes',
      category: 'database',
      status: 'BLOCKED_OWNER_ACTION',
      requiredEnvVars: [],
      instructions:
        'Sao lưu rules đang chạy, review diff của DRAFT_firestore.rules và database/firestore.indexes.json trước khi triển khai thủ công.',
      consoleUrl: 'https://console.firebase.google.com/project/aqueous-zephyr-v4cnq/firestore/rules',
      verificationResult: 'CI emulator tests pass (13/13 baseline); live deployment intentionally blocked pending owner approval.',
      ownerAction: 'Chủ sở hữu phê duyệt và deploy Firestore Rules + Indexes lên production.',
      commercialBlocker: true,
    },
    {
      id: 'auth_google_email',
      name: 'Firebase Auth (Google & Email/Password)',
      category: 'auth',
      status: 'PARTIAL',
      requiredEnvVars: [],
      instructions:
        'Bật Google Sign-In và Email/Password trong Firebase Console. Thêm nexoone.asia, www.nexoone.asia, nexoone-asia.vercel.app vào Authorized Domains.',
      consoleUrl: 'https://console.firebase.google.com/project/aqueous-zephyr-v4cnq/authentication/settings',
      verificationResult: 'Client SDK configured via firebase-applet-config.json; live domain login requires owner verification.',
      ownerAction: 'Xác minh Authorized Domains và thử đăng nhập/xác thực email trên domain live.',
      commercialBlocker: true,
    },
    {
      id: 'auth_facebook',
      name: 'Facebook OAuth 2.0 Login',
      category: 'auth',
      status: ints.facebookOauthConfigured ? 'PARTIAL' : 'NOT_CONFIGURED',
      requiredEnvVars: ['FACEBOOK_CLIENT_ID', 'FACEBOOK_CLIENT_SECRET', 'SESSION_SECRET'],
      instructions:
        'Đăng ký Valid OAuth Redirect URI https://nexoone.asia/auth/callback và https://nexoone-asia.vercel.app/auth/callback tại Meta for Developers.',
      consoleUrl: 'https://developers.facebook.com/apps/',
      verificationResult: ints.facebookOauthConfigured
        ? 'Server env vars present; live callback acceptance required.'
        : 'Optional provider not configured (Google/Email Auth remain primary).',
      ownerAction: 'Cấu hình Facebook App nếu cần bật đăng nhập Facebook.',
      commercialBlocker: false,
    },
    {
      id: 'session_signing',
      name: 'Session & Receipt HMAC Signing Secrets',
      category: 'auth',
      status: ints.sessionSecretConfigured ? 'PARTIAL' : 'BLOCKED_OWNER_ACTION',
      requiredEnvVars: ['SESSION_SECRET', 'ORDER_RECEIPT_SECRET', 'WEBHOOK_SIGNING_SECRET'],
      instructions:
        'Tạo khóa ngẫu nhiên bằng openssl rand -hex 32 và cấu hình riêng cho Production trên Vercel.',
      consoleUrl: 'https://vercel.com/dashboard',
      verificationResult: ints.sessionSecretConfigured
        ? 'Signing secret configured in server environment.'
        : 'Using ephemeral in-memory secret fallback (not suitable for multi-instance production).',
      ownerAction: 'Thiết lập SESSION_SECRET, ORDER_RECEIPT_SECRET và WEBHOOK_SIGNING_SECRET trên Vercel.',
      commercialBlocker: true,
    },
    {
      id: 'gemini_ai',
      name: 'Gemini AI Advisor (Server-side Proxy)',
      category: 'operations',
      status: ints.geminiConfigured ? 'IMPLEMENTED' : 'NOT_CONFIGURED',
      requiredEnvVars: ['GEMINI_API_KEY'],
      instructions: 'Chỉ cấu hình server-side qua Secrets/Vercel; tự động fallback sang Rule-based Engine khi không có khóa.',
      consoleUrl: 'https://aistudio.google.com/app/apikey',
      verificationResult: ints.geminiConfigured
        ? 'Server-side GEMINI_API_KEY detected.'
        : 'Rule-based advisor fallback active.',
      ownerAction: 'Không bắt buộc để ra mắt; xác minh hạn mức API nếu bật AI Advisor.',
      commercialBlocker: false,
    },
    {
      id: 'payos_gateway',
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
      instructions:
        'Hoàn tất KYC tại payOS, đặt đủ 4 biến PAYOS_* (không chấp nhận fallback COMPANY_BANK_ACCOUNT) và đăng ký webhook /api/ops?action=payment_webhook&provider=payos.',
      consoleUrl: 'https://my.payos.vn',
      verificationResult: `Configured=${ints.payosConfigured} · LIVE_PAYMENT_ENABLED=${payFlags.LIVE_PAYMENT_ENABLED}`,
      ownerAction: 'Hoàn tất KYC, cấu hình 4 biến PAYOS_*, chạy kiểm thử webhook & giao dịch thật giá trị nhỏ có chủ sở hữu phê duyệt.',
      commercialBlocker: true,
    },
    {
      id: 'bank_transfer_fallback',
      name: 'Bank Transfer / VietQR Fallback (Maker-Checker)',
      category: 'payments',
      status: ints.companyBankConfigured ? 'PARTIAL' : 'NOT_CONFIGURED',
      requiredEnvVars: ['COMPANY_BANK_ACCOUNT', 'VIETQR_BANK_BIN', 'VIETQR_ACCOUNT_NAME'],
      instructions: 'Chỉ dùng cho đối soát chuyển khoản thủ công có người lập và người duyệt; không tự động đánh dấu đã thanh toán.',
      consoleUrl: 'https://vercel.com/dashboard',
      verificationResult: `Configured=${ints.companyBankConfigured} · PAYMENT_ENABLED=${payFlags.PAYMENT_ENABLED}`,
      ownerAction: 'Cung cấp số tài khoản pháp nhân chính thức khi chuyển sang chế độ thương mại.',
      commercialBlocker: true,
    },
    {
      id: 'transactional_email',
      name: 'Transactional Email & Notification Center',
      category: 'communications',
      status: emailCfg.configured ? 'PARTIAL' : 'NOT_CONFIGURED',
      requiredEnvVars: ['EMAIL_PROVIDER', 'EMAIL_PROVIDER_API_KEY', 'EMAIL_FROM', 'EMAIL_REPLY_TO'],
      instructions:
        'Xác minh domain nexoone.asia với đầy đủ bản ghi SPF, DKIM và DMARC trước khi kích hoạt gửi tự động.',
      consoleUrl: 'https://resend.com/domains',
      verificationResult: `Provider=${emailCfg.provider} · Templates=${EMAIL_TEMPLATE_REGISTRY.length} · DNSRecords=${EMAIL_DNS_REQUIREMENTS.length}`,
      ownerAction: 'Tạo API key email, cấu hình SPF/DKIM/DMARC cho nexoone.asia và chạy thử nghiệm gửi nội bộ.',
      commercialBlocker: true,
    },
    {
      id: 'domain_registrar',
      name: 'Live Domain Registrar API (Provisioning)',
      category: 'operations',
      status: ints.registrarConfigured ? 'PARTIAL' : 'NOT_CONFIGURED',
      requiredEnvVars: ['DOMAIN_REGISTRAR_API_KEY', 'DOMAIN_REGISTRAR_ENDPOINT'],
      instructions: 'Tra cứu tên miền (RDAP/DoH) đang chạy LIVE; đăng ký tự động cần hợp đồng đại lý tên miền.',
      consoleUrl: 'https://nexoone.asia/admin/integrations',
      verificationResult: 'Domain lookup: live (RDAP/DoH). Automated registration: manual fulfillment fallback.',
      ownerAction: 'Duy trì quy trình cấp phát thủ công hoặc kết nối API nhà đăng ký khi ký hợp đồng.',
      commercialBlocker: false,
    },
    {
      id: 'einvoice',
      name: 'E-Invoice & Tax Readiness (VAT)',
      category: 'legal',
      status: ints.einvoiceConfigured ? 'PARTIAL' : 'BLOCKED_OWNER_ACTION',
      requiredEnvVars: ['EINVOICE_PROVIDER_API_KEY'],
      instructions: 'Kết nối nhà cung cấp hóa đơn điện tử hợp lệ tại Việt Nam và hoàn tất rà soát thuế/kế toán.',
      consoleUrl: 'https://nexoone.asia/admin/finance',
      verificationResult: `Configured=${ints.einvoiceConfigured}`,
      ownerAction: 'Rà soát quy định thuế, mẫu hóa đơn GTGT và điều khoản pháp lý với luật sư/kế toán.',
      commercialBlocker: true,
    },
    {
      id: 'monitoring_ratelimit',
      name: 'Error Monitoring & Distributed Rate Limiting',
      category: 'operations',
      status: ints.sentryConfigured && ints.redisRateLimitConfigured ? 'PARTIAL' : 'NOT_CONFIGURED',
      requiredEnvVars: ['SENTRY_DSN', 'UPSTASH_REDIS_REST_URL', 'UPSTASH_REDIS_REST_TOKEN'],
      instructions: 'Khuyến nghị bật trước khi thương mại hóa để giám sát lỗi và giới hạn tốc độ xuyên nhiều instance Vercel.',
      consoleUrl: 'https://sentry.io',
      verificationResult: `Sentry=${ints.sentryConfigured ? 'configured' : 'not_configured'} · RateLimit=${ints.redisRateLimitConfigured ? 'redis' : 'in_memory_fallback'}`,
      ownerAction: 'Cấu hình Sentry DSN và Upstash Redis khi lưu lượng tăng.',
      commercialBlocker: false,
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

  return {
    brand: 'NEXO ONE ASIA',
    version: cfg.version,
    repositoryUrl: 'https://github.com/taminhnghia/NEXOONE-ASIA',
    vercelUrl: 'https://nexoone-asia.vercel.app',
    productionDomain: 'https://nexoone.asia',
    businessMode: cfg.businessMode,
    seoPolicy: cfg.allowSeoIndexing ? 'index, follow' : 'noindex, nofollow',
    paymentLocks: { ...payFlags },
    checkedAt: cfg.checkedAt,
    counts,
    integrations,
    emailSummary: {
      provider: emailCfg.provider,
      configured: emailCfg.configured,
      templateCount: EMAIL_TEMPLATE_REGISTRY.length,
      dnsRecordCount: EMAIL_DNS_REQUIREMENTS.length,
    },
    gates: [
      {
        gate: 'G16',
        title: 'Database Production Acceptance (Named Firestore DB)',
        status: dbWarning
          ? 'FAILED'
          : ints.firebaseAdminConfigured
            ? 'PARTIAL'
            : 'BLOCKED_OWNER_ACTION',
        blockerReason: dbWarning
          ? dbWarning
          : ints.firebaseAdminConfigured
            ? 'Cần chạy GET /api/health?probe=db và phê duyệt deploy live rules/indexes.'
            : 'Thiếu FIREBASE_SERVICE_ACCOUNT_JSON trên Vercel Production.',
      },
      {
        gate: 'G17',
        title: 'Live UAT & Domain Deployment Acceptance',
        status: 'BLOCKED_OWNER_ACTION',
        blockerReason: 'Cần chạy nghiệm thu J01–J15 & A01–A15 trực tiếp trên https://nexoone-asia.vercel.app và https://nexoone.asia.',
      },
      {
        gate: 'G18',
        title: 'PayOS & Live Payment Acceptance',
        status: ints.payosConfigured ? 'PARTIAL' : 'BLOCKED_OWNER_ACTION',
        blockerReason: 'Giữ PAYMENT_ENABLED=false và LIVE_PAYMENT_ENABLED=false cho tới khi hoàn tất KYC, webhook và chủ sở hữu phê duyệt.',
      },
    ],
  };
}
