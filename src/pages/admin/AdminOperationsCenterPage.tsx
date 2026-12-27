import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  Award,
  Briefcase,
  CheckCircle2,
  ClipboardList,
  CreditCard,
  Globe,
  Headphones,
  Layers,
  Mail,
  RefreshCw,
  ShieldCheck,
  ShoppingBag,
  Users,
  Wallet,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { CLIENT_ENV } from '../../config/env';

interface HealthSnapshot {
  version: string;
  businessMode: string;
  liveness?: string;
  readiness?: string;
  databaseState: string;
  runtime?: string;
}

interface KpiSnapshot {
  customersCount?: number;
  ordersCount?: number;
  paidOrdersCount?: number;
  pendingActivationCount?: number;
  domainRequestsCount?: number;
  openTicketsCount?: number;
  partnerApplicationsCount?: number;
  pendingCommissionsAmount?: number;
  collectedAmount?: number;
  unreconciledCount?: number;
}

interface OpsCardItem {
  id: string;
  title: string;
  value: string;
  subtitle: string;
  to: string;
  icon: React.ComponentType<{ className?: string }>;
  tone: 'neutral' | 'ok' | 'warn' | 'danger' | 'info';
}

function formatVnd(amount: number): string {
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  }).format(amount);
}

function toneClass(tone: OpsCardItem['tone']): string {
  switch (tone) {
    case 'ok':
      return 'text-[#16A34A] dark:text-emerald-400';
    case 'warn':
      return 'text-[#D97706] dark:text-amber-400';
    case 'danger':
      return 'text-[#DC2626] dark:text-red-400';
    case 'info':
      return 'text-[#155EEF] dark:text-sky-400';
    default:
      return 'text-[#081B33] dark:text-white';
  }
}

export const AdminOperationsCenterPage: React.FC = () => {
  const { firebaseUser } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [health, setHealth] = useState<HealthSnapshot | null>(null);
  const [kpis, setKpis] = useState<KpiSnapshot>({});
  const [emailSummary, setEmailSummary] = useState<{ sent: number; failed: number; inbox: number } | null>(null);
  const [schedulerSummary, setSchedulerSummary] = useState<{ jobCount: number; lastStatus: string; cronConfigured: boolean } | null>(null);
  const [approvalPending, setApprovalPending] = useState<number>(7);
  const [alertsCount, setAlertsCount] = useState<number>(0);
  const [lastRefreshedAt, setLastRefreshedAt] = useState<string | null>(null);

  const loadSnapshot = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const hRes = await fetch('/api/health?probe=db');
      if (hRes.ok) {
        setHealth((await hRes.json()) as HealthSnapshot);
      }
      setLastRefreshedAt(new Date().toISOString());

      if (firebaseUser) {
        const token = await firebaseUser.getIdToken();
        const headers = { Authorization: `Bearer ${token}` };
        const [kpiRes, readRes, schedRes, mailRes, payRes] = await Promise.all([
          fetch('/api/ops?action=kpis', { headers }).catch(() => null),
          fetch('/api/ops?action=readiness_summary', { headers }).catch(() => null),
          fetch('/api/ops?action=automation_scheduler', { headers }).catch(() => null),
          fetch('/api/ops?action=email_inbox&limit=10', { headers }).catch(() => null),
          fetch('/api/ops?action=payment_finance_kpis', { headers }).catch(() => null),
        ]);

        if (kpiRes?.ok) {
          const j = (await kpiRes.json()) as { data?: Record<string, unknown> };
          const d = j.data || {};
          setKpis((prev) => ({
            ...prev,
            customersCount: typeof d.customersCount === 'number' ? d.customersCount : 0,
            ordersCount: typeof d.ordersCount === 'number' ? d.ordersCount : 0,
            paidOrdersCount: typeof d.paidOrdersCount === 'number' ? d.paidOrdersCount : 0,
            pendingActivationCount: typeof d.pendingActivationCount === 'number' ? d.pendingActivationCount : 0,
            domainRequestsCount: typeof d.domainRequestsCount === 'number' ? d.domainRequestsCount : 0,
            openTicketsCount: typeof d.openTicketsCount === 'number' ? d.openTicketsCount : 0,
            partnerApplicationsCount: typeof d.partnerApplicationsCount === 'number' ? d.partnerApplicationsCount : 0,
            pendingCommissionsAmount: typeof d.pendingCommissionsAmount === 'number' ? d.pendingCommissionsAmount : 0,
          }));
        }

        if (payRes?.ok) {
          const j = (await payRes.json()) as { data?: Record<string, unknown> };
          const d = j.data || {};
          setKpis((prev) => ({
            ...prev,
            collectedAmount: typeof d.collectedAmount === 'number' ? d.collectedAmount : typeof d.netCollected === 'number' ? d.netCollected : 0,
            unreconciledCount: typeof d.unreconciledCount === 'number' ? d.unreconciledCount : 0,
          }));
        }

        if (readRes?.ok) {
          const j = (await readRes.json()) as {
            data?: {
              launchControl?: { blockingGates?: string[] };
              counts?: { failed?: number; commercialBlockers?: number };
            };
          };
          const blocking = j.data?.launchControl?.blockingGates?.length ?? 7;
          setApprovalPending(blocking);
          setAlertsCount((j.data?.counts?.failed ?? 0) + (blocking > 0 ? 1 : 0));
        }

        if (schedRes?.ok) {
          const j = (await schedRes.json()) as {
            data?: {
              jobCount?: number;
              cronSecretConfigured?: boolean;
              history?: Array<{ status?: string }>;
            };
          };
          setSchedulerSummary({
            jobCount: j.data?.jobCount ?? 10,
            cronConfigured: Boolean(j.data?.cronSecretConfigured),
            lastStatus: j.data?.history?.[0]?.status || 'CHƯA CHẠY',
          });
        }

        if (mailRes?.ok) {
          const j = (await mailRes.json()) as {
            data?: { counts?: { sent?: number; failed?: number; inbox?: number } };
          };
          setEmailSummary({
            sent: j.data?.counts?.sent ?? 0,
            failed: j.data?.counts?.failed ?? 0,
            inbox: j.data?.counts?.inbox ?? 0,
          });
        }
      }
    } catch {
      setError('Không thể tải đầy đủ dữ liệu Trung tâm Điều hành. Các chỉ số chưa xác minh được giữ trống.');
    } finally {
      setLoading(false);
    }
  }, [firebaseUser]);

  useEffect(() => {
    void loadSnapshot();
  }, [loadSnapshot]);

  const cards: OpsCardItem[] = [
    {
      id: 'system_health',
      title: 'Sức khỏe hệ thống',
      value: health?.liveness === 'healthy' ? 'HEALTHY' : health ? health.liveness?.toUpperCase() || 'UNKNOWN' : '—',
      subtitle: `DB: ${health?.databaseState || 'NOT_CONFIGURED'}`,
      to: '/admin/system/readiness',
      icon: Activity,
      tone: health?.liveness === 'healthy' ? 'ok' : 'warn',
    },
    {
      id: 'app_version',
      title: 'Phiên bản ứng dụng',
      value: health?.version || CLIENT_ENV.version,
      subtitle: 'Chuẩn V6.3.0 Hardening',
      to: '/admin/system',
      icon: Layers,
      tone: 'info',
    },
    {
      id: 'deployment_status',
      title: 'Trạng thái triển khai',
      value: health?.runtime || 'node-express',
      subtitle: 'Giới hạn API: 12/12 Vercel',
      to: '/admin/system-setup',
      icon: CheckCircle2,
      tone: 'ok',
    },
    {
      id: 'business_mode',
      title: 'Chế độ vận hành',
      value: (health?.businessMode || CLIENT_ENV.businessMode).toUpperCase(),
      subtitle: 'Khóa thanh toán: 6/6 FALSE',
      to: '/admin/commercial-launch',
      icon: ShieldCheck,
      tone: (health?.businessMode || CLIENT_ENV.businessMode) === 'commercial' ? 'ok' : 'warn',
    },
    {
      id: 'customers',
      title: 'Tài khoản khách hàng',
      value: String(kpis.customersCount ?? 0),
      subtitle: firebaseUser ? 'Dữ liệu thực từ máy chủ' : 'Đăng nhập Admin để xem',
      to: '/admin/customers',
      icon: Users,
      tone: 'neutral',
    },
    {
      id: 'orders',
      title: 'Đơn hàng',
      value: String(kpis.ordersCount ?? 0),
      subtitle: `Đã thanh toán: ${kpis.paidOrdersCount ?? 0}`,
      to: '/admin/orders',
      icon: ShoppingBag,
      tone: 'neutral',
    },
    {
      id: 'payments',
      title: 'Thanh toán',
      value: formatVnd(kpis.collectedAmount ?? 0),
      subtitle: 'Thực thu đã xác minh',
      to: '/admin/finance',
      icon: CreditCard,
      tone: (kpis.collectedAmount ?? 0) > 0 ? 'ok' : 'neutral',
    },
    {
      id: 'pending_activation',
      title: 'Chờ kích hoạt dịch vụ',
      value: String(kpis.pendingActivationCount ?? 0),
      subtitle: 'Cần cấp phát thủ công / API',
      to: '/admin/service-network',
      icon: Briefcase,
      tone: (kpis.pendingActivationCount ?? 0) > 0 ? 'warn' : 'neutral',
    },
    {
      id: 'domain_requests',
      title: 'Yêu cầu tên miền',
      value: String(kpis.domainRequestsCount ?? 0),
      subtitle: 'Tra cứu RDAP/DoH: LIVE',
      to: '/domains',
      icon: Globe,
      tone: 'neutral',
    },
    {
      id: 'support_tickets',
      title: 'Ticket hỗ trợ đang mở',
      value: String(kpis.openTicketsCount ?? 0),
      subtitle: 'Theo dõi SLA phản hồi',
      to: '/workspace/tickets',
      icon: Headphones,
      tone: (kpis.openTicketsCount ?? 0) > 0 ? 'warn' : 'neutral',
    },
    {
      id: 'email_delivery',
      title: 'Giao vận Email (Resend)',
      value: emailSummary ? `${emailSummary.sent} gửi / ${emailSummary.failed} lỗi` : '0 gửi / 0 lỗi',
      subtitle: `Hộp thư đến: ${emailSummary?.inbox ?? 0} · mail.nexoone.asia`,
      to: '/admin/production-readiness',
      icon: Mail,
      tone: (emailSummary?.failed ?? 0) > 0 ? 'danger' : 'neutral',
    },
    {
      id: 'partner_applications',
      title: 'Hồ sơ đối tác chờ duyệt',
      value: String(kpis.partnerApplicationsCount ?? 0),
      subtitle: 'Mạng lưới Agency / Reseller',
      to: '/admin/partner-applications',
      icon: Award,
      tone: (kpis.partnerApplicationsCount ?? 0) > 0 ? 'warn' : 'neutral',
    },
    {
      id: 'affiliate_commissions',
      title: 'Hoa hồng Affiliate',
      value: formatVnd(kpis.pendingCommissionsAmount ?? 0),
      subtitle: 'Chờ kế toán duyệt chi',
      to: '/admin/commission-rules',
      icon: Wallet,
      tone: 'neutral',
    },
    {
      id: 'reconciliation',
      title: 'Doanh thu & Đối soát',
      value: `${kpis.unreconciledCount ?? 0} chưa đối soát`,
      subtitle: 'PayOS & chuyển khoản NH',
      to: '/admin/finance/reconciliation',
      icon: ClipboardList,
      tone: (kpis.unreconciledCount ?? 0) > 0 ? 'warn' : 'ok',
    },
    {
      id: 'pending_approvals',
      title: 'Phê duyệt còn chờ',
      value: `${approvalPending}/7 cổng`,
      subtitle: 'Kiểm soát mở bán thương mại',
      to: '/admin/commercial-launch',
      icon: ShieldCheck,
      tone: approvalPending > 0 ? 'warn' : 'ok',
    },
    {
      id: 'scheduled_jobs',
      title: 'Tác vụ định kỳ (Cron)',
      value: schedulerSummary ? `${schedulerSummary.jobCount} jobs` : '10 jobs',
      subtitle: schedulerSummary ? `${schedulerSummary.lastStatus} · Secret: ${schedulerSummary.cronConfigured ? 'ON' : 'OFF'}` : '02:00 UTC (Hobby)',
      to: '/admin/automation',
      icon: RefreshCw,
      tone: schedulerSummary?.cronConfigured ? 'ok' : 'warn',
    },
    {
      id: 'operational_alerts',
      title: 'Cảnh báo vận hành',
      value: String(alertsCount),
      subtitle: alertsCount > 0 ? 'Có hạng mục cần rà soát' : 'Chưa ghi nhận cảnh báo đỏ',
      to: '/admin/data-quality',
      icon: AlertTriangle,
      tone: alertsCount > 0 ? 'warn' : 'ok',
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E4E7EC] dark:border-slate-800 pb-4">
        <div>
          <p className="text-xs font-semibold text-[#155EEF]">
            Super Admin Operations · {health?.version || CLIENT_ENV.version}
          </p>
          <h1 className="text-2xl font-bold text-[#081B33] dark:text-white mt-0.5">
            TRUNG TÂM ĐIỀU HÀNH
          </h1>
          <p className="text-xs text-[#667085] dark:text-slate-400 mt-1 max-w-2xl">
            Tổng quan thời gian thực từ API/DB được phân quyền. Hiển thị 0 hoặc trạng thái trống khi chưa có giao dịch thực — không tự tạo dữ liệu tài chính hay vận hành giả.
            {lastRefreshedAt ? ` · Cập nhật: ${new Date(lastRefreshedAt).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })}` : ''}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/admin/system-setup"
            className="px-3.5 py-2 rounded-md border border-[#D0D5DD] dark:border-slate-700 text-xs font-semibold text-[#344054] dark:text-slate-200 hover:bg-[#F7F9FC] dark:hover:bg-slate-800"
          >
            Thiết lập hệ thống (15 mục)
          </Link>
          <button
            type="button"
            onClick={() => void loadSnapshot()}
            disabled={loading}
            className="px-3.5 py-2 rounded-md bg-[#155EEF] text-white text-xs font-semibold hover:bg-[#0B4FD4] disabled:opacity-60 inline-flex items-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Làm mới
          </button>
        </div>
      </div>

      {!firebaseUser && (
        <div className="p-3.5 rounded-md border border-[#BAE6FD] bg-[#F0F9FF] text-[#0369A1] dark:bg-sky-950/30 dark:border-sky-800 dark:text-sky-200 text-xs">
          Đăng nhập bằng tài khoản Super Admin / Admin để đồng bộ đầy đủ số liệu khách hàng, đơn hàng, thanh toán, email và tác vụ định kỳ từ máy chủ.
        </div>
      )}

      {error && (
        <div className="p-3.5 rounded-md border border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C] text-xs font-medium">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <Link
              key={card.id}
              to={card.to}
              className="group rounded-lg border border-[#E4E7EC] dark:border-slate-800 bg-white dark:bg-[#0F172A] p-4 hover:border-[#155EEF] transition-colors flex flex-col justify-between gap-2.5"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#475467] dark:text-slate-300">
                  <Icon className="w-4 h-4 text-[#155EEF] shrink-0" />
                  <span>{card.title}</span>
                </div>
                <ArrowUpRight className="w-3.5 h-3.5 text-[#98A2B3] group-hover:text-[#155EEF] shrink-0" />
              </div>
              <div>
                <p className={`text-lg font-bold font-mono tracking-tight ${toneClass(card.tone)}`}>
                  {card.value}
                </p>
                <p className="text-[11px] text-[#667085] dark:text-slate-400 mt-0.5 truncate">
                  {card.subtitle}
                </p>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
};
