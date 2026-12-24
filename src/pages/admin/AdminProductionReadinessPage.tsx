import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  Lock,
  Mail,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { CLIENT_ENV } from '../../config/env';

type ReadinessStatusLabel =
  | 'IMPLEMENTED'
  | 'VERIFIED'
  | 'PARTIAL'
  | 'BLOCKED_OWNER_ACTION'
  | 'NOT_CONFIGURED'
  | 'FAILED';

interface IntegrationRow {
  id: string;
  name: string;
  category: string;
  status: ReadinessStatusLabel;
  requiredEnvVars: string[];
  instructions: string;
  consoleUrl: string;
  verificationResult: string;
  ownerAction: string;
  commercialBlocker: boolean;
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
    implemented: number;
    partial: number;
    blockedOwnerAction: number;
    notConfigured: number;
    failed: number;
    commercialBlockers: number;
  };
  integrations: IntegrationRow[];
  gates: Array<{
    gate: string;
    title: string;
    status: ReadinessStatusLabel;
    blockerReason: string;
  }>;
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

interface EmailTemplatesResponse {
  provider: string;
  configured: boolean;
  fromDomain: string | null;
  maxRetryAttempts: number;
  templates: EmailTemplateRow[];
  dnsRequirements: EmailDnsRow[];
  count: number;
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
      return 'text-[#16A34A]';
    case 'IMPLEMENTED':
      return 'text-[#155EEF]';
    case 'PARTIAL':
      return 'text-[#0284C7]';
    case 'BLOCKED_OWNER_ACTION':
      return 'text-[#D97706]';
    case 'FAILED':
      return 'text-[#DC2626]';
    default:
      return 'text-[#475467] dark:text-slate-300';
  }
}

export const AdminProductionReadinessPage: React.FC = () => {
  const { firebaseUser } = useAuth();
  const [activeTab, setActiveTab] = useState<'integrations' | 'email' | 'gates'>('integrations');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [readiness, setReadiness] = useState<ReadinessPayload | null>(null);
  const [emailMeta, setEmailMeta] = useState<EmailTemplatesResponse | null>(null);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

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
        const summaryRes = await fetch('/api/ops?action=readiness_summary', {
          headers: { Authorization: `Bearer ${idToken}` },
        });
        if (summaryRes.ok) {
          const json = (await summaryRes.json()) as { data?: ReadinessPayload };
          if (json.data) setReadiness(json.data);
        } else if (summaryRes.status === 401 || summaryRes.status === 403) {
          setAuthNotice('Đăng nhập bằng tài khoản quản trị viên để tải báo cáo tích hợp bảo mật từ máy chủ.');
        }
      } else {
        setAuthNotice('Đang hiển thị dữ liệu công khai an toàn. Đăng nhập Admin để xem danh sách kiểm tra đầy đủ.');
      }
    } catch {
      setError('Không thể tải dữ liệu kiểm tra sẵn sàng lúc này. Vui lòng thử lại.');
    } finally {
      setLoading(false);
    }
  }, [firebaseUser]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E4E7EC] dark:border-slate-800 pb-5">
        <div>
          <p className="text-xs font-semibold text-[#155EEF] inline-flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4" /> Owner Action Center · {readiness?.version || CLIENT_ENV.version}
          </p>
          <h1 className="text-2xl font-bold text-[#081B33] dark:text-white mt-1">
            Trung tâm Sẵn sàng Thương mại NEXO ONE ASIA
          </h1>
          <p className="text-sm text-[#667085] dark:text-slate-400 mt-1 max-w-3xl">
            Tổng hợp trạng thái tích hợp, biến môi trường bắt buộc, hướng dẫn cấu hình và các nút chặn trước khi ra mắt thương mại. Không hiển thị bất kỳ giá trị bí mật nào.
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

      {error && (
        <div className="p-3.5 rounded-md border border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C] text-xs font-medium">
          {error}
        </div>
      )}
      {authNotice && (
        <div className="p-3.5 rounded-md border border-[#FDE68A] bg-[#FFFBEB] text-[#92400E] text-xs">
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
          <p className="text-[11px] font-medium text-[#667085]">Trạng thái Cơ sở dữ liệu</p>
          <p className="text-lg font-bold font-mono text-[#081B33] dark:text-white mt-1">
            {health?.databaseState || 'CHECKING...'}
          </p>
          <p className="text-[11px] text-[#667085] mt-1">
            Read verified: {health?.databaseMeta?.readVerified ? 'YES' : 'NO'} · Write: LOCKED
          </p>
        </div>
        <div className="p-4 rounded-lg border border-[#E4E7EC] dark:border-slate-800 bg-white dark:bg-[#0F172A]">
          <p className="text-[11px] font-medium text-[#667085]">Blocker thương mại còn lại</p>
          <p className="text-lg font-bold font-mono text-[#D97706] mt-1">
            {readiness ? readiness.counts.commercialBlockers : '—'}
          </p>
          <p className="text-[11px] text-[#667085] mt-1 inline-flex items-center gap-1">
            <AlertTriangle className="w-3 h-3 text-[#D97706]" /> Cần phê duyệt chủ sở hữu
          </p>
        </div>
        <div className="p-4 rounded-lg border border-[#E4E7EC] dark:border-slate-800 bg-white dark:bg-[#0F172A]">
          <p className="text-[11px] font-medium text-[#667085]">Mẫu Email Giao dịch</p>
          <p className="text-lg font-bold font-mono text-[#081B33] dark:text-white mt-1">
            {emailMeta ? emailMeta.count : 11} templates
          </p>
          <p className="text-[11px] text-[#667085] mt-1 inline-flex items-center gap-1">
            <Mail className="w-3 h-3" /> Provider: {emailMeta?.configured ? emailMeta.provider : 'not_configured'}
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[#E4E7EC] dark:border-slate-800">
        {[
          { key: 'integrations', label: 'Tích hợp & Hành động Chủ sở hữu' },
          { key: 'email', label: 'Email Center & DNS (SPF/DKIM/DMARC)' },
          { key: 'gates', label: 'Cổng Nghiệm thu (G16–G18) & Khóa an toàn' },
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
        <div className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg overflow-x-auto">
          {!readiness ? (
            <div className="p-6 text-sm text-[#667085]">
              {loading
                ? 'Đang tải danh sách tích hợp...'
                : 'Chưa có dữ liệu chi tiết (cần đăng nhập bằng tài khoản quản trị viên để gọi /api/ops?action=readiness_summary).'}
            </div>
          ) : (
            <table className="w-full text-xs border-collapse min-w-[980px]">
              <thead>
                <tr className="bg-[#F7F9FC] dark:bg-slate-800/60 border-b border-[#E4E7EC] dark:border-slate-700 text-left">
                  <th className="p-3">Tích hợp</th>
                  <th className="p-3">Trạng thái</th>
                  <th className="p-3">Biến môi trường (Chỉ tên biến)</th>
                  <th className="p-3">Hướng dẫn &amp; Kết quả kiểm tra</th>
                  <th className="p-3">Hành động còn lại của Chủ sở hữu</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E7EC] dark:divide-slate-800">
                {readiness.integrations.map((item) => (
                  <tr key={item.id} className="align-top">
                    <td className="p-3">
                      <p className="font-semibold text-[#101828] dark:text-white">{item.name}</p>
                      <p className="text-[11px] text-[#667085] mt-0.5 uppercase">{item.category}</p>
                      {item.commercialBlocker && (
                        <p className="text-[11px] font-semibold text-[#D97706] mt-1">Chặn ra mắt thương mại</p>
                      )}
                    </td>
                    <td className={`p-3 font-mono font-semibold whitespace-nowrap ${statusClass(item.status)}`}>
                      {item.status}
                    </td>
                    <td className="p-3 font-mono text-[11px] text-[#081B33] dark:text-slate-200 max-w-[230px] break-words">
                      {item.requiredEnvVars.length > 0 ? item.requiredEnvVars.join(', ') : '(Không yêu cầu biến môi trường)'}
                    </td>
                    <td className="p-3 text-[#475467] dark:text-slate-300 space-y-1 max-w-[300px]">
                      <p>{item.instructions}</p>
                      <p className="text-[11px] font-mono text-[#667085]">{item.verificationResult}</p>
                      <a
                        href={item.consoleUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#155EEF] hover:underline"
                      >
                        Mở bảng điều khiển <ExternalLink className="w-3 h-3" />
                      </a>
                    </td>
                    <td className="p-3 text-[#344054] dark:text-slate-300 max-w-[260px]">
                      {item.ownerAction}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {activeTab === 'email' && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg overflow-x-auto">
            <div className="p-4 border-b border-[#E4E7EC] dark:border-slate-800">
              <h2 className="text-sm font-bold text-[#081B33] dark:text-white">
                Danh mục Mẫu Email Giao dịch ({emailMeta?.count ?? 0})
              </h2>
              <p className="text-[11px] text-[#667085] mt-0.5">
                Tất cả biến đầu vào đều được mã hóa HTML an toàn. Hệ thống thử lại tối đa {emailMeta?.maxRetryAttempts ?? 3} lần và không giả lập gửi thành công khi chưa có API key.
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
                Cấu hình DNS Xác thực Email (SPF, DKIM, DMARC) cho nexoone.asia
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
        </div>
      )}

      {activeTab === 'gates' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg p-5 space-y-4">
            <h2 className="text-sm font-bold text-[#081B33] dark:text-white">
              Cổng Nghiệm thu Thương mại (G16–G18)
            </h2>
            {(readiness?.gates ?? [
              { gate: 'G16', title: 'Database Production Acceptance', status: 'BLOCKED_OWNER_ACTION' as const, blockerReason: 'Cần xác minh Firebase Admin SDK và deploy rules có phê duyệt.' },
              { gate: 'G17', title: 'Live UAT & Domain Deployment', status: 'BLOCKED_OWNER_ACTION' as const, blockerReason: 'Cần chạy J01–J15 & A01–A15 trên URL triển khai thật.' },
              { gate: 'G18', title: 'PayOS & Live Payment Acceptance', status: 'BLOCKED_OWNER_ACTION' as const, blockerReason: 'Cần hoàn tất KYC, cấu hình 4 biến PAYOS_* và phê duyệt mở cờ thanh toán.' },
            ]).map((g) => (
              <div key={g.gate} className="border-t border-[#E4E7EC] dark:border-slate-800 pt-3 first:border-0 first:pt-0">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-semibold text-sm text-[#101828] dark:text-white">
                    {g.gate} — {g.title}
                  </p>
                  <span className={`font-mono text-[11px] font-semibold ${statusClass(g.status)}`}>
                    {g.status}
                  </span>
                </div>
                <p className="text-xs text-[#667085] mt-1">{g.blockerReason}</p>
              </div>
            ))}
          </div>

          <div className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg p-5 space-y-3">
            <h2 className="text-sm font-bold text-[#081B33] dark:text-white">
              Khóa An toàn Thanh toán (Fail-Closed)
            </h2>
            <p className="text-xs text-[#667085]">
              Tất cả cờ thanh toán thương mại giữ trạng thái tắt (false) cho tới khi hoàn tất G16–G18 và có phê duyệt của chủ sở hữu.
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
        </div>
      )}
    </div>
  );
};
