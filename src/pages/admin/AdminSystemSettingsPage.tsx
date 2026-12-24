import React from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Building2,
  CreditCard,
  Mail,
  Settings,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import { useNexoStore } from '../../stores/useNexoStore';
import { CLIENT_ENV } from '../../config/env';
import { PWAInstallButton } from '../../components/common/PWAInstallButton';

/**
 * Consolidated System Settings Center (/admin/settings).
 * Never exposes raw production secrets or pretends Vercel env vars can be edited in UI.
 */
export const AdminSystemSettingsPage: React.FC = () => {
  const cms = useNexoStore((s) => s.db.cms);
  const currency = useNexoStore((s) => s.currency);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#081B33] dark:text-white flex items-center gap-2">
            <Settings className="w-5 h-5 text-[#155EEF]" />
            Cài đặt Hệ thống / System Settings Center
          </h1>
          <p className="text-xs text-[#667085] mt-1">
            Tổng hợp cấu hình thương hiệu, thanh toán, email, chính sách đơn hàng, gia hạn và trạng thái thương mại ({CLIENT_ENV.version}).
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            to="/admin/production-readiness"
            className="px-3.5 py-2 text-xs font-semibold rounded-md border border-[#E4E7EC] dark:border-slate-700 hover:bg-[#F7F9FC] dark:hover:bg-slate-800"
          >
            Production Readiness
          </Link>
          <Link
            to="/admin/commercial-launch"
            className="px-3.5 py-2 text-xs font-semibold rounded-md bg-[#155EEF] text-white hover:bg-[#2970FF]"
          >
            Commercial Launch
          </Link>
        </div>
      </div>

      <div className="p-4 rounded-lg border border-amber-200 dark:border-amber-900 bg-amber-50/70 dark:bg-amber-950/30 flex items-start gap-3 text-xs text-amber-900 dark:text-amber-200">
        <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          <strong>Nguyên tắc an toàn:</strong> Giao diện này chỉ hiển thị trạng thái cấu hình công khai và không bao giờ hiển thị khóa bí mật (API keys, token, private key). Các biến môi trường Production như <code>BUSINESS_MODE</code>, <code>PAYMENT_ENABLED</code>, <code>CRON_SECRET</code> bắt buộc phải thay đổi thủ công trên Vercel Environment Variables.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <section className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg p-5 space-y-3">
          <div className="flex items-center gap-2 text-sm font-bold text-[#081B33] dark:text-white">
            <Building2 className="w-4 h-4 text-[#155EEF]" />
            Công ty, Thương hiệu &amp; Liên hệ
          </div>
          <dl className="grid grid-cols-2 gap-y-2 text-xs">
            <dt className="text-[#667085]">Thương hiệu</dt>
            <dd className="font-semibold text-right">NEXO ONE ASIA</dd>
            <dt className="text-[#667085]">Phiên bản</dt>
            <dd className="font-mono text-right">{CLIENT_ENV.version}</dd>
            <dt className="text-[#667085]">Tiền tệ hiển thị</dt>
            <dd className="font-semibold text-right">{currency}</dd>
            <dt className="text-[#667085]">Chế độ vận hành</dt>
            <dd className="font-mono text-right uppercase">{CLIENT_ENV.businessMode}</dd>
            <dt className="text-[#667085]">Email hỗ trợ</dt>
            <dd className="text-right truncate">{cms.supportEmail || 'Chưa cấu hình'}</dd>
            <dt className="text-[#667085]">SEO Robots</dt>
            <dd className="font-mono text-right">{CLIENT_ENV.allowSeoIndexing ? 'index, follow' : 'noindex, nofollow'}</dd>
          </dl>
        </section>

        <section className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg p-5 space-y-3">
          <div className="flex items-center gap-2 text-sm font-bold text-[#081B33] dark:text-white">
            <CreditCard className="w-4 h-4 text-[#155EEF]" />
            Thanh toán, Thuế &amp; Đối tác
          </div>
          <dl className="grid grid-cols-2 gap-y-2 text-xs">
            <dt className="text-[#667085]">Cổng thanh toán</dt>
            <dd className="font-semibold text-right">PayOS (khóa cờ precommercial)</dd>
            <dt className="text-[#667085]">Tự động hoàn tiền</dt>
            <dd className="font-mono text-right text-amber-600">DISABLED</dd>
            <dt className="text-[#667085]">Chi trả đối tác tự động</dt>
            <dd className="font-mono text-right text-amber-600">DISABLED</dd>
            <dt className="text-[#667085]">Quyết toán hoa hồng</dt>
            <dd className="font-mono text-right text-amber-600">DISABLED</dd>
            <dt className="text-[#667085]">Thuế VAT / Hóa đơn ĐT</dt>
            <dd className="text-right text-amber-600 font-semibold">Chờ LEGAL_TAX</dd>
          </dl>
        </section>

        <section className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg p-5 space-y-3">
          <div className="flex items-center gap-2 text-sm font-bold text-[#081B33] dark:text-white">
            <Mail className="w-4 h-4 text-[#155EEF]" />
            Email Giao dịch &amp; Vận hành tự động
          </div>
          <dl className="grid grid-cols-2 gap-y-2 text-xs">
            <dt className="text-[#667085]">Nhà cung cấp Email</dt>
            <dd className="font-semibold text-right">Resend</dd>
            <dt className="text-[#667085]">Subdomain đã xác minh</dt>
            <dd className="font-mono text-right">mail.nexoone.asia</dd>
            <dt className="text-[#667085]">Lịch Vercel Cron</dt>
            <dd className="font-mono text-right">0 2 * * * (UTC)</dd>
            <dt className="text-[#667085]">Rate Limit / Locks</dt>
            <dd className="text-right font-semibold">Firestore Protection Engine</dd>
            <dt className="text-[#667085]">Upstash Redis</dt>
            <dd className="text-right font-mono">OPTIONAL</dd>
          </dl>
        </section>

        <section className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg p-5 space-y-3">
          <div className="flex items-center gap-2 text-sm font-bold text-[#081B33] dark:text-white">
            <Smartphone className="w-4 h-4 text-[#155EEF]" />
            Cài đặt Ứng dụng &amp; Chính sách Bảo trì
          </div>
          <p className="text-xs text-[#667085] leading-relaxed">
            Cài đặt NEXO ONE như ứng dụng độc lập (PWA) trên điện thoại/máy tính. Để tạm ngưng giao dịch khẩn cấp, đặt <code>BUSINESS_MODE=maintenance</code> trên Vercel.
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <PWAInstallButton alwaysShowGuide />
            <Link
              to="/admin/integrations"
              className="px-3 py-2 text-xs font-semibold rounded-md border border-[#E4E7EC] dark:border-slate-700 hover:bg-[#F7F9FC] dark:hover:bg-slate-800"
            >
              Quản lý tích hợp
            </Link>
          </div>
        </section>
      </div>

      <div className="flex items-center gap-2 text-xs text-[#667085]">
        <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
        <span>
          Tất cả thay đổi cấu hình nhạy cảm đều yêu cầu quyền Super Admin và được bảo vệ bởi 7 cổng thương mại.
        </span>
      </div>
    </div>
  );
};
