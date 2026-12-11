import React, { useEffect, useState } from 'react';
import { Download, Share, Smartphone, Wifi, WifiOff, X } from 'lucide-react';
import type { Language } from '../types';
import { useAndroidBackHandler } from '../utils/androidBack';

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(() => {
    if (typeof window === 'undefined') return false;
    return (
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true
    );
  });

  const isIOS =
    typeof navigator !== 'undefined' &&
    /iPad|iPhone|iPod/.test(navigator.userAgent) &&
    !(window as unknown as { MSStream?: unknown }).MSStream;

  useEffect(() => {
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const promptInstall = async () => {
    if (!deferredPrompt) return false;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setIsInstalled(true);
      setDeferredPrompt(null);
    }
    return outcome === 'accepted';
  };

  return {
    canPromptNatively: !!deferredPrompt,
    isIOS,
    isInstalled,
    promptInstall,
  };
}

export function useOnlineStatus() {
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );
  const [justReconnected, setJustReconnected] = useState(false);

  useEffect(() => {
    const goOnline = () => {
      setIsOnline(true);
      setJustReconnected(true);
      window.setTimeout(() => setJustReconnected(false), 3200);
    };
    const goOffline = () => {
      setIsOnline(false);
      setJustReconnected(false);
    };

    window.addEventListener('online', goOnline);
    window.addEventListener('offline', goOffline);
    return () => {
      window.removeEventListener('online', goOnline);
      window.removeEventListener('offline', goOffline);
    };
  }, []);

  return { isOnline, justReconnected };
}

export const OfflineIndicator: React.FC<{ lang: Language }> = ({ lang }) => {
  const { isOnline, justReconnected } = useOnlineStatus();

  if (isOnline && !justReconnected) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className={`px-3 py-1.5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm transition-all whitespace-nowrap ${
        !isOnline
          ? 'bg-warning/20 text-warning border border-warning/30'
          : 'bg-success/15 text-success border border-success/30'
      }`}
    >
      {!isOnline ? (
        <>
          <WifiOff size={14} />
          <span>{lang === 'bm' ? 'Mod luar talian' : 'Offline mode'}</span>
        </>
      ) : (
        <>
          <Wifi size={14} />
          <span>{lang === 'bm' ? 'Disegerak semula' : 'Back online & synced'}</span>
        </>
      )}
    </div>
  );
};

export const PWAInstallButton: React.FC<{ lang: Language; compact?: boolean }> = ({
  lang,
  compact = false,
}) => {
  const { canPromptNatively, isIOS, isInstalled, promptInstall } = usePWAInstall();
  const [showInstructions, setShowInstructions] = useState(false);

  useAndroidBackHandler(showInstructions, () => {
    setShowInstructions(false);
    return true;
  });

  if (isInstalled) return null;

  const handleClick = async () => {
    if (canPromptNatively) {
      await promptInstall();
    } else {
      setShowInstructions(true);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        title={lang === 'bm' ? 'Pasang Aplikasi SiswaBajet' : 'Install SiswaBajet App'}
        className={`min-h-[38px] rounded-full glass-card text-primary hover:bg-surface-container/60 active:scale-95 transition-all inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap shrink-0 ${
          compact ? 'px-2.5' : 'px-3.5'
        }`}
      >
        <Download size={15} />
        {!compact && <span>{lang === 'bm' ? 'Pasang App' : 'Install App'}</span>}
      </button>

      {showInstructions && (
        <div
          className="fixed inset-0 z-50 bg-on-background/40 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowInstructions(false);
          }}
        >
          <div className="w-full max-w-sm glass-card bg-surface-container-lowest/95 rounded-2xl p-6 flex flex-col gap-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-primary-fixed text-on-primary-fixed-variant flex items-center justify-center">
                  <Smartphone size={20} />
                </div>
                <h3 className="text-base font-bold text-on-surface">
                  {lang === 'bm' ? 'Pasang SiswaBajet' : 'Install SiswaBajet'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowInstructions(false)}
                className="w-9 h-9 rounded-full bg-surface-container-low flex items-center justify-center text-on-surface-variant"
              >
                <X size={18} />
              </button>
            </div>

            {isIOS ? (
              <ol className="text-xs text-on-surface-variant space-y-2.5 leading-relaxed">
                <li className="flex items-start gap-2">
                  <span className="font-bold text-primary">1.</span>
                  <span>
                    {lang === 'bm'
                      ? 'Tekan ikon Kongsi (Share) di bahagian bawah Safari.'
                      : 'Tap the Share button at the bottom of Safari.'}
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="font-bold text-primary">2.</span>
                  <span className="inline-flex items-center gap-1 flex-wrap">
                    {lang === 'bm'
                      ? 'Pilih "Add to Home Screen" / "Tambah ke Skrin Utama".'
                      : 'Scroll down and select "Add to Home Screen".'}
                    <Share size={13} className="text-primary inline" />
                  </span>
                </li>
              </ol>
            ) : (
              <p className="text-xs text-on-surface-variant leading-relaxed">
                {lang === 'bm'
                  ? 'Buka menu pelayar anda (⋮) dan pilih "Install App" atau "Add to Home Screen" untuk menggunakan SiswaBajet seperti aplikasi mudah alih.'
                  : 'Open your browser menu (⋮ or address bar install icon) and select "Install App" or "Add to Home Screen" to use SiswaBajet offline anytime.'}
              </p>
            )}

            <button
              type="button"
              onClick={() => setShowInstructions(false)}
              className="min-h-[42px] rounded-xl bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container"
            >
              {lang === 'bm' ? 'Faham' : 'Got it'}
            </button>
          </div>
        </div>
      )}
    </>
  );
};
