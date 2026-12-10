import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowRight,
  Calendar,
  ChevronRight,
  Info,
  Lightbulb,
  PiggyBank,
  Plus,
  Receipt,
  Repeat,
  Rocket,
  ShieldCheck,
  Target,
  TrendingDown,
  TrendingUp,
  Users,
} from 'lucide-react';
import { t, translateCategory } from '../i18n';
import {
  formatCampusName,
  formatCycleLabel,
  formatExpenseDisplayDate,
  formatRM,
  formatShortWeekdayDay,
  formatWeeklyDateRange,
  getDynamicGreeting,
  normalizeCategoryName,
  pickSmartMoneyTip,
  type SmartMoneyTipResult,
  type WeeklySummary,
} from '../store';
import type {
  AppAlert,
  BudgetCycleMode,
  CategoryBudget,
  Expense,
  Language,
  NavTab,
  SavingsGoal,
} from '../types';
import { CategoryIcon } from './CategoryIcon';
import { MonthSelector } from './MonthSelector';

interface DashboardViewProps {
  lang: Language;
  firstName: string;
  campus: string;
  now: Date;
  todayMonthKey: string;
  selectedMonthKey: string;
  cycleMode: BudgetCycleMode;
  paydayDay: number;
  isCurrentMonth: boolean;
  isPastMonth: boolean;
  hasPeriodRecords: boolean;
  onboardingCompleted: boolean;
  budgetLimitsEnabled?: boolean;
  dailySafeToSpendEnabled?: boolean;
  carryOverEnabled?: boolean;
  dailySafeToSpend: number;
  leftToday: number;
  daysInMonth?: number;
  daysElapsed?: number;
  daysLeft: number;
  daysRemainingAfterToday?: number;
  monthProgressPct: number;
  totalIncome: number;
  totalCommitments: number;
  totalSpent: number;
  remaining: number;
  carryOverAmount: number;
  totalOwed: number;
  activeGroupCount: number;
  categories: CategoryBudget[];
  categoryTotals: Record<string, number>;
  savingsGoals: SavingsGoal[];
  recentExpenses: Expense[];
  weeklySummary: WeeklySummary;
  alerts: AppAlert[];
  smartTip?: SmartMoneyTipResult;
  onCycleSmartTip?: () => void;
  onShiftMonth: (delta: number) => void;
  onNavigate: (tab: NavTab) => void;
  onOpenQuickAdd: () => void;
  onOpenOnboarding: () => void;
  onBackToCurrentMonth: () => void;
}

const WEEKDAY_SHORT_EN = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const WEEKDAY_SHORT_BM = ['Isn', 'Sel', 'Rab', 'Kha', 'Jum', 'Sab', 'Ahd'];

export const DashboardView: React.FC<DashboardViewProps> = ({
  lang,
  firstName,
  campus,
  now,
  todayMonthKey,
  selectedMonthKey,
  cycleMode,
  paydayDay,
  isCurrentMonth,
  isPastMonth,
  hasPeriodRecords,
  onboardingCompleted,
  budgetLimitsEnabled = true,
  dailySafeToSpendEnabled = true,
  carryOverEnabled = false,
  daysInMonth = 30,
  daysElapsed = 1,
  daysLeft,
  daysRemainingAfterToday,
  monthProgressPct,
  totalIncome,
  totalCommitments,
  totalSpent,
  remaining,
  carryOverAmount,
  totalOwed,
  activeGroupCount,
  categories,
  categoryTotals,
  savingsGoals,
  recentExpenses,
  weeklySummary,
  alerts,
  smartTip,
  onCycleSmartTip,
  onShiftMonth,
  onNavigate,
  onOpenQuickAdd,
  onOpenOnboarding,
  onBackToCurrentMonth,
}) => {
  const [selectedBarIdx, setSelectedBarIdx] = useState<number | null>(null);

  const activeTip =
    smartTip ??
    pickSmartMoneyTip({
      now,
      topCategoryName: weeklySummary.topCategory?.name ?? null,
      totalOwed,
      hasSavingsGoals: savingsGoals.length > 0,
      remaining,
    });

  const displayCampus = formatCampusName(campus) || 'UiTM Kota Kinabalu';
  const isFutureMonth = !isCurrentMonth && !isPastMonth;
  const isEmptyPastMonth = isPastMonth && !hasPeriodRecords;
  const selectedPeriodLabel = formatCycleLabel(selectedMonthKey, cycleMode, paydayDay, lang);
  const calendarDaysRemaining = daysRemainingAfterToday ?? Math.max(0, daysLeft - 1);

  // Highlighted "Safe to spend today": balance / days left (hidden on past & future months)
  const effectiveDaysDivisor = Math.max(1, daysLeft);
  const safeToSpendToday = Math.max(0, remaining) / effectiveDaysDivisor;

  // Progress bar values strictly per selected month state
  const progressWidthPct = isPastMonth ? 100 : isFutureMonth ? 0 : monthProgressPct;
  const progressStatusLabel = isPastMonth
    ? `${t(lang, 'completed')} (${daysInMonth}/${daysInMonth} ${t(lang, 'days_label')})`
    : isFutureMonth
      ? t(lang, 'not_started_yet')
      : lang === 'bm'
        ? `${t(lang, 'day_label')} ${daysElapsed}/${daysInMonth} · ${calendarDaysRemaining} ${t(lang, 'days_left_short')}`
        : `${t(lang, 'day_label')} ${daysElapsed}/${daysInMonth} · ${calendarDaysRemaining} ${
            calendarDaysRemaining === 1 ? 'day left' : 'days left'
          }`;

  const budgetedCategories = categories.filter(
    (c) => c.monthlyBudget > 0 || (categoryTotals[c.name] ?? 0) > 0,
  );

  // Weekly Summary bar chart preparation
  const weekRangeLabel = formatWeeklyDateRange(
    weeklySummary.thisWeekStartKey,
    weeklySummary.thisWeekEndKey,
    lang,
  );
  const weekdayLabels = lang === 'bm' ? WEEKDAY_SHORT_BM : WEEKDAY_SHORT_EN;
  const dailyBars = weeklySummary.dailyBars ?? [];
  const maxBarAmount = Math.max(...dailyBars.map((b) => b.amount), 1);
  const hasWeeklyExpenses = weeklySummary.thisWeekCount > 0 && weeklySummary.thisWeekSpent > 0;
  const topCatObj = weeklySummary.topCategory
    ? categories.find((c) => c.name === weeklySummary.topCategory?.name)
    : undefined;

  const activeBar =
    selectedBarIdx !== null ? dailyBars[selectedBarIdx] ?? null : null;

  return (
    <>
      {/* Greeting Header — campus ONLY (no month duplicate) */}
      <section className="flex flex-col gap-1 min-w-0">
        <h1 className="text-[24px] sm:text-[28px] leading-tight tracking-[-0.015em] font-bold text-on-surface break-words">
          {getDynamicGreeting(lang, now)}, {firstName}
        </h1>
        <p className="text-sm text-on-surface-variant truncate">{displayCampus}</p>
      </section>

      {/* Month Selector — shown once only */}
      <MonthSelector
        lang={lang}
        todayMonthKey={todayMonthKey}
        selectedMonthKey={selectedMonthKey}
        cycleMode={cycleMode}
        paydayDay={paydayDay}
        onShiftMonth={onShiftMonth}
        onBackToCurrentMonth={onBackToCurrentMonth}
      />

      {/* Empty Past Month Notice — clearly tells user nothing was saved for this past month */}
      {isEmptyPastMonth && (
        <section
          role="status"
          className="glass-card rounded-2xl p-4 sm:p-5 border border-outline-variant/45 bg-surface-container-low/75 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5"
        >
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-surface-container-high text-on-surface-variant flex items-center justify-center shrink-0">
              <Calendar size={19} />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-bold text-on-surface break-words">
                {lang === 'bm'
                  ? `Tiada rekod disimpan untuk ${selectedPeriodLabel}`
                  : `No records saved for ${selectedPeriodLabel}`}
              </h2>
              <p className="text-xs sm:text-sm text-on-surface-variant mt-0.5 leading-relaxed">
                {lang === 'bm'
                  ? 'Anda tidak menyimpan sebarang perbelanjaan, pendapatan, atau bil dalam tempoh ini.'
                  : 'You did not save any expenses, income, or bills during this past period.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onBackToCurrentMonth}
            className="min-h-[44px] px-4 rounded-xl bg-primary-fixed/60 text-on-primary-fixed-variant text-xs sm:text-sm font-semibold hover:bg-primary-fixed transition-colors whitespace-nowrap shrink-0"
          >
            {t(lang, 'back_to_this_month')}
          </button>
        </section>
      )}

      {/* Onboarding Banner only on active current period */}
      {isCurrentMonth && !onboardingCompleted && totalIncome === 0 && (
        <section className="glass-card rounded-2xl p-4 sm:p-5 border border-primary/25 bg-primary-fixed/25 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-primary text-on-primary flex items-center justify-center shrink-0 shadow-sm">
              <Rocket size={20} />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-bold text-on-surface">
                {lang === 'en'
                  ? 'Set up your monthly allowance to start tracking'
                  : 'Tetapkan elaun bulanan anda untuk mula menjejak'}
              </h2>
              <p className="text-sm text-on-surface-variant mt-1 leading-relaxed">
                {lang === 'en'
                  ? 'Enter your PTPTN, JPA, MARA, or family allowance in RM to see your daily safe-to-spend pace.'
                  : 'Masukkan elaun PTPTN, JPA, MARA atau keluarga dalam RM untuk kira had selamat harian.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenOnboarding}
            className="min-h-[44px] px-4 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container transition-all whitespace-nowrap shadow-sm shrink-0"
          >
            {lang === 'en' ? 'Quick Setup (15s)' : 'Tetapan Pantas (15s)'}
          </button>
        </section>
      )}

      {/* In-App Alerts */}
      {alerts.length > 0 && (
        <section className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {alerts.slice(0, 2).map((al) => (
            <button
              key={al.id}
              type="button"
              onClick={() => al.actionTab && onNavigate(al.actionTab)}
              className={`glass-card rounded-2xl p-4 text-left flex items-start gap-3 border transition-all hover:opacity-95 min-w-0 ${
                al.tone === 'danger'
                  ? 'border-danger/35 bg-error-container/40'
                  : al.tone === 'warning'
                    ? 'border-warning/35 bg-secondary-fixed/40'
                    : 'border-primary/25 bg-primary-fixed/20'
              }`}
            >
              <div
                className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                  al.tone === 'danger'
                    ? 'bg-danger/15 text-danger'
                    : al.tone === 'warning'
                      ? 'bg-warning/20 text-warning'
                      : 'bg-primary/15 text-primary'
                }`}
              >
                {al.tone === 'info' ? <Info size={18} /> : <AlertTriangle size={18} />}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold text-on-surface break-words">{al.title}</p>
                <p className="text-xs sm:text-sm text-on-surface-variant mt-0.5 leading-snug break-words">
                  {al.message}
                </p>
              </div>
            </button>
          ))}
        </section>
      )}

      {/* ONE Big Hero Balance Card */}
      <section className="glass-card rounded-2xl p-5 sm:p-6 flex flex-col gap-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <span className="text-xs font-semibold uppercase tracking-wider text-on-surface-variant">
              {t(lang, 'remaining')}
            </span>
            <div className="mt-1">
              <span
                className={`text-[34px] sm:text-[40px] leading-tight tracking-[-0.02em] font-bold tabular-nums break-words ${
                  remaining < 0 ? 'text-danger' : 'text-on-surface'
                }`}
              >
                {formatRM(remaining)}
              </span>
            </div>
          </div>

          <div className="text-left sm:text-right shrink-0">
            <span className="text-xs font-semibold text-on-surface-variant block">
              {t(lang, 'spent_this_period')}
            </span>
            <span className="text-base sm:text-lg font-bold text-on-surface tabular-nums">
              {formatRM(totalSpent)}
            </span>
          </div>
        </div>

        {/* Highlighted "Safe to spend today" row — ONLY on current month when enabled */}
        {isCurrentMonth && dailySafeToSpendEnabled && (
          <div className="rounded-xl px-4 py-3 bg-primary-fixed/45 border border-primary/25 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-primary text-on-primary flex items-center justify-center shrink-0">
                <ShieldCheck size={16} />
              </div>
              <span className="text-sm font-semibold text-on-surface truncate">
                {t(lang, 'safe_to_spend_today')}
              </span>
            </div>
            <span className="text-base font-bold text-primary tabular-nums whitespace-nowrap shrink-0">
              {formatRM(safeToSpendToday)}
            </span>
          </div>
        )}

        {/* Carry-over row ONLY if carry-over enabled & positive */}
        {carryOverEnabled && carryOverAmount > 0 && (
          <div className="rounded-xl px-4 py-2.5 bg-success/10 border border-success/25 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-sm text-on-surface-variant min-w-0">
              <PiggyBank size={16} className="text-success shrink-0" />
              <span className="truncate">{t(lang, 'carry_over_label')}</span>
            </div>
            <span className="text-sm font-bold text-success tabular-nums whitespace-nowrap shrink-0">
              +{formatRM(carryOverAmount)}
            </span>
          </div>
        )}

        {/* Month Progress */}
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="text-xs font-semibold text-on-surface-variant">
              {cycleMode === 'payday'
                ? lang === 'bm'
                  ? 'Kemajuan kitaran'
                  : 'Cycle progress'
                : t(lang, 'month_progress')}
            </span>
            <span className="text-xs font-semibold text-on-surface tabular-nums">
              {progressStatusLabel}
            </span>
          </div>
          <div className="w-full h-2.5 rounded-full bg-surface-container-high overflow-hidden">
            <div
              className="h-full rounded-full bg-primary transition-all duration-500"
              style={{ width: `${progressWidthPct}%` }}
            />
          </div>
        </div>
      </section>

      {/* 2-Column Grid with ONLY Income & Commitments */}
      <section className="grid grid-cols-2 gap-3 sm:gap-4">
        <button
          type="button"
          onClick={() => onNavigate('profile')}
          className="glass-card rounded-2xl p-4 flex flex-col justify-between gap-2.5 text-left hover:opacity-95 active:scale-[0.99] transition-all min-w-0 min-h-[96px]"
        >
          <div className="flex items-center justify-between gap-2 w-full">
            <span className="text-xs sm:text-sm font-semibold text-on-surface-variant truncate">
              {t(lang, 'income')}
            </span>
            <div className="w-8 h-8 rounded-xl bg-success/15 text-success flex items-center justify-center shrink-0">
              <ArrowDownRight size={17} />
            </div>
          </div>
          <span className="text-[18px] sm:text-[20px] leading-6 font-bold text-on-surface tabular-nums truncate">
            {formatRM(totalIncome)}
          </span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('profile')}
          className="glass-card rounded-2xl p-4 flex flex-col justify-between gap-2.5 text-left hover:opacity-95 active:scale-[0.99] transition-all min-w-0 min-h-[96px]"
        >
          <div className="flex items-center justify-between gap-2 w-full">
            <span className="text-xs sm:text-sm font-semibold text-on-surface-variant truncate">
              {t(lang, 'commitments')}
            </span>
            <div className="w-8 h-8 rounded-xl bg-surface-container-high text-on-surface-variant flex items-center justify-center shrink-0">
              <Repeat size={16} />
            </div>
          </div>
          <span className="text-[18px] sm:text-[20px] leading-6 font-bold text-on-surface tabular-nums truncate">
            {formatRM(totalCommitments)}
          </span>
        </button>
      </section>

      {/* Weekly Summary — Compact Bar Chart + Prominent View Expenses Link */}
      <section
        aria-label={lang === 'bm' ? 'Ringkasan Mingguan' : 'Weekly Summary'}
        className="glass-card rounded-2xl p-5 sm:p-6 flex flex-col gap-4"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-base sm:text-[18px] leading-6 font-bold text-on-surface">
              {lang === 'bm' ? 'Ringkasan Mingguan' : 'Weekly Summary'}
            </h2>
            <p className="text-xs text-on-surface-variant mt-0.5 tabular-nums">
              {weekRangeLabel}
            </p>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('expenses')}
            className="min-h-[44px] px-3 rounded-xl bg-primary-fixed/40 text-primary text-xs sm:text-sm font-semibold hover:bg-primary-fixed/70 inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors"
          >
            <span>{t(lang, 'view_expenses')}</span>
            <ChevronRight size={15} />
          </button>
        </div>

        {/* Summary KPI Strip */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-surface-container-low/75 px-3.5 py-2.5 border border-outline-variant/25">
          <div>
            <span className="text-[11px] font-semibold text-on-surface-variant block">
              {lang === 'bm' ? 'Jumlah minggu ini' : 'Week total'}
            </span>
            <span className="text-base font-bold text-on-surface tabular-nums">
              {formatRM(weeklySummary.thisWeekSpent)}
            </span>
          </div>

          <div className="flex items-center gap-2 text-xs text-on-surface-variant">
            {weeklySummary.deltaAmount < 0 ? (
              <span className="inline-flex items-center gap-1 text-success font-semibold tabular-nums">
                <TrendingDown size={14} />
                {formatRM(Math.abs(weeklySummary.deltaAmount))}{' '}
                {lang === 'bm' ? 'kurang drpd minggu lalu' : 'less vs last wk'}
              </span>
            ) : weeklySummary.deltaAmount > 0 ? (
              <span className="inline-flex items-center gap-1 text-warning font-semibold tabular-nums">
                <TrendingUp size={14} />
                +{formatRM(weeklySummary.deltaAmount)}{' '}
                {lang === 'bm' ? 'berbanding minggu lalu' : 'vs last wk'}
              </span>
            ) : topCatObj || weeklySummary.topCategory ? (
              <span className="font-medium text-on-surface-variant">
                {lang === 'bm' ? 'Tertinggi:' : 'Top:'}{' '}
                <strong className="text-on-surface">
                  {translateCategory(
                    lang,
                    weeklySummary.topCategory!.name,
                    topCatObj?.nameBm,
                  )}
                </strong>
              </span>
            ) : null}
          </div>
        </div>

        {/* Compact Mon–Sun Bar Chart or Empty State */}
        {!hasWeeklyExpenses ? (
          <div className="py-5 px-4 rounded-xl bg-surface-container-low/55 border border-dashed border-outline-variant/50 text-center flex flex-col items-center gap-2">
            <Calendar size={20} className="text-primary" />
            <p className="text-sm font-semibold text-on-surface">
              {lang === 'bm'
                ? 'Tiada perbelanjaan dalam minggu ini'
                : 'No expenses logged for this week'}
            </p>
            <p className="text-xs text-on-surface-variant">
              {lang === 'bm'
                ? `Tempoh: ${weekRangeLabel}`
                : `Window: ${weekRangeLabel}`}
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            {activeBar && (
              <div className="flex items-center justify-between text-xs px-2 py-1.5 rounded-lg bg-surface-container-low text-on-surface tabular-nums">
                <span className="font-semibold">
                  {formatShortWeekdayDay(activeBar.dateKey, lang)}
                </span>
                <span className="font-bold text-primary">{formatRM(activeBar.amount)}</span>
              </div>
            )}

            <div className="grid grid-cols-7 gap-1.5 items-end h-28 pt-3 px-1">
              {dailyBars.map((bar, idx) => {
                const heightPct =
                  bar.amount > 0
                    ? Math.max(12, Math.round((bar.amount / maxBarAmount) * 100))
                    : 6;
                const isActiveBar = selectedBarIdx === idx;
                return (
                  <button
                    key={bar.dateKey}
                    type="button"
                    onClick={() => setSelectedBarIdx((prev) => (prev === idx ? null : idx))}
                    aria-label={`${formatShortWeekdayDay(bar.dateKey, lang)}: ${formatRM(bar.amount)}`}
                    className="h-full flex flex-col items-center justify-end gap-1.5 min-w-0 focus:outline-none group"
                  >
                    <div className="w-full flex-1 flex items-end justify-center">
                      <span
                        style={{ height: `${heightPct}%` }}
                        className={`w-full max-w-[26px] rounded-t-lg transition-all ${
                          bar.amount <= 0
                            ? 'bg-surface-container-high/55'
                            : isActiveBar || bar.isToday
                              ? 'bg-primary shadow-sm'
                              : 'bg-primary/65 group-hover:bg-primary'
                        }`}
                      />
                    </div>
                    <span
                      className={`text-[11px] leading-none ${
                        bar.isToday || isActiveBar
                          ? 'text-primary font-bold'
                          : 'text-on-surface-variant font-medium'
                      }`}
                    >
                      {weekdayLabels[idx] ?? ''}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* Category Budgets Progress Bars (Optional via Settings) */}
      {budgetLimitsEnabled && (
        <section className="glass-card rounded-2xl p-5 sm:p-6 flex flex-col gap-4">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <h2 className="text-base sm:text-[18px] leading-6 font-bold text-on-surface">
                {lang === 'bm' ? 'Bajet Kategori' : 'Category Budgets'}
              </h2>
              <p className="text-xs text-on-surface-variant mt-0.5">
                {lang === 'bm'
                  ? 'Pantau had perbelanjaan kategori'
                  : 'Track spending against category limits'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('profile')}
              className="min-h-[44px] px-2 text-xs sm:text-sm font-semibold text-primary hover:underline whitespace-nowrap shrink-0"
            >
              {lang === 'bm' ? 'Urus Bajet' : 'Edit Limits'}
            </button>
          </div>

          {budgetedCategories.length === 0 ? (
            <div className="py-6 px-4 rounded-xl bg-surface-container-low/60 border border-dashed border-outline-variant/60 text-center flex flex-col items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-primary-fixed/60 text-primary flex items-center justify-center">
                <Target size={20} />
              </div>
              <p className="text-sm font-semibold text-on-surface">
                {lang === 'bm'
                  ? 'Belum ada had bajet kategori ditetapkan'
                  : 'No category budget limits set yet'}
              </p>
              <p className="text-xs sm:text-sm text-on-surface-variant max-w-md">
                {lang === 'bm'
                  ? 'Tetapkan had untuk Makan, Pengangkutan, atau Sewa dalam Tetapan.'
                  : 'Set limits for Makan, Transport, or Sewa in Settings, or log an expense.'}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => onNavigate('profile')}
                  className="min-h-[44px] px-4 rounded-xl bg-surface-container-low border border-outline-variant/60 text-primary text-xs font-semibold hover:bg-surface-container"
                >
                  {lang === 'bm' ? 'Tetapkan Had Bajet' : 'Set Budget Limits'}
                </button>
                <button
                  type="button"
                  onClick={onOpenQuickAdd}
                  className="min-h-[44px] px-4 rounded-xl bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container inline-flex items-center gap-1.5"
                >
                  <Plus size={14} />
                  <span>{t(lang, 'quick_add')}</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {budgetedCategories.map((cat) => {
                const spentAmt = categoryTotals[cat.name] ?? 0;
                const limit = cat.monthlyBudget;
                const pct = limit > 0 ? Math.min(100, Math.round((spentAmt / limit) * 100)) : 0;
                const barColor =
                  limit <= 0
                    ? 'bg-primary'
                    : spentAmt >= limit
                      ? 'bg-danger'
                      : pct >= 70
                        ? 'bg-warning'
                        : 'bg-success';
                return (
                  <div
                    key={cat.id}
                    className="p-3.5 rounded-xl bg-surface-container-lowest/75 border border-outline-variant/30 flex flex-col gap-2 min-w-0"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs sm:text-sm">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-7 h-7 rounded-lg flex items-center justify-center text-white shrink-0"
                          style={{ backgroundColor: cat.color || '#00685f' }}
                        >
                          <CategoryIcon icon={cat.icon} size={14} />
                        </span>
                        <span className="font-semibold text-on-surface truncate">
                          {translateCategory(lang, cat.name, cat.nameBm)}
                        </span>
                      </div>
                      <span className="font-semibold tabular-nums text-on-surface shrink-0">
                        {formatRM(spentAmt)}
                        {limit > 0 ? ` / ${formatRM(limit)}` : ''}
                      </span>
                    </div>
                    {limit > 0 && (
                      <div className="w-full h-2 rounded-full bg-surface-container-high overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${barColor}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Savings Goals Preview (if user created any) */}
      {savingsGoals.length > 0 && (
        <section className="glass-card rounded-2xl p-5 sm:p-6 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Target size={18} className="text-primary shrink-0" />
              <h2 className="text-base sm:text-[18px] leading-6 font-bold text-on-surface truncate">
                {t(lang, 'savings_goal')}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('profile')}
              className="min-h-[44px] px-2 text-xs sm:text-sm font-semibold text-primary hover:underline whitespace-nowrap shrink-0"
            >
              {lang === 'bm' ? 'Urus Tabung' : 'Manage Goals'}
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {savingsGoals.slice(0, 4).map((g) => {
              const pct =
                g.targetAmount > 0
                  ? Math.min(100, Math.round((g.currentAmount / g.targetAmount) * 100))
                  : 0;
              return (
                <div
                  key={g.id}
                  className="p-3.5 rounded-xl bg-surface-container-lowest/75 border border-outline-variant/30 flex flex-col gap-2 min-w-0"
                >
                  <div className="flex items-center justify-between text-xs sm:text-sm font-semibold gap-2">
                    <span className="text-on-surface truncate">{g.title}</span>
                    <span className="text-primary tabular-nums shrink-0">{pct}%</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-surface-container-high overflow-hidden">
                    <div className="h-full rounded-full bg-success" style={{ width: `${pct}%` }} />
                  </div>
                  <div className="flex items-center justify-between text-xs text-on-surface-variant tabular-nums">
                    <span>
                      {formatRM(g.currentAmount)} / {formatRM(g.targetAmount)}
                    </span>
                    {g.targetDateKey && <span>{g.targetDateKey}</span>}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Split Bill Banner */}
      <section className="glass-card rounded-2xl p-4 sm:p-5 bg-secondary-fixed/50 border border-secondary-container/40 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-secondary-container/30 text-on-secondary-container flex items-center justify-center shrink-0">
            <Users size={20} />
          </div>
          <div className="min-w-0">
            {totalOwed > 0 ? (
              <p className="text-sm font-semibold text-on-secondary-fixed break-words">
                {lang === 'en' ? (
                  <>
                    Unsettled group splits:{' '}
                    <span className="tabular-nums font-bold">{formatRM(totalOwed)}</span> across{' '}
                    {activeGroupCount} {activeGroupCount === 1 ? 'group' : 'groups'}
                  </>
                ) : (
                  <>
                    Bil kongsi belum selesai:{' '}
                    <span className="tabular-nums font-bold">{formatRM(totalOwed)}</span> di{' '}
                    {activeGroupCount} kumpulan
                  </>
                )}
              </p>
            ) : (
              <p className="text-sm font-semibold text-on-secondary-fixed break-words">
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
          className="min-h-[44px] px-4 rounded-xl bg-secondary-container text-on-secondary-fixed text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 hover:opacity-90 shrink-0 whitespace-nowrap"
        >
          <span>{t(lang, 'view_groups')}</span>
          <ArrowRight size={15} />
        </button>
      </section>

      {/* Mobile Smart Tip */}
      <section className="md:hidden glass-card rounded-2xl p-4 bg-primary-fixed/20 transition-colors flex flex-col gap-2">
        <button
          type="button"
          onClick={onCycleSmartTip}
          className="text-left flex flex-col gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-lg"
        >
          <div key={activeTip.id || activeTip.topicEn} className="smart-tip-enter flex flex-col gap-1.5">
            <div className="flex items-center gap-1.5 text-primary min-w-0">
              <Lightbulb size={16} className="shrink-0" />
              <span className="text-xs font-semibold truncate">
                {t(lang, 'semester_tip')} · {lang === 'bm' ? activeTip.topicBm : activeTip.topicEn}
              </span>
            </div>
            <p className="text-sm text-on-surface-variant leading-relaxed">
              {lang === 'bm' ? activeTip.textBm : activeTip.textEn}
            </p>
          </div>
        </button>
        {activeTip.actionTab && (activeTip.actionLabelEn || activeTip.actionLabelBm) && (
          <button
            type="button"
            onClick={() => onNavigate(activeTip.actionTab!)}
            className="self-start min-h-[36px] text-xs sm:text-sm font-semibold text-primary hover:underline inline-flex items-center gap-0.5 whitespace-nowrap"
          >
            <span>{lang === 'bm' ? activeTip.actionLabelBm : activeTip.actionLabelEn}</span>
            <ChevronRight size={14} />
          </button>
        )}
      </section>

      {/* Recent Expenses */}
      <section className="glass-card rounded-2xl p-5 sm:p-6">
        <div className="flex items-center justify-between mb-3 gap-2">
          <h2 className="text-base sm:text-[18px] leading-6 font-bold text-on-surface truncate">
            {t(lang, 'recent_expenses')}
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('expenses')}
            className="min-h-[44px] px-2 inline-flex items-center gap-1 text-xs sm:text-sm font-semibold text-primary hover:underline whitespace-nowrap shrink-0"
          >
            <span>{t(lang, 'see_all')}</span>
            <ChevronRight size={16} />
          </button>
        </div>

        {recentExpenses.length === 0 ? (
          <div className="py-7 text-center flex flex-col items-center gap-2.5">
            <div className="w-12 h-12 rounded-2xl bg-surface-container-low text-primary flex items-center justify-center">
              <Receipt size={22} />
            </div>
            <p className="text-sm font-semibold text-on-surface">
              {isEmptyPastMonth
                ? lang === 'bm'
                  ? `Tiada rekod disimpan untuk ${selectedPeriodLabel}`
                  : `No records saved for ${selectedPeriodLabel}`
                : isFutureMonth
                  ? lang === 'bm'
                    ? `Tiada rekod lagi untuk ${selectedPeriodLabel}`
                    : `No records yet for ${selectedPeriodLabel}`
                  : lang === 'en'
                    ? 'No expenses logged yet'
                    : 'Tiada perbelanjaan direkodkan lagi'}
            </p>
            <p className="text-xs sm:text-sm text-on-surface-variant max-w-sm">
              {isEmptyPastMonth
                ? lang === 'bm'
                  ? 'Tiada perbelanjaan atau transaksi direkodkan pada bulan lepas ini.'
                  : 'No expenses or transactions were saved in this previous period.'
                : lang === 'en'
                  ? 'Tap Add Expense to log your first meal, Grab ride, or bill in seconds.'
                  : 'Tekan Tambah Belanja untuk rekod makanan, tambang Grab, atau bil pertama anda.'}
            </p>
            {isEmptyPastMonth ? (
              <button
                type="button"
                onClick={onBackToCurrentMonth}
                className="mt-1 min-h-[44px] px-4 rounded-xl bg-primary-fixed/60 text-on-primary-fixed-variant text-xs sm:text-sm font-semibold hover:bg-primary-fixed inline-flex items-center gap-1.5"
              >
                <span>{t(lang, 'back_to_this_month')}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onOpenQuickAdd}
                className="mt-1 min-h-[44px] px-4 rounded-xl bg-primary text-on-primary text-xs sm:text-sm font-semibold hover:bg-primary-container inline-flex items-center gap-1.5"
              >
                <Plus size={16} />
                <span>{t(lang, 'quick_add')}</span>
              </button>
            )}
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            {recentExpenses.slice(0, 5).map((expense) => {
              const normalized = normalizeCategoryName(expense.category);
              const cat = categories.find((c) => c.name === normalized);
              return (
                <div
                  key={expense.id}
                  className="min-h-[56px] flex items-center justify-between p-2.5 rounded-xl hover:bg-surface-container/50 transition-colors gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 text-white"
                      style={{ backgroundColor: cat?.color || '#00685f' }}
                    >
                      <CategoryIcon icon={cat?.icon || 'tag'} size={18} />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-on-surface truncate">
                        {expense.description}
                      </p>
                      <p className="text-xs text-on-surface-variant truncate">
                        {translateCategory(lang, normalized, cat?.nameBm)} ·{' '}
                        {formatExpenseDisplayDate(expense, now, lang)}
                      </p>
                    </div>
                  </div>
                  <span className="text-sm font-bold text-danger tabular-nums whitespace-nowrap shrink-0">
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
