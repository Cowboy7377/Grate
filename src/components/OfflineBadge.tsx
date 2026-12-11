import React, { useState } from 'react';
import { Download, WifiOff } from 'lucide-react';
import { DeviceLayoutInfo } from '../hooks/useDeviceLayout';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className="flex items-center gap-2 rounded-lg border border-[#D49B35]/60 bg-[#D49B35]/15 px-3 py-2 text-xs font-medium text-[#D49B35] hover:bg-[#D49B35]/25 transition-colors whitespace-nowrap"
      >
        <Download className="h-3.5 w-3.5" />
        <span>Install Offline App</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="flex items-center gap-2 rounded-lg border border-white/20 bg-white/5 px-3 py-2 text-xs font-medium text-[#F2EFE9] hover:bg-white/10 transition-colors whitespace-nowrap"
        >
          <Download className="h-3.5 w-3.5 text-[#D49B35]" />
          <span>Install on iOS</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
            <div className="w-full max-w-sm rounded-2xl border border-white/15 bg-[#121C16] p-6">
              <h3 className="font-display text-xl font-semibold text-[#F2EFE9]">
                Install for Offline Play
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#9BB09F]">
                1. Tap the <strong>Share</strong> button in Safari.<br />
                2. Select <strong>Add to Home Screen</strong> to launch Timberline Reserve offline.
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 w-full rounded-xl bg-[#D49B35] py-2.5 text-sm font-semibold text-[#0D1410]"
              >
                Done
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};

export const OfflineIndicator: React.FC<{ deviceLayout?: DeviceLayoutInfo }> = ({
  deviceLayout,
}) => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  const isPhone = deviceLayout?.isPhone ?? false;

  return (
    <div
      className={`pointer-events-none fixed left-1/2 z-30 flex -translate-x-1/2 items-center gap-1.5 rounded-lg border border-[#D49B35]/40 bg-[#0D1410]/90 font-medium text-[#D49B35] whitespace-nowrap ${
        isPhone
          ? 'top-[max(44px,calc(env(safe-area-inset-top)+38px))] px-2.5 py-0.5 text-[10px]'
          : 'top-16 px-3 py-1 text-xs'
      }`}
    >
      <WifiOff className={isPhone ? 'h-3 w-3' : 'h-3.5 w-3.5'} />
      <span>{isPhone ? 'Offline Mode Active' : 'Offline Mode — Full Simulation Active'}</span>
    </div>
  );
};
