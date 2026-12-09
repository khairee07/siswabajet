import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Sparkles, X } from 'lucide-react';
import { sanitizeDecimalDraft, validateAmountInput } from '../store';
import type { IncomeSourceType, Language } from '../types';

interface OnboardingModalProps {
  lang: Language;
  isOpen: boolean;
  initialName: string;
  onSkip: () => Promise<void>;
  onComplete: (payload: {
    name: string;
    monthlyAllowance: number;
    sources: IncomeSourceType[];
  }) => Promise<void>;
}

const SOURCE_OPTIONS: Array<{ id: IncomeSourceType; en: string; bm: string }> = [
  { id: 'ptptn', en: 'PTPTN', bm: 'PTPTN' },
  { id: 'jpa', en: 'JPA Scholarship', bm: 'Biasiswa JPA' },
  { id: 'mara', en: 'MARA', bm: 'MARA' },
  { id: 'allowance', en: 'Family Allowance', bm: 'Elaun Keluarga' },
  { id: 'part_time', en: 'Part-time Work', bm: 'Kerja Sambilan' },
];

export const OnboardingModal: React.FC<OnboardingModalProps> = ({
  lang,
  isOpen,
  initialName,
  onSkip,
  onComplete,
}) => {
  const [name, setName] = useState(initialName === 'Siswa User' ? '' : initialName);
  const [allowance, setAllowance] = useState('');
  const [selectedSources, setSelectedSources] = useState<IncomeSourceType[]>(['allowance']);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const amountRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setName(initialName === 'Siswa User' ? '' : initialName);
    setAllowance('');
    setSelectedSources(['allowance']);
    setError(null);
    const timer = window.setTimeout(() => amountRef.current?.focus(), 60);
    return () => window.clearTimeout(timer);
  }, [isOpen, initialName]);

  if (!isOpen) return null;

  const toggleSource = (id: IncomeSourceType) => {
    setSelectedSources((prev) =>
      prev.includes(id)
        ? prev.length > 1
          ? prev.filter((item) => item !== id)
          : prev
        : [...prev, id],
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const cleanName = name.trim();
    if (!cleanName) {
      setError(lang === 'bm' ? 'Sila masukkan nama anda.' : 'Please enter your name.');
      return;
    }
    const check = validateAmountInput(allowance, lang);
    if (!check.valid) {
      setError(check.error || null);
      amountRef.current?.focus();
      return;
    }
    setSaving(true);
    try {
      await onComplete({
        name: cleanName,
        monthlyAllowance: check.value,
        sources: selectedSources,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save setup.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-on-background/45 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 overflow-y-auto">
      <form
        onSubmit={handleSubmit}
        role="dialog"
        aria-modal="true"
        className="w-full max-w-md glass-card bg-surface-container-lowest/95 rounded-t-3xl sm:rounded-2xl p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:pb-6 flex flex-col gap-4 shadow-2xl max-h-[85dvh] overflow-y-auto sheet-enter"
      >
        <div className="w-10 h-1 rounded-full bg-outline-variant/50 mx-auto -mt-2 mb-0.5 sm:hidden shrink-0" />
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-primary-fixed text-on-primary-fixed-variant flex items-center justify-center shrink-0">
              <Sparkles size={22} />
            </div>
            <div>
              <h2 className="text-lg font-bold text-on-surface">
                {lang === 'bm' ? 'Selamat Datang ke SiswaBajet!' : 'Welcome to SiswaBajet!'}
              </h2>
              <p className="text-xs text-on-surface-variant">
                {lang === 'bm'
                  ? 'Tetapkan elaun bulanan anda dalam 15 saat.'
                  : 'Set your monthly allowance in 15 seconds.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void onSkip()}
            title={lang === 'bm' ? 'Langkau buat masa ini' : 'Skip for now'}
            className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-full bg-surface-container-low flex items-center justify-center text-on-surface-variant shrink-0"
          >
            <X size={16} />
          </button>
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="onboard-name" className="text-xs font-semibold text-on-surface-variant">
            {lang === 'bm' ? 'Nama Anda' : 'Your Name'}
          </label>
          <input
            id="onboard-name"
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={lang === 'bm' ? 'cth. Aiman Hakim' : 'e.g. Aiman Hakim'}
            className="w-full min-h-[48px] px-4 rounded-xl bg-surface-container-low border border-outline-variant text-base sm:text-sm text-on-surface focus:outline-none focus:border-primary"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="onboard-allowance" className="text-xs font-semibold text-on-surface-variant">
            {lang === 'bm' ? 'Elaun / Bajet Bulanan (RM)' : 'Monthly Allowance / Budget (RM)'}
          </label>
          <div className="relative flex items-center">
            <span className="absolute left-4 text-sm font-bold text-on-surface-variant select-none">
              RM
            </span>
            <input
              ref={amountRef}
              id="onboard-allowance"
              type="text"
              inputMode="decimal"
              value={allowance}
              onChange={(e) => {
                setError(null);
                setAllowance(sanitizeDecimalDraft(e.target.value));
              }}
              placeholder="0.00"
              className="w-full min-h-[48px] pl-12 pr-4 rounded-xl bg-surface-container-low border border-outline-variant text-lg font-bold tabular-nums text-on-surface placeholder:text-outline/50 focus:outline-none focus:border-primary"
            />
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <span className="text-xs font-semibold text-on-surface-variant">
            {lang === 'bm' ? 'Sumber Elaun / Pendapatan' : 'Allowance / Income Sources'}
          </span>
          <div className="flex flex-wrap gap-2">
            {SOURCE_OPTIONS.map((opt) => {
              const active = selectedSources.includes(opt.id);
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => toggleSource(opt.id)}
                  className={`min-h-[44px] px-3.5 py-2 rounded-full text-xs font-semibold transition-all ${
                    active
                      ? 'bg-primary text-on-primary shadow-sm'
                      : 'bg-surface-container-low text-on-surface-variant hover:bg-surface-container'
                  }`}
                >
                  {lang === 'bm' ? opt.bm : opt.en}
                </button>
              );
            })}
          </div>
        </div>

        {error && (
          <p role="alert" className="text-xs font-semibold text-danger">
            {error}
          </p>
        )}

        <div className="flex items-center justify-between gap-3 pt-1">
          <button
            type="button"
            disabled={saving}
            onClick={() => void onSkip()}
            className="min-h-[48px] px-4 rounded-xl text-xs font-semibold text-on-surface-variant hover:bg-surface-container"
          >
            {lang === 'bm' ? 'Nanti dulu' : 'Skip for now'}
          </button>
          <button
            type="submit"
            disabled={saving}
            className="flex-1 min-h-[48px] px-5 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container inline-flex items-center justify-center gap-2 shadow-sm disabled:opacity-60"
          >
            <CheckCircle2 size={16} />
            <span>
              {saving
                ? lang === 'bm'
                  ? 'Menyimpan...'
                  : 'Saving...'
                : lang === 'bm'
                  ? 'Mulakan SiswaBajet'
                  : 'Start Using SiswaBajet'}
            </span>
          </button>
        </div>
      </form>
    </div>
  );
};
