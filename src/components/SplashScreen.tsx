import React, { useEffect, useRef, useState } from 'react';
import type { Language } from '../types';

interface SplashScreenProps {
  onFinish: () => void;
  lang?: Language;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({ onFinish, lang = 'en' }) => {
  const [fadingOut, setFadingOut] = useState(false);
  const onFinishRef = useRef(onFinish);
  onFinishRef.current = onFinish;

  useEffect(() => {
    let unmountTimer: number | null = null;
    const timer = window.setTimeout(() => {
      setFadingOut(true);
      unmountTimer = window.setTimeout(() => {
        onFinishRef.current();
      }, 360);
    }, 1450);

    return () => {
      window.clearTimeout(timer);
      if (unmountTimer) window.clearTimeout(unmountTimer);
    };
  }, []);

  return (
    <div
      role="region"
      aria-label="SiswaBajet Splash Screen"
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-between px-6 pt-[max(1.5rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))] ambient-canvas text-on-surface select-none transition-opacity duration-300 ease-out ${
        fadingOut ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <div className="flex-1" />

      {/* Center Logo & Branding */}
      <div className="flex flex-col items-center gap-5 text-center splash-logo-enter">
        <img
          src="/assets/aistudio/Teal_Wallet_App_Icon_transparent.png"
          alt="SiswaBajet Logo"
          className="w-28 h-28 sm:w-32 sm:h-32 object-contain drop-shadow-[0_14px_28px_rgba(0,104,95,0.22)] dark:drop-shadow-[0_14px_28px_rgba(79,209,197,0.18)]"
        />

        <div className="flex flex-col gap-1.5">
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-primary">
            SiswaBajet
          </h1>
          <p className="text-xs sm:text-sm font-medium text-on-surface-variant tracking-wide max-w-xs">
            {lang === 'bm'
              ? 'Urus Wang Anda, Kuasai Masa Depan Anda.'
              : 'Manage Your Money, Master Your Future.'}
          </p>
        </div>
      </div>

      <div className="flex-1 flex flex-col items-center justify-end pb-8">
        {/* Subtle Loading Indicator */}
        <div className="flex items-center gap-2" aria-label={lang === 'bm' ? 'Memuatkan' : 'Loading'}>
          <span className="w-2 h-2 rounded-full bg-primary/85 animate-bounce [animation-delay:-0.3s]" />
          <span className="w-2 h-2 rounded-full bg-primary/85 animate-bounce [animation-delay:-0.15s]" />
          <span className="w-2 h-2 rounded-full bg-primary/85 animate-bounce" />
        </div>
      </div>
    </div>
  );
};
