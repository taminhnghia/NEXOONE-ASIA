import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Bell,
  Building2,
  CheckCircle2,
  Globe,
  KeyRound,
  Loader2,
  LogOut,
  Mail,
  Shield,
  Smartphone,
  User,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useNexoStore } from '../../stores/useNexoStore';
import { ROLE_DEFINITIONS } from '../../config/roles';
import { PWAInstallButton } from '../../components/common/PWAInstallButton';
import type { Locale } from '../../types';

type AccountTab = 'profile' | 'company' | 'security' | 'notifications' | 'app';

interface UserAccountPrefs {
  taxCode: string;
  billingAddress: string;
  notifyOrders: boolean;
  notifyPayments: boolean;
  notifyRenewals: boolean;
  notifyTickets: boolean;
  notifyPartners: boolean;
  notifySystem: boolean;
  privacyAnalytics: boolean;
}

const DEFAULT_PREFS: UserAccountPrefs = {
  taxCode: '',
  billingAddress: '',
  notifyOrders: true,
  notifyPayments: true,
  notifyRenewals: true,
  notifyTickets: true,
  notifyPartners: true,
  notifySystem: true,
  privacyAnalytics: false,
};

function getPrefsKey(uid: string): string {
  return `nexo_account_prefs_${uid}`;
}

export const GlobalAccountCenterPage: React.FC = () => {
  const [params, setParams] = useSearchParams();
  const initialTab = (params.get('tab') as AccountTab) || 'profile';
  const [tab, setTab] = useState<AccountTab>(
    ['profile', 'company', 'security', 'notifications', 'app'].includes(initialTab)
      ? initialTab
      : 'profile'
  );

  const {
    member,
    firebaseUser,
    isSuperAdmin,
    updateMemberDetails,
    sendResetPassword,
    resendEmailVerification,
    signOutAll,
  } = useAuth();
  const activeRole = useNexoStore((s) => s.activeRole);
  const setActiveRole = useNexoStore((s) => s.setActiveRole);
  const locale = useNexoStore((s) => s.locale);
  const setLocale = useNexoStore((s) => s.setLocale);
  const darkMode = useNexoStore((s) => s.darkMode);
  const toggleDarkMode = useNexoStore((s) => s.toggleDarkMode);
  const addToast = useNexoStore((s) => s.addToast);
  const navigate = useNavigate();

  const roleDef = ROLE_DEFINITIONS[activeRole];
  const uid = member?.uid || firebaseUser?.uid || 'guest';

  const [displayName, setDisplayName] = useState(member?.displayName || firebaseUser?.displayName || '');
  const [phone, setPhone] = useState(member?.phone || '');
  const [companyName, setCompanyName] = useState(member?.companyName || '');
  const [prefs, setPrefs] = useState<UserAccountPrefs>(DEFAULT_PREFS);
  const [saving, setSaving] = useState(false);
  const [sendingReset, setSendingReset] = useState(false);
  const [sendingVerify, setSendingVerify] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    setDisplayName(member?.displayName || firebaseUser?.displayName || '');
    setPhone(member?.phone || '');
    setCompanyName(member?.companyName || '');
  }, [member?.displayName, member?.phone, member?.companyName, firebaseUser?.displayName]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(getPrefsKey(uid));
      if (raw) {
        setPrefs({ ...DEFAULT_PREFS, ...(JSON.parse(raw) as Partial<UserAccountPrefs>) });
      }
    } catch {
      // ignore storage issues
    }
  }, [uid]);

  const changeTab = (next: AccountTab) => {
    setTab(next);
    setParams({ tab: next }, { replace: true });
  };

  const persistPrefs = (next: UserAccountPrefs) => {
    setPrefs(next);
    try {
      localStorage.setItem(getPrefsKey(uid), JSON.stringify(next));
    } catch {
      // ignore storage issues
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (member) {
        await updateMemberDetails({ displayName, phone, companyName });
      } else {
        addToast({ type: 'info', title: 'Vui lòng đăng nhập để lưu hồ sơ lên máy chủ.' });
      }
      persistPrefs(prefs);
      addToast({ type: 'success', title: 'Đã lưu tùy chọn tài khoản.' });
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordReset = async () => {
    const email = member?.email || firebaseUser?.email;
    if (!email) {
      addToast({ type: 'warning', title: 'Tài khoản chưa có email liên kết.' });
      return;
    }
    setSendingReset(true);
    try {
      const ok = await sendResetPassword(email);
      if (ok) {
        addToast({ type: 'success', title: 'Đã gửi email đặt lại mật khẩu.', message: email });
      }
    } finally {
      setSendingReset(false);
    }
  };

  const handleResendVerify = async () => {
    setSendingVerify(true);
    try {
      const ok = await resendEmailVerification();
      if (ok) {
        addToast({ type: 'success', title: 'Đã gửi lại liên kết xác thực email.' });
      }
    } finally {
      setSendingVerify(false);
    }
  };

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await signOutAll();
      setActiveRole('visitor');
      navigate('/auth/login', { replace: true });
    } finally {
      setLoggingOut(false);
    }
  };

  const avatarUrl = member?.photoURL || firebaseUser?.photoURL || '';
  const email = member?.email || firebaseUser?.email || 'Chưa đăng nhập';
  const emailVerified = Boolean(member?.emailVerified || firebaseUser?.emailVerified);

  const tabs: Array<{ id: AccountTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'profile', label: 'Hồ sơ cá nhân', icon: User },
    { id: 'company', label: 'Doanh nghiệp & Hóa đơn', icon: Building2 },
    { id: 'security', label: 'Mật khẩu & Bảo mật', icon: Shield },
    { id: 'notifications', label: 'Thông báo & Ngôn ngữ', icon: Bell },
    { id: 'app', label: 'Cài đặt App (PWA)', icon: Smartphone },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-center gap-3.5">
          {avatarUrl ? (
            <img
              src={avatarUrl}
              alt={displayName || 'Avatar'}
              className="w-14 h-14 rounded-full object-cover border border-[#E4E7EC] dark:border-slate-700 shrink-0"
              referrerPolicy="no-referrer"
            />
          ) : (
            <div className="w-14 h-14 rounded-full bg-[#155EEF] text-white text-lg font-bold flex items-center justify-center shrink-0">
              {(displayName || 'NX').slice(0, 2).toUpperCase()}
            </div>
          )}
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-[#081B33] dark:text-white">
              Trung tâm Tài khoản / Account Center
            </h1>
            <p className="text-xs text-[#667085] dark:text-slate-400 mt-0.5 flex flex-wrap items-center gap-2">
              <span>{email}</span>
              <span className="px-2 py-0.5 rounded border border-[#BFDBFE] bg-[#EFF6FF] dark:bg-blue-950/40 dark:border-blue-800 text-[10px] font-semibold text-[#155EEF] dark:text-[#60A5FA]">
                {isSuperAdmin ? 'Super Admin' : roleDef.label}
              </span>
              {emailVerified && (
                <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-700 dark:text-emerald-400">
                  <CheckCircle2 className="w-3 h-3" /> Đã xác thực
                </span>
              )}
            </p>
          </div>
        </div>
        <button
          type="button"
          disabled={loggingOut}
          onClick={() => void handleLogout()}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/30 text-xs font-semibold text-[#DC2626] hover:bg-red-100 dark:hover:bg-red-950/60 disabled:opacity-60"
        >
          {loggingOut ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <LogOut className="w-3.5 h-3.5" />}
          Đăng xuất / Logout
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-1.5 overflow-x-auto pb-1 border-b border-[#E4E7EC] dark:border-slate-800">
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => changeTab(t.id)}
              className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-t-md whitespace-nowrap border-b-2 transition-colors ${
                active
                  ? 'border-[#155EEF] text-[#155EEF] dark:text-[#60A5FA] bg-[#EFF5FF]/50 dark:bg-slate-800/50'
                  : 'border-transparent text-[#667085] hover:text-[#101828] dark:hover:text-white'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      {tab === 'profile' && (
        <form
          onSubmit={(e) => void handleSaveProfile(e)}
          className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg p-5 sm:p-6 space-y-4 max-w-2xl"
        >
          <h2 className="text-sm font-bold text-[#081B33] dark:text-white">Thông tin cá nhân &amp; Liên hệ</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <label className="space-y-1">
              <span className="font-medium text-[#344054] dark:text-slate-300">Họ và tên</span>
              <input
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Nguyễn Văn A"
                className="w-full px-3 py-2 border border-[#E4E7EC] dark:border-slate-700 rounded-md bg-transparent text-[#101828] dark:text-white"
              />
            </label>
            <label className="space-y-1">
              <span className="font-medium text-[#344054] dark:text-slate-300">Số điện thoại</span>
              <input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="09xx xxx xxx"
                className="w-full px-3 py-2 border border-[#E4E7EC] dark:border-slate-700 rounded-md bg-transparent text-[#101828] dark:text-white"
              />
            </label>
            <label className="space-y-1 sm:col-span-2">
              <span className="font-medium text-[#344054] dark:text-slate-300">Email đăng nhập (chỉ đọc)</span>
              <input
                value={email}
                readOnly
                className="w-full px-3 py-2 border border-[#E4E7EC] dark:border-slate-800 rounded-md bg-[#F7F9FC] dark:bg-slate-900 text-[#667085]"
              />
            </label>
          </div>
          <div className="pt-2">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-[#155EEF] hover:bg-[#2970FF] text-white text-xs font-semibold disabled:opacity-60"
            >
              {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              Lưu thay đổi
            </button>
          </div>
        </form>
      )}

      {tab === 'company' && (
        <form
          onSubmit={(e) => void handleSaveProfile(e)}
          className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg p-5 sm:p-6 space-y-4 max-w-2xl"
        >
          <h2 className="text-sm font-bold text-[#081B33] dark:text-white">Thông tin Doanh nghiệp &amp; Xuất hóa đơn</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <label className="space-y-1 sm:col-span-2">
              <span className="font-medium text-[#344054] dark:text-slate-300">Tên công ty / Tổ chức</span>
              <input
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="Công ty TNHH..."
                className="w-full px-3 py-2 border border-[#E4E7EC] dark:border-slate-700 rounded-md bg-transparent text-[#101828] dark:text-white"
              />
            </label>
            <label className="space-y-1">
              <span className="font-medium text-[#344054] dark:text-slate-300">Mã số thuế (MST)</span>
              <input
                value={prefs.taxCode}
                onChange={(e) => setPrefs({ ...prefs, taxCode: e.target.value })}
                placeholder="03xxxxxxxx"
                className="w-full px-3 py-2 border border-[#E4E7EC] dark:border-slate-700 rounded-md bg-transparent text-[#101828] dark:text-white"
              />
            </label>
            <label className="space-y-1">
              <span className="font-medium text-[#344054] dark:text-slate-300">Địa chỉ xuất hóa đơn</span>
              <input
                value={prefs.billingAddress}
                onChange={(e) => setPrefs({ ...prefs, billingAddress: e.target.value })}
                placeholder="Quận 1, TP.HCM"
                className="w-full px-3 py-2 border border-[#E4E7EC] dark:border-slate-700 rounded-md bg-transparent text-[#101828] dark:text-white"
              />
            </label>
          </div>
          <p className="text-[11px] text-[#667085]">
            Hệ thống không lưu số thẻ ngân hàng hoặc thông tin xác thực nhạy cảm trên trình duyệt.
          </p>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-[#155EEF] hover:bg-[#2970FF] text-white text-xs font-semibold disabled:opacity-60"
          >
            {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            Lưu thông tin hóa đơn
          </button>
        </form>
      )}

      {tab === 'security' && (
        <div className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg p-5 sm:p-6 space-y-5 max-w-2xl">
          <h2 className="text-sm font-bold text-[#081B33] dark:text-white">Quản lý Mật khẩu, Phiên &amp; Bảo mật</h2>

          <div className="p-4 rounded-md border border-[#E4E7EC] dark:border-slate-800 bg-[#F7F9FC] dark:bg-slate-900 space-y-2 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-[#101828] dark:text-white">Phương thức xác thực</span>
              <span className="font-mono uppercase text-[#155EEF]">{member?.provider || 'Chưa đăng nhập'}</span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[#667085]">Trạng thái email</span>
              <span className={emailVerified ? 'text-emerald-600 font-semibold' : 'text-amber-600 font-semibold'}>
                {emailVerified ? 'Đã xác thực' : 'Chưa xác thực'}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[#667085]">Đồng bộ đăng xuất đa tab</span>
              <span className="text-emerald-600 font-semibold">Đang bật (BroadcastChannel)</span>
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              disabled={sendingReset || !firebaseUser}
              onClick={() => void handlePasswordReset()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md border border-[#E4E7EC] dark:border-slate-700 text-xs font-semibold text-[#344054] dark:text-slate-200 hover:bg-[#F7F9FC] dark:hover:bg-slate-800 disabled:opacity-50"
            >
              {sendingReset ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <KeyRound className="w-3.5 h-3.5" />}
              Gửi email đặt lại mật khẩu
            </button>
            {!emailVerified && firebaseUser && (
              <button
                type="button"
                disabled={sendingVerify}
                onClick={() => void handleResendVerify()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md border border-[#155EEF] text-xs font-semibold text-[#155EEF] hover:bg-[#EFF5FF] disabled:opacity-50"
              >
                {sendingVerify ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Mail className="w-3.5 h-3.5" />}
                Gửi lại xác thực email
              </button>
            )}
          </div>
        </div>
      )}

      {tab === 'notifications' && (
        <div className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg p-5 sm:p-6 space-y-5 max-w-2xl">
          <h2 className="text-sm font-bold text-[#081B33] dark:text-white">Tùy chọn Thông báo, Ngôn ngữ &amp; Quyền riêng tư</h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            {(
              [
                ['notifyOrders', 'Đơn hàng & Báo giá mới'],
                ['notifyPayments', 'Xác nhận thanh toán & Hóa đơn'],
                ['notifyRenewals', 'Nhắc gia hạn dịch vụ'],
                ['notifyTickets', 'Ticket hỗ trợ & SLA'],
                ['notifyPartners', 'Đối tác & Hoa hồng'],
                ['notifySystem', 'Cảnh báo hệ thống & Bảo mật'],
                ['privacyAnalytics', 'Cho phép thống kê trải nghiệm ẩn danh'],
              ] as const
            ).map(([key, label]) => (
              <label
                key={key}
                className="flex items-center justify-between gap-3 px-3 py-2.5 rounded-md border border-[#E4E7EC] dark:border-slate-800 cursor-pointer"
              >
                <span className="text-[#344054] dark:text-slate-200">{label}</span>
                <input
                  type="checkbox"
                  checked={prefs[key]}
                  onChange={(e) => persistPrefs({ ...prefs, [key]: e.target.checked })}
                  className="w-4 h-4 accent-[#155EEF]"
                />
              </label>
            ))}
          </div>

          <div className="pt-2 flex flex-wrap items-center gap-4 text-xs">
            <label className="inline-flex items-center gap-2">
              <Globe className="w-4 h-4 text-[#155EEF]" />
              <span className="font-medium">Ngôn ngữ:</span>
              <select
                value={locale}
                onChange={(e) => setLocale(e.target.value as Locale)}
                className="px-2.5 py-1.5 border border-[#E4E7EC] dark:border-slate-700 rounded-md bg-white dark:bg-slate-800"
              >
                <option value="vi">Tiếng Việt</option>
                <option value="en">English</option>
                <option value="zh">中文</option>
                <option value="ja">日本語</option>
              </select>
            </label>
            <button
              type="button"
              onClick={toggleDarkMode}
              className="px-3 py-1.5 rounded-md border border-[#E4E7EC] dark:border-slate-700 font-medium hover:bg-[#F7F9FC] dark:hover:bg-slate-800"
            >
              Giao diện: {darkMode ? 'Tối (Dark)' : 'Sáng (Light)'}
            </button>
          </div>
        </div>
      )}

      {tab === 'app' && (
        <div className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg p-5 sm:p-6 space-y-4 max-w-2xl">
          <div className="flex items-center gap-3">
            <img
              src="/pwa-192x192.png"
              alt="NEXO ONE App"
              className="w-12 h-12 rounded-xl border border-[#E4E7EC] dark:border-slate-700"
            />
            <div>
              <h2 className="text-sm font-bold text-[#081B33] dark:text-white">
                Cài đặt Ứng dụng NEXO ONE (PWA)
              </h2>
              <p className="text-xs text-[#667085] dark:text-slate-400">
                Truy cập nhanh từ màn hình chính trên điện thoại và máy tính, hỗ trợ nhận biết khi ngoại tuyến.
              </p>
            </div>
          </div>
          <div className="pt-1">
            <PWAInstallButton alwaysShowGuide />
          </div>
          <p className="text-[11px] text-[#667085] leading-relaxed">
            Hỗ trợ Android Chrome/Edge (cài đặt 1 chạm), Windows/macOS Chrome/Edge và iPhone/iPad Safari (Chia sẻ → Thêm vào Màn hình chính).
          </p>
        </div>
      )}
    </div>
  );
};
