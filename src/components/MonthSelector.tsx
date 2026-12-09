import React from 'react';
import { ChevronLeft, ChevronRight, RotateCcw } from 'lucide-react';
import { t } from '../i18n';
import { formatCycleLabel } from '../store';
import type { BudgetCycleMode, Language } from '../types';

interface MonthSelectorProps {
  lang: Language;
  todayMonthKey: string;
  selectedMonthKey: string;
  cycleMode: BudgetCycleMode;
  paydayDay: number;
  onShiftMonth: (delta: number) => void;
  onBackToCurrentMonth: () => void;
}

export const MonthSelector: React.FC<MonthSelectorProps> = ({
  lang,
  todayMonthKey,
  selectedMonthKey,
  cycleMode,
  paydayDay,
  onShiftMonth,
  onBackToCurrentMonth,
}) => {
  const monthLabel = formatCycleLabel(selectedMonthKey, cycleMode, paydayDay, lang);
  const isNotCurrentMonth = selectedMonthKey !== todayMonthKey;

  const pillLabel =
    cycleMode === 'payday'
      ? lang === 'bm'
        ? 'Kitaran ini'
        : 'This cycle'
      : t(lang, 'this_month_pill');

  return (
    <div className="flex flex-col items-center w-full">
      <div className="w-full glass-card rounded-2xl p-1.5 flex items-center justify-between gap-2">
        <button
          type="button"
          aria-label={
            cycleMode === 'payday'
              ? lang === 'bm'
                ? 'Kitaran sebelumnya'
                : 'Previous cycle'
              : lang === 'bm'
                ? 'Bulan sebelumnya'
                : 'Previous month'
          }
          onClick={() => onShiftMonth(-1)}
          className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-xl bg-surface-container-low/80 hover:bg-surface-container active:scale-95 flex items-center justify-center text-on-surface transition-all shrink-0"
        >
          <ChevronLeft size={18} />
        </button>

        <span className="flex-1 text-center text-sm sm:text-base font-bold text-on-surface truncate px-2">
          {monthLabel}
        </span>

        <button
          type="button"
          aria-label={
            cycleMode === 'payday'
              ? lang === 'bm'
                ? 'Kitaran berikutnya'
                : 'Next cycle'
              : lang === 'bm'
                ? 'Bulan berikutnya'
                : 'Next month'
          }
          onClick={() => onShiftMonth(1)}
          className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-xl bg-surface-container-low/80 hover:bg-surface-container active:scale-95 flex items-center justify-center text-on-surface transition-all shrink-0"
        >
          <ChevronRight size={18} />
        </button>
      </div>

      {isNotCurrentMonth && (
        <button
          type="button"
          onClick={onBackToCurrentMonth}
          className="mt-2 min-h-[36px] px-3.5 rounded-full bg-primary-fixed text-on-primary-fixed-variant border border-primary/20 text-xs font-semibold inline-flex items-center gap-1.5 hover:opacity-90 active:scale-95 shadow-xs transition-all"
        >
          <RotateCcw size={12} />
          <span>{pillLabel}</span>
        </button>
      )}
    </div>
  );
};
