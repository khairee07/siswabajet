import React from 'react';
import { t } from '../i18n';
import { formatRM, getDynamicGreeting, getMonthLabel } from '../store';
import type { Expense, ExpenseCategory, Language, NavTab } from '../types';

interface DashboardViewProps {
  lang: Language;
  firstName: string;
  campus: string;
  dailySafeToSpend: number;
  leftToday: number;
  daysLeft: number;
  monthProgressPct: number;
  totalIncome: number;
  totalCommitments: number;
  totalSpent: number;
  remaining: number;
  totalOwed: number;
  activeGroupCount: number;
  recentExpenses: Expense[];
  onNavigate: (tab: NavTab) => void;
  onOpenQuickAdd: () => void;
  onLoadSampleData: () => void;
}

function getCategoryVisual(category: ExpenseCategory) {
  switch (category) {
    case 'Food & Drink':
      return { icon: 'restaurant', bg: 'bg-primary-fixed/40 text-primary' };
    case 'Groceries':
      return { icon: 'shopping_cart', bg: 'bg-secondary-fixed/60 text-on-secondary-container' };
    case 'Transport':
      return { icon: 'directions_bus', bg: 'bg-surface-container-high text-primary' };
    case 'Utilities':
      return { icon: 'bolt', bg: 'bg-tertiary-fixed/70 text-on-tertiary-fixed-variant' };
  }
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  lang,
  firstName,
  campus,
  dailySafeToSpend,
  leftToday,
  daysLeft,
  monthProgressPct,
  totalIncome,
  totalCommitments,
  totalSpent,
  remaining,
  totalOwed,
  activeGroupCount,
  recentExpenses,
  onNavigate,
  onOpenQuickAdd,
  onLoadSampleData,
}) => {
  const isOnTrack = leftToday >= 0;
  const isFreshAccount = totalIncome === 0 && totalCommitments === 0 && recentExpenses.length === 0;

  return (
    <>
      {/* Greeting Header */}
      <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <h1 className="text-[28px] leading-9 tracking-[-0.015em] font-bold text-on-surface">
            {getDynamicGreeting(lang)}, {firstName}
          </h1>
          <p className="text-sm text-on-surface-variant mt-1">
            {getMonthLabel(lang)} · {campus}
          </p>
        </div>
      </section>

      {/* Clean Welcome Setup Card for Fresh Users */}
      {isFreshAccount && (
        <section className="glass-card rounded-2xl p-6 border border-primary/20 bg-primary-fixed/25 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="w-11 h-11 rounded-xl bg-primary text-on-primary flex items-center justify-center shrink-0 shadow-sm">
              <span className="material-symbols-outlined text-[22px]">rocket_launch</span>
            </div>
            <div>
              <h2 className="text-base font-bold text-on-surface">
                {lang === 'en'
                  ? 'Welcome to your personal SiswaBajet workspace!'
                  : 'Selamat datang ke ruang kerja SiswaBajet anda!'}
              </h2>
              <p className="text-xs text-on-surface-variant mt-1 leading-relaxed max-w-xl">
                {lang === 'en'
                  ? 'Add your monthly allowance or part-time income first so we can calculate your daily safe-to-spend balance, or load sample student data to explore.'
                  : 'Tambah elaun bulanan atau pendapatan sambilan anda dahulu supaya kami boleh mengira baki selamat dibelanja harian anda, atau muatkan data contoh.'}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('profile')}
              className="min-h-[42px] px-4 rounded-xl bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container transition-all whitespace-nowrap shadow-sm"
            >
              {lang === 'en' ? 'Set Income & Budget' : 'Tetapkan Pendapatan'}
            </button>
            <button
              type="button"
              onClick={onLoadSampleData}
              className="min-h-[42px] px-4 rounded-xl bg-surface-container-lowest/85 border border-outline-variant/60 text-primary text-xs font-semibold hover:bg-surface-container transition-all whitespace-nowrap"
            >
              {lang === 'en' ? 'Load Sample Budget' : 'Muatkan Data Contoh'}
            </button>
          </div>
        </section>
      )}

      {/* Top Row: Bento Grid (Hero Safe-to-Spend + 2x2 Summary Cards) */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Hero Card: Daily Safe-to-Spend (7 cols on lg) */}
        <div className="lg:col-span-7 glass-card rounded-xl p-6 flex flex-col justify-between gap-6 relative overflow-hidden">
          <div className="flex items-start justify-between gap-4">
            <div>
              <span className="text-xs font-semibold text-on-surface-variant">
                {t(lang, 'daily_safe')}
              </span>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="text-[40px] leading-[48px] tracking-[-0.02em] font-bold text-on-surface tabular-nums">
                  {formatRM(dailySafeToSpend)}
                </span>
              </div>
            </div>

            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold shrink-0 whitespace-nowrap ${
                isOnTrack
                  ? 'bg-success/15 text-success'
                  : 'bg-warning/15 text-warning'
              }`}
            >
              <span className="material-symbols-outlined text-[16px]">
                {isOnTrack ? 'check_circle' : 'info'}
              </span>
              <span>{isOnTrack ? t(lang, 'on_track') : t(lang, 'watch_pace')}</span>
            </span>
          </div>

          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between glass-card rounded-xl px-4 py-2.5 bg-surface-container-lowest/60">
              <div className="flex items-center gap-2 text-on-surface-variant text-sm">
                <span className="material-symbols-outlined text-[18px] text-primary">today</span>
                <span>{t(lang, 'left_today')}</span>
              </div>
              <span
                className={`text-sm font-semibold tabular-nums ${
                  leftToday >= 0 ? 'text-primary' : 'text-danger'
                }`}
              >
                {formatRM(leftToday)}
              </span>
            </div>

            {/* Month progress */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-semibold text-on-surface-variant">
                  {t(lang, 'month_progress')}
                </span>
                <span className="text-xs font-semibold text-on-surface tabular-nums">
                  {daysLeft} {lang === 'en' ? 'days left' : 'hari lagi'}
                </span>
              </div>
              <div className="w-full h-2.5 rounded-full bg-surface-container-high overflow-hidden">
                <div
                  className="h-full rounded-full bg-primary transition-all duration-500"
                  style={{ width: `${monthProgressPct}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* 2x2 Grid of Summary Cards (5 cols on lg) */}
        <div className="lg:col-span-5 grid grid-cols-2 gap-4">
          <button
            type="button"
            onClick={() => onNavigate('profile')}
            className="glass-card rounded-xl p-4 flex flex-col justify-between gap-2 text-left hover:bg-surface-container-lowest/90 transition-colors"
          >
            <div className="flex items-center justify-between w-full">
              <span className="text-xs font-semibold text-on-surface-variant">
                {t(lang, 'income')}
              </span>
              <div className="w-8 h-8 rounded-lg bg-success/15 text-success flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[18px]">arrow_downward</span>
              </div>
            </div>
            <span className="text-[18px] leading-6 font-semibold text-on-surface tabular-nums">
              {formatRM(totalIncome)}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('profile')}
            className="glass-card rounded-xl p-4 flex flex-col justify-between gap-2 text-left hover:bg-surface-container-lowest/90 transition-colors"
          >
            <div className="flex items-center justify-between w-full">
              <span className="text-xs font-semibold text-on-surface-variant">
                {t(lang, 'commitments')}
              </span>
              <div className="w-8 h-8 rounded-lg bg-surface-container-high text-on-surface-variant flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[18px]">event_repeat</span>
              </div>
            </div>
            <span className="text-[18px] leading-6 font-semibold text-on-surface tabular-nums">
              {formatRM(totalCommitments)}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('expenses')}
            className="glass-card rounded-xl p-4 flex flex-col justify-between gap-2 text-left hover:bg-surface-container-lowest/90 transition-colors"
          >
            <div className="flex items-center justify-between w-full">
              <span className="text-xs font-semibold text-on-surface-variant">
                {t(lang, 'spent')}
              </span>
              <div className="w-8 h-8 rounded-lg bg-danger/15 text-danger flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[18px]">shopping_bag</span>
              </div>
            </div>
            <span className="text-[18px] leading-6 font-semibold text-on-surface tabular-nums">
              {formatRM(totalSpent)}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('insights')}
            className="glass-card rounded-xl p-4 flex flex-col justify-between gap-2 text-left hover:bg-surface-container-lowest/90 transition-colors"
          >
            <div className="flex items-center justify-between w-full">
              <span className="text-xs font-semibold text-on-surface-variant">
                {t(lang, 'remaining')}
              </span>
              <div className="w-8 h-8 rounded-lg bg-primary/15 text-primary flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[18px]">savings</span>
              </div>
            </div>
            <span className="text-[18px] leading-6 font-semibold text-primary tabular-nums">
              {formatRM(remaining)}
            </span>
          </button>
        </div>
      </section>

      {/* Amber Split Bill Alert Banner */}
      <section className="glass-card rounded-xl p-4 bg-secondary-fixed/50 border border-secondary-container/40 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-10 h-10 rounded-xl bg-secondary-container/30 text-on-secondary-container flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-[22px]">group</span>
          </div>
          <div>
            {totalOwed > 0 ? (
              <p className="text-sm font-semibold text-on-secondary-fixed">
                {lang === 'en' ? (
                  <>
                    You owe <span className="tabular-nums font-bold">{formatRM(totalOwed)}</span>{' '}
                    across {activeGroupCount} active housemate groups
                  </>
                ) : (
                  <>
                    Anda berhutang{' '}
                    <span className="tabular-nums font-bold">{formatRM(totalOwed)}</span> di{' '}
                    {activeGroupCount} kumpulan rakan serumah aktif
                  </>
                )}
              </p>
            ) : (
              <p className="text-sm font-semibold text-on-secondary-fixed">
                {lang === 'en'
                  ? 'All housemate group bills are settled for now!'
                  : 'Semua bil kumpulan rakan serumah telah selesai buat masa ini!'}
              </p>
            )}
          </div>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('groups')}
          className="min-h-[44px] px-4 rounded-xl bg-secondary-container text-on-secondary-fixed text-sm font-semibold inline-flex items-center justify-center gap-1.5 hover:opacity-90 active:scale-95 transition-all duration-200 shrink-0 whitespace-nowrap"
        >
          <span>{t(lang, 'view_groups')}</span>
          <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
        </button>
      </section>

      {/* Bottom: Recent Expenses */}
      <section className="glass-card rounded-xl p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-[18px] leading-6 font-semibold text-on-surface">
            {t(lang, 'recent_expenses')}
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('expenses')}
            className="min-h-[44px] px-2 inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline whitespace-nowrap shrink-0"
          >
            <span>{t(lang, 'see_all')}</span>
            <span className="material-symbols-outlined text-[18px]">chevron_right</span>
          </button>
        </div>

        {recentExpenses.length === 0 ? (
          <div className="py-8 text-center flex flex-col items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-surface-container-low text-primary flex items-center justify-center">
              <span className="material-symbols-outlined text-[24px]">receipt_long</span>
            </div>
            <p className="text-sm font-medium text-on-surface-variant">
              {lang === 'en'
                ? 'No expenses logged yet this month.'
                : 'Tiada perbelanjaan direkodkan lagi bulan ini.'}
            </p>
            <button
              type="button"
              onClick={onOpenQuickAdd}
              className="min-h-[40px] px-4 rounded-xl bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container transition-all inline-flex items-center gap-1.5"
            >
              <span className="material-symbols-outlined text-[18px]">add</span>
              <span>{t(lang, 'quick_add')}</span>
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            {recentExpenses.slice(0, 4).map((expense) => {
              const visual = getCategoryVisual(expense.category);
              return (
                <div
                  key={expense.id}
                  className="min-h-[52px] flex items-center justify-between p-2.5 rounded-xl hover:bg-surface-container/50 transition-colors gap-3"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${visual.bg}`}
                    >
                      <span className="material-symbols-outlined text-[20px]">{visual.icon}</span>
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-on-surface truncate">
                        {expense.description}
                      </p>
                      <p className="text-xs text-on-surface-variant truncate">
                        {expense.dateLabel} · {expense.paymentMethod}
                      </p>
                    </div>
                  </div>
                  <span className="text-sm font-semibold text-danger tabular-nums whitespace-nowrap shrink-0">
                    -{formatRM(expense.amount)}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </>
  );
};
