import React, { useEffect, useState } from 'react';
import type { Language } from '../types';

interface SplashScreenProps {
  onFinish: () => void;
  lang?: Language;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({ onFinish, lang = 'en' }) => {
  const [fadingOut, setFadingOut] = useState(false);

  useEffect(() => {
    let unmountTimer: number | null = null;
    const timer = window.setTimeout(() => {
      setFadingOut(true);
      unmountTimer = window.setTimeout(() => {
        onFinish();
      }, 400);
    }, 1800);

    return () => {
      window.clearTimeout(timer);
      if (unmountTimer) window.clearTimeout(unmountTimer);
    };
  }, [onFinish]);

  return (
    <div
      role="region"
      aria-label="SiswaBajet Splash Screen"
      className={`fixed inset-0 z-50 flex flex-col items-center justify-between p-6 bg-[#004D40] text-white select-none transition-opacity duration-400 ease-out ${
        fadingOut ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <div className="flex-1" />

      {/* Center Logo & Branding */}
      <div className="flex flex-col items-center gap-5 text-center animate-in fade-in zoom-in-95 duration-700">
        <div className="w-28 h-28 sm:w-32 sm:h-32 rounded-3xl overflow-hidden shadow-2xl border-2 border-white/15 flex items-center justify-center bg-[#00382E]">
          <img
            src="/assets/aistudio/Teal_Wallet_App_Icon__2__82924ade.png"
            alt="SiswaBajet Logo"
            className="w-full h-full object-cover"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
            SiswaBajet
          </h1>
          <p className="text-xs sm:text-sm font-medium text-emerald-100/80 tracking-wide max-w-xs">
            {lang === 'bm'
              ? 'Urus Wang Anda, Kuasai Masa Depan Anda.'
              : 'Manage Your Money, Master Your Future.'}
          </p>
        </div>
      </div>

      <div className="flex-1 flex flex-col items-center justify-end pb-8">
        {/* Subtle Loading Indicator */}
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-emerald-300 animate-bounce [animation-delay:-0.3s]" />
          <span className="w-2 h-2 rounded-full bg-emerald-300 animate-bounce [animation-delay:-0.15s]" />
          <span className="w-2 h-2 rounded-full bg-emerald-300 animate-bounce" />
        </div>
      </div>
    </div>
  );
};
