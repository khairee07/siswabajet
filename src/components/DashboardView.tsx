import React from 'react';
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowRight,
  Award,
  Calendar,
  CheckCircle2,
  ChevronRight,
  Info,
  Leaf,
  Lightbulb,
  Minus,
  PiggyBank,
  Plus,
  Receipt,
  Repeat,
  Rocket,
  RotateCcw,
  ShoppingBag,
  Sparkles,
  Target,
  TrendingDown,
  TrendingUp,
  Users,
} from 'lucide-react';
import { t, translateCategory } from '../i18n';
import {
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

interface DashboardViewProps {
  lang: Language;
  firstName: string;
  campus: string;
  now: Date;
  selectedMonthKey: string;
  cycleMode: BudgetCycleMode;
  paydayDay: number;
  isCurrentMonth: boolean;
  isPastMonth: boolean;
  hasPeriodRecords: boolean;
  onboardingCompleted: boolean;
  budgetLimitsEnabled?: boolean;
  dailySafeToSpendEnabled?: boolean;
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
  onNavigate: (tab: NavTab) => void;
  onOpenQuickAdd: () => void;
  onOpenOnboarding: () => void;
  onBackToCurrentMonth: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  lang,
  firstName,
  campus,
  now,
  selectedMonthKey,
  cycleMode,
  paydayDay,
  isCurrentMonth,
  isPastMonth,
  hasPeriodRecords,
  onboardingCompleted,
  budgetLimitsEnabled = true,
  dailySafeToSpendEnabled = true,
  dailySafeToSpend,
  leftToday,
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
  onNavigate,
  onOpenQuickAdd,
  onOpenOnboarding,
  onBackToCurrentMonth,
}) => {
  const activeTip =
    smartTip ??
    pickSmartMoneyTip({
      now,
      topCategoryName: weeklySummary.topCategory?.name ?? null,
      totalOwed,
      hasSavingsGoals: savingsGoals.length > 0,
      remaining,
    });
  const calendarDaysRemaining = daysRemainingAfterToday ?? Math.max(0, daysLeft - 1);
  const isOnTrack = leftToday >= 0;
  const budgetedCategories = categories.filter(
    (c) => c.monthlyBudget > 0 || (categoryTotals[c.name] ?? 0) > 0,
  );
  const monthLabel = formatCycleLabel(selectedMonthKey, cycleMode, paydayDay, lang);
  const paydayCountdownLabel =
    cycleMode === 'payday'
      ? isCurrentMonth
        ? lang === 'bm'
          ? `${daysLeft} hari lagi ke hari gaji`
          : `${daysLeft} day${daysLeft === 1 ? '' : 's'} until payday`
        : isPastMonth
          ? lang === 'bm'
            ? 'Kitaran tamat'
            : 'Cycle ended'
          : lang === 'bm'
            ? `${daysLeft} hari dalam kitaran`
            : `${daysLeft} days in cycle`
      : null;

  const isEmptyPastPeriod = isPastMonth && !hasPeriodRecords;
  const backToCurrentLabel =
    cycleMode === 'payday'
      ? lang === 'bm'
        ? 'Kembali ke kitaran ini'
        : 'Back to this cycle'
      : lang === 'bm'
        ? 'Kembali ke Bulan Ini'
        : 'Back to This Month';

  return (
    <>
      {/* Greeting Header */}
      <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <h1 className="text-[28px] leading-9 tracking-[-0.015em] font-bold text-on-surface">
            {getDynamicGreeting(lang, now)}, {firstName}
          </h1>
          <p className="text-sm text-on-surface-variant mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
            <span>
              {monthLabel} · {campus}
            </span>
            {paydayCountdownLabel && !isEmptyPastPeriod && (
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-primary-fixed text-on-primary-fixed-variant text-[11px] font-semibold tabular-nums">
                {paydayCountdownLabel}
              </span>
            )}
            {carryOverAmount > 0 && !isEmptyPastPeriod && (
              <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-success/15 text-success text-[11px] font-semibold tabular-nums">
                +{formatRM(carryOverAmount)} {lang === 'bm' ? 'bawa hadapan' : 'carried over'}
              </span>
            )}
          </p>
        </div>
      </section>

      {isEmptyPastPeriod ? (
        <section className="glass-card rounded-2xl p-8 sm:p-10 text-center flex flex-col items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-surface-container-low text-primary flex items-center justify-center">
            <Calendar size={26} />
          </div>
          <div className="space-y-1.5 max-w-md">
            <h2 className="text-lg font-bold text-on-surface">
              {lang === 'bm'
                ? `Tiada rekod disimpan untuk ${monthLabel}`
                : `No saved records for ${monthLabel}`}
            </h2>
            <p className="text-xs sm:text-sm text-on-surface-variant leading-relaxed">
              {lang === 'bm'
                ? 'Tiada perbelanjaan, pendapatan sekali, atau bil kongsi yang direkodkan dalam tempoh lepas ini.'
                : 'No expenses, one-off income, or split bills were saved during this previous period.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={onBackToCurrentMonth}
              className="min-h-[44px] px-5 rounded-xl bg-primary text-on-primary text-xs sm:text-sm font-semibold hover:bg-primary-container inline-flex items-center gap-2 shadow-sm active:scale-[0.98]"
            >
              <RotateCcw size={15} />
              <span>{backToCurrentLabel}</span>
            </button>
            <button
              type="button"
              onClick={onOpenQuickAdd}
              className="min-h-[44px] px-4 rounded-xl bg-surface-container-low border border-outline-variant/60 text-primary text-xs sm:text-sm font-semibold hover:bg-surface-container inline-flex items-center gap-1.5 active:scale-[0.98]"
            >
              <Plus size={15} />
              <span>{t(lang, 'quick_add')}</span>
            </button>
          </div>
        </section>
      ) : (
        <>
          {/* Onboarding Banner only on active current period */}
          {isCurrentMonth && !onboardingCompleted && totalIncome === 0 && (
        <section className="glass-card rounded-2xl p-6 border border-primary/25 bg-primary-fixed/25 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="w-11 h-11 rounded-xl bg-primary text-on-primary flex items-center justify-center shrink-0 shadow-sm">
              <Rocket size={20} />
            </div>
            <div>
              <h2 className="text-base font-bold text-on-surface">
                {lang === 'en'
                  ? 'Set up your monthly allowance to start tracking'
                  : 'Tetapkan elaun bulanan anda untuk mula menjejak'}
              </h2>
              <p className="text-xs text-on-surface-variant mt-1 leading-relaxed max-w-xl">
                {lang === 'en'
                  ? 'Enter your PTPTN, JPA, MARA, or family allowance in RM so SiswaBajet can calculate your daily safe-to-spend balance automatically.'
                  : 'Masukkan elaun PTPTN, JPA, MARA atau keluarga anda dalam RM supaya SiswaBajet boleh mengira baki selamat dibelanja harian secara automatik.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenOnboarding}
            className="min-h-[42px] px-4 rounded-xl bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container transition-all whitespace-nowrap shadow-sm shrink-0"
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
              className={`glass-card rounded-xl p-4 text-left flex items-start gap-3 border transition-all hover:opacity-95 ${
                al.tone === 'danger'
                  ? 'border-danger/35 bg-error-container/40'
                  : al.tone === 'warning'
                    ? 'border-warning/35 bg-secondary-fixed/40'
                    : 'border-primary/25 bg-primary-fixed/20'
              }`}
            >
              <div
                className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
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
                <p className="text-xs font-bold text-on-surface">{al.title}</p>
                <p className="text-xs text-on-surface-variant mt-0.5 leading-snug">{al.message}</p>
              </div>
            </button>
          ))}
        </section>
      )}

      {/* Top Row: Bento Grid */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Hero Card: Daily Safe-to-Spend (when enabled) or Clean Cycle Balance */}
        <div className="lg:col-span-7 glass-card rounded-xl p-6 flex flex-col justify-between gap-6">
          {dailySafeToSpendEnabled ? (
            <>
              <div className="flex items-start justify-between gap-4">
                <div>
                  <span className="text-xs font-semibold text-on-surface-variant">
                    {t(lang, 'daily_safe')}
                  </span>
                  <div className="mt-1">
                    <span className="text-[38px] sm:text-[42px] leading-[48px] tracking-[-0.02em] font-bold text-on-surface tabular-nums">
                      {formatRM(dailySafeToSpend)}
                    </span>
                  </div>
                </div>

                <span
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold shrink-0 whitespace-nowrap ${
                    isOnTrack ? 'bg-success/15 text-success' : 'bg-warning/15 text-warning'
                  }`}
                >
                  {isOnTrack ? <CheckCircle2 size={14} /> : <AlertTriangle size={14} />}
                  <span>{isOnTrack ? t(lang, 'on_track') : t(lang, 'watch_pace')}</span>
                </span>
              </div>

              <div className="flex flex-col gap-4">
                <div className="flex items-center justify-between glass-card rounded-xl px-4 py-2.5 bg-surface-container-lowest/60">
                  <div className="flex items-center gap-2 text-on-surface-variant text-sm">
                    <Calendar size={16} className="text-primary" />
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
              </div>
            </>
          ) : (
            <>
              <div className="flex items-start justify-between gap-4">
                <div>
                  <span className="text-xs font-semibold text-on-surface-variant">
                    {totalIncome > 0 ? t(lang, 'remaining') : t(lang, 'spent')}
                  </span>
                  <div className="mt-1">
                    <span
                      className={`text-[38px] sm:text-[42px] leading-[48px] tracking-[-0.02em] font-bold tabular-nums ${
                        totalIncome > 0 && remaining < 0 ? 'text-danger' : 'text-on-surface'
                      }`}
                    >
                      {formatRM(totalIncome > 0 ? remaining : totalSpent)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between glass-card rounded-xl px-4 py-2.5 bg-surface-container-lowest/60">
                <div className="flex items-center gap-2 text-on-surface-variant text-sm">
                  <ShoppingBag size={16} className="text-primary" />
                  <span>
                    {totalIncome > 0
                      ? lang === 'bm'
                        ? 'Dibelanja tempoh ini'
                        : 'Spent this period'
                      : lang === 'bm'
                        ? 'Jumlah rekod tempoh ini'
                        : 'Total logged this period'}
                  </span>
                </div>
                <span className="text-sm font-semibold tabular-nums text-on-surface">
                  {formatRM(totalSpent)}
                </span>
              </div>
            </>
          )}

          <div>
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <span className="text-xs font-semibold text-on-surface-variant">
                {cycleMode === 'payday'
                  ? lang === 'bm'
                    ? 'Kemajuan kitaran gaji'
                    : 'Payday cycle progress'
                  : t(lang, 'month_progress')}
              </span>
              <span className="text-xs font-semibold text-on-surface tabular-nums">
                {!isCurrentMonth
                  ? isPastMonth
                    ? lang === 'bm'
                      ? `${daysInMonth}/${daysInMonth} hari · Tamat`
                      : `${daysInMonth}/${daysInMonth} days · Ended`
                    : lang === 'bm'
                      ? `0/${daysInMonth} hari`
                      : `0/${daysInMonth} days`
                  : cycleMode === 'payday'
                    ? lang === 'bm'
                      ? `Hari ${daysElapsed}/${daysInMonth} · ${daysLeft} hari ke gaji`
                      : `Day ${daysElapsed}/${daysInMonth} · ${daysLeft} ${daysLeft === 1 ? 'day' : 'days'} to payday`
                    : calendarDaysRemaining === 0
                      ? lang === 'bm'
                        ? `Hari ${daysElapsed}/${daysInMonth} · Hari terakhir`
                        : `Day ${daysElapsed}/${daysInMonth} · Last day`
                      : lang === 'bm'
                        ? `Hari ${daysElapsed}/${daysInMonth} · ${calendarDaysRemaining} hari lagi`
                        : `Day ${daysElapsed}/${daysInMonth} · ${calendarDaysRemaining} ${calendarDaysRemaining === 1 ? 'day' : 'days'} left`}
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

        {/* 2x2 Summary Cards */}
        <div className="lg:col-span-5 grid grid-cols-2 gap-4">
          <button
            type="button"
            onClick={() => onNavigate('profile')}
            className="glass-card rounded-xl p-4 flex flex-col justify-between gap-2 text-left hover:opacity-95 transition-all"
          >
            <div className="flex items-center justify-between w-full">
              <span className="text-xs font-semibold text-on-surface-variant">
                {t(lang, 'income')}
              </span>
              <div className="w-8 h-8 rounded-lg bg-success/15 text-success flex items-center justify-center shrink-0">
                <ArrowDownRight size={17} />
              </div>
            </div>
            <span className="text-[18px] leading-6 font-semibold text-on-surface tabular-nums">
              {formatRM(totalIncome)}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('profile')}
            className="glass-card rounded-xl p-4 flex flex-col justify-between gap-2 text-left hover:opacity-95 transition-all"
          >
            <div className="flex items-center justify-between w-full">
              <span className="text-xs font-semibold text-on-surface-variant">
                {t(lang, 'commitments')}
              </span>
              <div className="w-8 h-8 rounded-lg bg-surface-container-high text-on-surface-variant flex items-center justify-center shrink-0">
                <Repeat size={16} />
              </div>
            </div>
            <span className="text-[18px] leading-6 font-semibold text-on-surface tabular-nums">
              {formatRM(totalCommitments)}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('expenses')}
            className="glass-card rounded-xl p-4 flex flex-col justify-between gap-2 text-left hover:opacity-95 transition-all"
          >
            <div className="flex items-center justify-between w-full">
              <span className="text-xs font-semibold text-on-surface-variant">
                {t(lang, 'spent')}
              </span>
              <div className="w-8 h-8 rounded-lg bg-danger/15 text-danger flex items-center justify-center shrink-0">
                <ShoppingBag size={16} />
              </div>
            </div>
            <span className="text-[18px] leading-6 font-semibold text-on-surface tabular-nums">
              {formatRM(totalSpent)}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('insights')}
            className="glass-card rounded-xl p-4 flex flex-col justify-between gap-2 text-left hover:opacity-95 transition-all"
          >
            <div className="flex items-center justify-between w-full">
              <span className="text-xs font-semibold text-on-surface-variant">
                {t(lang, 'remaining')}
              </span>
              <div className="w-8 h-8 rounded-lg bg-primary/15 text-primary flex items-center justify-center shrink-0">
                <PiggyBank size={17} />
              </div>
            </div>
            <span
              className={`text-[18px] leading-6 font-semibold tabular-nums ${
                remaining >= 0 ? 'text-primary' : 'text-danger'
              }`}
            >
              {formatRM(remaining)}
            </span>
          </button>
        </div>
      </section>

      {/* Weekly Summary & No-Spend Streak */}
      {(() => {
        const weekRangeLabel = formatWeeklyDateRange(
          weeklySummary.thisWeekStartKey,
          weeklySummary.thisWeekEndKey,
          lang,
        );
        const topCatObj = weeklySummary.topCategory
          ? categories.find((c) => c.name === weeklySummary.topCategory?.name)
          : undefined;

        const vsLastWeekCopy =
          weeklySummary.lastWeekSpent === 0 && weeklySummary.thisWeekSpent === 0
            ? lang === 'bm'
              ? 'Minggu yang tenang — tiada belanja direkodkan lagi'
              : 'Quiet week so far — no expenses logged yet'
            : weeklySummary.lastWeekSpent === 0
              ? lang === 'bm'
                ? 'RM 0.00 minggu lalu · minggu baharu dijejak'
                : 'RM 0.00 last week · fresh week tracked'
              : weeklySummary.deltaAmount < 0
                ? lang === 'bm'
                  ? `${formatRM(Math.abs(weeklySummary.deltaAmount))} kurang drpd minggu lalu (${formatRM(weeklySummary.lastWeekSpent)})`
                  : `${formatRM(Math.abs(weeklySummary.deltaAmount))} less than last week (${formatRM(weeklySummary.lastWeekSpent)})`
                : weeklySummary.deltaAmount > 0
                  ? lang === 'bm'
                    ? `${formatRM(weeklySummary.deltaAmount)} lebih drpd minggu lalu (${formatRM(weeklySummary.lastWeekSpent)})`
                    : `${formatRM(weeklySummary.deltaAmount)} more than last week (${formatRM(weeklySummary.lastWeekSpent)})`
                  : lang === 'bm'
                    ? `Sama seperti minggu lalu (${formatRM(weeklySummary.lastWeekSpent)})`
                    : `Same pace as last week (${formatRM(weeklySummary.lastWeekSpent)})`;

        const streakSubtitle = !weeklySummary.hasTrackingHistory
          ? lang === 'bm'
            ? 'Rekod belanja bila-bila masa untuk mula'
            : 'Log an expense anytime to start tracking'
          : weeklySummary.noSpendStreak === 0
            ? lang === 'bm'
              ? `${weeklySummary.noSpendDaysThisWeek} hari tanpa belanja minggu ini · esok mula baharu`
              : `${weeklySummary.noSpendDaysThisWeek} no-spend ${weeklySummary.noSpendDaysThisWeek === 1 ? 'day' : 'days'} this week · fresh start tomorrow`
            : weeklySummary.noSpendStreak === 1
              ? lang === 'bm'
                ? `Hari tenang setakat ini · ${weeklySummary.noSpendDaysThisWeek} minggu ini`
                : `Calm day so far · ${weeklySummary.noSpendDaysThisWeek} this week`
              : lang === 'bm'
                ? `Rentak tenang · ${weeklySummary.noSpendDaysThisWeek}/${weeklySummary.elapsedDaysThisWeek} hari minggu ini`
                : `Steady streak · ${weeklySummary.noSpendDaysThisWeek}/${weeklySummary.elapsedDaysThisWeek} days this week`;

        return (
          <section
            aria-label={lang === 'bm' ? 'Ringkasan Mingguan' : 'Weekly Summary'}
            className="glass-card rounded-xl p-6 flex flex-col gap-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-[18px] leading-6 font-semibold text-on-surface">
                  {lang === 'bm' ? 'Ringkasan Mingguan' : 'Weekly Summary'}
                </h2>
                <p className="text-xs text-on-surface-variant mt-0.5">
                  {weekRangeLabel} · {lang === 'bm' ? 'Isnin–Ahad' : 'Mon–Sun'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('expenses')}
                className="text-xs font-semibold text-primary hover:underline whitespace-nowrap"
              >
                {lang === 'bm' ? 'Lihat Perbelanjaan' : 'View Expenses'}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              {/* Spent vs Last Week */}
              <div className="p-3.5 rounded-xl bg-surface-container-lowest/70 border border-outline-variant/30 flex flex-col justify-between gap-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-on-surface-variant">
                    {lang === 'bm' ? 'Belanja minggu ini' : 'Spent this week'}
                  </span>
                  <div
                    className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                      weeklySummary.deltaAmount < 0
                        ? 'bg-success/15 text-success'
                        : 'bg-primary/12 text-primary'
                    }`}
                  >
                    {weeklySummary.deltaAmount < 0 ? (
                      <TrendingDown size={15} />
                    ) : weeklySummary.deltaAmount > 0 ? (
                      <TrendingUp size={15} />
                    ) : (
                      <Minus size={15} />
                    )}
                  </div>
                </div>
                <div>
                  <p className="text-[18px] leading-6 font-bold text-on-surface tabular-nums">
                    {formatRM(weeklySummary.thisWeekSpent)}
                  </p>
                  <p className="text-[11px] text-on-surface-variant mt-1 leading-snug">
                    {vsLastWeekCopy}
                  </p>
                </div>
              </div>

              {/* Top Category */}
              <div className="p-3.5 rounded-xl bg-surface-container-lowest/70 border border-outline-variant/30 flex flex-col justify-between gap-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-on-surface-variant">
                    {lang === 'bm' ? 'Kategori tertinggi' : 'Top category'}
                  </span>
                  {weeklySummary.topCategory ? (
                    <span
                      className="w-7 h-7 rounded-lg flex items-center justify-center text-white shrink-0"
                      style={{ backgroundColor: topCatObj?.color || '#00685f' }}
                    >
                      <CategoryIcon icon={topCatObj?.icon || 'tag'} size={14} />
                    </span>
                  ) : (
                    <div className="w-7 h-7 rounded-lg bg-surface-container-high text-on-surface-variant flex items-center justify-center shrink-0">
                      <Sparkles size={14} />
                    </div>
                  )}
                </div>
                {weeklySummary.topCategory ? (
                  <div>
                    <p className="text-[16px] leading-6 font-bold text-on-surface truncate">
                      {translateCategory(
                        lang,
                        weeklySummary.topCategory.name,
                        topCatObj?.nameBm,
                      )}
                    </p>
                    <p className="text-[11px] text-on-surface-variant mt-1 tabular-nums">
                      {formatRM(weeklySummary.topCategory.amount)} ·{' '}
                      {weeklySummary.topCategory.count}{' '}
                      {lang === 'bm'
                        ? 'rekod'
                        : weeklySummary.topCategory.count === 1
                          ? 'entry'
                          : 'entries'}
                    </p>
                  </div>
                ) : (
                  <div>
                    <p className="text-[16px] leading-6 font-semibold text-on-surface">—</p>
                    <p className="text-[11px] text-on-surface-variant mt-1 leading-snug">
                      {lang === 'bm'
                        ? 'Belum ada kategori direkodkan minggu ini'
                        : 'No categories logged this week yet'}
                    </p>
                  </div>
                )}
              </div>

              {/* Best Day */}
              <div className="p-3.5 rounded-xl bg-surface-container-lowest/70 border border-outline-variant/30 flex flex-col justify-between gap-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-on-surface-variant">
                    {lang === 'bm' ? 'Hari terbaik' : 'Best day'}
                  </span>
                  <div className="w-7 h-7 rounded-lg bg-secondary-fixed text-on-secondary-fixed flex items-center justify-center shrink-0">
                    <Award size={15} />
                  </div>
                </div>
                {weeklySummary.bestDay ? (
                  <div>
                    <p className="text-[16px] leading-6 font-bold text-on-surface">
                      {formatShortWeekdayDay(weeklySummary.bestDay.dateKey, lang)}
                    </p>
                    <p className="text-[11px] text-on-surface-variant mt-1 tabular-nums leading-snug">
                      {weeklySummary.bestDay.amount === 0
                        ? lang === 'bm'
                          ? 'RM 0.00 dibelanja — hari paling tenang'
                          : 'RM 0.00 spent — lightest day so far'
                        : lang === 'bm'
                          ? `${formatRM(weeklySummary.bestDay.amount)} (paling rendah minggu ini)`
                          : `${formatRM(weeklySummary.bestDay.amount)} (lowest this week)`}
                    </p>
                  </div>
                ) : (
                  <div>
                    <p className="text-[16px] leading-6 font-semibold text-on-surface">—</p>
                    <p className="text-[11px] text-on-surface-variant mt-1 leading-snug">
                      {lang === 'bm'
                        ? 'Muncul selepas anda rekod belanja minggu ini'
                        : 'Appears once you log an expense this week'}
                    </p>
                  </div>
                )}
              </div>

              {/* No-Spend Day Streak */}
              <div className="p-3.5 rounded-xl bg-primary-fixed/30 border border-primary/20 flex flex-col justify-between gap-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-on-surface-variant">
                    {lang === 'bm' ? 'Rekod tanpa belanja' : 'No-spend streak'}
                  </span>
                  <div className="w-7 h-7 rounded-lg bg-success/15 text-success flex items-center justify-center shrink-0">
                    <Leaf size={15} />
                  </div>
                </div>
                <div>
                  <p className="text-[18px] leading-6 font-bold text-on-surface tabular-nums">
                    {weeklySummary.noSpendStreak}{' '}
                    {lang === 'bm'
                      ? 'hari'
                      : weeklySummary.noSpendStreak === 1
                        ? 'day'
                        : 'days'}
                  </p>
                  <p className="text-[11px] text-on-surface-variant mt-1 leading-snug">
                    {streakSubtitle}
                  </p>
                </div>
              </div>
            </div>
          </section>
        );
      })()}

      {/* Category Budgets Progress Bars (Optional via Settings) */}
      {budgetLimitsEnabled && (
        <section className="glass-card rounded-xl p-6 flex flex-col gap-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-[18px] leading-6 font-semibold text-on-surface">
                {lang === 'bm' ? 'Bajet Kategori' : 'Category Budgets'}
              </h2>
              <p className="text-xs text-on-surface-variant mt-0.5">
                {lang === 'bm'
                  ? 'Pantau had perbelanjaan kategori bulan ini'
                  : 'Track spending against monthly category limits'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('profile')}
              className="text-xs font-semibold text-primary hover:underline whitespace-nowrap"
            >
              {lang === 'bm' ? 'Urus Bajet' : 'Edit Limits'}
            </button>
          </div>

          {budgetedCategories.length === 0 ? (
            <div className="py-6 px-4 rounded-xl bg-surface-container-lowest/60 border border-dashed border-outline-variant/60 text-center flex flex-col items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-primary-fixed/60 text-primary flex items-center justify-center">
                <Target size={20} />
              </div>
              <p className="text-sm font-semibold text-on-surface">
                {lang === 'bm'
                  ? 'Belum ada had bajet kategori ditetapkan'
                  : 'No category budget limits set yet'}
              </p>
              <p className="text-xs text-on-surface-variant max-w-md">
                {lang === 'bm'
                  ? 'Tetapkan had untuk Makan, Pengangkutan, atau Sewa supaya anda boleh pantau baki setiap kategori.'
                  : 'Set limits for Makan, Transport, or Sewa in Settings, or log your first expense to track progress here.'}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => onNavigate('profile')}
                  className="min-h-[38px] px-3.5 rounded-xl bg-surface-container-low border border-outline-variant/60 text-primary text-xs font-semibold hover:bg-surface-container"
                >
                  {lang === 'bm' ? 'Tetapkan Had Bajet' : 'Set Budget Limits'}
                </button>
                <button
                  type="button"
                  onClick={onOpenQuickAdd}
                  className="min-h-[38px] px-3.5 rounded-xl bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container inline-flex items-center gap-1.5"
                >
                  <Plus size={14} />
                  <span>{t(lang, 'quick_add')}</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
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
                    className="p-3.5 rounded-xl bg-surface-container-lowest/70 border border-outline-variant/30 flex flex-col gap-2"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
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
        <section className="glass-card rounded-xl p-6 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Target size={18} className="text-primary" />
              <h2 className="text-[18px] leading-6 font-semibold text-on-surface">
                {t(lang, 'savings_goal')}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('profile')}
              className="text-xs font-semibold text-primary hover:underline"
            >
              {lang === 'bm' ? 'Urus Tabung' : 'Manage Goals'}
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {savingsGoals.slice(0, 4).map((g) => {
              const pct = g.targetAmount > 0 ? Math.min(100, Math.round((g.currentAmount / g.targetAmount) * 100)) : 0;
              return (
                <div
                  key={g.id}
                  className="p-3.5 rounded-xl bg-surface-container-lowest/70 border border-outline-variant/30 flex flex-col gap-2"
                >
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span className="text-on-surface truncate">{g.title}</span>
                    <span className="text-primary tabular-nums">{pct}%</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-surface-container-high overflow-hidden">
                    <div className="h-full rounded-full bg-success" style={{ width: `${pct}%` }} />
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-on-surface-variant tabular-nums">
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
      <section className="glass-card rounded-xl p-4 bg-secondary-fixed/50 border border-secondary-container/40 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-10 h-10 rounded-xl bg-secondary-container/30 text-on-secondary-container flex items-center justify-center shrink-0">
            <Users size={20} />
          </div>
          <div>
            {totalOwed > 0 ? (
              <p className="text-sm font-semibold text-on-secondary-fixed">
                {lang === 'en' ? (
                  <>
                    Unsettled group splits:{' '}
                    <span className="tabular-nums font-bold">{formatRM(totalOwed)}</span> across{' '}
                    {activeGroupCount} groups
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
          className="min-h-[42px] px-4 rounded-xl bg-secondary-container text-on-secondary-fixed text-xs font-semibold inline-flex items-center justify-center gap-1.5 hover:opacity-90 shrink-0 whitespace-nowrap"
        >
          <span>{t(lang, 'view_groups')}</span>
          <ArrowRight size={15} />
        </button>
      </section>

      {/* Mobile Smart Tip (context-aware, desktop shows this in the sidebar) */}
      <section className="md:hidden glass-card rounded-xl p-4 bg-primary-fixed/20 transition-colors flex flex-col gap-2">
        <button
          type="button"
          onClick={onCycleSmartTip}
          className="text-left flex flex-col gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-lg"
        >
          <div key={activeTip.id || activeTip.topicEn} className="smart-tip-enter flex flex-col gap-2">
            <div className="flex items-center gap-1.5 text-primary min-w-0">
              <Lightbulb size={16} className="shrink-0" />
              <span className="text-xs font-semibold truncate">
                {t(lang, 'semester_tip')} · {lang === 'bm' ? activeTip.topicBm : activeTip.topicEn}
              </span>
            </div>
            <p className="text-xs text-on-surface-variant leading-relaxed">
              {lang === 'bm' ? activeTip.textBm : activeTip.textEn}
            </p>
          </div>
        </button>
        {activeTip.actionTab && (activeTip.actionLabelEn || activeTip.actionLabelBm) && (
          <button
            type="button"
            onClick={() => onNavigate(activeTip.actionTab!)}
            className="self-start text-xs font-semibold text-primary hover:underline inline-flex items-center gap-0.5 whitespace-nowrap"
          >
            <span>{lang === 'bm' ? activeTip.actionLabelBm : activeTip.actionLabelEn}</span>
            <ChevronRight size={13} />
          </button>
        )}
      </section>

      {/* Recent Expenses */}
      <section className="glass-card rounded-xl p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-[18px] leading-6 font-semibold text-on-surface">
            {t(lang, 'recent_expenses')} ({monthLabel})
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('expenses')}
            className="min-h-[40px] px-2 inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline whitespace-nowrap shrink-0"
          >
            <span>{t(lang, 'see_all')}</span>
            <ChevronRight size={16} />
          </button>
        </div>

        {recentExpenses.length === 0 ? (
          <div className="py-8 text-center flex flex-col items-center gap-2.5">
            <div className="w-12 h-12 rounded-2xl bg-surface-container-low text-primary flex items-center justify-center">
              <Receipt size={22} />
            </div>
            <p className="text-sm font-semibold text-on-surface">
              {lang === 'en'
                ? `No expenses logged yet in ${monthLabel}`
                : `Tiada perbelanjaan direkodkan lagi dalam ${monthLabel}`}
            </p>
            <p className="text-xs text-on-surface-variant max-w-sm">
              {lang === 'en'
                ? 'Tap Add Expense to log your first meal, Grab ride, or bill in seconds.'
                : 'Tekan Tambah Belanja untuk rekod makanan, tambang Grab, atau bil pertama anda dalam beberapa saat.'}
            </p>
            <button
              type="button"
              onClick={onOpenQuickAdd}
              className="mt-1 min-h-[40px] px-4 rounded-xl bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container inline-flex items-center gap-1.5"
            >
              <Plus size={16} />
              <span>{t(lang, 'quick_add')}</span>
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            {recentExpenses.slice(0, 5).map((expense) => {
              const normalized = normalizeCategoryName(expense.category);
              const cat = categories.find((c) => c.name === normalized);
              return (
                <div
                  key={expense.id}
                  className="min-h-[52px] flex items-center justify-between p-2.5 rounded-xl hover:bg-surface-container/50 transition-colors gap-3"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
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
                        {formatExpenseDisplayDate(expense, now, lang)} · {expense.paymentMethod}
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
      )}
    </>
  );
};
