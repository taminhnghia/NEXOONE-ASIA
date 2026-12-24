import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Bell, CheckCheck, Settings } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useNexoStore } from '../../stores/useNexoStore';
import { formatDate } from '../../utils/format';

type NotificationCategory = 'all' | 'order' | 'payment' | 'support' | 'partner' | 'system';

const CATEGORY_TABS: Array<{ id: NotificationCategory; label: string }> = [
  { id: 'all', label: 'Tất cả' },
  { id: 'order', label: 'Đơn hàng' },
  { id: 'payment', label: 'Thanh toán' },
  { id: 'support', label: 'Hỗ trợ' },
  { id: 'partner', label: 'Đối tác' },
  { id: 'system', label: 'Hệ thống' },
];

function classifyNotification(title: string, message: string): NotificationCategory {
  const txt = `${title} ${message}`.toLowerCase();
  if (txt.includes('thanh toán') || txt.includes('payment') || txt.includes('hóa đơn') || txt.includes('hoàn tiền')) return 'payment';
  if (txt.includes('đơn hàng') || txt.includes('order') || txt.includes('báo giá') || txt.includes('quote')) return 'order';
  if (txt.includes('ticket') || txt.includes('hỗ trợ') || txt.includes('sla')) return 'support';
  if (txt.includes('đối tác') || txt.includes('hoa hồng') || txt.includes('partner') || txt.includes('affiliate')) return 'partner';
  return 'system';
}

export const NotificationBell: React.FC = () => {
  const [open, setOpen] = useState(false);
  const [category, setCategory] = useState<NotificationCategory>('all');
  const containerRef = useRef<HTMLDivElement | null>(null);
  const notifications = useNexoStore((s) => s.db.notifications);
  const markAll = useNexoStore((s) => s.markAllNotificationsRead);
  const markOne = useNexoStore((s) => s.markNotificationRead);
  const navigate = useNavigate();

  const unread = notifications.filter((n) => !n.isRead).length;

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const filtered = useMemo(() => {
    if (category === 'all') return notifications.slice(0, 20);
    return notifications
      .filter((n) => classifyNotification(n.title, n.message) === category)
      .slice(0, 20);
  }, [category, notifications]);

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="relative p-2 text-[#344054] dark:text-slate-300 hover:bg-[#F7F9FC] dark:hover:bg-slate-800 rounded-md transition-colors"
        aria-label={`Thông báo (${unread} chưa đọc)`}
        aria-expanded={open}
      >
        <Bell className="w-4 h-4" />
        {unread > 0 && (
          <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 text-[10px] font-semibold bg-[#DC2626] text-white rounded-full flex items-center justify-center font-mono tabular-nums">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div
            role="dialog"
            aria-label="Trung tâm thông báo"
            className="absolute right-0 mt-2 w-[340px] max-w-[92vw] z-50 bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-700 rounded-lg shadow-xl overflow-hidden"
          >
            <div className="flex items-center justify-between px-3.5 py-2.5 border-b border-[#E4E7EC] dark:border-slate-700">
              <span className="text-xs font-bold text-[#101828] dark:text-white">
                Thông báo ({unread} chưa đọc)
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={markAll}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-[#155EEF] hover:underline"
                >
                  <CheckCheck className="w-3.5 h-3.5" />
                  Đọc hết
                </button>
                <Link
                  to="/account/profile?tab=notifications"
                  onClick={() => setOpen(false)}
                  aria-label="Cài đặt thông báo"
                  className="p-1 text-[#667085] hover:text-[#155EEF]"
                >
                  <Settings className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>

            <div className="flex gap-1 overflow-x-auto px-2.5 py-2 border-b border-[#E4E7EC] dark:border-slate-800 bg-[#F7F9FC]/60 dark:bg-slate-900/60">
              {CATEGORY_TABS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setCategory(t.id)}
                  className={`px-2 py-1 rounded text-[10px] font-semibold whitespace-nowrap transition-colors ${
                    category === t.id
                      ? 'bg-[#155EEF] text-white'
                      : 'text-[#475467] dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="max-h-[320px] overflow-y-auto divide-y divide-[#E4E7EC] dark:divide-slate-800">
              {filtered.length === 0 ? (
                <p className="p-5 text-xs text-[#667085] text-center">
                  Không có thông báo trong danh mục này.
                </p>
              ) : (
                filtered.map((n) => (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => {
                      markOne(n.id);
                      setOpen(false);
                      if (n.link) navigate(n.link);
                    }}
                    className={`w-full text-left px-3.5 py-3 hover:bg-[#F7F9FC] dark:hover:bg-slate-800 transition-colors ${
                      !n.isRead ? 'bg-[#EFF5FF]/60 dark:bg-slate-800/50' : ''
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-xs font-semibold text-[#101828] dark:text-white">{n.title}</p>
                      {!n.isRead && <span className="w-2 h-2 rounded-full bg-[#155EEF] shrink-0 mt-1" />}
                    </div>
                    <p className="text-xs text-[#667085] dark:text-slate-400 mt-0.5 line-clamp-2">{n.message}</p>
                    <p className="text-[10px] text-[#667085] mt-1">
                      {formatDate(n.createdAt)} · {n.channel === 'in_app' ? 'In-app' : 'Hệ thống'}
                    </p>
                  </button>
                ))
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
};
