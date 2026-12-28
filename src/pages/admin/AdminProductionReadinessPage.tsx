import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  FlaskConical,
  Lock,
  Mail,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { CLIENT_ENV } from '../../config/env';

type ReadinessStatusLabel =
  | 'CONFIGURED'
  | 'OWNER_CONFIRMED'
  | 'VERIFIED'
  | 'IMPLEMENTED'
  | 'PARTIAL'
  | 'NOT_CONFIGURED'
  | 'OPTIONAL'
  | 'BLOCKED_OWNER_ACTION'
  | 'FAILED';

type CommercialImpactLevel = 'BLOCKER' | 'RECOMMENDED' | 'OPTIONAL';

interface IntegrationCard {
  id: string;
  name: string;
  category: string;
  status: ReadinessStatusLabel;
  requiredEnvVars: string[];
  missingEnvVars: string[];
  consoleUrl: string;
  instructions: string;
  stepsVi: string[];
  verificationResult: string;
  lastCheckedAt: string;
  safeTestKey: string;
  ownerAction: string;
  commercialImpact: CommercialImpactLevel;
  commercialBlocker: boolean;
}

interface LaunchGateRow {
  gate: string;
  title: string;
  mandatory?: boolean;
  status: ReadinessStatusLabel;
  blockerReason: string;
  verificationEvidence?: string;
  lastCheckedAt?: string;
  responsibleRole?: string;
  requiredOwnerAction?: string;
  blockingIssue?: string;
  recommendedResolution?: string;
}

interface CommercialLaunchControl {
  canActivateCommercial: boolean;
  blockingGates: string[];
  summaryVi: string;
  gates: LaunchGateRow[];
}

interface ReadinessPayload {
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
    configured?: number;
    implemented: number;
    partial: number;
    optional?: number;
    blockedOwnerAction: number;
    notConfigured: number;
    failed: number;
    commercialBlockers: number;
  };
  integrations: IntegrationCard[];
  launchControl?: CommercialLaunchControl;
  gates: LaunchGateRow[];
}

interface SafeTestResult {
  testKey: string;
  ok: boolean;
  status: ReadinessStatusLabel;
  message: string;
  checkedAt: string;
}

interface EmailTemplateRow {
  key: string;
  labelVi: string;
  category: string;
  subjectTemplate: string;
  descriptionVi: string;
  canOptOut: boolean;
}

interface EmailDnsRow {
  type: 'TXT' | 'CNAME';
  host: string;
  value: string;
  purpose: 'SPF' | 'DKIM' | 'DMARC';
  noteVi: string;
}

interface EmailLogRow {
  id: string;
  templateKey: string;
  recipientMasked: string;
  status: string;
  provider: string;
  attempt: number;
  createdAt: string;
  errorMessage?: string;
}

interface EmailTemplatesResponse {
  provider: string;
  configured: boolean;
  fromDomain: string | null;
  verifiedDomain?: string;
  maxRetryAttempts: number;
  templates: EmailTemplateRow[];
  dnsRequirements: EmailDnsRow[];
  count: number;
}

interface EmailThreadMetaRow {
  id: string;
  folder: 'inbox' | 'sent' | 'failed' | 'archived';
  subject: string;
  counterpartyMasked: string;
  unread: boolean;
  lastEventType: string;
  customerId: string | null;
  ticketId: string | null;
  messageCount: number;
  updatedAt: string;
}

interface EmailInboxResponse {
  threads: EmailThreadMetaRow[];
  counts: { inbox: number; sent: number; failed: number; archived: number };
  webhookSecretConfigured: boolean;
  verifiedDomain: string;
}

interface HealthResponse {
  version: string;
  businessMode: string;
  databaseState: string;
  databaseMeta?: {
    projectId: string | null;
    databaseId: string;
    readVerified: boolean;
    writeVerified: boolean;
    databaseMismatchWarning: string | null;
    invalidJsonWarning: string | null;
    invalidPrivateKeyWarning: string | null;
  };
}

function statusClass(status: ReadinessStatusLabel): string {
  switch (status) {
    case 'VERIFIED':
      return 'text-[#16A34A] border-[#BBF7D0] bg-[#F0FDF4] dark:bg-emerald-950/30 dark:border-emerald-800';
    case 'CONFIGURED':
    case 'OWNER_CONFIRMED':
      return 'text-[#0E7490] border-[#A5F3FC] bg-[#ECFEFF] dark:bg-cyan-950/30 dark:border-cyan-800';
    case 'IMPLEMENTED':
      return 'text-[#155EEF] border-[#BFDBFE] bg-[#EFF6FF] dark:bg-blue-950/30 dark:border-blue-800';
    case 'PARTIAL':
      return 'text-[#0284C7] border-[#BAE6FD] bg-[#F0F9FF] dark:bg-sky-950/30 dark:border-sky-800';
    case 'OPTIONAL':
      return 'text-[#475467] border-[#CBD5E1] bg-[#F1F5F9] dark:text-slate-300 dark:border-slate-700 dark:bg-slate-800/40';
    case 'BLOCKED_OWNER_ACTION':
      return 'text-[#B45309] border-[#FDE68A] bg-[#FFFBEB] dark:bg-amber-950/30 dark:border-amber-800';
    case 'FAILED':
      return 'text-[#B91C1C] border-[#FECACA] bg-[#FEF2F2] dark:bg-red-950/30 dark:border-red-800';
    default:
      return 'text-[#475467] border-[#E4E7EC] bg-[#F8FAFC] dark:text-slate-300 dark:border-slate-700 dark:bg-slate-800/50';
  }
}

function statusTextClass(status: ReadinessStatusLabel): string {
  switch (status) {
    case 'VERIFIED':
      return 'text-[#16A34A]';
    case 'CONFIGURED':
      return 'text-[#0E7490]';
    case 'IMPLEMENTED':
      return 'text-[#155EEF]';
    case 'PARTIAL':
      return 'text-[#0284C7]';
    case 'OPTIONAL':
      return 'text-[#64748B]';
    case 'BLOCKED_OWNER_ACTION':
      return 'text-[#D97706]';
    case 'FAILED':
      return 'text-[#DC2626]';
    default:
      return 'text-[#475467] dark:text-slate-300';
  }
}

function impactLabelVi(level: CommercialImpactLevel): { text: string; className: string } {
  switch (level) {
    case 'BLOCKER':
      return { text: 'Chặn mở bán thương mại', className: 'text-[#B45309] dark:text-amber-400' };
    case 'RECOMMENDED':
      return { text: 'Khuyến nghị trước ra mắt', className: 'text-[#0284C7] dark:text-sky-400' };
    default:
      return { text: 'Tùy chọn giai đoạn sau', className: 'text-[#667085] dark:text-slate-400' };
  }
}

function formatTime(iso: string | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('vi-VN', { hour12: false });
}

const DEFAULT_SEVEN_GATES: LaunchGateRow[] = [
  {
    gate: 'G16',
    title: 'Database Production Acceptance (Named Firestore DB)',
    mandatory: true,
    status: 'BLOCKED_OWNER_ACTION',
    blockerReason: 'Cần xác minh Firebase Admin SDK và deploy rules/indexes có phê duyệt.',
  },
  {
    gate: 'G17',
    title: 'Live Deployment & Domain Acceptance (J01–J15 / A01–A15)',
    mandatory: true,
    status: 'BLOCKED_OWNER_ACTION',
    blockerReason: 'Cần xác nhận deploy V6.3.1 trên nexoone.asia, CI xanh, Logout toàn portal và redirect www → apex.',
  },
  {
    gate: 'G18',
    title: 'PayOS & Live Payment Acceptance',
    mandatory: true,
    status: 'BLOCKED_OWNER_ACTION',
    blockerReason: 'Owner đã cấu hình PayOS; giữ khóa thanh toán = false cho tới khi đối chiếu nghiệm thu độc lập.',
  },
  {
    gate: 'EMAIL',
    title: 'Transactional Email Acceptance (Resend mail.nexoone.asia + Webhook)',
    mandatory: true,
    status: 'CONFIGURED',
    blockerReason: 'Cần kiểm chứng gửi/nhận live và webhook RESEND_WEBHOOK_SECRET.',
  },
  {
    gate: 'LEGAL_TAX',
    title: 'Legal, Privacy & E-Invoice / VAT Approval',
    mandatory: true,
    status: 'BLOCKED_OWNER_ACTION',
    blockerReason: 'Cần rà soát pháp lý, điều khoản/hoàn tiền và hợp đồng hóa đơn điện tử.',
  },
  {
    gate: 'SECURITY',
    title: 'Security & Signing Secrets Acceptance',
    mandatory: true,
    status: 'BLOCKED_OWNER_ACTION',
    blockerReason: 'Cần thiết lập SESSION_SECRET và ORDER_RECEIPT_SECRET trên Vercel Production.',
  },
  {
    gate: 'OWNER',
    title: 'Explicit Owner Launch Approval',
    mandatory: true,
    status: 'BLOCKED_OWNER_ACTION',
    blockerReason: 'Chủ sở hữu chỉ mở BUSINESS_MODE=commercial sau khi đủ 6 cổng trên đạt VERIFIED.',
  },
];

export const AdminProductionReadinessPage: React.FC = () => {
  const { firebaseUser } = useAuth();
  const [activeTab, setActiveTab] = useState<'integrations' | 'email' | 'gates'>('integrations');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [readiness, setReadiness] = useState<ReadinessPayload | null>(null);
  const [emailMeta, setEmailMeta] = useState<EmailTemplatesResponse | null>(null);
  const [emailLogs, setEmailLogs] = useState<EmailLogRow[]>([]);
  const [emailInbox, setEmailInbox] = useState<EmailInboxResponse | null>(null);
  const [emailFolder, setEmailFolder] = useState<'all' | 'inbox' | 'sent' | 'failed' | 'archived'>('all');
  const [emailQuery, setEmailQuery] = useState('');
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [testingKey, setTestingKey] = useState<string | null>(null);
  const [testResults, setTestResults] = useState<Record<string, SafeTestResult>>({});

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    setAuthNotice(null);
    try {
      const [healthRes, emailRes] = await Promise.all([
        fetch('/api/health?probe=db'),
        fetch('/api/ops?action=email_templates'),
      ]);
      if (healthRes.ok) {
        setHealth((await healthRes.json()) as HealthResponse);
      }
      if (emailRes.ok) {
        const json = (await emailRes.json()) as { data?: EmailTemplatesResponse };
        if (json.data) setEmailMeta(json.data);
      }

      if (firebaseUser) {
        const idToken = await firebaseUser.getIdToken();
        const headers = { Authorization: `Bearer ${idToken}` };
        const [summaryRes, logsRes, inboxRes] = await Promise.all([
          fetch('/api/ops?action=readiness_summary', { headers }),
          fetch('/api/ops?action=email_logs&limit=20', { headers }),
          fetch(`/api/ops?action=email_inbox&folder=${encodeURIComponent(emailFolder)}&q=${encodeURIComponent(emailQuery)}&limit=30`, { headers }),
        ]);

        if (summaryRes.ok) {
          const json = (await summaryRes.json()) as { data?: ReadinessPayload };
          if (json.data) setReadiness(json.data);
        } else if (summaryRes.status === 401 || summaryRes.status === 403) {
          setAuthNotice('Đăng nhập bằng tài khoản quản trị viên để tải đầy đủ 18 thẻ tích hợp và chạy kiểm tra an toàn.');
        }

        if (logsRes.ok) {
          const json = (await logsRes.json()) as { data?: { logs?: EmailLogRow[] } };
          if (Array.isArray(json.data?.logs)) setEmailLogs(json.data.logs);
        }

        if (inboxRes.ok) {
          const json = (await inboxRes.json()) as { data?: EmailInboxResponse };
          if (json.data) setEmailInbox(json.data);
        }
      } else {
        setAuthNotice('Đang hiển thị dữ liệu công khai an toàn. Đăng nhập Admin để xem 18 thẻ tích hợp và chạy kiểm tra kết nối.');
      }
    } catch {
      setError('Không thể tải dữ liệu kiểm tra sẵn sàng lúc này. Vui lòng thử lại.');
    } finally {
      setLoading(false);
    }
  }, [firebaseUser, emailFolder, emailQuery]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleSafeTest = async (testKey: string) => {
    if (!firebaseUser) {
      setAuthNotice('Vui lòng đăng nhập tài khoản quản trị viên để chạy kiểm tra kết nối an toàn.');
      return;
    }
    setTestingKey(testKey);
    setError(null);
    try {
      const idToken = await firebaseUser.getIdToken();
      const res = await fetch('/api/ops?action=readiness_test', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({ testKey }),
      });
      const json = (await res.json()) as { data?: SafeTestResult; error?: { message?: string } };
      if (!res.ok || !json.data) {
        setTestResults((prev) => ({
          ...prev,
          [testKey]: {
            testKey,
            ok: false,
            status: 'FAILED',
            message: json.error?.message || `Yêu cầu kiểm tra thất bại (HTTP ${res.status}).`,
            checkedAt: new Date().toISOString(),
          },
        }));
      } else {
        setTestResults((prev) => ({ ...prev, [testKey]: json.data! }));
      }
    } catch {
      setTestResults((prev) => ({
        ...prev,
        [testKey]: {
          testKey,
          ok: false,
          status: 'FAILED',
          message: 'Lỗi kết nối mạng khi gọi kiểm tra an toàn.',
          checkedAt: new Date().toISOString(),
        },
      }));
    } finally {
      setTestingKey(null);
    }
  };

  const launchControl = readiness?.launchControl;
  const gatesToDisplay = launchControl?.gates ?? readiness?.gates ?? DEFAULT_SEVEN_GATES;
  const isCommercialLocked = !(launchControl?.canActivateCommercial ?? false);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E4E7EC] dark:border-slate-800 pb-5">
        <div>
          <p className="text-xs font-semibold text-[#155EEF] inline-flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4" /> Production Configuration Center · {readiness?.version || CLIENT_ENV.version}
          </p>
          <h1 className="text-2xl font-bold text-[#081B33] dark:text-white mt-1">
            Trung tâm Kích hoạt Thương mại &amp; Kiểm soát Ra mắt (V6.3.1)
          </h1>
          <p className="text-sm text-[#667085] dark:text-slate-400 mt-1 max-w-3xl">
            Commercial Activation Control Center: quản lý 18 hạng mục (CONFIGURED / OWNER_CONFIRMED / VERIFIED / OPTIONAL / BLOCKED_OWNER_ACTION), quy trình mở bán 8 bước, nhật ký phê duyệt, hướng dẫn rollback khẩn cấp và khóa an toàn 7 cổng thương mại. Không tự ý mở cờ thanh toán hay báo VERIFIED khi chưa có bằng chứng độc lập.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/admin/system/readiness"
            className="px-3.5 py-2 rounded-md border border-[#D0D5DD] dark:border-slate-700 text-xs font-semibold text-[#344054] dark:text-slate-200 hover:bg-[#F7F9FC] dark:hover:bg-slate-800 inline-flex items-center gap-1.5"
          >
            <Activity className="w-3.5 h-3.5" /> Checklist kỹ thuật A–K
          </Link>
          <button
            type="button"
            onClick={() => void loadData()}
            disabled={loading}
            className="px-3.5 py-2 rounded-md bg-[#155EEF] text-white text-xs font-semibold hover:bg-[#0B4FD4] disabled:opacity-60 inline-flex items-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Kiểm tra lại
          </button>
        </div>
      </div>

      {/* Unified 7-Gate Commercial Launch Control Banner */}
      <div
        className={`p-4 rounded-lg border flex flex-wrap items-start justify-between gap-3 ${
          isCommercialLocked
            ? 'border-[#FDE68A] bg-[#FFFBEB] dark:bg-amber-950/20 dark:border-amber-800'
            : 'border-[#BBF7D0] bg-[#F0FDF4] dark:bg-emerald-950/20 dark:border-emerald-800'
        }`}
      >
        <div className="flex items-start gap-3">
          {isCommercialLocked ? (
            <ShieldAlert className="w-5 h-5 text-[#D97706] shrink-0 mt-0.5" />
          ) : (
            <CheckCircle2 className="w-5 h-5 text-[#16A34A] shrink-0 mt-0.5" />
          )}
          <div>
            <p className={`text-sm font-bold ${isCommercialLocked ? 'text-[#92400E] dark:text-amber-300' : 'text-[#166534] dark:text-emerald-300'}`}>
              {isCommercialLocked
                ? 'Khóa An toàn Thương mại đang BẬT (Pre-Commercial Mode)'
                : 'Tất cả 7 cổng nghiệm thu bắt buộc đã đạt VERIFIED'}
            </p>
            <p className={`text-xs mt-0.5 ${isCommercialLocked ? 'text-[#92400E]/90 dark:text-amber-200/80' : 'text-[#166534]/90'}`}>
              {launchControl?.summaryVi ||
                'Không thể kích hoạt chế độ commercial khi bất kỳ cổng bắt buộc nào (G16, G17, G18, EMAIL, LEGAL_TAX, SECURITY, OWNER) chưa đạt VERIFIED.'}
            </p>
          </div>
        </div>
        <div className="text-xs font-mono font-semibold text-[#92400E] dark:text-amber-300">
          {isCommercialLocked ? `Chặn: ${(launchControl?.blockingGates ?? DEFAULT_SEVEN_GATES.map((g) => g.gate)).length}/7 cổng` : 'Sẵn sàng phê duyệt'}
        </div>
      </div>

      {error && (
        <div className="p-3.5 rounded-md border border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C] text-xs font-medium">
          {error}
        </div>
      )}
      {authNotice && (
        <div className="p-3.5 rounded-md border border-[#BAE6FD] bg-[#F0F9FF] text-[#0369A1] dark:bg-sky-950/30 dark:border-sky-800 dark:text-sky-200 text-xs">
          {authNotice}
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-lg border border-[#E4E7EC] dark:border-slate-800 bg-white dark:bg-[#0F172A]">
          <p className="text-[11px] font-medium text-[#667085]">Chế độ vận hành</p>
          <p className="text-lg font-bold font-mono text-[#081B33] dark:text-white mt-1">
            {health?.businessMode || CLIENT_ENV.businessMode}
          </p>
          <p className="text-[11px] text-[#667085] mt-1 inline-flex items-center gap-1">
            <Lock className="w-3 h-3" /> SEO: {readiness?.seoPolicy || 'noindex, nofollow'}
          </p>
        </div>
        <div className="p-4 rounded-lg border border-[#E4E7EC] dark:border-slate-800 bg-white dark:bg-[#0F172A]">
          <p className="text-[11px] font-medium text-[#667085]">Cơ sở dữ liệu (Named DB)</p>
          <p className="text-lg font-bold font-mono text-[#081B33] dark:text-white mt-1">
            {health?.databaseState || 'CHECKING...'}
          </p>
          <p className="text-[11px] text-[#667085] mt-1">
            Read: {health?.databaseMeta?.readVerified ? 'VERIFIED' : 'NO'} · Write: LOCKED
          </p>
        </div>
        <div className="p-4 rounded-lg border border-[#E4E7EC] dark:border-slate-800 bg-white dark:bg-[#0F172A]">
          <p className="text-[11px] font-medium text-[#667085]">Thẻ tích hợp blocking</p>
          <p className="text-lg font-bold font-mono text-[#D97706] mt-1">
            {readiness ? `${readiness.counts.commercialBlockers} / ${readiness.counts.total}` : '— / 18'}
          </p>
          <p className="text-[11px] text-[#667085] mt-1 inline-flex items-center gap-1">
            <AlertTriangle className="w-3 h-3 text-[#D97706]" /> Cần hành động chủ sở hữu
          </p>
        </div>
        <div className="p-4 rounded-lg border border-[#E4E7EC] dark:border-slate-800 bg-white dark:bg-[#0F172A]">
          <p className="text-[11px] font-medium text-[#667085]">Mẫu Email Giao dịch (VI/EN)</p>
          <p className="text-lg font-bold font-mono text-[#081B33] dark:text-white mt-1">
            {emailMeta ? emailMeta.count : 18} templates
          </p>
          <p className="text-[11px] text-[#667085] mt-1 inline-flex items-center gap-1">
            <Mail className="w-3 h-3" /> {emailMeta?.verifiedDomain || 'mail.nexoone.asia'}
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[#E4E7EC] dark:border-slate-800">
        {[
          { key: 'integrations', label: `Hạng mục Sẵn sàng (${readiness?.counts.total ?? 18})` },
          { key: 'email', label: 'Email Center 360 & DNS (mail.nexoone.asia)' },
          { key: 'gates', label: 'Kiểm soát Ra mắt (7 Cổng) & Khóa Thanh toán' },
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveTab(tab.key as typeof activeTab)}
            className={`px-4 py-2.5 text-xs font-semibold border-b-2 transition-colors ${
              activeTab === tab.key
                ? 'border-[#155EEF] text-[#155EEF]'
                : 'border-transparent text-[#667085] hover:text-[#101828] dark:hover:text-white'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'integrations' && (
        <div>
          {!readiness ? (
            <div className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg p-6 text-sm text-[#667085]">
              {loading
                ? 'Đang tải 12 thẻ cấu hình tích hợp...'
                : 'Cần đăng nhập bằng tài khoản quản trị viên để tải chi tiết 12 thẻ tích hợp từ /api/ops?action=readiness_summary.'}
            </div>
          ) : (
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
              {readiness.integrations.map((item) => {
                const impact = impactLabelVi(item.commercialImpact);
                const probe = testResults[item.safeTestKey];
                const isTesting = testingKey === item.safeTestKey;
                return (
                  <div
                    key={item.id}
                    className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg p-5 flex flex-col gap-3"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-bold text-[#101828] dark:text-white">{item.name}</h3>
                        <p className={`text-[11px] font-semibold mt-0.5 ${impact.className}`}>
                          {impact.text} · <span className="uppercase text-[#667085] font-normal">{item.category}</span>
                        </p>
                      </div>
                      <span
                        className={`font-mono text-[11px] font-semibold px-2 py-0.5 rounded border whitespace-nowrap ${statusClass(item.status)}`}
                      >
                        {item.status}
                      </span>
                    </div>

                    <p className="text-xs text-[#475467] dark:text-slate-300">{item.instructions}</p>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] bg-[#F8FAFC] dark:bg-slate-800/40 rounded-md p-3 border border-[#E4E7EC] dark:border-slate-800">
                      <div>
                        <p className="font-semibold text-[#344054] dark:text-slate-200 mb-1">Biến môi trường yêu cầu</p>
                        <p className="font-mono text-[#081B33] dark:text-slate-300 break-words">
                          {item.requiredEnvVars.length > 0 ? item.requiredEnvVars.join(', ') : '(Không yêu cầu)'}
                        </p>
                      </div>
                      <div>
                        <p className="font-semibold text-[#344054] dark:text-slate-200 mb-1">Biến còn thiếu (chỉ tên biến)</p>
                        <p className={`font-mono break-words ${item.missingEnvVars.length > 0 ? 'text-[#B45309] dark:text-amber-400' : 'text-[#16A34A]'}`}>
                          {item.missingEnvVars.length > 0 ? item.missingEnvVars.join(', ') : 'Đã khai báo đủ'}
                        </p>
                      </div>
                    </div>

                    {item.stepsVi.length > 0 && (
                      <div className="text-xs text-[#475467] dark:text-slate-300">
                        <p className="font-semibold text-[#101828] dark:text-white mb-1">Các bước thiết lập:</p>
                        <ol className="list-decimal list-inside space-y-0.5 text-[11px]">
                          {item.stepsVi.map((step, idx) => (
                            <li key={idx}>{step}</li>
                          ))}
                        </ol>
                      </div>
                    )}

                    <div className="text-[11px] text-[#667085] space-y-1 border-t border-[#E4E7EC] dark:border-slate-800 pt-2.5">
                      <p>
                        <span className="font-semibold text-[#344054] dark:text-slate-200">Hành động chủ sở hữu:</span>{' '}
                        {item.ownerAction}
                      </p>
                      <p className="font-mono">
                        Kết quả gần nhất: {item.verificationResult} · {formatTime(item.lastCheckedAt)}
                      </p>
                    </div>

                    {probe && (
                      <div
                        className={`text-[11px] p-2.5 rounded-md border ${statusClass(probe.status)}`}
                      >
                        <p className="font-semibold font-mono">
                          Safe Test: {probe.status} ({formatTime(probe.checkedAt)})
                        </p>
                        <p className="mt-0.5">{probe.message}</p>
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1 mt-auto">
                      <a
                        href={item.consoleUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#155EEF] hover:underline"
                      >
                        Mở bảng điều khiển <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                      <button
                        type="button"
                        onClick={() => void handleSafeTest(item.safeTestKey)}
                        disabled={isTesting}
                        className="px-3 py-1.5 rounded-md border border-[#D0D5DD] dark:border-slate-700 text-xs font-semibold text-[#344054] dark:text-slate-200 hover:bg-[#F7F9FC] dark:hover:bg-slate-800 disabled:opacity-60 inline-flex items-center gap-1.5"
                      >
                        <FlaskConical className={`w-3.5 h-3.5 ${isTesting ? 'animate-pulse text-[#155EEF]' : ''}`} />
                        {isTesting ? 'Đang kiểm tra...' : 'Kiểm tra kết nối an toàn'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {activeTab === 'email' && (
        <div className="space-y-6">
          {/* Email Center 360: Inbox / Sent / Failed / Archived */}
          <div className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg overflow-hidden">
            <div className="p-4 border-b border-[#E4E7EC] dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-bold text-[#081B33] dark:text-white">
                  Email Center 360 — Hội thoại &amp; Trạng thái Resend Webhook
                </h2>
                <p className="text-[11px] text-[#667085] mt-0.5 font-mono">
                  Webhook: https://nexoone.asia/api/ops?action=email_webhook&amp;provider=resend · Secret: {emailInbox?.webhookSecretConfigured ? 'CONFIGURED' : 'NOT_CONFIGURED'} · Domain: {emailMeta?.verifiedDomain || 'mail.nexoone.asia'}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {(['all', 'inbox', 'sent', 'failed', 'archived'] as const).map((folder) => (
                  <button
                    key={folder}
                    type="button"
                    onClick={() => setEmailFolder(folder)}
                    className={`px-2.5 py-1 rounded text-[11px] font-semibold border ${
                      emailFolder === folder
                        ? 'bg-[#155EEF] text-white border-[#155EEF]'
                        : 'border-[#D0D5DD] dark:border-slate-700 text-[#475467] dark:text-slate-300'
                    }`}
                  >
                    {folder.toUpperCase()}
                    {folder !== 'all' && emailInbox ? ` (${emailInbox.counts[folder] ?? 0})` : ''}
                  </button>
                ))}
                <input
                  type="search"
                  value={emailQuery}
                  onChange={(e) => setEmailQuery(e.target.value)}
                  placeholder="Tìm tiêu đề / người nhận..."
                  className="px-2.5 py-1 rounded border border-[#D0D5DD] dark:border-slate-700 bg-transparent text-[11px] w-44"
                />
              </div>
            </div>
            {(emailInbox?.threads ?? []).length === 0 ? (
              <div className="p-4 text-xs text-[#667085]">
                Chưa có luồng email trong thư mục này. Khi đăng ký Resend Webhook và cấu hình <code className="font-mono">RESEND_WEBHOOK_SECRET</code>, các sự kiện sent/delivered/bounced/complained/failed/opened/clicked/received sẽ tự động xuất hiện tại đây.
              </div>
            ) : (
              <table className="w-full text-xs border-collapse min-w-[700px]">
                <thead>
                  <tr className="bg-[#F7F9FC] dark:bg-slate-800/60 border-b border-[#E4E7EC] dark:border-slate-700 text-left">
                    <th className="p-3">Thư mục</th>
                    <th className="p-3">Tiêu đề</th>
                    <th className="p-3">Đối tác (che)</th>
                    <th className="p-3">Sự kiện cuối</th>
                    <th className="p-3">Tin nhắn</th>
                    <th className="p-3">Cập nhật</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E4E7EC] dark:divide-slate-800">
                  {emailInbox!.threads.map((th) => (
                    <tr key={th.id}>
                      <td className="p-3 font-mono text-[11px] uppercase">{th.folder}</td>
                      <td className="p-3 font-medium text-[#101828] dark:text-white">{th.subject}</td>
                      <td className="p-3 font-mono text-[11px]">{th.counterpartyMasked}</td>
                      <td className="p-3 font-mono text-[11px] text-[#155EEF]">{th.lastEventType}</td>
                      <td className="p-3 font-mono text-[11px]">{th.messageCount}</td>
                      <td className="p-3 font-mono text-[11px]">{formatTime(th.updatedAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          <div className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg overflow-x-auto">
            <div className="p-4 border-b border-[#E4E7EC] dark:border-slate-800">
              <h2 className="text-sm font-bold text-[#081B33] dark:text-white">
                Danh mục Mẫu Email Giao dịch ({emailMeta?.count ?? 0}) — Resend ({emailMeta?.verifiedDomain || 'mail.nexoone.asia'})
              </h2>
              <p className="text-[11px] text-[#667085] mt-0.5">
                Tất cả biến đầu vào đều được mã hóa HTML an toàn. Hệ thống chống gửi trùng qua idempotencyKey (TTL 24 giờ), thử lại tối đa {emailMeta?.maxRetryAttempts ?? 3} lần và không giả lập gửi thành công khi chưa có API key.
              </p>
            </div>
            <table className="w-full text-xs border-collapse min-w-[780px]">
              <thead>
                <tr className="bg-[#F7F9FC] dark:bg-slate-800/60 border-b border-[#E4E7EC] dark:border-slate-700 text-left">
                  <th className="p-3">Mã mẫu</th>
                  <th className="p-3">Tên hiển thị</th>
                  <th className="p-3">Nhóm</th>
                  <th className="p-3">Tiêu đề</th>
                  <th className="p-3">Tùy chọn nhận</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E7EC] dark:divide-slate-800">
                {(emailMeta?.templates ?? []).map((tpl) => (
                  <tr key={tpl.key}>
                    <td className="p-3 font-mono text-[11px] font-semibold text-[#155EEF]">{tpl.key}</td>
                    <td className="p-3 font-medium text-[#101828] dark:text-white">{tpl.labelVi}</td>
                    <td className="p-3 uppercase text-[11px] text-[#667085]">{tpl.category}</td>
                    <td className="p-3 text-[#475467] dark:text-slate-300">{tpl.subjectTemplate}</td>
                    <td className="p-3 text-[11px]">{tpl.canOptOut ? 'Cho phép tắt' : 'Bắt buộc'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg overflow-x-auto">
            <div className="p-4 border-b border-[#E4E7EC] dark:border-slate-800">
              <h2 className="text-sm font-bold text-[#081B33] dark:text-white">
                Cấu hình DNS Xác thực Email (SPF, DKIM, DMARC) cho mail.nexoone.asia
              </h2>
            </div>
            <table className="w-full text-xs border-collapse min-w-[780px]">
              <thead>
                <tr className="bg-[#F7F9FC] dark:bg-slate-800/60 border-b border-[#E4E7EC] dark:border-slate-700 text-left">
                  <th className="p-3">Chuẩn</th>
                  <th className="p-3">Loại</th>
                  <th className="p-3">Host</th>
                  <th className="p-3">Giá trị đề xuất</th>
                  <th className="p-3">Ghi chú</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E7EC] dark:divide-slate-800">
                {(emailMeta?.dnsRequirements ?? []).map((rec) => (
                  <tr key={rec.purpose}>
                    <td className="p-3 font-bold text-[#081B33] dark:text-white">{rec.purpose}</td>
                    <td className="p-3 font-mono">{rec.type}</td>
                    <td className="p-3 font-mono text-[#155EEF]">{rec.host}</td>
                    <td className="p-3 font-mono text-[11px] break-all max-w-[300px]">{rec.value}</td>
                    <td className="p-3 text-[#475467] dark:text-slate-300">{rec.noteVi}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg overflow-x-auto">
            <div className="p-4 border-b border-[#E4E7EC] dark:border-slate-800">
              <h2 className="text-sm font-bold text-[#081B33] dark:text-white">
                Nhật ký gửi Email gần nhất (Đã che địa chỉ người nhận)
              </h2>
            </div>
            {emailLogs.length === 0 ? (
              <div className="p-4 text-xs text-[#667085]">
                Chưa có bản ghi gửi email nào trong phiên máy chủ hiện tại.
              </div>
            ) : (
              <table className="w-full text-xs border-collapse min-w-[700px]">
                <thead>
                  <tr className="bg-[#F7F9FC] dark:bg-slate-800/60 border-b border-[#E4E7EC] dark:border-slate-700 text-left">
                    <th className="p-3">Thời gian</th>
                    <th className="p-3">Mẫu</th>
                    <th className="p-3">Người nhận (che)</th>
                    <th className="p-3">Trạng thái</th>
                    <th className="p-3">Nhà cung cấp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E4E7EC] dark:divide-slate-800">
                  {emailLogs.map((log) => (
                    <tr key={log.id}>
                      <td className="p-3 font-mono text-[11px]">{formatTime(log.createdAt)}</td>
                      <td className="p-3 font-mono text-[11px] text-[#155EEF]">{log.templateKey}</td>
                      <td className="p-3 font-mono text-[11px]">{log.recipientMasked}</td>
                      <td className="p-3 font-mono text-[11px] font-semibold">{log.status}</td>
                      <td className="p-3 text-[11px]">{log.provider}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {activeTab === 'gates' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-[#081B33] dark:text-white">
                7 Cổng Kiểm soát Ra mắt Thương mại
              </h2>
              <span className={`font-mono text-[11px] font-semibold ${isCommercialLocked ? 'text-[#D97706]' : 'text-[#16A34A]'}`}>
                {isCommercialLocked ? 'LOCKED' : 'UNLOCKED'}
              </span>
            </div>
            {gatesToDisplay.map((g) => (
              <div key={g.gate} className="border-t border-[#E4E7EC] dark:border-slate-800 pt-3 first:border-0 first:pt-0 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-semibold text-sm text-[#101828] dark:text-white">
                    {g.gate} — {g.title}
                  </p>
                  <span className={`font-mono text-[11px] font-semibold whitespace-nowrap ${statusTextClass(g.status)}`}>
                    {g.status}
                  </span>
                </div>
                <p className="text-xs text-[#667085]">{g.blockerReason}</p>
                {(g.verificationEvidence || g.responsibleRole || g.recommendedResolution) && (
                  <div className="rounded-md bg-[#F8FAFC] dark:bg-slate-800/40 border border-[#E4E7EC] dark:border-slate-800 p-2.5 text-[11px] text-[#475467] dark:text-slate-300 space-y-1">
                    {g.responsibleRole && (
                      <p><span className="font-semibold text-[#344054] dark:text-slate-200">Phụ trách:</span> {g.responsibleRole}{g.lastCheckedAt ? ` · Kiểm tra: ${formatTime(g.lastCheckedAt)}` : ''}</p>
                    )}
                    {g.verificationEvidence && (
                      <p className="font-mono text-[10.5px] break-words"><span className="font-sans font-semibold text-[#344054] dark:text-slate-200">Bằng chứng:</span> {g.verificationEvidence}</p>
                    )}
                    {g.blockingIssue && (
                      <p><span className="font-semibold text-[#B45309] dark:text-amber-400">Vấn đề chặn:</span> {g.blockingIssue}</p>
                    )}
                    {g.requiredOwnerAction && (
                      <p><span className="font-semibold text-[#344054] dark:text-slate-200">Hành động chủ sở hữu:</span> {g.requiredOwnerAction}</p>
                    )}
                    {g.recommendedResolution && (
                      <p><span className="font-semibold text-[#155EEF] dark:text-sky-400">Khuyến nghị xử lý:</span> {g.recommendedResolution}</p>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>

          <div className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg p-5 space-y-3">
            <h2 className="text-sm font-bold text-[#081B33] dark:text-white">
              Khóa An toàn Thanh toán (Fail-Closed)
            </h2>
            <p className="text-xs text-[#667085]">
              Tất cả 6 cờ thanh toán thương mại giữ trạng thái tắt (false) cho tới khi đủ 7 cổng nghiệm thu đạt VERIFIED và có phê duyệt rõ ràng của chủ sở hữu.
            </p>
            <div className="divide-y divide-[#E4E7EC] dark:divide-slate-800 text-xs">
              {Object.entries(
                readiness?.paymentLocks ?? {
                  PAYMENT_ENABLED: false,
                  LIVE_PAYMENT_ENABLED: false,
                  PAYMENT_SANDBOX_ENABLED: false,
                  AUTO_REFUND_ENABLED: false,
                  REAL_PAYOUT_ENABLED: false,
                  AUTO_SETTLEMENT_ENABLED: false,
                }
              ).map(([flag, val]) => (
                <div key={flag} className="py-2 flex items-center justify-between">
                  <span className="font-mono text-[#344054] dark:text-slate-300">{flag}</span>
                  <span className={`font-mono font-semibold inline-flex items-center gap-1 ${val ? 'text-[#D97706]' : 'text-[#16A34A]'}`}>
                    {val ? <AlertTriangle className="w-3.5 h-3.5" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                    {String(val)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-2 bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold text-[#081B33] dark:text-white">
                  16 Hạng mục Sẵn sàng Độc lập (Không cộng điểm giả khi thiếu bằng chứng)
                </h2>
                <p className="text-xs text-[#667085]">
                  Trạng thái chuẩn hóa: VERIFIED · FAILED · PENDING · BLOCKED · OPTIONAL.
                </p>
              </div>
              <Link
                to="/admin/system-setup"
                className="text-xs font-semibold text-[#155EEF] hover:underline"
              >
                Mở Thiết lập Hệ thống (15 mục) →
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
              {[
                { name: 'Application', status: 'VERIFIED', evidence: 'Local build, typecheck & runtime smoke PASS' },
                { name: 'Infrastructure', status: 'PENDING', evidence: 'Vercel live V6.3.1 & 12/12 API awaiting push' },
                { name: 'Authentication', status: 'PENDING', evidence: 'Custom claims script ready (dry-run)' },
                { name: 'Authorization', status: 'PENDING', evidence: 'RBAC claim-first implemented; awaiting live rules deploy' },
                { name: 'Database', status: health?.databaseState === 'READ_VERIFIED' ? 'VERIFIED' : 'BLOCKED', evidence: `State: ${health?.databaseState || 'NOT_CONFIGURED'}` },
                { name: 'Payment', status: 'BLOCKED', evidence: 'PayOS awaiting independent G18 live proof' },
                { name: 'Email', status: 'PENDING', evidence: 'mail.nexoone.asia configured; webhook secret pending' },
                { name: 'Domain', status: 'PENDING', evidence: 'nexoone.asia redirect 308 awaiting live check' },
                { name: 'Product master data', status: 'VERIFIED', evidence: 'Catalog & pricing locked server-side' },
                { name: 'Partner operations', status: 'PENDING', evidence: 'Commercial commission rules pending owner approval' },
                { name: 'Finance', status: 'PENDING', evidence: 'Reconciliation screen ready (/admin/finance/reconciliation)' },
                { name: 'Customer support', status: 'PENDING', evidence: 'Tickets & inbound email thread guard ready' },
                { name: 'Legal information', status: 'BLOCKED', evidence: 'Pending legal/VAT & e-invoice contract sign-off' },
                { name: 'Backup', status: 'BLOCKED', evidence: 'Pending Scheduled Backups / PITR confirmation' },
                { name: 'Monitoring', status: 'PENDING', evidence: 'Sentry DSN server-only awaiting live event check' },
                { name: 'Owner approval', status: 'BLOCKED', evidence: 'Locked until all mandatory categories are VERIFIED' },
              ].map((cat) => (
                <div
                  key={cat.name}
                  className="rounded-md border border-[#E4E7EC] dark:border-slate-800 p-2.5 bg-[#F8FAFC] dark:bg-slate-800/40"
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-semibold text-[#101828] dark:text-white">{cat.name}</span>
                    <span
                      className={`font-mono text-[10px] font-bold ${
                        cat.status === 'VERIFIED'
                          ? 'text-[#16A34A]'
                          : cat.status === 'FAILED' || cat.status === 'BLOCKED'
                            ? 'text-[#D97706]'
                            : 'text-[#0284C7]'
                      }`}
                    >
                      {cat.status}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#667085] mt-1">{cat.evidence}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
