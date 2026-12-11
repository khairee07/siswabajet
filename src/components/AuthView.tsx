import React, { useState } from 'react';
import {
  AlertCircle,
  BadgeCheck,
  CheckCircle2,
  Eye,
  EyeOff,
  GraduationCap,
  Languages,
  PiggyBank,
  Receipt,
  ShieldCheck,
  Wallet,
} from 'lucide-react';
import {
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  updateProfile,
} from 'firebase/auth';
import { auth, googleProvider, setPendingSignupName } from '../firebase';
import { t } from '../i18n';
import type { Language } from '../types';
import { LegalDocsView, type LegalTab } from './LegalDocsView';
import { useAndroidBackHandler } from '../utils/androidBack';

interface AuthViewProps {
  lang: Language;
  onToggleLang: () => void;
}

function mapAuthError(err: unknown, lang: Language): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code ?? '')
      : '';
  const message = err instanceof Error ? err.message : String(err);

  if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
    return lang === 'en'
      ? 'Incorrect email or password. Please check your credentials and try again.'
      : 'Emel atau kata laluan tidak tepat. Sila semak semula dan cuba lagi.';
  }
  if (code === 'auth/email-already-in-use') {
    return lang === 'en'
      ? 'This email is already registered. Switch to Sign In to log into your account.'
      : 'Emel ini telah didaftarkan. Tukar ke Log Masuk untuk masuk ke akaun anda.';
  }
  if (code === 'auth/weak-password') {
    return lang === 'en'
      ? 'Password is too weak. Please use at least 6 characters.'
      : 'Kata laluan terlalu lemah. Sila gunakan sekurang-kurangnya 6 aksara.';
  }
  if (code === 'auth/invalid-email') {
    return lang === 'en'
      ? 'Please enter a valid email address.'
      : 'Sila masukkan alamat emel yang sah.';
  }
  if (code === 'auth/popup-closed-by-user') {
    return lang === 'en'
      ? 'Google sign-in popup was closed before completing.'
      : 'Tetingkap log masuk Google ditutup sebelum selesai.';
  }
  if (code === 'auth/unauthorized-domain') {
    return lang === 'en'
      ? 'This domain is not authorized yet in Firebase Console (Authentication > Settings > Authorized domains).'
      : 'Domain ini belum dibenarkan di Firebase Console (Authentication > Settings > Authorized domains).';
  }
  if (code === 'auth/too-many-requests') {
    return lang === 'en'
      ? 'Too many attempts. Please wait a moment and try again.'
      : 'Terlalu banyak percubaan. Sila tunggu sebentar dan cuba lagi.';
  }
  if (code === 'auth/operation-not-allowed') {
    return lang === 'en'
      ? 'This sign-in method is not enabled yet in Firebase Console (Authentication > Sign-in method).'
      : 'Kaedah log masuk ini belum diaktifkan di Firebase Console (Authentication > Sign-in method).';
  }
  return message;
}

export const AuthView: React.FC<AuthViewProps> = ({ lang, onToggleLang }) => {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [legalPage, setLegalPage] = useState<LegalTab | null>(null);
  const [feedback, setFeedback] = useState<{ tone: 'error' | 'success'; text: string } | null>(null);

  useAndroidBackHandler(Boolean(legalPage), () => {
    setLegalPage(null);
    return true;
  });

  const handleGoogleSignIn = async () => {
    setFeedback(null);
    setLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setFeedback({
        tone: 'error',
        text: mapAuthError(err, lang),
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    const cleanEmail = email.trim();
    if (!cleanEmail) {
      setFeedback({
        tone: 'error',
        text: lang === 'en' ? 'Please enter your email.' : 'Sila masukkan emel anda.',
      });
      return;
    }

    if (password.length < 6) {
      setFeedback({
        tone: 'error',
        text:
          lang === 'en'
            ? 'Password must be at least 6 characters.'
            : 'Kata laluan mestilah sekurang-kurangnya 6 aksara.',
      });
      return;
    }

    if (mode === 'signup') {
      const cleanName = fullName.trim();
      if (!cleanName) {
        setFeedback({
          tone: 'error',
          text: lang === 'en' ? 'Please enter your full name.' : 'Sila masukkan nama penuh anda.',
        });
        return;
      }
      if (password !== confirmPassword) {
        setFeedback({
          tone: 'error',
          text:
            lang === 'en'
              ? 'Passwords do not match. Please re-enter carefully.'
              : 'Kata laluan tidak sepadan. Sila masukkan semula.',
        });
        return;
      }
    }

    setLoading(true);
    try {
      if (mode === 'signup') {
        const cleanName = fullName.trim();
        setPendingSignupName(cleanName);
        const cred = await createUserWithEmailAndPassword(auth, cleanEmail, password);
        await updateProfile(cred.user, { displayName: cleanName });
      } else {
        await signInWithEmailAndPassword(auth, cleanEmail, password);
      }
    } catch (err) {
      setPendingSignupName(null);
      setFeedback({
        tone: 'error',
        text: mapAuthError(err, lang),
      });
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    setFeedback(null);
    const cleanEmail = email.trim();
    if (!cleanEmail) {
      setFeedback({
        tone: 'error',
        text:
          lang === 'en'
            ? 'Enter your email address above first so we can send a password reset link.'
            : 'Masukkan alamat emel anda di atas dahulu untuk menerima pautan tetapan semula kata laluan.',
      });
      return;
    }

    setLoading(true);
    try {
      await sendPasswordResetEmail(auth, cleanEmail);
      setFeedback({
        tone: 'success',
        text:
          lang === 'en'
            ? `Password reset email sent to ${cleanEmail}. Check your inbox or spam folder.`
            : `Emel tetapan semula kata laluan telah dihantar ke ${cleanEmail}. Semak peti masuk atau folder spam anda.`,
      });
    } catch (err) {
      setFeedback({
        tone: 'error',
        text: mapAuthError(err, lang),
      });
    } finally {
      setLoading(false);
    }
  };

  if (legalPage) {
    return (
      <LegalDocsView
        lang={lang}
        initialTab={legalPage}
        variant="page"
        onToggleLang={onToggleLang}
        onClose={() => setLegalPage(null)}
      />
    );
  }

  return (
    <div className="min-h-dvh ambient-canvas text-on-surface flex flex-col relative overflow-x-clip">
      {/* TopAppBar */}
      <header className="sticky top-0 z-40 flex justify-between items-center w-full px-4 sm:px-6 pt-[max(0.625rem,env(safe-area-inset-top))] pb-2.5 bg-surface/85 backdrop-blur-md shadow-sm">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-primary-container text-on-primary-container flex items-center justify-center shadow-sm shrink-0">
            <Wallet size={20} aria-hidden="true" />
          </div>
          <span className="text-[20px] sm:text-[22px] leading-7 tracking-[-0.01em] font-bold text-primary whitespace-nowrap shrink-0">
            {t(lang, 'brand')}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            aria-label="Switch language"
            onClick={onToggleLang}
            className="min-h-[44px] px-3.5 rounded-full glass-card flex items-center gap-1.5 text-xs font-semibold text-on-surface hover:bg-surface-container/60 active:scale-95 transition-all whitespace-nowrap shrink-0"
          >
            <Languages size={15} className="text-primary" aria-hidden="true" />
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
      <main className="relative z-10 flex-1 flex items-center justify-center px-4 sm:px-6 py-5 sm:py-8">
        <div className="w-full max-w-5xl rounded-2xl glass-card overflow-hidden grid grid-cols-1 lg:grid-cols-12 min-w-0">
          {/* Left Column */}
          <section className="lg:col-span-6 p-5 sm:p-8 flex flex-col justify-between bg-surface-container-low/60 min-w-0">
            <div>
              <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-primary-fixed/60 text-on-primary-fixed-variant text-xs font-semibold mb-4 sm:mb-6">
                <GraduationCap size={15} aria-hidden="true" />
                <span>{t(lang, 'campus_badge')}</span>
              </div>

              <h1 className="text-[34px] lg:text-[38px] leading-[1.18] tracking-[-0.02em] font-bold text-on-surface mb-4 [text-wrap:balance]">
                {t(lang, 'auth_headline')}
              </h1>

              <p className="text-base leading-6 text-on-surface-variant mb-8">
                {t(lang, 'auth_subtitle')}
              </p>

              <div className="space-y-4">
                <div className="flex items-start gap-4 p-4 rounded-xl bg-surface-container-lowest/80 border border-outline-variant/30">
                  <div className="w-10 h-10 shrink-0 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                    <PiggyBank size={20} aria-hidden="true" />
                  </div>
                  <div>
                    <h2 className="text-base font-semibold text-on-surface">{t(lang, 'feat1_title')}</h2>
                    <p className="text-xs leading-[18px] text-on-surface-variant mt-0.5">{t(lang, 'feat1_desc')}</p>
                  </div>
                </div>

                <div className="flex items-start gap-4 p-4 rounded-xl bg-surface-container-lowest/80 border border-outline-variant/30">
                  <div className="w-10 h-10 shrink-0 rounded-xl bg-secondary-container/25 text-secondary flex items-center justify-center">
                    <Receipt size={20} aria-hidden="true" />
                  </div>
                  <div>
                    <h2 className="text-base font-semibold text-on-surface">{t(lang, 'feat2_title')}</h2>
                    <p className="text-xs leading-[18px] text-on-surface-variant mt-0.5">{t(lang, 'feat2_desc')}</p>
                  </div>
                </div>

                <div className="flex items-start gap-4 p-4 rounded-xl bg-surface-container-lowest/80 border border-outline-variant/30">
                  <div className="w-10 h-10 shrink-0 rounded-xl bg-primary-container/15 text-primary flex items-center justify-center">
                    <ShieldCheck size={20} aria-hidden="true" />
                  </div>
                  <div>
                    <h2 className="text-base font-semibold text-on-surface">{t(lang, 'feat3_title')}</h2>
                    <p className="text-xs leading-[18px] text-on-surface-variant mt-0.5">{t(lang, 'feat3_desc')}</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-8 pt-4 flex items-center gap-2 text-on-surface-variant text-xs font-semibold">
              <BadgeCheck size={17} className="text-success shrink-0" aria-hidden="true" />
              <span>{t(lang, 'trusted_note')}</span>
            </div>
          </section>

          {/* Right Column: Google + Email/Password Sign In / Sign Up */}
          <section className="lg:col-span-6 p-5 sm:p-8 flex flex-col justify-center bg-surface-container-lowest/90 min-w-0">
            <div
              aria-label="Authentication mode"
              role="tablist"
              className="p-1 rounded-xl bg-surface-container-low border border-outline-variant/40 grid grid-cols-2 gap-1 mb-5"
            >
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'signin'}
                onClick={() => {
                  setMode('signin');
                  setFeedback(null);
                }}
                className={`min-h-[42px] rounded-lg text-sm font-semibold transition-all whitespace-nowrap ${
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
                  setFeedback(null);
                }}
                className={`min-h-[42px] rounded-lg text-sm font-semibold transition-all whitespace-nowrap ${
                  mode === 'signup'
                    ? 'bg-surface-container-lowest text-primary shadow-sm'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                {t(lang, 'tab_signup')}
              </button>
            </div>

            <div className="mb-5">
              <h2 className="text-[22px] leading-7 font-bold text-on-surface">
                {mode === 'signin' ? t(lang, 'signin_heading') : t(lang, 'signup_heading')}
              </h2>
              <p className="text-sm text-on-surface-variant mt-1">
                {mode === 'signin' ? t(lang, 'signin_sub') : t(lang, 'signup_sub')}
              </p>
            </div>

            {/* Continue with Google Button */}
            <button
              type="button"
              disabled={loading}
              onClick={handleGoogleSignIn}
              className="w-full min-h-[48px] mb-4 rounded-xl bg-surface-container-lowest border border-outline-variant hover:bg-surface-container-low text-on-surface text-sm font-semibold flex items-center justify-center gap-2.5 shadow-sm transition-all active:scale-[0.99] disabled:opacity-60"
            >
              <svg className="w-5 h-5" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
                />
              </svg>
              <span>{t(lang, 'continue_google')}</span>
            </button>

            <div className="relative flex items-center py-1 mb-4">
              <div className="flex-grow border-t border-outline-variant/50" />
              <span className="shrink mx-3 text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant">
                {lang === 'bm' ? 'atau dengan emel' : 'or with email'}
              </span>
              <div className="flex-grow border-t border-outline-variant/50" />
            </div>

            {feedback && (
              <div
                className={`mb-4 px-4 py-3 rounded-xl border text-xs font-medium flex items-start gap-2 leading-relaxed ${
                  feedback.tone === 'success'
                    ? 'bg-success/10 border-success/25 text-success'
                    : 'bg-error-container/60 border-danger/20 text-on-error-container'
                }`}
              >
                {feedback.tone === 'success' ? (
                  <CheckCircle2 size={17} className="shrink-0 mt-0.5" aria-hidden="true" />
                ) : (
                  <AlertCircle size={17} className="shrink-0 mt-0.5" aria-hidden="true" />
                )}
                <span>{feedback.text}</span>
              </div>
            )}

            <form className="space-y-3.5" onSubmit={handleSubmit}>
              {mode === 'signup' && (
                <div>
                  <label htmlFor="full-name" className="block text-xs font-semibold text-on-surface mb-1">
                    {t(lang, 'full_name')}
                  </label>
                  <input
                    id="full-name"
                    type="text"
                    required
                    autoComplete="name"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder={lang === 'en' ? 'e.g. Aiman Hakim' : 'cth. Aiman Hakim'}
                    className="w-full min-h-[48px] px-4 rounded-xl bg-surface-container-lowest border border-outline-variant text-on-surface placeholder:text-outline text-base sm:text-sm focus:border-primary outline-none"
                  />
                </div>
              )}

              <div>
                <label htmlFor="student-email" className="block text-xs font-semibold text-on-surface mb-1">
                  {t(lang, 'student_email')}
                </label>
                <input
                  id="student-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@student.edu.my"
                  className="w-full min-h-[48px] px-4 rounded-xl bg-surface-container-lowest border border-outline-variant text-on-surface placeholder:text-outline text-base sm:text-sm focus:border-primary outline-none"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label htmlFor="password" className="block text-xs font-semibold text-on-surface">
                    {t(lang, 'password')}
                  </label>
                  {mode === 'signin' && (
                    <button
                      type="button"
                      disabled={loading}
                      onClick={handleForgotPassword}
                      className="min-h-[36px] text-xs font-semibold text-primary hover:underline disabled:opacity-60"
                    >
                      {t(lang, 'forgot_password')}
                    </button>
                  )}
                </div>
                <div className="relative">
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={lang === 'en' ? 'Minimum 6 characters' : 'Minimum 6 aksara'}
                    className="w-full min-h-[48px] pl-4 pr-12 rounded-xl bg-surface-container-lowest border border-outline-variant text-on-surface placeholder:text-outline text-base sm:text-sm focus:border-primary outline-none"
                  />
                  <button
                    type="button"
                    aria-label="Toggle password visibility"
                    onClick={() => setShowPassword((p) => !p)}
                    className="w-11 h-11 min-w-[44px] min-h-[44px] flex items-center justify-center text-outline hover:text-on-surface absolute right-0.5 top-1/2 -translate-y-1/2"
                  >
                    {showPassword ? (
                      <EyeOff size={18} aria-hidden="true" />
                    ) : (
                      <Eye size={18} aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              {mode === 'signup' && (
                <div>
                  <label htmlFor="confirm-password" className="block text-xs font-semibold text-on-surface mb-1">
                    {lang === 'en' ? 'Confirm Password' : 'Sahkan Kata Laluan'}
                  </label>
                  <input
                    id="confirm-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder={lang === 'en' ? 'Re-enter your password' : 'Masukkan semula kata laluan'}
                    className="w-full min-h-[48px] px-4 rounded-xl bg-surface-container-lowest border border-outline-variant text-on-surface placeholder:text-outline text-base sm:text-sm focus:border-primary outline-none"
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full min-h-[48px] rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container active:scale-[0.98] disabled:opacity-60 transition-all shadow-sm flex items-center justify-center gap-2"
              >
                <span>
                  {loading
                    ? lang === 'en'
                      ? 'Please wait...'
                      : 'Sila tunggu...'
                    : mode === 'signin'
                      ? t(lang, 'tab_signin')
                      : t(lang, 'tab_signup')}
                </span>
              </button>
            </form>

            <p className="mt-4 text-xs text-center text-on-surface-variant leading-relaxed">
              {lang === 'bm' ? 'Dengan meneruskan, anda bersetuju dengan ' : 'By continuing, you agree to our '}
              <button
                type="button"
                onClick={() => setLegalPage('terms')}
                className="font-semibold text-primary hover:underline"
              >
                {lang === 'bm' ? 'Terma Penggunaan' : 'Terms of Use'}
              </button>
              {lang === 'bm' ? ' dan ' : ' and '}
              <button
                type="button"
                onClick={() => setLegalPage('privacy')}
                className="font-semibold text-primary hover:underline"
              >
                {lang === 'bm' ? 'Dasar Privasi' : 'Privacy Policy'}
              </button>
              .
            </p>
          </section>
        </div>
      </main>

      <footer className="relative z-10 pb-[max(1.5rem,env(safe-area-inset-bottom))] px-4 sm:px-6 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-xs text-on-surface-variant">
        <span>SiswaBajet · {lang === 'bm' ? 'Tiada iklan atau penjejakan' : 'No ads or tracking'}</span>
        <button
          type="button"
          onClick={() => setLegalPage('privacy')}
          className="font-semibold text-primary hover:underline min-h-[36px]"
        >
          {lang === 'bm' ? 'Dasar Privasi' : 'Privacy Policy'}
        </button>
        <button
          type="button"
          onClick={() => setLegalPage('terms')}
          className="font-semibold text-primary hover:underline min-h-[36px]"
        >
          {lang === 'bm' ? 'Terma Penggunaan' : 'Terms of Use'}
        </button>
      </footer>
    </div>
  );
};
