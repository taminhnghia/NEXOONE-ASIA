import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  ExternalLink,
  FlaskConical,
  Lock,
  RefreshCw,
  Settings,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { CLIENT_ENV } from '../../config/env';

type SetupStatus = 'NOT_CONFIGURED' | 'CONFIGURED' | 'VERIFIED' | 'FAILED' | 'OPTIONAL' | 'PENDING_OWNER';

interface SetupSectionDef {
  number: string;
  id: string;
  safeTestKey?: string;
  name: string;
  purpose: string;
  requiredConfig: string[];
  consoleUrl: string;
  stepsVi: string[];
  defaultStatus: SetupStatus;
  errorHint?: string;
  internalRoute?: string;
}

const SETUP_SECTIONS: ReadonlyArray<SetupSectionDef> = [
  {
    number: '01',
    id: 'vercel',
    safeTestKey: 'vercel',
    name: 'Vercel',
    purpose: 'Lưu trữ frontend SPA và 12 Serverless Functions (/api/*) chuẩn Node.js >=22.',
    requiredConfig: ['APP_ENV', 'BUSINESS_MODE', 'APP_URL', 'OFFICIAL_SITE_URL', 'VERCEL_FALLBACK_URL'],
    consoleUrl: 'https://vercel.com/dashboard',
    stepsVi: [
      'Xác nhận Node.js Version = 22.x trong Vercel Project Settings.',
      'Giữ BUSINESS_MODE=precommercial cho tới khi hoàn tất 7 cổng nghiệm thu.',
      'Kiểm tra /api/health trả HTTP 200 và version đúng V6.3.2.',
    ],
    defaultStatus: 'CONFIGURED',
  },
  {
    number: '02',
    id: 'firebase_auth',
    safeTestKey: 'firebase_auth',
    name: 'Firebase Authentication',
    purpose: 'Quản lý định danh, phiên đăng nhập và custom claims cho Super Admin / Staff / Customer.',
    requiredConfig: ['SESSION_SECRET', 'ORDER_RECEIPT_SECRET', 'LEGACY_EMAIL_SUPER_ADMIN_FALLBACK'],
    consoleUrl: 'https://console.firebase.google.com/project/aqueous-zephyr-v4cnq/authentication/settings',
    stepsVi: [
      'Thêm Authorized Domains: nexoone.asia, www.nexoone.asia, nexoone-asia.vercel.app.',
      'Gán custom claims { super_admin: true, role: "super_admin" } cho tài khoản chủ sở hữu.',
      'Chỉ đặt LEGACY_EMAIL_SUPER_ADMIN_FALLBACK="false" sau khi đăng nhập claim-based thành công.',
    ],
    defaultStatus: 'PENDING_OWNER',
  },
  {
    number: '03',
    id: 'firebase_admin',
    safeTestKey: 'firebase_admin',
    name: 'Firebase Admin (OIDC Keyless)',
    purpose: 'Xác thực ID token và thao tác dữ liệu phía máy chủ qua Vercel OIDC Workload Identity (không cần khóa JSON).',
    requiredConfig: ['FIREBASE_AUTH_MODE=oidc', 'GCP_PROJECT_NUMBER', 'GCP_SERVICE_ACCOUNT_EMAIL', 'GCP_WORKLOAD_IDENTITY_POOL_ID', 'GCP_WORKLOAD_IDENTITY_POOL_PROVIDER_ID'],
    consoleUrl: 'https://console.firebase.google.com/project/aqueous-zephyr-v4cnq/settings/serviceaccounts/adminsdk',
    stepsVi: [
      'Dùng Workload Identity Pool (nexo-one-production) và Service Account giới hạn đúng named database.',
      'Đặt FIREBASE_AUTH_MODE=oidc trên Vercel Production (không tạo khóa JSON mới).',
      'Bấm Kiểm tra an toàn để đối chiếu từng bước STS → Impersonation → Access Token → REST → SDK.',
    ],
    defaultStatus: 'PENDING_OWNER',
  },
  {
    number: '04',
    id: 'firestore_named_db',
    safeTestKey: 'firestore_named_db',
    name: 'Firestore Named Database',
    purpose: 'Cơ sở dữ liệu tài liệu chính của NEXO ONE ASIA (ai-studio-nexoone-..., không dùng default).',
    requiredConfig: ['FIREBASE_DATABASE_ID'],
    consoleUrl: 'https://console.firebase.google.com/project/aqueous-zephyr-v4cnq/firestore',
    stepsVi: [
      'Đặt FIREBASE_DATABASE_ID=ai-studio-nexoone-8bb0a5f8-bc10-4757-babf-f06e6b37df91.',
      'Kiểm tra đọc bằng nút Kiểm tra an toàn (đồng bộ trực tiếp với /api/health?probe=db).',
      'Chỉ bấm Kiểm tra Ghi + Dọn dẹp để thử document tạm trong _health_probe (tự xóa sau khi kiểm tra).',
    ],
    defaultStatus: 'PENDING_OWNER',
  },
  {
    number: '05',
    id: 'firestore_rules',
    name: 'Firestore Security Rules',
    purpose: 'Chặn toàn bộ truy cập client tới 9 collection bảo vệ & ưu tiên custom claim isSuperAdmin().',
    requiredConfig: ['firestore.rules'],
    consoleUrl: 'https://console.firebase.google.com/project/aqueous-zephyr-v4cnq/firestore/rules',
    stepsVi: [
      'Sao lưu bộ rules đang chạy trên production trước khi deploy.',
      'Chạy npm run test:rules trên CI có Java để kiểm chứng 13 bài Emulator.',
      'Duyệt và deploy thủ công bản firestore.rules V6.3.2.',
    ],
    defaultStatus: 'PENDING_OWNER',
  },
  {
    number: '06',
    id: 'payos',
    safeTestKey: 'payos',
    name: 'PayOS',
    purpose: 'Cổng thanh toán VietQR/chuyển khoản tự động (giữ khóa cờ = false trước G18).',
    requiredConfig: ['PAYOS_CLIENT_ID', 'PAYOS_API_KEY', 'PAYOS_CHECKSUM_KEY', 'PAYOS_MERCHANT_ACCOUNT_NUMBER', 'WEBHOOK_SIGNING_SECRET'],
    consoleUrl: 'https://my.payos.vn',
    stepsVi: [
      'Không tạo lại cấu hình đã hoạt động trên PayOS; chỉ đối chiếu đủ 4 biến PAYOS_*.',
      'Đăng ký webhook https://nexoone.asia/api/ops?action=payment_webhook&provider=payos.',
      'Chỉ mở thanh toán live sau biên bản nghiệm thu giao dịch nhỏ G18.',
    ],
    defaultStatus: 'PENDING_OWNER',
    internalRoute: '/admin/finance/reconciliation',
  },
  {
    number: '07',
    id: 'resend_outbound',
    safeTestKey: 'resend',
    name: 'Resend Outbound',
    purpose: 'Gửi email giao dịch từ domain đã xác minh mail.nexoone.asia.',
    requiredConfig: ['EMAIL_PROVIDER', 'EMAIL_PROVIDER_API_KEY', 'EMAIL_FROM', 'EMAIL_REPLY_TO'],
    consoleUrl: 'https://resend.com/domains',
    stepsVi: [
      'Giữ domain đã xác minh mail.nexoone.asia và API key chỉ quyền Sending.',
      'Khuyến nghị EMAIL_FROM="NEXO ONE ASIA <noreply@mail.nexoone.asia>".',
      'Chạy Safe Test (GET /domains) để xác minh độc lập.',
    ],
    defaultStatus: 'CONFIGURED',
  },
  {
    number: '08',
    id: 'resend_inbound',
    safeTestKey: 'resend_inbound',
    name: 'Resend Inbound',
    purpose: 'Tiếp nhận email phản hồi, webhook Svix raw-body và gắn ticket tự động.',
    requiredConfig: ['RESEND_WEBHOOK_SECRET'],
    consoleUrl: 'https://resend.com/webhooks',
    stepsVi: [
      'Đăng ký webhook tới https://nexoone.asia/api/ops?action=email_webhook&provider=resend.',
      'Bật 9 sự kiện bao gồm email.received.',
      'Lưu Signing Secret (whsec_...) vào RESEND_WEBHOOK_SECRET trên Vercel.',
    ],
    defaultStatus: 'NOT_CONFIGURED',
  },
  {
    number: '09',
    id: 'google_auth',
    name: 'Google Authentication',
    purpose: 'Đăng nhập nhanh bằng Google Sign-In cho khách hàng và quản trị viên.',
    requiredConfig: ['Firebase Console > Sign-in method > Google'],
    consoleUrl: 'https://console.firebase.google.com/project/aqueous-zephyr-v4cnq/authentication/providers',
    stepsVi: [
      'Xác nhận provider Google đang bật trong Firebase Authentication.',
      'Kiểm tra email hỗ trợ dự án và Authorized Domains hợp lệ.',
    ],
    defaultStatus: 'CONFIGURED',
  },
  {
    number: '10',
    id: 'facebook_auth',
    safeTestKey: 'facebook_oauth',
    name: 'Facebook Authentication',
    purpose: 'Tùy chọn đăng nhập mạng xã hội qua OAuth 2.0 an toàn (cookie HttpOnly; Secure).',
    requiredConfig: ['FACEBOOK_CLIENT_ID', 'FACEBOOK_CLIENT_SECRET', 'SESSION_SECRET'],
    consoleUrl: 'https://developers.facebook.com/apps/',
    stepsVi: [
      'Không bắt buộc cho mở bán thương mại giai đoạn đầu.',
      'Nếu kích hoạt, thêm Redirect URI https://nexoone.asia/auth/callback.',
    ],
    defaultStatus: 'OPTIONAL',
  },
  {
    number: '11',
    id: 'domain_dns',
    safeTestKey: 'dns_https',
    name: 'Domain and DNS',
    purpose: 'Tên miền chính nexoone.asia, SSL HTTPS và chuyển hướng 308 từ www → apex.',
    requiredConfig: ['OFFICIAL_SITE_URL', 'VERCEL_FALLBACK_URL'],
    consoleUrl: 'https://vercel.com/dashboard',
    stepsVi: [
      'Trong Vercel Domains, bật redirect vĩnh viễn (308) từ www.nexoone.asia về nexoone.asia.',
      'Xác nhận chứng chỉ SSL còn hạn và DNS không xung đột.',
    ],
    defaultStatus: 'PENDING_OWNER',
  },
  {
    number: '12',
    id: 'cron_auth',
    safeTestKey: 'automation_scheduler',
    name: 'Cron Authentication',
    purpose: 'Xác thực Bearer token cho Vercel Cron chạy hằng ngày 02:00 UTC (10 tác vụ an toàn).',
    requiredConfig: ['CRON_SECRET'],
    consoleUrl: 'https://vercel.com/dashboard',
    stepsVi: [
      'Sinh khóa 32 bytes bằng openssl rand -hex 32.',
      'Lưu vào biến môi trường CRON_SECRET trên Vercel Production.',
    ],
    defaultStatus: 'NOT_CONFIGURED',
    internalRoute: '/admin/automation',
  },
  {
    number: '13',
    id: 'monitoring',
    safeTestKey: 'sentry',
    name: 'Monitoring',
    purpose: 'Theo dõi lỗi máy chủ qua Sentry HTTP Store API (tùy chọn tăng tốc Upstash Redis).',
    requiredConfig: ['SENTRY_DSN'],
    consoleUrl: 'https://sentry.io',
    stepsVi: [
      'Chỉ dùng SENTRY_DSN phía máy chủ (không thêm prefix VITE_).',
      'Chạy Safe Test và xác nhận event xuất hiện trên Sentry Dashboard.',
    ],
    defaultStatus: 'CONFIGURED',
  },
  {
    number: '14',
    id: 'backup_recovery',
    safeTestKey: 'backup_recovery',
    name: 'Backup and Recovery',
    purpose: 'Sao lưu tự động hằng ngày, Point-in-Time Recovery (PITR) và diễn tập khôi phục.',
    requiredConfig: ['FIREBASE_DATABASE_ID'],
    consoleUrl: 'https://console.cloud.google.com/firestore/databases',
    stepsVi: [
      'Bật Scheduled Backups / PITR trên Google Cloud Console cho named DB.',
      'Lưu tối thiểu 7–30 ngày và kiểm chứng khôi phục sang database phụ.',
    ],
    defaultStatus: 'PENDING_OWNER',
  },
  {
    number: '15',
    id: 'commercial_launch',
    name: 'Commercial Launch',
    purpose: 'Phê duyệt mở bán có kiểm soát 8 bước sau khi toàn bộ 7 cổng bắt buộc đạt VERIFIED.',
    requiredConfig: ['BUSINESS_MODE', 'PAYMENT_ENABLED', 'LIVE_PAYMENT_ENABLED'],
    consoleUrl: 'https://nexoone.asia/admin/commercial-launch',
    stepsVi: [
      'Hoàn tất toàn bộ 14 mục trên và xác nhận CI xanh.',
      'Mở /admin/commercial-launch để ghi nhận phê duyệt chính thức của chủ sở hữu.',
    ],
    defaultStatus: 'PENDING_OWNER',
    internalRoute: '/admin/commercial-launch',
  },
];

function badgeStyle(status: SetupStatus): string {
  switch (status) {
    case 'VERIFIED':
      return 'border-[#BBF7D0] bg-[#F0FDF4] text-[#16A34A] dark:bg-emerald-950/30 dark:border-emerald-800';
    case 'CONFIGURED':
      return 'border-[#A5F3FC] bg-[#ECFEFF] text-[#0E7490] dark:bg-cyan-950/30 dark:border-cyan-800';
    case 'PENDING_OWNER':
      return 'border-[#FDE68A] bg-[#FFFBEB] text-[#B45309] dark:bg-amber-950/30 dark:border-amber-800';
    case 'FAILED':
      return 'border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C] dark:bg-red-950/30 dark:border-red-800';
    case 'OPTIONAL':
      return 'border-[#CBD5E1] bg-[#F1F5F9] text-[#475467] dark:bg-slate-800/40 dark:border-slate-700 dark:text-slate-300';
    default:
      return 'border-[#E4E7EC] bg-[#F8FAFC] text-[#475467] dark:bg-slate-800/50 dark:border-slate-700 dark:text-slate-300';
  }
}

function normalizeServerStatus(raw: string | undefined, fallback: SetupStatus): SetupStatus {
  if (!raw) return fallback;
  if (raw === 'VERIFIED' || raw === 'CONFIGURED' || raw === 'FAILED' || raw === 'OPTIONAL' || raw === 'NOT_CONFIGURED') {
    return raw;
  }
  if (raw === 'BLOCKED_OWNER_ACTION' || raw === 'OWNER_CONFIRMED' || raw === 'PARTIAL') {
    return 'PENDING_OWNER';
  }
  return fallback;
}

interface DiagnosticStage {
  stage: string;
  ok: boolean;
  statusCode?: number;
  code?: string;
  reason?: string;
  durationMs: number;
  detail: string;
}

interface LiveTestResult {
  status: SetupStatus;
  databaseState?: string;
  message: string;
  checkedAt: string;
  stages?: DiagnosticStage[];
}

interface ServerIntegrationMapItem {
  status: string;
  missingEnvVars: string[];
  lastCheckedAt: string;
  verificationResult: string;
}

export const AdminSystemSetupPage: React.FC = () => {
  const { firebaseUser } = useAuth();
  const [loading, setLoading] = useState(false);
  const [serverMap, setServerMap] = useState<Record<string, ServerIntegrationMapItem>>({});
  const [testingId, setTestingId] = useState<string | null>(null);
  const [testResults, setTestResults] = useState<Record<string, LiveTestResult>>({});
  const [notice, setNotice] = useState<string | null>(null);

  const loadStatuses = useCallback(async () => {
    if (!firebaseUser) return;
    setLoading(true);
    setNotice(null);
    try {
      const token = await firebaseUser.getIdToken();
      const [res, healthRes] = await Promise.all([
        fetch('/api/ops?action=readiness_summary', {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch('/api/health?probe=db').catch(() => null),
      ]);
      if (res.ok) {
        const json = (await res.json()) as {
          data?: {
            integrations?: Array<{
              safeTestKey: string;
              status: string;
              missingEnvVars: string[];
              lastCheckedAt: string;
              verificationResult: string;
            }>;
          };
        };
        const map: Record<string, ServerIntegrationMapItem> = {};
        for (const item of json.data?.integrations || []) {
          map[item.safeTestKey] = {
            status: item.status,
            missingEnvVars: item.missingEnvVars || [],
            lastCheckedAt: item.lastCheckedAt,
            verificationResult: item.verificationResult,
          };
        }
        setServerMap(map);
      } else {
        setNotice('Cần quyền Super Admin / Admin để đồng bộ trạng thái biến môi trường từ máy chủ.');
      }

      if (healthRes?.ok) {
        const h = (await healthRes.json()) as {
          databaseState?: string;
          timestamp?: string;
          databaseMeta?: {
            credentialSource?: string;
            authCompat?: string;
            probeDiagnostic?: { stage?: string; reason?: string; restComparison?: string };
          };
        };
        if (h.databaseState) {
          const mappedStatus: SetupStatus =
            h.databaseState === 'READ_VERIFIED' || h.databaseState === 'WRITE_VERIFIED'
              ? 'VERIFIED'
              : h.databaseState === 'CONFIGURED_NOT_VERIFIED'
                ? 'CONFIGURED'
                : h.databaseState === 'NOT_CONFIGURED'
                  ? 'NOT_CONFIGURED'
                  : 'FAILED';
          const diagText = h.databaseMeta?.probeDiagnostic
            ? ` · stage=${h.databaseMeta.probeDiagnostic.stage || 'unknown'} · reason=${h.databaseMeta.probeDiagnostic.reason || 'UNCLASSIFIED'}${h.databaseMeta.probeDiagnostic.restComparison && h.databaseMeta.probeDiagnostic.restComparison !== 'not_run' ? ` · rest=${h.databaseMeta.probeDiagnostic.restComparison}` : ''}`
            : '';
          const syncMsg = `Health API: ${h.databaseState} (${h.databaseMeta?.credentialSource || 'unknown'}/${h.databaseMeta?.authCompat || 'default_sdk'})${diagText}`;
          const checkedAt = h.timestamp || new Date().toISOString();
          setTestResults((prev) => ({
            ...prev,
            firestore_named_db: prev.firestore_named_db?.stages?.length
              ? prev.firestore_named_db
              : { status: mappedStatus, databaseState: h.databaseState, message: syncMsg, checkedAt },
          }));
        }
      }
    } catch {
      setNotice('Không thể tải trạng thái thiết lập từ máy chủ.');
    } finally {
      setLoading(false);
    }
  }, [firebaseUser]);

  useEffect(() => {
    void loadStatuses();
  }, [loadStatuses]);

  const handleTest = async (sec: SetupSectionDef, includeWriteProbe = false) => {
    if (!sec.safeTestKey) return;
    if (!firebaseUser) {
      setNotice('Vui lòng đăng nhập tài khoản quản trị viên để chạy kiểm tra kết nối an toàn.');
      return;
    }
    setTestingId(includeWriteProbe ? `${sec.id}:write` : sec.id);
    try {
      const token = await firebaseUser.getIdToken();
      const res = await fetch('/api/ops?action=readiness_test', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          testKey: sec.safeTestKey,
          ...(includeWriteProbe ? { includeWriteProbe: true } : {}),
        }),
      });
      const json = (await res.json()) as {
        data?: {
          status?: string;
          databaseState?: string;
          message?: string;
          checkedAt?: string;
          stages?: DiagnosticStage[];
        };
        error?: { message?: string };
      };
      setTestResults((prev) => ({
        ...prev,
        [sec.id]: {
          status: normalizeServerStatus(json.data?.status, 'FAILED'),
          databaseState: json.data?.databaseState,
          message: json.data?.message || json.error?.message || `HTTP ${res.status}`,
          checkedAt: json.data?.checkedAt || new Date().toISOString(),
          stages: json.data?.stages,
        },
      }));
    } catch {
      setTestResults((prev) => ({
        ...prev,
        [sec.id]: {
          status: 'FAILED',
          message: 'Lỗi kết nối mạng khi kiểm tra an toàn.',
          checkedAt: new Date().toISOString(),
        },
      }));
    } finally {
      setTestingId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E4E7EC] dark:border-slate-800 pb-4">
        <div>
          <p className="text-xs font-semibold text-[#155EEF] inline-flex items-center gap-1.5">
            <Settings className="w-4 h-4" /> One-Time Setup Wizard · {CLIENT_ENV.version}
          </p>
          <h1 className="text-2xl font-bold text-[#081B33] dark:text-white mt-0.5">
            THIẾT LẬP HỆ THỐNG
          </h1>
          <p className="text-xs text-[#667085] dark:text-slate-400 mt-1 max-w-3xl">
            15 hạng mục cấu hình một lần cho toàn nền tảng. Không bao giờ hiển thị giá trị khóa bí mật và không yêu cầu cấu hình lại các dịch vụ đã xác minh.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            to="/admin/operations-center"
            className="px-3.5 py-2 rounded-md border border-[#D0D5DD] dark:border-slate-700 text-xs font-semibold hover:bg-[#F7F9FC] dark:hover:bg-slate-800"
          >
            Trung tâm Điều hành
          </Link>
          <button
            type="button"
            onClick={() => void loadStatuses()}
            disabled={loading}
            className="px-3.5 py-2 rounded-md bg-[#155EEF] text-white text-xs font-semibold hover:bg-[#0B4FD4] disabled:opacity-60 inline-flex items-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Đồng bộ trạng thái
          </button>
        </div>
      </div>

      <div className="p-3.5 rounded-md border border-[#E4E7EC] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900/60 text-xs text-[#475467] dark:text-slate-300 flex items-start gap-2.5">
        <Lock className="w-4 h-4 text-[#155EEF] shrink-0 mt-0.5" />
        <p>
          Mọi biến bí mật hạ tầng được quản lý trực tiếp trên Vercel (tách biệt Production / Preview / Development), Firebase, PayOS và Resend. Giao diện này chỉ kiểm tra tên biến còn thiếu và gọi kiểm tra an toàn (read-only).
        </p>
      </div>

      {notice && (
        <div className="p-3 rounded-md border border-[#BAE6FD] bg-[#F0F9FF] text-[#0369A1] text-xs">
          {notice}
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        {SETUP_SECTIONS.map((sec) => {
          const live = sec.safeTestKey ? serverMap[sec.safeTestKey] : undefined;
          const tested = testResults[sec.id];
          const status: SetupStatus = tested?.status || normalizeServerStatus(live?.status, sec.defaultStatus);
          const missing = live?.missingEnvVars || [];
          const lastChecked = tested?.checkedAt || live?.lastCheckedAt;
          const detailMsg = tested?.message || live?.verificationResult || sec.errorHint || 'Chưa chạy kiểm tra trực tuyến.';

          return (
            <section
              key={sec.id}
              className="rounded-lg border border-[#E4E7EC] dark:border-slate-800 bg-white dark:bg-[#0F172A] p-4 flex flex-col gap-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-[11px] font-mono text-[#155EEF] font-semibold">Mục {sec.number}</p>
                  <h2 className="text-sm font-bold text-[#081B33] dark:text-white">{sec.name}</h2>
                  <p className="text-xs text-[#667085] dark:text-slate-400 mt-0.5">{sec.purpose}</p>
                </div>
                <span className={`font-mono text-[10.5px] font-semibold px-2 py-0.5 rounded border whitespace-nowrap ${badgeStyle(status)}`}>
                  {status}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] rounded-md bg-[#F8FAFC] dark:bg-slate-800/40 p-2.5 border border-[#E4E7EC] dark:border-slate-800">
                <div>
                  <p className="font-semibold text-[#344054] dark:text-slate-200">Cấu hình yêu cầu</p>
                  <p className="font-mono text-[#081B33] dark:text-slate-300 break-words mt-0.5">
                    {sec.requiredConfig.join(', ')}
                  </p>
                </div>
                <div>
                  <p className="font-semibold text-[#344054] dark:text-slate-200">Biến còn thiếu (chỉ tên)</p>
                  <p className={`font-mono break-words mt-0.5 ${missing.length > 0 ? 'text-[#B45309]' : 'text-[#16A34A]'}`}>
                    {missing.length > 0 ? missing.join(', ') : live ? 'Đã khai báo đủ' : 'Chưa đồng bộ'}
                  </p>
                </div>
              </div>

              <ol className="list-decimal list-inside text-[11px] text-[#475467] dark:text-slate-300 space-y-0.5">
                {sec.stepsVi.map((st, idx) => (
                  <li key={idx}>{st}</li>
                ))}
              </ol>

              {tested?.stages && tested.stages.length > 0 && (
                <div className="space-y-1 rounded-md border border-[#E4E7EC] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900/50 p-2.5 text-[11px]">
                  <p className="font-semibold text-[#344054] dark:text-slate-200">Chẩn đoán từng bước (không chứa token/secret)</p>
                  {tested.stages.map((st) => (
                    <div key={st.stage} className="flex items-start justify-between gap-2 font-mono">
                      <span className={st.ok ? 'text-[#16A34A]' : 'text-[#DC2626]'}>
                        {st.ok ? 'PASS' : 'FAIL'} · {st.stage}
                      </span>
                      <span className="text-[#667085] text-right">
                        {st.reason ? `${st.reason} · ` : ''}{st.durationMs}ms
                      </span>
                    </div>
                  ))}
                </div>
              )}

              <p className="text-[11px] text-[#667085] font-mono border-t border-[#E4E7EC] dark:border-slate-800 pt-2">
                {status === 'VERIFIED' ? <CheckCircle2 className="w-3.5 h-3.5 inline text-[#16A34A] mr-1" /> : null}
                {detailMsg}
                {lastChecked ? ` · ${new Date(lastChecked).toLocaleString('vi-VN', { hour12: false })}` : ''}
              </p>

              <div className="flex flex-wrap items-center justify-between gap-2 mt-auto pt-1">
                <div className="flex items-center gap-3">
                  <a
                    href={sec.consoleUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#155EEF] hover:underline"
                  >
                    Bảng điều khiển <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                  {sec.internalRoute && (
                    <Link
                      to={sec.internalRoute}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#344054] dark:text-slate-200 hover:underline"
                    >
                      <ShieldCheck className="w-3.5 h-3.5" /> Mở màn hình
                    </Link>
                  )}
                </div>

                {sec.safeTestKey && (
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void handleTest(sec, false)}
                      disabled={testingId === sec.id || testingId === `${sec.id}:write`}
                      className="px-3 py-1.5 rounded-md border border-[#D0D5DD] dark:border-slate-700 text-xs font-semibold text-[#344054] dark:text-slate-200 hover:bg-[#F7F9FC] dark:hover:bg-slate-800 disabled:opacity-60 inline-flex items-center gap-1.5"
                    >
                      <FlaskConical className={`w-3.5 h-3.5 ${testingId === sec.id ? 'animate-pulse text-[#155EEF]' : ''}`} />
                      {testingId === sec.id ? 'Đang kiểm tra...' : 'Kiểm tra an toàn'}
                    </button>
                    {sec.id === 'firestore_named_db' && (
                      <button
                        type="button"
                        onClick={() => void handleTest(sec, true)}
                        disabled={testingId === sec.id || testingId === `${sec.id}:write`}
                        className="px-3 py-1.5 rounded-md border border-[#BFDBFE] bg-[#EFF5FF] text-xs font-semibold text-[#155EEF] hover:bg-blue-100 disabled:opacity-60 inline-flex items-center gap-1.5"
                      >
                        <FlaskConical className={`w-3.5 h-3.5 ${testingId === `${sec.id}:write` ? 'animate-pulse' : ''}`} />
                        {testingId === `${sec.id}:write` ? 'Đang ghi thử...' : 'Kiểm tra Ghi + Dọn dẹp'}
                      </button>
                    )}
                  </div>
                )}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
};
