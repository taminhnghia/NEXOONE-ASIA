import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  Download,
  RefreshCw,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';

type DateRangePreset = 'today' | 'yesterday' | '7d' | '30d' | 'month' | 'quarter' | 'year' | 'custom';

interface ReconciliationRow {
  id: string;
  orderRef: string;
  providerRef: string;
  providerId: string;
  expectedAmount: number;
  receivedAmount: number;
  paidAt: string;
  status: 'MATCHED' | 'PENDING' | 'MISMATCH' | 'UNRECONCILED';
  exceptionNote: string;
}

function formatVnd(n: number): string {
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  }).format(n);
}

function formatVietnamTime(iso: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    hour12: false,
  });
}

function isWithinRange(iso: string, preset: DateRangePreset, customFrom: string, customTo: string): boolean {
  if (!iso) return true;
  const ts = Date.parse(iso);
  if (Number.isNaN(ts)) return true;
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const dayMs = 86_400_000;

  switch (preset) {
    case 'today':
      return ts >= startOfToday;
    case 'yesterday':
      return ts >= startOfToday - dayMs && ts < startOfToday;
    case '7d':
      return ts >= Date.now() - 7 * dayMs;
    case '30d':
      return ts >= Date.now() - 30 * dayMs;
    case 'month':
      return ts >= new Date(now.getFullYear(), now.getMonth(), 1).getTime();
    case 'quarter': {
      const qStartMonth = Math.floor(now.getMonth() / 3) * 3;
      return ts >= new Date(now.getFullYear(), qStartMonth, 1).getTime();
    }
    case 'year':
      return ts >= new Date(now.getFullYear(), 0, 1).getTime();
    case 'custom': {
      if (customFrom && ts < Date.parse(`${customFrom}T00:00:00+07:00`)) return false;
      if (customTo && ts > Date.parse(`${customTo}T23:59:59+07:00`)) return false;
      return true;
    }
  }
}

export const AdminPaymentReconciliationPage: React.FC = () => {
  const { firebaseUser } = useAuth();
  const [loading, setLoading] = useState(true);
  const [rows, setRows] = useState<ReconciliationRow[]>([]);
  const [preset, setPreset] = useState<DateRangePreset>('30d');
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');
  const [notice, setNotice] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setNotice(null);
    if (!firebaseUser) {
      setRows([]);
      setNotice('Đăng nhập bằng tài khoản Finance / Super Admin để tải dữ liệu đối soát thực từ máy chủ.');
      setLoading(false);
      return;
    }
    try {
      const token = await firebaseUser.getIdToken();
      const headers = { Authorization: `Bearer ${token}` };
      const [intentRes, txRes] = await Promise.all([
        fetch('/api/ops?action=payment_intents_list', { headers }).catch(() => null),
        fetch('/api/ops?action=payment_transactions_list', { headers }).catch(() => null),
      ]);

      const intents: Array<Record<string, unknown>> = [];
      const txByIntent = new Map<string, Record<string, unknown>>();

      if (intentRes?.ok) {
        const j = (await intentRes.json()) as { data?: { intents?: Array<Record<string, unknown>> } };
        if (Array.isArray(j.data?.intents)) intents.push(...j.data.intents);
      }
      if (txRes?.ok) {
        const j = (await txRes.json()) as { data?: { transactions?: Array<Record<string, unknown>> } };
        for (const tx of j.data?.transactions || []) {
          if (typeof tx.paymentIntentId === 'string') {
            txByIntent.set(tx.paymentIntentId, tx);
          }
        }
      }

      const mapped: ReconciliationRow[] = intents.map((it) => {
        const intentId = String(it.paymentIntentId || '');
        const tx = txByIntent.get(intentId);
        const expected = Number(it.amount || 0);
        const received = Number(it.amountPaid ?? tx?.amount ?? 0);
        const reconciled = Boolean(it.reconciled);
        let status: ReconciliationRow['status'] = 'PENDING';
        let exceptionNote = '';
        if (received > 0 && received !== expected) {
          status = 'MISMATCH';
          exceptionNote = `Chênh lệch ${formatVnd(received - expected)}`;
        } else if (reconciled && received === expected) {
          status = 'MATCHED';
        } else if (received > 0 && !reconciled) {
          status = 'UNRECONCILED';
          exceptionNote = 'Chờ kế toán duyệt đối soát';
        }
        return {
          id: intentId || String(it.merchantReference || Math.random()),
          orderRef: String(it.orderId || it.merchantReference || '—'),
          providerRef: String(tx?.transactionId || tx?.providerTransactionId || '—'),
          providerId: String(it.providerId || 'payos'),
          expectedAmount: expected,
          receivedAmount: received,
          paidAt: String(tx?.createdAt || it.createdAt || ''),
          status,
          exceptionNote,
        };
      });
      setRows(mapped);
    } catch {
      setNotice('Không thể tải dữ liệu đối soát lúc này. Không hiển thị số liệu giả.');
    } finally {
      setLoading(false);
    }
  }, [firebaseUser]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const filtered = useMemo(
    () => rows.filter((r) => isWithinRange(r.paidAt, preset, customFrom, customTo)),
    [rows, preset, customFrom, customTo]
  );

  const summary = useMemo(() => {
    let expectedTotal = 0;
    let receivedTotal = 0;
    let mismatchCount = 0;
    let unreconciledCount = 0;
    for (const r of filtered) {
      expectedTotal += r.expectedAmount;
      receivedTotal += r.receivedAmount;
      if (r.status === 'MISMATCH') mismatchCount += 1;
      if (r.status === 'UNRECONCILED') unreconciledCount += 1;
    }
    return { expectedTotal, receivedTotal, mismatchCount, unreconciledCount };
  }, [filtered]);

  const handleExportCsv = () => {
    const header = ['OrderRef', 'ProviderRef', 'Provider', 'ExpectedVND', 'ReceivedVND', 'PaidAtICT', 'Status', 'Note'];
    const lines = [
      header.join(','),
      ...filtered.map((r) =>
        [
          r.orderRef,
          r.providerRef,
          r.providerId,
          String(r.expectedAmount),
          String(r.receivedAmount),
          `"${formatVietnamTime(r.paidAt)}"`,
          r.status,
          `"${r.exceptionNote.replace(/"/g, '""')}"`,
        ].join(',')
      ),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nexo-reconciliation-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E4E7EC] dark:border-slate-800 pb-4">
        <div>
          <p className="text-xs font-semibold text-[#155EEF] inline-flex items-center gap-1.5">
            <ClipboardList className="w-4 h-4" /> Finance &amp; PayOS Acceptance · Asia/Ho_Chi_Minh
          </p>
          <h1 className="text-2xl font-bold text-[#081B33] dark:text-white mt-0.5">
            Đối soát Thanh toán
          </h1>
          <p className="text-xs text-[#667085] mt-1">
            Đối chiếu mã đơn nội bộ, mã giao dịch cổng thanh toán, số tiền dự kiến/thực nhận và xử lý ngoại lệ được phân quyền.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            to="/admin/finance"
            className="px-3 py-2 rounded-md border border-[#D0D5DD] dark:border-slate-700 text-xs font-semibold hover:bg-[#F7F9FC] dark:hover:bg-slate-800"
          >
            Trung tâm Tài chính
          </Link>
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filtered.length === 0}
            className="px-3 py-2 rounded-md border border-[#D0D5DD] dark:border-slate-700 text-xs font-semibold disabled:opacity-50 inline-flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" /> Xuất CSV
          </button>
          <button
            type="button"
            onClick={() => void loadData()}
            disabled={loading}
            className="px-3 py-2 rounded-md bg-[#155EEF] text-white text-xs font-semibold hover:bg-[#0B4FD4] disabled:opacity-60 inline-flex items-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Làm mới
          </button>
        </div>
      </div>

      {/* Date Range Filters */}
      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            ['today', 'Hôm nay'],
            ['yesterday', 'Hôm qua'],
            ['7d', '7 ngày'],
            ['30d', '30 ngày'],
            ['month', 'Tháng này'],
            ['quarter', 'Quý này'],
            ['year', 'Năm nay'],
            ['custom', 'Tùy chọn'],
          ] as Array<[DateRangePreset, string]>
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setPreset(key)}
            className={`px-2.5 py-1.5 rounded text-xs font-semibold border ${
              preset === key
                ? 'bg-[#155EEF] text-white border-[#155EEF]'
                : 'border-[#D0D5DD] dark:border-slate-700 text-[#475467] dark:text-slate-300'
            }`}
          >
            {label}
          </button>
        ))}
        {preset === 'custom' && (
          <div className="flex items-center gap-1.5 text-xs">
            <input type="date" value={customFrom} onChange={(e) => setCustomFrom(e.target.value)} className="px-2 py-1 border rounded border-[#D0D5DD] dark:border-slate-700 bg-transparent" />
            <span>→</span>
            <input type="date" value={customTo} onChange={(e) => setCustomTo(e.target.value)} className="px-2 py-1 border rounded border-[#D0D5DD] dark:border-slate-700 bg-transparent" />
          </div>
        )}
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="p-4 rounded-lg border border-[#E4E7EC] dark:border-slate-800 bg-white dark:bg-[#0F172A]">
          <p className="text-[11px] text-[#667085]">Tổng dự kiến</p>
          <p className="text-lg font-bold font-mono text-[#081B33] dark:text-white mt-1">{formatVnd(summary.expectedTotal)}</p>
        </div>
        <div className="p-4 rounded-lg border border-[#E4E7EC] dark:border-slate-800 bg-white dark:bg-[#0F172A]">
          <p className="text-[11px] text-[#667085]">Tổng thực nhận</p>
          <p className="text-lg font-bold font-mono text-[#16A34A] mt-1">{formatVnd(summary.receivedTotal)}</p>
        </div>
        <div className="p-4 rounded-lg border border-[#E4E7EC] dark:border-slate-800 bg-white dark:bg-[#0F172A]">
          <p className="text-[11px] text-[#667085]">Chờ đối soát</p>
          <p className="text-lg font-bold font-mono text-[#D97706] mt-1">{summary.unreconciledCount}</p>
        </div>
        <div className="p-4 rounded-lg border border-[#E4E7EC] dark:border-slate-800 bg-white dark:bg-[#0F172A]">
          <p className="text-[11px] text-[#667085]">Ngoại lệ lệch tiền</p>
          <p className="text-lg font-bold font-mono text-[#DC2626] mt-1">{summary.mismatchCount}</p>
        </div>
      </div>

      {notice && (
        <div className="p-3 rounded-md border border-[#BAE6FD] bg-[#F0F9FF] text-[#0369A1] text-xs">
          {notice}
        </div>
      )}

      <div className="rounded-lg border border-[#E4E7EC] dark:border-slate-800 bg-white dark:bg-[#0F172A] overflow-x-auto">
        {filtered.length === 0 ? (
          <div className="p-8 text-center text-xs text-[#667085] space-y-1">
            <CheckCircle2 className="w-6 h-6 mx-auto text-[#98A2B3]" />
            <p className="font-semibold text-[#344054] dark:text-slate-200">Chưa có giao dịch thanh toán thực nào trong khoảng thời gian này.</p>
            <p>Hệ thống đang giữ khóa Pre-Commercial (6/6 cờ thanh toán = false) và không tự tạo giao dịch giả.</p>
          </div>
        ) : (
          <table className="w-full text-xs border-collapse min-w-[760px]">
            <thead>
              <tr className="bg-[#F7F9FC] dark:bg-slate-800/60 border-b border-[#E4E7EC] dark:border-slate-700 text-left">
                <th className="p-3">Mã đơn nội bộ</th>
                <th className="p-3">Mã GD đối tác</th>
                <th className="p-3">Cổng</th>
                <th className="p-3 text-right">Dự kiến</th>
                <th className="p-3 text-right">Thực nhận</th>
                <th className="p-3">Thời gian (ICT)</th>
                <th className="p-3">Trạng thái</th>
                <th className="p-3">Ghi chú ngoại lệ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4E7EC] dark:divide-slate-800">
              {filtered.map((r) => (
                <tr key={r.id}>
                  <td className="p-3 font-mono font-semibold text-[#155EEF]">{r.orderRef}</td>
                  <td className="p-3 font-mono">{r.providerRef}</td>
                  <td className="p-3 uppercase">{r.providerId}</td>
                  <td className="p-3 font-mono text-right">{formatVnd(r.expectedAmount)}</td>
                  <td className="p-3 font-mono text-right">{formatVnd(r.receivedAmount)}</td>
                  <td className="p-3 font-mono">{formatVietnamTime(r.paidAt)}</td>
                  <td className="p-3 font-mono font-semibold">
                    {r.status === 'MISMATCH' && <AlertTriangle className="w-3.5 h-3.5 inline text-[#DC2626] mr-1" />}
                    {r.status}
                  </td>
                  <td className="p-3 text-[#667085]">{r.exceptionNote || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};
