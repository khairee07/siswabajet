import React from 'react';
import { AlertTriangle, Mail, RefreshCw, RotateCcw } from 'lucide-react';
import { firebaseProjectInfo } from '../firebase';
import { buildProblemReportMailto, loadLocalPrefs, sanitizeShareText } from '../store';
import type { Language } from '../types';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
  lang: Language;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = {
      hasError: false,
      errorMessage: '',
      lang: loadLocalPrefs().lang,
    };
  }

  static getDerivedStateFromError(error: Error): Partial<ErrorBoundaryState> {
    return {
      hasError: true,
      errorMessage: error.message || 'Unexpected error',
      lang: loadLocalPrefs().lang,
    };
  }

  override render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const { lang, errorMessage: msg } = this.state;
    const isBm = lang === 'bm';
    const isQuotaError = msg.includes('Quota exceeded') || msg.includes('Free daily');
    const upgradeUrl = `https://console.firebase.google.com/project/${firebaseProjectInfo.projectId}/firestore/databases/${firebaseProjectInfo.firestoreDatabaseId}/data?openUpgradeDialog=true`;

    let displayDetail = msg;
    try {
      const parsed = JSON.parse(msg) as { error?: string; operationType?: string; path?: string };
      if (parsed.error) {
        displayDetail = `${parsed.error}${parsed.path ? ` (${parsed.operationType} ${parsed.path})` : ''}`;
      }
    } catch {
      // Plain error string
    }

    const safeDetail = sanitizeShareText(displayDetail, 240);
    const appOrigin = typeof window !== 'undefined' ? window.location.origin : '';
    const reportHref = buildProblemReportMailto({
      errorMessage: safeDetail,
      lang,
      appOrigin,
    });

    return (
      <div className="min-h-screen ambient-canvas text-on-surface flex items-center justify-center p-6">
        <div className="max-w-md w-full glass-card bg-surface-container-lowest/95 rounded-2xl p-6 sm:p-7 flex flex-col gap-5 shadow-xl">
          <div className="flex items-start justify-between gap-3">
            <div className="w-12 h-12 rounded-2xl bg-error-container text-danger flex items-center justify-center shrink-0">
              <AlertTriangle size={24} />
            </div>
            <button
              type="button"
              onClick={() => this.setState((prev) => ({ lang: prev.lang === 'en' ? 'bm' : 'en' }))}
              className="min-h-[34px] px-3 rounded-full bg-surface-container-low border border-outline-variant/50 text-xs font-semibold text-on-surface hover:bg-surface-container"
            >
              {isBm ? 'BM | EN' : 'EN | BM'}
            </button>
          </div>

          <div className="space-y-2">
            <h1 className="text-xl font-bold text-on-surface">
              {isQuotaError
                ? isBm
                  ? 'Had Kuota Harian Firestore Dicapai'
                  : 'Firestore Daily Quota Reached'
                : isBm
                  ? 'Alamak, sesuatu yang tidak dijangka berlaku'
                  : 'Oops, something unexpected happened'}
            </h1>
            <p className="text-sm text-on-surface-variant leading-relaxed">
              {isQuotaError
                ? isBm
                  ? 'Kuota percuma harian Firestore anda telah penuh dan akan ditetapkan semula pada tengah malam waktu Pasifik.'
                  : 'Your Firestore free-tier daily quota has been reached and resets at midnight Pacific time.'
                : isBm
                  ? 'Jangan risau—data bajet anda kekal selamat. Cuba muat semula aplikasi, atau laporkan masalah ini jika ia berterusan.'
                  : 'Don’t worry—your budget data stays safe. Try reloading the app, or let us know if this keeps happening.'}
            </p>
          </div>

          {safeDetail && !isQuotaError && (
            <div className="p-3 rounded-xl bg-surface-container-low border border-outline-variant/40 text-xs text-on-surface-variant break-words">
              <span className="font-semibold text-on-surface block mb-0.5">
                {isBm ? 'Ringkasan teknikal:' : 'Technical summary:'}
              </span>
              <span>{safeDetail}</span>
            </div>
          )}

          {isQuotaError && (
            <a
              href={upgradeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs font-semibold text-primary hover:underline"
            >
              {isBm
                ? 'Lihat Pilihan Kuota & Naik Taraf Firestore'
                : 'View Firestore Quota & Upgrade Options'}
            </a>
          )}

          <div className="flex flex-col gap-2.5 pt-1">
            <div className="flex flex-col sm:flex-row gap-2.5">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="flex-1 min-h-[44px] px-4 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container inline-flex items-center justify-center gap-2 shadow-sm"
              >
                <RefreshCw size={16} />
                <span>{isBm ? 'Muat Semula Aplikasi' : 'Reload App'}</span>
              </button>
              <button
                type="button"
                onClick={() => this.setState({ hasError: false, errorMessage: '' })}
                className="min-h-[44px] px-4 rounded-xl bg-surface-container-low border border-outline-variant text-on-surface text-xs font-semibold hover:bg-surface-container inline-flex items-center justify-center gap-1.5"
              >
                <RotateCcw size={15} />
                <span>{isBm ? 'Cuba Lagi' : 'Try Again'}</span>
              </button>
            </div>

            <a
              href={reportHref}
              className="w-full min-h-[42px] px-4 rounded-xl bg-surface-container-lowest border border-primary/40 text-primary text-xs font-semibold hover:bg-primary-fixed/30 inline-flex items-center justify-center gap-2 transition-colors"
            >
              <Mail size={15} />
              <span>{isBm ? 'Laporkan masalah' : 'Report problem'}</span>
            </a>
          </div>
        </div>
      </div>
    );
  }
}
