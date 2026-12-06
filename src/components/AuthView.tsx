import React, { useState } from 'react';
import { signInWithPopup } from 'firebase/auth';
import { auth, googleProvider } from '../firebase';
import { t } from '../i18n';
import type { Language } from '../types';

interface AuthViewProps {
  lang: Language;
  onToggleLang: () => void;
}

export const AuthView: React.FC<AuthViewProps> = ({ lang, onToggleLang }) => {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [notice, setNotice] = useState<string | null>(null);
  const [googleLoading, setGoogleLoading] = useState(false);

  const handleGoogleSignIn = async () => {
    setNotice(null);
    setGoogleLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
      // onAuthStateChanged in App.tsx transitions into the authenticated workspace
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Google Sign-In failed.';
      if (msg.includes('popup-closed-by-user')) {
        setNotice(
          lang === 'en'
            ? 'Google sign-in window was closed. Click Continue with Google to try again.'
            : 'Tetingkap log masuk Google ditutup. Klik Teruskan dengan Google untuk cuba semula.',
        );
      } else {
        setNotice(msg);
      }
    } finally {
      setGoogleLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-surface via-surface-container-low to-surface-container-high text-on-surface flex flex-col relative overflow-x-hidden">
      {/* Ambient Background Accents */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden z-0">
        <div className="absolute -top-24 -left-24 w-96 h-96 rounded-full bg-primary-fixed/40 blur-3xl" />
        <div className="absolute top-1/2 -right-24 w-80 h-80 rounded-full bg-secondary-fixed/35 blur-3xl" />
        <div className="absolute -bottom-24 left-1/3 w-96 h-96 rounded-full bg-surface-variant/60 blur-3xl" />
      </div>

      {/* TopAppBar */}
      <header className="sticky top-0 z-40 flex justify-between items-center w-full px-6 py-2.5 bg-surface/80 backdrop-blur-md shadow-sm">
        <div className="flex items-center gap-2">
          <div className="w-10 h-10 rounded-xl bg-primary-container text-on-primary-container flex items-center justify-center shadow-sm">
            <span className="material-symbols-outlined">account_balance_wallet</span>
          </div>
          <span className="text-[22px] leading-7 tracking-[-0.01em] font-bold text-primary whitespace-nowrap shrink-0">
            {t(lang, 'brand')}
          </span>
        </div>

        <div className="flex items-center">
          <button
            type="button"
            aria-label="Switch language"
            onClick={onToggleLang}
            className="min-h-[44px] px-4 py-1.5 rounded-full bg-surface-container-lowest/80 border border-outline-variant/50 backdrop-blur-md flex items-center gap-1.5 text-xs font-semibold text-on-surface hover:bg-surface-container/60 active:scale-95 transition-all duration-200 shadow-sm whitespace-nowrap shrink-0"
          >
            <span className="material-symbols-outlined text-[18px] text-primary">translate</span>
            <span className={lang === 'bm' ? 'text-primary font-bold' : 'text-on-surface-variant'}>
              BM
            </span>
            <span className="text-outline-variant">|</span>
            <span className={lang === 'en' ? 'text-primary font-bold' : 'text-on-surface-variant'}>
              EN
            </span>
          </button>
        </div>
      </header>

      {/* Main Centered Split-Card Layout */}
      <main className="relative z-10 flex-1 flex items-center justify-center px-6 py-8">
        <div className="w-full max-w-5xl rounded-2xl bg-surface-container-lowest/80 backdrop-blur-md border border-surface-container-lowest/60 shadow-[0_8px_32px_-4px_rgba(11,28,48,0.08)] overflow-hidden grid grid-cols-1 lg:grid-cols-12">
          {/* Left Column: Brand Value Proposition & Highlights */}
          <section className="lg:col-span-6 p-8 flex flex-col justify-between bg-gradient-to-br from-surface-container-low/70 to-surface-container/50">
            <div>
              <div className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-primary-fixed/60 text-on-primary-fixed-variant text-xs font-semibold mb-6">
                <span className="material-symbols-outlined text-[16px]">school</span>
                <span>{t(lang, 'campus_badge')}</span>
              </div>

              <h1 className="text-[36px] lg:text-[40px] leading-[1.18] tracking-[-0.02em] font-bold text-on-surface mb-4 [text-wrap:balance]">
                {t(lang, 'auth_headline')}
              </h1>

              <p className="text-base leading-6 text-on-surface-variant mb-8">
                {t(lang, 'auth_subtitle')}
              </p>

              <div className="space-y-4">
                <div className="flex items-start gap-4 p-4 rounded-xl bg-surface-container-lowest/75 border border-surface-container-lowest/80">
                  <div className="w-10 h-10 shrink-0 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                    <span className="material-symbols-outlined">savings</span>
                  </div>
                  <div>
                    <h2 className="text-[18px] leading-6 font-semibold text-on-surface">
                      {t(lang, 'feat1_title')}
                    </h2>
                    <p className="text-xs leading-[18px] text-on-surface-variant mt-0.5">
                      {t(lang, 'feat1_desc')}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-4 p-4 rounded-xl bg-surface-container-lowest/75 border border-surface-container-lowest/80">
                  <div className="w-10 h-10 shrink-0 rounded-xl bg-secondary-container/25 text-secondary flex items-center justify-center">
                    <span className="material-symbols-outlined">receipt_long</span>
                  </div>
                  <div>
                    <h2 className="text-[18px] leading-6 font-semibold text-on-surface">
                      {t(lang, 'feat2_title')}
                    </h2>
                    <p className="text-xs leading-[18px] text-on-surface-variant mt-0.5">
                      {t(lang, 'feat2_desc')}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-4 p-4 rounded-xl bg-surface-container-lowest/75 border border-surface-container-lowest/80">
                  <div className="w-10 h-10 shrink-0 rounded-xl bg-primary-container/15 text-primary-container flex items-center justify-center">
                    <span className="material-symbols-outlined">shield_lock</span>
                  </div>
                  <div>
                    <h2 className="text-[18px] leading-6 font-semibold text-on-surface">
                      {t(lang, 'feat3_title')}
                    </h2>
                    <p className="text-xs leading-[18px] text-on-surface-variant mt-0.5">
                      {t(lang, 'feat3_desc')}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-8 pt-4 flex items-center gap-2 text-on-surface-variant text-xs font-semibold">
              <span className="material-symbols-outlined material-symbols-filled text-[18px] text-success">
                verified
              </span>
              <span>{t(lang, 'trusted_note')}</span>
            </div>
          </section>

          {/* Right Column: Login Gate */}
          <section className="lg:col-span-6 p-8 flex flex-col justify-center bg-surface-container-lowest/85">
            {/* Segmented Tabs */}
            <div
              aria-label="Authentication mode"
              role="tablist"
              className="p-1 rounded-xl bg-surface-container-low border border-outline-variant/40 grid grid-cols-2 gap-1 mb-6"
            >
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'signin'}
                onClick={() => {
                  setMode('signin');
                  setNotice(null);
                }}
                className={`min-h-[44px] rounded-lg text-sm font-semibold transition-all duration-200 whitespace-nowrap ${
                  mode === 'signin'
                    ? 'bg-surface-container-lowest text-primary shadow-sm'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                {t(lang, 'tab_signin')}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'signup'}
                onClick={() => {
                  setMode('signup');
                  setNotice(null);
                }}
                className={`min-h-[44px] rounded-lg text-sm font-semibold transition-all duration-200 whitespace-nowrap ${
                  mode === 'signup'
                    ? 'bg-surface-container-lowest text-primary shadow-sm'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                {t(lang, 'tab_signup')}
              </button>
            </div>

            <div className="mb-6">
              <h2 className="text-[24px] leading-8 tracking-[-0.01em] font-bold text-on-surface">
                {mode === 'signin' ? t(lang, 'signin_heading') : t(lang, 'signup_heading')}
              </h2>
              <p className="text-sm leading-5 text-on-surface-variant mt-1.5">
                {mode === 'signin' ? t(lang, 'signin_sub') : t(lang, 'signup_sub')}
              </p>
            </div>

            {notice && (
              <div className="mb-5 px-4 py-3 rounded-xl bg-error-container/60 border border-danger/20 text-on-error-container text-xs font-medium flex items-start gap-2 leading-relaxed">
                <span className="material-symbols-outlined text-[18px] text-danger shrink-0 mt-0.5">
                  error
                </span>
                <span>{notice}</span>
              </div>
            )}

            <div className="p-5 rounded-2xl bg-surface-container-low/70 border border-outline-variant/40 flex flex-col gap-4">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-primary-fixed text-on-primary-fixed-variant flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-[20px]">cloud_done</span>
                </div>
                <div>
                  <p className="text-sm font-semibold text-on-surface">
                    {lang === 'en'
                      ? 'Personal Cloud Workspace'
                      : 'Ruang Kerja Awan Peribadi'}
                  </p>
                  <p className="text-xs text-on-surface-variant mt-0.5 leading-relaxed">
                    {lang === 'en'
                      ? 'Sign in with your Google account to securely save your expenses, income plan, and split-bill groups.'
                      : 'Log masuk dengan akaun Google anda untuk menyimpan perbelanjaan, pelan pendapatan, dan kumpulan bil kongsi dengan selamat.'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                disabled={googleLoading}
                onClick={handleGoogleSignIn}
                className="w-full min-h-[48px] px-5 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container active:scale-[0.98] disabled:opacity-60 transition-all duration-200 flex items-center justify-center gap-3 whitespace-nowrap shadow-sm"
              >
                {googleLoading ? (
                  <span className="material-symbols-outlined text-[20px] animate-spin">
                    progress_activity
                  </span>
                ) : (
                  <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#ffffff"
                      d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27 3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10 5.35 0 9.25-3.67 9.25-9.09 0-1.15-.15-1.81-.15-1.81Z"
                    />
                  </svg>
                )}
                <span>
                  {googleLoading
                    ? lang === 'en'
                      ? 'Signing in with Google...'
                      : 'Sedang log masuk dengan Google...'
                    : mode === 'signin'
                      ? lang === 'en'
                        ? 'Sign in with Google'
                        : 'Log masuk dengan Google'
                      : lang === 'en'
                        ? 'Create Account with Google'
                        : 'Daftar Akaun dengan Google'}
                </span>
              </button>
            </div>

            <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-on-surface-variant">
              <div className="flex items-center gap-2 p-3 rounded-xl bg-surface-container-low/50">
                <span className="material-symbols-outlined text-[18px] text-primary">lock</span>
                <span>
                  {lang === 'en' ? 'Private & encrypted per user' : 'Peribadi & dilindungi'}
                </span>
              </div>
              <div className="flex items-center gap-2 p-3 rounded-xl bg-surface-container-low/50">
                <span className="material-symbols-outlined text-[18px] text-success">sync</span>
                <span>
                  {lang === 'en' ? 'Real-time cloud sync' : 'Segerak awan masa nyata'}
                </span>
              </div>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
};
