import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Compass,
  PieChart,
  PlusCircle,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import type { Language, NavTab } from '../types';

interface GuidedTourModalProps {
  lang: Language;
  isOpen: boolean;
  onComplete: () => void;
  onNavigateTab?: (tab: NavTab) => void;
}

interface TourStep {
  id: number;
  tab: NavTab;
  Icon: React.FC<{ size?: number }>;
  enTitle: string;
  bmTitle: string;
  enSubtitle: string;
  bmSubtitle: string;
  enBody: string;
  bmBody: string;
  enTip: string;
  bmTip: string;
}

const TOUR_STEPS: TourStep[] = [
  {
    id: 1,
    tab: 'dashboard',
    Icon: Wallet,
    enTitle: '1. Know Your Daily Safe-to-Spend',
    bmTitle: '1. Ketahui Baki Selamat Harian',
    enSubtitle: 'One clear RM number every morning',
    bmSubtitle: 'Satu angka RM yang jelas setiap pagi',
    enBody:
      'Your dashboard divides your remaining budget by the days left in the month—or until your next payday if you switch on Payday Cycle in Settings.',
    bmBody:
      'Papan pemuka membahagikan baki bajet anda dengan bilangan hari yang tinggal—atau sehingga hari gaji seterusnya jika anda aktifkan Kitaran Hari Gaji di Tetapan.',
    enTip: 'Switch periods anytime using the month/cycle selector at the top.',
    bmTip: 'Tukar tempoh pada bila-bila masa melalui pemilih bulan/kitaran di atas.',
  },
  {
    id: 2,
    tab: 'expenses',
    Icon: PlusCircle,
    enTitle: '2. Log Expenses in Seconds',
    bmTitle: '2. Rekod Belanja Dalam Beberapa Saat',
    enSubtitle: 'Auto-category suggestions & swipe undo',
    bmSubtitle: 'Cadangan kategori automatik & leret buat asal',
    enBody:
      'Tap the floating + button to log spending. SiswaBajet remembers your past descriptions to suggest categories automatically, and you can swipe left on mobile to delete with 5-second Undo.',
    bmBody:
      'Tekan butang + untuk rekod belanja. SiswaBajet mengingati penerangan terdahulu untuk mencadangkan kategori secara automatik, dan anda boleh leret kiri di telefon untuk padam dengan Buat Asal 5 saat.',
    enTip: 'After saving, tap "Add another" to log multiple receipts back-to-back.',
    bmTip: 'Selepas simpan, tekan "Tambah lagi" untuk rekod beberapa perbelanjaan terus.',
  },
  {
    id: 3,
    tab: 'groups',
    Icon: Users,
    enTitle: '3. Split Housemate Bills Fairly',
    bmTitle: '3. Kongsi Bil Rumah Sewa Secara Adil',
    enSubtitle: 'Malaysian SST/service math & WhatsApp reminders',
    bmSubtitle: 'Kiraan SST/caj Malaysia & peringatan WhatsApp',
    enBody:
      'Split mamak meals, Grab rides, or rent with your housemates (including 10% service charge & 6% SST). Send 1-tap WhatsApp reminders with your +60 DuitNow number or copy a full group balance summary.',
    bmBody:
      'Bahagi bil mamak, Grab, atau sewa bersama rakan serumah (termasuk caj perkhidmatan 10% & SST 6%). Hantar peringatan WhatsApp 1-ketik dengan nombor DuitNow +60 atau salin ringkasan baki kumpulan.',
    enTip: 'Only Malaysian +60 phone numbers are formatted into WhatsApp links.',
    bmTip: 'Hanya nombor Malaysia +60 diformatkan dalam pautan WhatsApp.',
  },
  {
    id: 4,
    tab: 'insights',
    Icon: PieChart,
    enTitle: '4. Track Trends & Own Your Data',
    bmTitle: '4. Pantau Corak & Kawal Data Anda',
    enSubtitle: 'Instant offline charts, optional AI, & full JSON backup',
    bmSubtitle: 'Graf luar talian segera, AI pilihan, & sandaran JSON penuh',
    enBody:
      'View category breakdowns and daily spending trends offline. When online, you can optionally scan receipts or ask the AI coach—and download all your data anytime as JSON or CSV in Settings.',
    bmBody:
      'Lihat pecahan kategori dan corak harian walaupun luar talian. Apabila dalam talian, anda boleh imbas resit atau tanya pembantu AI—dan muat turun semua data sebagai JSON atau CSV di Tetapan.',
    enTip: 'You can replay this 4-step tour anytime from Settings.',
    bmTip: 'Anda boleh ulang panduan 4 langkah ini bila-bila masa dari Tetapan.',
  },
];

export const GuidedTourModal: React.FC<GuidedTourModalProps> = ({
  lang,
  isOpen,
  onComplete,
  onNavigateTab,
}) => {
  const [stepIndex, setStepIndex] = useState(0);

  useEffect(() => {
    if (isOpen) {
      setStepIndex(0);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const isBm = lang === 'bm';
  const step = TOUR_STEPS[stepIndex] ?? TOUR_STEPS[0];
  const StepIcon = step.Icon;
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === TOUR_STEPS.length - 1;
  const progressPct = Math.round(((stepIndex + 1) / TOUR_STEPS.length) * 100);

  const handleStepChange = (nextIdx: number) => {
    const clamped = Math.max(0, Math.min(TOUR_STEPS.length - 1, nextIdx));
    setStepIndex(clamped);
    const targetTab = TOUR_STEPS[clamped]?.tab;
    if (targetTab && onNavigateTab) {
      onNavigateTab(targetTab);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-on-background/45 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={isBm ? 'Panduan Ringkas SiswaBajet' : 'SiswaBajet Quick Tour'}
    >
      <div className="w-full max-w-md glass-card bg-surface-container-lowest/95 rounded-t-3xl sm:rounded-2xl p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:pb-6 flex flex-col gap-5 shadow-2xl max-h-[85dvh] overflow-y-auto sheet-enter">
        <div className="w-10 h-1 rounded-full bg-outline-variant/50 mx-auto -mt-2 mb-0.5 sm:hidden shrink-0" />
        {/* Top bar: Badge + Step count + Skip */}
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary-fixed text-on-primary-fixed-variant text-xs font-bold">
            <Compass size={14} />
            <span>
              {isBm
                ? `Panduan · Langkah ${stepIndex + 1} / ${TOUR_STEPS.length}`
                : `Quick Tour · Step ${stepIndex + 1} of ${TOUR_STEPS.length}`}
            </span>
          </span>
          <button
            type="button"
            onClick={onComplete}
            aria-label={isBm ? 'Langkau panduan' : 'Skip tour'}
            className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-full bg-surface-container-low hover:bg-surface-container flex items-center justify-center text-on-surface-variant shrink-0"
          >
            <X size={16} />
          </button>
        </div>

        {/* Progress bar */}
        <div className="w-full h-1.5 rounded-full bg-surface-container-high overflow-hidden">
          <div
            className="h-full rounded-full bg-primary transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        {/* Step Card Content */}
        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-primary text-on-primary flex items-center justify-center shrink-0 shadow-sm">
              <StepIcon size={24} />
            </div>
            <div>
              <h2 className="text-lg font-bold text-on-surface leading-snug">
                {isBm ? step.bmTitle : step.enTitle}
              </h2>
              <p className="text-xs font-medium text-primary">
                {isBm ? step.bmSubtitle : step.enSubtitle}
              </p>
            </div>
          </div>

          <p className="text-sm text-on-surface-variant leading-relaxed">
            {isBm ? step.bmBody : step.enBody}
          </p>

          <div className="p-3 rounded-xl bg-surface-container-low border border-outline-variant/40 text-xs text-on-surface leading-snug">
            <span className="font-bold text-primary">Tip: </span>
            <span>{isBm ? step.bmTip : step.enTip}</span>
          </div>
        </div>

        {/* Clickable step dots */}
        <div className="flex items-center justify-center gap-2">
          {TOUR_STEPS.map((s, idx) => (
            <button
              key={s.id}
              type="button"
              aria-label={isBm ? `Langkah ${idx + 1}` : `Step ${idx + 1}`}
              onClick={() => handleStepChange(idx)}
              className={`h-2.5 rounded-full transition-all ${
                idx === stepIndex
                  ? 'w-7 bg-primary'
                  : 'w-2.5 bg-surface-container-high hover:bg-primary/40'
              }`}
            />
          ))}
        </div>

        {/* Footer Controls */}
        <div className="flex items-center justify-between gap-2 pt-1">
          {isFirst ? (
            <button
              type="button"
              onClick={onComplete}
              className="min-h-[44px] px-4 rounded-xl text-xs font-semibold text-on-surface-variant hover:bg-surface-container"
            >
              {isBm ? 'Langkau panduan' : 'Skip tour'}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => handleStepChange(stepIndex - 1)}
              className="min-h-[44px] px-4 rounded-xl bg-surface-container-low text-on-surface text-xs font-semibold hover:bg-surface-container inline-flex items-center gap-1.5"
            >
              <ArrowLeft size={14} />
              <span>{isBm ? 'Kembali' : 'Back'}</span>
            </button>
          )}

          {isLast ? (
            <button
              type="button"
              onClick={onComplete}
              className="flex-1 min-h-[48px] px-5 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container inline-flex items-center justify-center gap-2 shadow-sm"
            >
              <CheckCircle2 size={16} />
              <span>{isBm ? 'Selesai & Mula' : 'Finish Tour'}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => handleStepChange(stepIndex + 1)}
              className="flex-1 min-h-[48px] px-5 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container inline-flex items-center justify-center gap-2 shadow-sm"
            >
              <span>{isBm ? 'Seterusnya' : 'Next'}</span>
              <ArrowRight size={16} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
