import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Award,
  Globe,
  Headphones,
  Package,
  Search,
  ShieldCheck,
  ShoppingBag,
  Users,
  X,
} from 'lucide-react';
import { useNexoStore } from '../../stores/useNexoStore';
import { ROLE_DEFINITIONS } from '../../config/roles';

interface PortalCommandSearchProps {
  area: 'account' | 'partner' | 'workspace' | 'admin' | 'super_admin';
}

const MAX_PER_GROUP = 5;

/**
 * Permission-aware Global Search & Quick Actions modal inside authenticated portals.
 * Uses bounded slices to avoid excessive reads and strictly prevents cross-role exposure.
 */
export const PortalCommandSearch: React.FC<PortalCommandSearchProps> = ({ area }) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement | null>(null);
  const navigate = useNavigate();

  const activeRole = useNexoStore((s) => s.activeRole);
  const db = useNexoStore((s) => s.db);
  const roleDef = ROLE_DEFINITIONS[activeRole];

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen((v) => !v);
      } else if (e.key === 'Escape' && open) {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 40);
    } else {
      setQuery('');
    }
  }, [open]);

  const quickActions = useMemo(() => {
    const all = [
      { label: 'Tìm kiếm tên miền', to: '/domain-search', icon: Globe, allow: true },
      { label: 'Mở Ticket hỗ trợ', to: roleDef.canAccessAdmin ? '/workspace/tickets' : '/account/tickets', icon: Headphones, allow: true },
      { label: 'Tạo đơn hàng mới', to: roleDef.canAccessAdmin ? '/admin/orders' : '/services', icon: ShoppingBag, allow: true },
      { label: 'Khách hàng / CRM', to: '/admin/customers', icon: Users, allow: roleDef.canAccessAdmin },
      { label: 'Sản phẩm & Dịch vụ', to: '/admin/catalog', icon: Package, allow: roleDef.canAccessAdmin },
      { label: 'Production Readiness', to: '/admin/production-readiness', icon: ShieldCheck, allow: roleDef.canAccessAdmin },
      { label: 'Commercial Launch', to: '/admin/commercial-launch', icon: ShieldCheck, allow: roleDef.canAccessAdmin },
      { label: 'Cài đặt App / Tài khoản', to: `/${area === 'super_admin' ? 'admin' : area}/profile`, icon: Award, allow: true },
    ];
    return all.filter((a) => a.allow);
  }, [area, roleDef.canAccessAdmin]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return null;

    const orders = roleDef.canAccessAdmin
      ? db.orders
          .filter((o) =>
            `${o.code} ${o.customerName} ${o.customerEmail}`.toLowerCase().includes(q)
          )
          .slice(0, MAX_PER_GROUP)
      : [];

    const customers = roleDef.canAccessAdmin
      ? db.organizations
          .filter((org) => `${org.name} ${org.taxCode || ''}`.toLowerCase().includes(q))
          .slice(0, MAX_PER_GROUP)
      : [];

    const products = db.products
      .filter((p) => `${p.name} ${p.code}`.toLowerCase().includes(q))
      .slice(0, MAX_PER_GROUP);

    const tickets =
      roleDef.canAccessAdmin || roleDef.canAccessWorkspace
        ? db.tickets
            .filter((t) => `${t.code} ${t.subject}`.toLowerCase().includes(q))
            .slice(0, MAX_PER_GROUP)
        : [];

    const partners =
      roleDef.canAccessAdmin || roleDef.canAccessPartner
        ? db.partners
            .filter((p) => `${p.name} ${p.referralCode}`.toLowerCase().includes(q))
            .slice(0, MAX_PER_GROUP)
        : [];

    const total = orders.length + customers.length + products.length + tickets.length + partners.length;
    return { orders, customers, products, tickets, partners, total };
  }, [db.orders, db.organizations, db.partners, db.products, db.tickets, query, roleDef.canAccessAdmin, roleDef.canAccessPartner, roleDef.canAccessWorkspace]);

  const go = (to: string) => {
    setOpen(false);
    navigate(to);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Tìm kiếm nhanh (Ctrl+K)"
        className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-md border border-[#E4E7EC] dark:border-slate-700 bg-[#F7F9FC] dark:bg-slate-800/80 text-xs text-[#667085] dark:text-slate-300 hover:border-[#155EEF] transition-colors"
      >
        <Search className="w-3.5 h-3.5 shrink-0" />
        <span className="hidden md:inline">Tìm nhanh...</span>
        <kbd className="hidden lg:inline px-1 py-0.5 text-[10px] rounded border border-[#E4E7EC] dark:border-slate-600 font-mono">
          ⌘K
        </kbd>
      </button>

      {open && (
        <div
          className="fixed inset-0 z-[100] bg-black/50 flex items-start justify-center pt-16 px-4"
          onClick={() => setOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Tìm kiếm & Thao tác nhanh"
            className="w-full max-w-xl rounded-xl border border-[#E4E7EC] dark:border-slate-700 bg-white dark:bg-[#0F172A] shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2.5 px-4 py-3 border-b border-[#E4E7EC] dark:border-slate-800">
              <Search className="w-4 h-4 text-[#155EEF] shrink-0" />
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Tìm đơn hàng, khách hàng, dịch vụ, ticket, đối tác..."
                className="flex-1 bg-transparent text-sm text-[#101828] dark:text-white outline-none"
              />
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="p-1 text-[#667085] hover:text-[#101828] dark:hover:text-white"
                aria-label="Đóng"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="max-h-[400px] overflow-y-auto p-3 space-y-4">
              {!results ? (
                <div>
                  <p className="px-2 mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#667085]">
                    Thao tác nhanh
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    {quickActions.map((act) => {
                      const Icon = act.icon;
                      return (
                        <button
                          key={act.label}
                          type="button"
                          onClick={() => go(act.to)}
                          className="flex items-center gap-2 px-3 py-2 text-left text-xs font-medium rounded-md border border-[#E4E7EC] dark:border-slate-800 hover:border-[#155EEF] hover:bg-[#EFF5FF]/50 dark:hover:bg-slate-800 transition-colors"
                        >
                          <Icon className="w-3.5 h-3.5 text-[#155EEF] shrink-0" />
                          <span className="truncate">{act.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : results.total === 0 ? (
                <p className="text-xs text-[#667085] text-center py-8">
                  Không tìm thấy kết quả được phép truy cập cho &ldquo;{query}&rdquo;.
                </p>
              ) : (
                <>
                  {results.orders.length > 0 && (
                    <div className="space-y-1">
                      <p className="px-2 text-[10px] font-semibold uppercase text-[#667085]">Đơn hàng</p>
                      {results.orders.map((o) => (
                        <button
                          key={o.id}
                          type="button"
                          onClick={() => go(`/admin/orders/${o.id}`)}
                          className="w-full text-left px-3 py-2 rounded-md text-xs hover:bg-[#F7F9FC] dark:hover:bg-slate-800 flex items-center justify-between gap-2"
                        >
                          <span className="font-semibold truncate">{o.code} — {o.customerName}</span>
                          <span className="text-[11px] text-[#667085] shrink-0">{o.status}</span>
                        </button>
                      ))}
                    </div>
                  )}
                  {results.customers.length > 0 && (
                    <div className="space-y-1">
                      <p className="px-2 text-[10px] font-semibold uppercase text-[#667085]">Khách hàng / Tổ chức</p>
                      {results.customers.map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => go(`/admin/customers/${c.id}`)}
                          className="w-full text-left px-3 py-2 rounded-md text-xs hover:bg-[#F7F9FC] dark:hover:bg-slate-800 truncate"
                        >
                          {c.name} {c.taxCode ? `· ${c.taxCode}` : ''}
                        </button>
                      ))}
                    </div>
                  )}
                  {results.products.length > 0 && (
                    <div className="space-y-1">
                      <p className="px-2 text-[10px] font-semibold uppercase text-[#667085]">Sản phẩm &amp; Dịch vụ</p>
                      {results.products.map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => go(roleDef.canAccessAdmin ? '/admin/catalog' : `/services/all/${p.slug}`)}
                          className="w-full text-left px-3 py-2 rounded-md text-xs hover:bg-[#F7F9FC] dark:hover:bg-slate-800 truncate"
                        >
                          {p.name} <span className="text-[#667085]">({p.code})</span>
                        </button>
                      ))}
                    </div>
                  )}
                  {results.tickets.length > 0 && (
                    <div className="space-y-1">
                      <p className="px-2 text-[10px] font-semibold uppercase text-[#667085]">Ticket hỗ trợ</p>
                      {results.tickets.map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => go('/workspace/tickets')}
                          className="w-full text-left px-3 py-2 rounded-md text-xs hover:bg-[#F7F9FC] dark:hover:bg-slate-800 truncate"
                        >
                          {t.code} — {t.subject}
                        </button>
                      ))}
                    </div>
                  )}
                  {results.partners.length > 0 && (
                    <div className="space-y-1">
                      <p className="px-2 text-[10px] font-semibold uppercase text-[#667085]">Đối tác</p>
                      {results.partners.map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => go(roleDef.canAccessAdmin ? '/admin/partners' : '/partner')}
                          className="w-full text-left px-3 py-2 rounded-md text-xs hover:bg-[#F7F9FC] dark:hover:bg-slate-800 truncate"
                        >
                          {p.name} ({p.referralCode})
                        </button>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
