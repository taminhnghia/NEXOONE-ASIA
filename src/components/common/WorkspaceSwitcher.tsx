import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  Briefcase,
  ChevronDown,
  Globe,
  Home,
  LayoutDashboard,
  ShieldCheck,
  User,
} from 'lucide-react';
import { useNexoStore } from '../../stores/useNexoStore';
import { useAuth } from '../../contexts/AuthContext';
import { ROLE_DEFINITIONS } from '../../config/roles';

interface WorkspaceSwitcherProps {
  currentArea: 'account' | 'partner' | 'workspace' | 'admin' | 'super_admin';
}

/**
 * Unified Workspace Switcher displaying ONLY workspaces authorized for the current user.
 * Switching workspaces never changes or elevates permissions.
 */
export const WorkspaceSwitcher: React.FC<WorkspaceSwitcherProps> = ({ currentArea }) => {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement | null>(null);
  const activeRole = useNexoStore((s) => s.activeRole);
  const { isSuperAdmin } = useAuth();
  const roleDef = ROLE_DEFINITIONS[activeRole];

  const options = [
    { id: 'public', label: 'Website chính', sub: 'Public Site', to: '/', icon: Home, allowed: true },
    {
      id: 'account',
      label: 'Customer Portal',
      sub: 'Dịch vụ & Đơn hàng',
      to: '/account',
      icon: User,
      allowed: roleDef.canAccessAccount,
    },
    {
      id: 'partner',
      label: 'Partner & Affiliate',
      sub: 'Đối tác & Hoa hồng',
      to: '/partner',
      icon: Award,
      allowed: roleDef.canAccessPartner,
    },
    {
      id: 'workspace',
      label: 'Employee Workspace',
      sub: 'CRM, Tasks & Ticket',
      to: '/workspace',
      icon: Briefcase,
      allowed: roleDef.canAccessWorkspace,
    },
    {
      id: 'admin',
      label: 'Admin Console',
      sub: 'Vận hành & Tài chính',
      to: '/admin',
      icon: LayoutDashboard,
      allowed: roleDef.canAccessAdmin,
    },
    {
      id: 'super_admin',
      label: 'Super Admin',
      sub: 'Hệ thống & Audit',
      to: '/super-admin',
      icon: ShieldCheck,
      allowed: roleDef.canAccessSuperAdmin || isSuperAdmin,
    },
  ].filter((o) => o.allowed);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  if (options.length <= 1) return null;

  const activeItem = options.find((o) => o.id === currentArea) || options[0];

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Chuyển không gian làm việc"
        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-[#E4E7EC] dark:border-slate-700 bg-[#F7F9FC] dark:bg-slate-800/80 hover:border-[#155EEF] text-xs font-medium text-[#101828] dark:text-white transition-colors"
      >
        <Globe className="w-3.5 h-3.5 text-[#155EEF] shrink-0" />
        <span className="hidden md:inline max-w-[130px] truncate">{activeItem.label}</span>
        <ChevronDown className={`w-3.5 h-3.5 text-[#667085] transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 mt-2 w-60 rounded-lg border border-[#E4E7EC] dark:border-slate-700 bg-white dark:bg-[#0F172A] shadow-lg py-1.5 z-50"
        >
          <p className="px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#667085]">
            Không gian được phép
          </p>
          {options.map((opt) => {
            const Icon = opt.icon;
            const isCurrent = opt.id === currentArea;
            return (
              <Link
                key={opt.id}
                to={opt.to}
                role="menuitem"
                onClick={() => setOpen(false)}
                className={`flex items-center gap-2.5 px-3 py-2 text-xs transition-colors ${
                  isCurrent
                    ? 'bg-[#EFF5FF] dark:bg-slate-800 text-[#155EEF] dark:text-[#60A5FA] font-semibold'
                    : 'text-[#344054] dark:text-slate-200 hover:bg-[#F7F9FC] dark:hover:bg-slate-800'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <div className="min-w-0">
                  <p className="truncate">{opt.label}</p>
                  <p className="text-[10px] text-[#667085] truncate">{opt.sub}</p>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
};
