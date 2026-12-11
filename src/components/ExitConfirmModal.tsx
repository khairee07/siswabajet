import React, { useState } from 'react';
import { AlertTriangle, Check, X } from 'lucide-react';
import type { Language } from '../types';

interface ExitConfirmModalProps {
  isOpen: boolean;
  onConfirmExit: () => void;
  onCancel: () => void;
  lang: Language;
}

export const ExitConfirmModal: React.FC<ExitConfirmModalProps> = ({
  isOpen,
  onConfirmExit,
  onCancel,
  lang,
}) => {
  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={lang === 'bm' ? 'Keluar SiswaBajet' : 'Exit SiswaBajet'}
      className="fixed inset-0 z-50 bg-on-background/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200 select-none"
      onClick={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <div className="w-full max-w-sm glass-card bg-surface-container-lowest/98 rounded-3xl p-6 flex flex-col gap-5 shadow-2xl border border-outline-variant/40 sheet-enter">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-warning/15 text-warning flex items-center justify-center shrink-0">
            <AlertTriangle size={24} />
          </div>
          <div className="min-w-0">
            <h3 className="text-lg font-bold text-on-surface">
              {lang === 'bm' ? 'Keluar SiswaBajet?' : 'Exit SiswaBajet?'}
            </h3>
            <p className="text-xs text-on-surface-variant leading-relaxed mt-0.5">
              {lang === 'bm'
                ? 'Adakah anda pasti mahu keluar daripada aplikasi SiswaBajet?'
                : 'Are you sure you want to exit SiswaBajet?'}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5 pt-1">
          <button
            type="button"
            onClick={onCancel}
            className="min-h-[44px] px-4 rounded-xl bg-surface-container-low text-on-surface text-xs font-semibold hover:bg-surface-container active:scale-95 transition-all inline-flex items-center justify-center gap-1.5"
          >
            <X size={15} />
            <span>{lang === 'bm' ? 'Batal' : 'Cancel'}</span>
          </button>

          <button
            type="button"
            onClick={onConfirmExit}
            className="min-h-[44px] px-4 rounded-xl bg-danger text-white text-xs font-bold hover:opacity-90 active:scale-95 transition-all shadow-md inline-flex items-center justify-center gap-1.5"
          >
            <Check size={15} />
            <span>{lang === 'bm' ? 'Keluar' : 'Exit'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
