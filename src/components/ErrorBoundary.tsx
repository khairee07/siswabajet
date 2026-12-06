import React from 'react';
import { firebaseProjectInfo } from '../firebase';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, errorMessage: error.message || 'Unexpected error' };
  }

  override render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const msg = this.state.errorMessage;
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

    return (
      <div className="min-h-screen ambient-canvas flex items-center justify-center p-6">
        <div className="max-w-md w-full glass-card rounded-2xl p-6 flex flex-col gap-4">
          <div className="w-12 h-12 rounded-xl bg-error-container text-danger flex items-center justify-center">
            <span className="material-symbols-outlined text-[26px]">error</span>
          </div>
          <h1 className="text-xl font-bold text-on-surface">
            {isQuotaError ? 'Firestore Daily Quota Reached' : 'Something went wrong'}
          </h1>
          <p className="text-sm text-on-surface-variant leading-relaxed break-words">
            {isQuotaError
              ? 'Your Firestore free-tier daily quota has been reached and resets at midnight Pacific time.'
              : displayDetail}
          </p>
          {isQuotaError && (
            <a
              href={upgradeUrl}
              target="_blank"
              rel="noreferrer"
              className="text-xs font-semibold text-primary hover:underline"
            >
              View Firestore Quota & Upgrade Options
            </a>
          )}
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="min-h-[44px] px-4 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container"
          >
            Reload App
          </button>
        </div>
      </div>
    );
  }
}
