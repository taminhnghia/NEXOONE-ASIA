import React from 'react';
import { RefreshCw, X } from 'lucide-react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { useNexoStore } from '../../stores/useNexoStore';

export const PWAUpdatePrompt: React.FC = () => {
  const locale = useNexoStore((s) => s.locale);
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisterError() {
      // Ignore registration issues on restricted iframes/dev environments
    },
  });

  if (!needRefresh) return null;

  const isEn = locale === 'en';

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-4 right-4 z-[60] max-w-sm rounded-xl border border-[#155EEF]/30 bg-[#081B33] px-4 py-3 text-white shadow-xl"
    >
      <div className="flex items-start gap-3">
        <div className="mt-0.5 rounded-lg bg-[#155EEF]/20 p-1.5 text-[#60A5FA]">
          <RefreshCw className="h-4 w-4" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-bold">
            {isEn ? 'New version available' : 'Có phiên bản mới'}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-300">
            {isEn
              ? 'Reload NEXO ONE ASIA to apply the latest security and performance updates.'
              : 'Tải lại để áp dụng bản cập nhật bảo mật và hiệu năng mới nhất của NEXO ONE ASIA.'}
          </p>
          <div className="mt-2.5 flex items-center gap-2">
            <button
              type="button"
              onClick={() => void updateServiceWorker(true)}
              className="rounded-md bg-[#155EEF] px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-[#0B4FD4] transition-colors"
            >
              {isEn ? 'Update now' : 'Cập nhật ngay'}
            </button>
            <button
              type="button"
              onClick={() => setNeedRefresh(false)}
              className="rounded-md border border-slate-600 px-2.5 py-1.5 text-[11px] font-medium text-slate-200 hover:bg-slate-800 transition-colors"
            >
              {isEn ? 'Later' : 'Để sau'}
            </button>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setNeedRefresh(false)}
          aria-label={isEn ? 'Dismiss update notice' : 'Đóng thông báo cập nhật'}
          className="text-slate-400 hover:text-white transition-colors"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
};
