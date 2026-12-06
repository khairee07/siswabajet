import React, { useState } from 'react';
import {
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  updateProfile,
} from 'firebase/auth';
import { auth, setPendingSignupName } from '../firebase';
import { t } from '../i18n';
import type { Language } from '../types';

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
  if (code === 'auth/too-many-requests') {
    return lang === 'en'
      ? 'Too many attempts. Please wait a moment and try again.'
      : 'Terlalu banyak percubaan. Sila tunggu sebentar dan cuba lagi.';
  }
  if (code === 'auth/operation-not-allowed') {
    return lang === 'en'
      ? 'Email/Password sign-in is not enabled yet in Firebase Console (Authentication > Sign-in method > Email/Password).'
      : 'Log masuk Emel/Kata Laluan belum diaktifkan di Firebase Console (Authentication > Sign-in method > Email/Password).';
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
  const [feedback, setFeedback] = useState<{ tone: 'error' | 'success'; text: string } | null>(null);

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

          {/* Right Column: Standard Email & Password Sign In / Sign Up */}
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
                  setFeedback(null);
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
                  setFeedback(null);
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
              <p className="text-sm leading-5 text-on-surface-variant mt-1">
                {mode === 'signin' ? t(lang, 'signin_sub') : t(lang, 'signup_sub')}
              </p>
            </div>

            {feedback && (
              <div
                className={`mb-4 px-4 py-3 rounded-xl border text-xs font-medium flex items-start gap-2 leading-relaxed ${
                  feedback.tone === 'success'
                    ? 'bg-success/10 border-success/25 text-success'
                    : 'bg-error-container/60 border-danger/20 text-on-error-container'
                }`}
              >
                <span className="material-symbols-outlined text-[18px] shrink-0 mt-0.5">
                  {feedback.tone === 'success' ? 'check_circle' : 'error'}
                </span>
                <span>{feedback.text}</span>
              </div>
            )}

            <form className="space-y-4" onSubmit={handleSubmit}>
              {mode === 'signup' && (
                <div>
                  <label
                    htmlFor="full-name"
                    className="block text-xs font-semibold text-on-surface mb-1"
                  >
                    {t(lang, 'full_name')}
                  </label>
                  <div className="relative">
                    <span className="material-symbols-outlined text-[20px] text-outline absolute left-3 top-1/2 -translate-y-1/2">
                      person
                    </span>
                    <input
                      id="full-name"
                      type="text"
                      required
                      autoComplete="name"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder={lang === 'en' ? 'e.g. Aiman Hakim' : 'cth. Aiman Hakim'}
                      className="w-full min-h-[44px] pl-10 pr-4 rounded-xl bg-surface-container-lowest/80 border border-outline-variant text-on-surface placeholder:text-outline text-sm focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all"
                    />
                  </div>
                </div>
              )}

              <div>
                <label
                  htmlFor="student-email"
                  className="block text-xs font-semibold text-on-surface mb-1"
                >
                  {t(lang, 'student_email')}
                </label>
                <div className="relative">
                  <span className="material-symbols-outlined text-[20px] text-outline absolute left-3 top-1/2 -translate-y-1/2">
                    mail
                  </span>
                  <input
                    id="student-email"
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@student.edu.my"
                    className="w-full min-h-[44px] pl-10 pr-4 rounded-xl bg-surface-container-lowest/80 border border-outline-variant text-on-surface placeholder:text-outline text-sm focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all"
                  />
                </div>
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
                      className="text-xs font-semibold text-primary hover:underline disabled:opacity-60"
                    >
                      {t(lang, 'forgot_password')}
                    </button>
                  )}
                </div>
                <div className="relative">
                  <span className="material-symbols-outlined text-[20px] text-outline absolute left-3 top-1/2 -translate-y-1/2">
                    lock
                  </span>
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={
                      lang === 'en' ? 'Minimum 6 characters' : 'Minimum 6 aksara'
                    }
                    className="w-full min-h-[44px] pl-10 pr-12 rounded-xl bg-surface-container-lowest/80 border border-outline-variant text-on-surface placeholder:text-outline text-sm focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all"
                  />
                  <button
                    type="button"
                    aria-label="Toggle password visibility"
                    onClick={() => setShowPassword((p) => !p)}
                    className="w-11 h-11 flex items-center justify-center text-outline hover:text-on-surface absolute right-0 top-1/2 -translate-y-1/2"
                  >
                    <span className="material-symbols-outlined text-[20px]">
                      {showPassword ? 'visibility_off' : 'visibility'}
                    </span>
                  </button>
                </div>
              </div>

              {mode === 'signup' && (
                <div>
                  <label
                    htmlFor="confirm-password"
                    className="block text-xs font-semibold text-on-surface mb-1"
                  >
                    {lang === 'en' ? 'Confirm Password' : 'Sahkan Kata Laluan'}
                  </label>
                  <div className="relative">
                    <span className="material-symbols-outlined text-[20px] text-outline absolute left-3 top-1/2 -translate-y-1/2">
                      lock_check
                    </span>
                    <input
                      id="confirm-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder={
                        lang === 'en' ? 'Re-enter your password' : 'Masukkan semula kata laluan'
                      }
                      className="w-full min-h-[44px] pl-10 pr-4 rounded-xl bg-surface-container-lowest/80 border border-outline-variant text-on-surface placeholder:text-outline text-sm focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all"
                    />
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full min-h-[46px] rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container active:scale-[0.98] disabled:opacity-60 transition-all duration-200 shadow-sm flex items-center justify-center gap-2 whitespace-nowrap"
              >
                {loading ? (
                  <>
                    <span className="material-symbols-outlined text-[20px] animate-spin">
                      progress_activity
                    </span>
                    <span>
                      {mode === 'signin'
                        ? lang === 'en'
                          ? 'Signing in...'
                          : 'Sedang log masuk...'
                        : lang === 'en'
                          ? 'Creating account...'
                          : 'Mencipta akaun...'}
                    </span>
                  </>
                ) : (
                  <>
                    <span>{mode === 'signin' ? t(lang, 'tab_signin') : t(lang, 'tab_signup')}</span>
                    <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
                  </>
                )}
              </button>
            </form>

            <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-on-surface-variant">
              <div className="flex items-center gap-2 p-3 rounded-xl bg-surface-container-low/50">
                <span className="material-symbols-outlined text-[18px] text-primary">lock</span>
                <span>
                  {lang === 'en' ? 'Private per-user cloud data' : 'Data awan peribadi pengguna'}
                </span>
              </div>
              <div className="flex items-center gap-2 p-3 rounded-xl bg-surface-container-low/50">
                <span className="material-symbols-outlined text-[18px] text-success">sync</span>
                <span>
                  {lang === 'en' ? 'Syncs across your devices' : 'Segerak merentas peranti'}
                </span>
              </div>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
};
