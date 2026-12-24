import React, { useState } from 'react';
import { Download, Share, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
  fullWidth?: boolean;
  alwaysShowGuide?: boolean;
}

/**
 * In-app PWA install prompt for Chromium/Android/Desktop and guided iOS Safari modal.
 * Automatically suppresses itself when already running in standalone mode.
 */
export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  compact = false,
  fullWidth = false,
  alwaysShowGuide = false,
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) return null;

  const canShowDirectPrompt = isInstallable;
  const shouldRender = canShowDirectPrompt || isIOS || alwaysShowGuide;
  if (!shouldRender) return null;

  const handleClick = async () => {
    if (canShowDirectPrompt) {
      await install();
      return;
    }
    setShowGuide(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => void handleClick()}
        data-testid="pwa-install-btn"
        aria-label="Cài đặt ứng dụng NEXO ONE"
        className={`inline-flex items-center justify-center gap-1.5 rounded-md border border-[#155EEF]/30 bg-[#EFF5FF] dark:bg-blue-950/40 text-[#155EEF] dark:text-[#60A5FA] hover:bg-[#155EEF] hover:text-white transition-colors font-semibold whitespace-nowrap ${
          compact ? 'px-2.5 py-1.5 text-[11px]' : 'px-3 py-2 text-xs'
        } ${fullWidth ? 'w-full' : ''}`}
      >
        {isIOS && !canShowDirectPrompt ? (
          <Smartphone className="w-3.5 h-3.5 shrink-0" />
        ) : (
          <Download className="w-3.5 h-3.5 shrink-0" />
        )}
        <span>{compact ? 'Cài App' : 'Cài đặt App / Install'}</span>
      </button>

      {showGuide && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Hướng dẫn cài đặt ứng dụng NEXO ONE"
          className="fixed inset-0 z-[110] flex items-center justify-center bg-black/50 p-4"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="w-full max-w-sm rounded-xl border border-[#E4E7EC] dark:border-slate-700 bg-white dark:bg-[#0F172A] p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <img
                  src="/pwa-192x192.png"
                  alt="NEXO ONE"
                  className="w-10 h-10 rounded-lg border border-[#E4E7EC] dark:border-slate-700 shrink-0"
                />
                <div>
                  <h2 className="text-sm font-bold text-[#081B33] dark:text-white">
                    Cài đặt NEXO ONE App
                  </h2>
                  <p className="text-[11px] text-[#667085] dark:text-slate-400">
                    Mở nhanh như ứng dụng gốc trên thiết bị
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="p-1 text-[#667085] hover:text-[#101828] dark:hover:text-white"
                aria-label="Đóng"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isIOS ? (
              <ol className="mt-4 space-y-2 text-xs text-[#344054] dark:text-slate-200 leading-relaxed list-decimal list-inside">
                <li>
                  Chạm biểu tượng <strong>Chia sẻ</strong>{' '}
                  <Share className="inline w-3.5 h-3.5 text-[#155EEF] -mt-0.5" /> trên thanh công cụ Safari.
                </li>
                <li>
                  Cuộn xuống và chọn <strong>Thêm vào Màn hình chính (Add to Home Screen)</strong>.
                </li>
                <li>
                  Chạm <strong>Thêm (Add)</strong> để hoàn tất cài đặt.
                </li>
              </ol>
            ) : (
              <div className="mt-4 space-y-2 text-xs text-[#344054] dark:text-slate-200 leading-relaxed">
                <p>
                  <strong>Chrome / Edge (Desktop &amp; Android):</strong> Nhấn biểu tượng cài đặt trên thanh địa chỉ hoặc mở menu <strong>⋮ → Cài đặt ứng dụng / Add to Home Screen</strong>.
                </p>
                <p>
                  <strong>iPhone / iPad (Safari):</strong> Chọn <strong>Chia sẻ → Thêm vào Màn hình chính</strong>.
                </p>
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-5 w-full rounded-md bg-[#155EEF] hover:bg-[#2970FF] py-2 text-xs font-semibold text-white transition-colors"
            >
              Đã hiểu / Close
            </button>
          </div>
        </div>
      )}
    </>
  );
};
