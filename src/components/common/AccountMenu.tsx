import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ChevronDown,
  Home,
  Loader2,
  LogOut,
  Settings,
  Shield,
  User,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useNexoStore } from '../../stores/useNexoStore';
import { ROLE_DEFINITIONS } from '../../config/roles';

interface AccountMenuProps {
  area: 'account' | 'partner' | 'workspace' | 'admin' | 'super_admin';
}

function getInitials(name: string): string {
  const clean = name.trim();
  if (!clean) return 'NX';
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  }
  return clean.slice(0, 2).toUpperCase();
}

/**
 * Global Account Menu for all authenticated workspaces (Super Admin, Admin,
 * Staff/Sales/Finance/Support, Partner/Affiliate, Customer).
 * Supports Vietnamese/English labels, keyboard Escape handling, loading state,
 * confirmation prompt for privileged roles, and secure session termination.
 */
export const AccountMenu: React.FC<AccountMenuProps> = ({ area }) => {
  const [open, setOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const navigate = useNavigate();

  const { member, firebaseUser, facebookStatus, isSuperAdmin, signOutAll } = useAuth();
  const activeRole = useNexoStore((s) => s.activeRole);
  const setActiveRole = useNexoStore((s) => s.setActiveRole);
  const addToast = useNexoStore((s) => s.addToast);

  const roleDef = ROLE_DEFINITIONS[activeRole];
  const isPrivileged = area === 'admin' || area === 'super_admin' || isSuperAdmin;

  const displayName =
    member?.displayName ||
    firebaseUser?.displayName ||
    facebookStatus.profile?.name ||
    roleDef.label;

  const displayEmail =
    member?.email ||
    firebaseUser?.email ||
    facebookStatus.profile?.email ||
    'Chưa đăng nhập / Demo session';

  const avatarUrl =
    member?.photoURL ||
    firebaseUser?.photoURL ||
    facebookStatus.profile?.photoURL ||
    '';

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const executeLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    setOpen(false);
    setConfirmOpen(false);
    try {
      await signOutAll();
      setActiveRole('visitor');
      navigate('/auth/login', { replace: true });
    } catch {
      addToast({
        type: 'error',
        title: 'Đăng xuất gặp sự cố / Logout error',
        message: 'Không thể kết thúc toàn bộ phiên. Vui lòng thử lại hoặc xóa cookie trình duyệt.',
      });
    } finally {
      setLoggingOut(false);
    }
  };

  const handleLogoutClick = () => {
    if (isPrivileged) {
      setOpen(false);
      setConfirmOpen(true);
      return;
    }
    void executeLogout();
  };

  return (
    <>
      <div className="relative" ref={menuRef}>
        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          aria-haspopup="menu"
          aria-expanded={open}
          aria-label="Mở menu tài khoản / Open account menu"
          data-testid="global-account-menu-trigger"
          className="inline-flex items-center gap-2 pl-1.5 pr-2 py-1 rounded-md border border-[#E4E7EC] dark:border-slate-700 bg-white dark:bg-[#0F172A] hover:bg-[#F7F9FC] dark:hover:bg-slate-800 transition-colors"
        >
          {avatarUrl ? (
            <img
              src={avatarUrl}
              alt={displayName}
              className="w-7 h-7 rounded-full object-cover shrink-0 border border-[#E4E7EC] dark:border-slate-700"
              referrerPolicy="no-referrer"
            />
          ) : (
            <span className="w-7 h-7 rounded-full bg-[#155EEF] text-white text-[11px] font-bold flex items-center justify-center shrink-0">
              {getInitials(displayName)}
            </span>
          )}
          <span className="hidden md:flex flex-col items-start text-left max-w-[140px]">
            <span className="text-xs font-semibold text-[#101828] dark:text-white truncate w-full">
              {displayName}
            </span>
            <span className="text-[10px] text-[#667085] dark:text-slate-400 truncate w-full">
              {isSuperAdmin ? 'Super Admin' : roleDef.label}
            </span>
          </span>
          <ChevronDown className={`w-3.5 h-3.5 text-[#667085] transition-transform ${open ? 'rotate-180' : ''}`} />
        </button>

        {open && (
          <div
            role="menu"
            aria-label="Account Menu"
            className="absolute right-0 mt-2 w-64 rounded-lg border border-[#E4E7EC] dark:border-slate-700 bg-white dark:bg-[#0F172A] shadow-lg py-1.5 z-50"
          >
            <div className="px-3.5 py-2.5 border-b border-[#E4E7EC] dark:border-slate-800">
              <p className="text-xs font-bold text-[#101828] dark:text-white truncate">{displayName}</p>
              <p className="text-[11px] text-[#667085] dark:text-slate-400 truncate mt-0.5">{displayEmail}</p>
              <span className="mt-1.5 inline-flex items-center gap-1 px-2 py-0.5 rounded border border-[#BFDBFE] bg-[#EFF6FF] dark:bg-blue-950/40 dark:border-blue-800 text-[10px] font-semibold text-[#155EEF] dark:text-[#60A5FA]">
                <Shield className="w-2.5 h-2.5" />
                {isSuperAdmin ? 'Super Admin' : `${roleDef.label} · ${roleDef.labelEn}`}
              </span>
            </div>

            <div className="py-1">
              <Link
                to={area === 'super_admin' ? '/admin/profile' : `/${area}/profile`}
                role="menuitem"
                onClick={() => setOpen(false)}
                className="flex items-center gap-2.5 px-3.5 py-2 text-xs text-[#344054] dark:text-slate-200 hover:bg-[#F7F9FC] dark:hover:bg-slate-800"
              >
                <User className="w-3.5 h-3.5 text-[#667085]" />
                <span>Hồ sơ tài khoản / Profile</span>
              </Link>
              <Link
                to={isPrivileged ? '/admin/settings' : `/${area}/profile?tab=company`}
                role="menuitem"
                onClick={() => setOpen(false)}
                className="flex items-center gap-2.5 px-3.5 py-2 text-xs text-[#344054] dark:text-slate-200 hover:bg-[#F7F9FC] dark:hover:bg-slate-800"
              >
                <Settings className="w-3.5 h-3.5 text-[#667085]" />
                <span>Cài đặt / Settings</span>
              </Link>
              <Link
                to={area === 'super_admin' ? '/admin/profile?tab=security' : `/${area}/profile?tab=security`}
                role="menuitem"
                onClick={() => setOpen(false)}
                className="flex items-center gap-2.5 px-3.5 py-2 text-xs text-[#344054] dark:text-slate-200 hover:bg-[#F7F9FC] dark:hover:bg-slate-800"
              >
                <Shield className="w-3.5 h-3.5 text-[#667085]" />
                <span>Bảo mật &amp; Phiên / Security</span>
              </Link>
              <Link
                to="/"
                role="menuitem"
                onClick={() => setOpen(false)}
                className="flex items-center gap-2.5 px-3.5 py-2 text-xs text-[#344054] dark:text-slate-200 hover:bg-[#F7F9FC] dark:hover:bg-slate-800"
              >
                <Home className="w-3.5 h-3.5 text-[#667085]" />
                <span>Trang chủ / Homepage</span>
              </Link>
            </div>

            <div className="border-t border-[#E4E7EC] dark:border-slate-800 pt-1">
              <button
                type="button"
                role="menuitem"
                disabled={loggingOut}
                onClick={handleLogoutClick}
                data-testid="account-menu-logout-btn"
                className="w-full flex items-center gap-2.5 px-3.5 py-2 text-xs font-semibold text-[#DC2626] hover:bg-red-50 dark:hover:bg-red-950/30 disabled:opacity-60"
              >
                {loggingOut ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <LogOut className="w-3.5 h-3.5" />
                )}
                <span>{loggingOut ? 'Đang đăng xuất...' : 'Đăng xuất / Logout'}</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {confirmOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Xác nhận đăng xuất"
          className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50"
        >
          <div className="w-full max-w-sm rounded-lg border border-[#E4E7EC] dark:border-slate-700 bg-white dark:bg-[#0F172A] p-5 shadow-xl">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-full bg-red-50 dark:bg-red-950/40 flex items-center justify-center text-[#DC2626]">
                <LogOut className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-[#101828] dark:text-white">
                  Xác nhận đăng xuất / Sign out
                </h2>
                <p className="text-[11px] text-[#667085] dark:text-slate-400">
                  Kết thúc phiên quản trị hiện tại?
                </p>
              </div>
            </div>
            <p className="mt-3 text-xs text-[#475467] dark:text-slate-300 leading-relaxed">
              Hệ thống sẽ đăng xuất Firebase Auth, xóa cookie phiên, xóa bộ nhớ đệm người dùng và đồng bộ đăng xuất trên mọi tab trình duyệt đang mở.
            </p>
            <div className="mt-5 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmOpen(false)}
                disabled={loggingOut}
                className="px-3.5 py-2 text-xs font-medium rounded-md border border-[#E4E7EC] dark:border-slate-700 text-[#344054] dark:text-slate-200 hover:bg-[#F7F9FC] dark:hover:bg-slate-800"
              >
                Hủy / Cancel
              </button>
              <button
                type="button"
                onClick={() => void executeLogout()}
                disabled={loggingOut}
                data-testid="confirm-logout-btn"
                className="px-3.5 py-2 text-xs font-semibold rounded-md bg-[#DC2626] hover:bg-[#B91C1C] text-white inline-flex items-center gap-1.5 disabled:opacity-60"
              >
                {loggingOut && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Đăng xuất ngay / Logout
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
