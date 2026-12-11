import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowDownRight,
  ArrowRight,
  BellRing,
  Calendar,
  CalendarClock,
  Check,
  ChevronRight,
  GraduationCap,
  HandCoins,
  Info,
  Lightbulb,
  PiggyBank,
  Plus,
  Receipt,
  Repeat,
  Rocket,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingDown,
  TrendingUp,
  Users,
  X,
} from 'lucide-react';
import { t, translateCategory } from '../i18n';
import {
  addDaysToDateKey,
  formatCampusName,
  formatCycleLabel,
  formatExpenseDisplayDate,
  formatRM,
  formatShortDate,
  formatShortWeekdayDay,
  formatWeeklyDateRange,
  getDynamicGreeting,
  getMalaysiaDateParts,
  normalizeCategoryName,
  pickSmartMoneyTip,
  type SemesterMetrics,
  type SmartMoneyTipResult,
  type UpcomingPaymentItem,
  validateAmountInput,
  type WeeklySummary,
} from '../store';
import type {
  AcademicReminder,
  AcademicReminderCategory,
  AppAlert,
  BudgetCycleMode,
  CategoryBudget,
  Expense,
  Language,
  NavTab,
  SavingsGoal,
  SemesterPlan,
} from '../types';
import { CategoryIcon } from './CategoryIcon';
import { MonthSelector } from './MonthSelector';
import { useAndroidBackHandler } from '../utils/androidBack';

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
  weeklyBudgetTarget?: number;
  budgetAlertThresholdPct?: number;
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
  semesters?: SemesterPlan[];
  activeSemester?: SemesterPlan | null;
  semesterMetrics?: SemesterMetrics | null;
  upcomingPayments?: UpcomingPaymentItem[];
  onCycleSmartTip?: () => void;
  onShiftMonth: (delta: number) => void;
  onNavigate: (tab: NavTab) => void;
  onOpenQuickAdd: () => void;
  onOpenIncomeAdd?: () => void;
  onOpenGoalModal?: () => void;
  onOpenReminderModal?: () => void;
  onSaveSavingsGoal?: (goal: SavingsGoal, isNew: boolean) => void;
  onSaveReminder?: (reminder: AcademicReminder, isNew: boolean) => void;
  onShowToast?: (msg: string) => void;
  onToggleReminderDone?: (reminderId: string) => void;
  onSelectSemester?: (semesterId: string) => void;
  onOpenOnboarding: () => void;
  onBackToCurrentMonth: () => void;
  debtSummary?: {
    totalOwedRemaining: number;
    totalLentRemaining: number;
    activeOwedCount: number;
    activeLentCount: number;
    overdueCount: number;
  };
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
  weeklyBudgetTarget = 0,
  budgetAlertThresholdPct = 80,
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
  semesters = [],
  activeSemester = null,
  semesterMetrics = null,
  upcomingPayments = [],
  onCycleSmartTip,
  onShiftMonth,
  onNavigate,
  onOpenQuickAdd,
  onOpenIncomeAdd,
  onOpenGoalModal,
  onOpenReminderModal,
  onSaveSavingsGoal,
  onSaveReminder,
  onShowToast,
  onToggleReminderDone,
  onSelectSemester,
  onOpenOnboarding,
  onBackToCurrentMonth,
  debtSummary,
}) => {
  const [selectedBarIdx, setSelectedBarIdx] = useState<number | null>(null);
  const [overviewScope, setOverviewScope] = useState<'month' | 'semester'>('month');

  // Quick Direct Modals on Dashboard
  const [quickGoalOpen, setQuickGoalOpen] = useState(false);
  const [goalTitle, setGoalTitle] = useState('');
  const [goalTarget, setGoalTarget] = useState('');
  const [goalCurrent, setGoalCurrent] = useState('');
  const [goalDate, setGoalDate] = useState('');
  const [goalError, setGoalError] = useState<string | null>(null);

  const [quickReminderOpen, setQuickReminderOpen] = useState(false);
  const [remTitle, setRemTitle] = useState('');
  const [remCategory, setRemCategory] = useState<AcademicReminderCategory>('tuition');
  const [remDueDate, setRemDueDate] = useState(() =>
    addDaysToDateKey(getMalaysiaDateParts(now).dateKey, 7),
  );
  const [remAmount, setRemAmount] = useState('');
  const [remNotes, setRemNotes] = useState('');
  const [remError, setRemError] = useState<string | null>(null);

  useAndroidBackHandler(quickGoalOpen, () => {
    setQuickGoalOpen(false);
    return true;
  });
  useAndroidBackHandler(quickReminderOpen, () => {
    setQuickReminderOpen(false);
    return true;
  });

  const handleSaveGoalSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setGoalError(null);
    const cleanTitle = goalTitle.trim().slice(0, 100);
    if (!cleanTitle) {
      setGoalError(lang === 'bm' ? 'Sila masukkan nama sasaran.' : 'Please enter a goal title.');
      return;
    }
    const checkTarget = validateAmountInput(goalTarget, lang);
    if (!checkTarget.valid || checkTarget.value <= 0) {
      setGoalError(
        lang === 'bm'
          ? 'Sila masukkan sasaran jumlah yang sah (> RM 0).'
          : 'Please enter a valid target amount (> RM 0).',
      );
      return;
    }
    let initialCurrent = 0;
    if (goalCurrent.trim()) {
      const checkCur = validateAmountInput(goalCurrent, lang);
      if (checkCur.valid && checkCur.value > 0) {
        initialCurrent = checkCur.value;
      }
    }
    const newGoal: SavingsGoal = {
      id: `goal-${Date.now()}`,
      title: cleanTitle,
      targetAmount: checkTarget.value,
      currentAmount: initialCurrent,
      targetDateKey: /^\d{4}-\d{2}-\d{2}$/.test(goalDate) ? goalDate : '',
      icon: 'target',
    };
    if (onSaveSavingsGoal) {
      onSaveSavingsGoal(newGoal, true);
    } else if (onOpenGoalModal) {
      onOpenGoalModal();
    }
    setQuickGoalOpen(false);
    setGoalTitle('');
    setGoalTarget('');
    setGoalCurrent('');
    setGoalDate('');
    setGoalError(null);
    onShowToast?.(
      lang === 'bm'
        ? `Sasaran "${cleanTitle}" berjaya ditambah!`
        : `Goal "${cleanTitle}" created successfully!`,
    );
  };

  const handleSaveReminderSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setRemError(null);
    const cleanTitle = remTitle.trim().slice(0, 100);
    if (!cleanTitle) {
      setRemError(lang === 'bm' ? 'Sila masukkan tajuk peringatan.' : 'Please enter a reminder title.');
      return;
    }
    let parsedAmount = 0;
    if (remAmount.trim()) {
      const checkAmt = validateAmountInput(remAmount, lang);
      if (checkAmt.valid && checkAmt.value > 0) {
        parsedAmount = checkAmt.value;
      }
    }
    const cleanDate = /^\d{4}-\d{2}-\d{2}$/.test(remDueDate)
      ? remDueDate
      : addDaysToDateKey(getMalaysiaDateParts(now).dateKey, 7);

    const newReminder: AcademicReminder = {
      id: `rem-${Date.now()}`,
      title: cleanTitle,
      category: remCategory,
      amount: parsedAmount,
      dueDateKey: cleanDate,
      notes: remNotes.trim().slice(0, 300),
      status: 'pending',
      createdAtMs: Date.now(),
    };
    if (onSaveReminder) {
      onSaveReminder(newReminder, true);
    } else if (onOpenReminderModal) {
      onOpenReminderModal();
    }
    setQuickReminderOpen(false);
    setRemTitle('');
    setRemAmount('');
    setRemNotes('');
    setRemError(null);
    onShowToast?.(
      lang === 'bm'
        ? `Peringatan "${cleanTitle}" berjaya disimpan!`
        : `Reminder "${cleanTitle}" saved successfully!`,
    );
  };

  const hasSemesters = semesters.length > 0 && semesterMetrics !== null;
  const effectiveScope = hasSemesters && overviewScope === 'semester' ? 'semester' : 'month';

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

  const effectiveDaysDivisor = Math.max(1, daysLeft);
  const safeToSpendToday = Math.max(0, remaining) / effectiveDaysDivisor;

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

  const activeBar = selectedBarIdx !== null ? dailyBars[selectedBarIdx] ?? null : null;

  const hasWeeklyTarget = Number.isFinite(weeklyBudgetTarget) && weeklyBudgetTarget > 0;
  const weeklyTargetPct = hasWeeklyTarget
    ? Math.min(100, Math.round((weeklySummary.thisWeekSpent / weeklyBudgetTarget) * 100))
    : 0;

  return (
    <>
      {/* Greeting Header */}
      <section className="flex flex-col gap-1 min-w-0">
        <h1 className="text-[24px] sm:text-[28px] leading-tight tracking-[-0.015em] font-bold text-on-surface break-words">
          {getDynamicGreeting(lang, now)}, {firstName}
        </h1>
        <p className="text-sm text-on-surface-variant truncate">{displayCampus}</p>
      </section>

      {/* Quick Action Hub — Highly interactive, tactile cards with clear destinations */}
      <section
        aria-label={t(lang, 'quick_actions')}
        className="flex flex-col gap-2.5"
      >
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {/* 1. Add Income */}
          <button
            type="button"
            onClick={() => (onOpenIncomeAdd ? onOpenIncomeAdd() : onNavigate('profile'))}
            className="group relative flex items-center gap-3 p-3.5 rounded-2xl bg-surface-container-low/85 hover:bg-surface-container border border-emerald-500/25 hover:border-emerald-500/50 shadow-xs hover:shadow-md transition-all active:scale-[0.96] text-left min-h-[60px]"
          >
            <div className="w-10 h-10 rounded-xl bg-emerald-500/15 group-hover:bg-emerald-500/25 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0 transition-all group-hover:scale-105 shadow-xs">
              <ArrowDownLeft size={20} />
            </div>
            <div className="min-w-0 flex-1">
              <span className="block text-xs font-bold text-on-surface truncate group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                {t(lang, 'add_income')}
              </span>
              <span className="block text-[10px] font-medium text-on-surface-variant truncate">
                {lang === 'bm' ? 'Elaun & Duit Masuk' : 'Allowance & Cash'}
              </span>
            </div>
          </button>

          {/* 2. Debts */}
          <button
            type="button"
            onClick={() => onNavigate('debts')}
            className="group relative flex items-center gap-3 p-3.5 rounded-2xl bg-surface-container-low/85 hover:bg-surface-container border border-sky-500/25 hover:border-sky-500/50 shadow-xs hover:shadow-md transition-all active:scale-[0.96] text-left min-h-[60px]"
          >
            <div className="w-10 h-10 rounded-xl bg-sky-500/15 group-hover:bg-sky-500/25 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0 transition-all group-hover:scale-105 shadow-xs">
              <HandCoins size={20} />
            </div>
            <div className="min-w-0 flex-1">
              <span className="block text-xs font-bold text-on-surface truncate group-hover:text-sky-600 dark:group-hover:text-sky-400 transition-colors">
                {t(lang, 'nav_debts')}
              </span>
              <span className="block text-[10px] font-medium text-on-surface-variant truncate">
                {debtSummary && (debtSummary.activeOwedCount > 0 || debtSummary.activeLentCount > 0)
                  ? `${debtSummary.activeOwedCount + debtSummary.activeLentCount} ${lang === 'bm' ? 'rekod aktif' : 'active loans'}`
                  : lang === 'bm' ? 'Pinjaman & IOU' : 'IOU & Loans'}
              </span>
            </div>
          </button>

          {/* 3. New Goal */}
          <button
            type="button"
            onClick={() => setQuickGoalOpen(true)}
            className="group relative flex items-center gap-3 p-3.5 rounded-2xl bg-surface-container-low/85 hover:bg-surface-container border border-indigo-500/25 hover:border-indigo-500/50 shadow-xs hover:shadow-md transition-all active:scale-[0.96] text-left min-h-[60px]"
          >
            <div className="w-10 h-10 rounded-xl bg-indigo-500/15 group-hover:bg-indigo-500/25 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0 transition-all group-hover:scale-105 shadow-xs">
              <Target size={20} />
            </div>
            <div className="min-w-0 flex-1">
              <span className="block text-xs font-bold text-on-surface truncate group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                {t(lang, 'new_goal')}
              </span>
              <span className="block text-[10px] font-medium text-on-surface-variant truncate">
                {savingsGoals.length > 0
                  ? `${savingsGoals.length} ${lang === 'bm' ? 'tabung aktif' : 'active goals'}`
                  : lang === 'bm' ? 'Set Tabung Impian' : 'Set Savings Goal'}
              </span>
            </div>
          </button>

          {/* 4. Reminder */}
          <button
            type="button"
            onClick={() => setQuickReminderOpen(true)}
            className="group relative flex items-center gap-3 p-3.5 rounded-2xl bg-surface-container-low/85 hover:bg-surface-container border border-amber-500/25 hover:border-amber-500/50 shadow-xs hover:shadow-md transition-all active:scale-[0.96] text-left min-h-[60px]"
          >
            <div className="w-10 h-10 rounded-xl bg-amber-500/15 group-hover:bg-amber-500/25 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0 transition-all group-hover:scale-105 shadow-xs">
              <BellRing size={20} />
            </div>
            <div className="min-w-0 flex-1">
              <span className="block text-xs font-bold text-on-surface truncate group-hover:text-amber-600 dark:group-hover:text-amber-400 transition-colors">
                {t(lang, 'new_reminder')}
              </span>
              <span className="block text-[10px] font-medium text-on-surface-variant truncate">
                {upcomingPayments.length > 0
                  ? `${upcomingPayments.length} ${lang === 'bm' ? 'bil/yuran' : 'due items'}`
                  : lang === 'bm' ? 'Yuran & Bil' : 'Campus Dues'}
              </span>
            </div>
          </button>
        </div>
      </section>

      {/* Period Switcher (Monthly Cycle vs Opt-in Semester Overview) */}
      {hasSemesters && (
        <section className="flex flex-wrap items-center justify-between gap-2">
          <div
            role="tablist"
            aria-label={lang === 'bm' ? 'Mod tempoh papan pemuka' : 'Dashboard period view'}
            className="inline-flex p-1 rounded-xl bg-surface-container-low border border-outline-variant/40 gap-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={effectiveScope === 'month'}
              onClick={() => setOverviewScope('month')}
              className={`min-h-[38px] px-3 rounded-lg text-xs font-semibold transition-all ${
                effectiveScope === 'month'
                  ? 'bg-primary text-on-primary shadow-xs'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              {t(lang, 'monthly_cycle')}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={effectiveScope === 'semester'}
              onClick={() => setOverviewScope('semester')}
              className={`min-h-[38px] px-3 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-all ${
                effectiveScope === 'semester'
                  ? 'bg-primary text-on-primary shadow-xs'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              <GraduationCap size={14} />
              <span>{t(lang, 'semester_mode')}</span>
            </button>
          </div>

          {effectiveScope === 'semester' && semesters.length > 1 && onSelectSemester && activeSemester && (
            <select
              value={activeSemester.id}
              onChange={(e) => onSelectSemester(e.target.value)}
              aria-label={t(lang, 'semester_plans')}
              className="min-h-[40px] px-3 rounded-xl bg-surface-container-lowest border border-outline-variant/60 text-xs font-semibold text-on-surface"
            >
              {semesters.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          )}
        </section>
      )}

      {/* Month Selector (shown in Monthly Cycle view) */}
      {effectiveScope === 'month' && (
        <MonthSelector
          lang={lang}
          todayMonthKey={todayMonthKey}
          selectedMonthKey={selectedMonthKey}
          cycleMode={cycleMode}
          paydayDay={paydayDay}
          onShiftMonth={onShiftMonth}
          onBackToCurrentMonth={onBackToCurrentMonth}
        />
      )}

      {/* Empty Past Month Notice */}
      {effectiveScope === 'month' && isEmptyPastMonth && (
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
      {effectiveScope === 'month' && isCurrentMonth && !onboardingCompleted && totalIncome === 0 && (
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

      {/* HERO CARD: Monthly Balance OR Semester Overview */}
      {effectiveScope === 'semester' && semesterMetrics ? (
        <section className="glass-card rounded-2xl p-5 sm:p-6 flex flex-col gap-4 border border-primary/25">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-primary">
                <GraduationCap size={14} />
                <span>{t(lang, 'semester_overview')}</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-bold text-on-surface mt-1 break-words">
                {semesterMetrics.semester.name}
              </h2>
              <p className="text-xs text-on-surface-variant mt-0.5 tabular-nums">
                {formatShortDate(semesterMetrics.semester.startDateKey, lang)} –{' '}
                {formatShortDate(semesterMetrics.semester.endDateKey, lang)} ·{' '}
                {semesterMetrics.daysLeft} {t(lang, 'days_left_short')}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('profile')}
              className="min-h-[40px] px-3 rounded-xl bg-surface-container-low text-primary text-xs font-semibold hover:bg-surface-container shrink-0"
            >
              {lang === 'bm' ? 'Urus Semester' : 'Manage'}
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3 rounded-xl bg-surface-container-low/75 border border-outline-variant/25">
              <span className="text-[11px] font-semibold text-on-surface-variant block">
                {lang === 'bm' ? 'Belanja Semester' : 'Semester Spent'}
              </span>
              <span className="text-base sm:text-lg font-bold text-on-surface tabular-nums">
                {formatRM(semesterMetrics.totalSpent)}
              </span>
            </div>
            <div className="p-3 rounded-xl bg-surface-container-low/75 border border-outline-variant/25">
              <span className="text-[11px] font-semibold text-on-surface-variant block">
                {lang === 'bm' ? 'Had Bajet Semester' : 'Semester Budget Cap'}
              </span>
              <span className="text-base sm:text-lg font-bold text-primary tabular-nums">
                {semesterMetrics.budgetAmount > 0 ? formatRM(semesterMetrics.budgetAmount) : '—'}
              </span>
            </div>
            <div className="p-3 rounded-xl bg-surface-container-low/75 border border-outline-variant/25">
              <span className="text-[11px] font-semibold text-on-surface-variant block">
                {lang === 'bm' ? 'Aliran Tunai Bersih' : 'Net Cash Flow'}
              </span>
              <span
                className={`text-base sm:text-lg font-bold tabular-nums ${
                  semesterMetrics.netCashFlow < 0 ? 'text-danger' : 'text-success'
                }`}
              >
                {formatRM(semesterMetrics.netCashFlow)}
              </span>
            </div>
            <div className="p-3 rounded-xl bg-surface-container-low/75 border border-outline-variant/25">
              <span className="text-[11px] font-semibold text-on-surface-variant block">
                {lang === 'bm' ? 'Bil / Yuran Menunggu' : 'Pending Dues'}
              </span>
              <span className="text-base sm:text-lg font-bold text-on-surface tabular-nums">
                {semesterMetrics.pendingRemindersCount}
              </span>
            </div>
          </div>

          {semesterMetrics.budgetAmount > 0 && (
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-on-surface-variant">
                  {lang === 'bm' ? 'Penggunaan Had Semester' : 'Semester Budget Progress'}
                </span>
                <span className="font-bold text-on-surface tabular-nums">
                  {semesterMetrics.budgetUsedPct}% · {formatRM(semesterMetrics.remainingBudget)}{' '}
                  {lang === 'bm' ? 'baki had' : 'cap left'}
                </span>
              </div>
              <div className="w-full h-2.5 rounded-full bg-surface-container-high overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    semesterMetrics.budgetUsedPct >= 100
                      ? 'bg-danger'
                      : semesterMetrics.budgetUsedPct >= budgetAlertThresholdPct
                        ? 'bg-warning'
                        : 'bg-primary'
                  }`}
                  style={{ width: `${Math.min(100, semesterMetrics.budgetUsedPct)}%` }}
                />
              </div>
            </div>
          )}
        </section>
      ) : (
        <>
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
        </>
      )}

      {/* Weekly Summary — Compact Bar Chart + Optional Weekly Target Progress */}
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
              {hasWeeklyTarget && (
                <span className="text-xs font-medium text-on-surface-variant">
                  {' '}
                  / {formatRM(weeklyBudgetTarget)}
                </span>
              )}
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

        {hasWeeklyTarget && (
          <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between text-[11px] text-on-surface-variant">
              <span>{t(lang, 'weekly_target')}</span>
              <span className="font-semibold tabular-nums">{weeklyTargetPct}%</span>
            </div>
            <div className="w-full h-2 rounded-full bg-surface-container-high overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  weeklySummary.thisWeekSpent >= weeklyBudgetTarget
                    ? 'bg-danger'
                    : weeklyTargetPct >= budgetAlertThresholdPct
                      ? 'bg-warning'
                      : 'bg-success'
                }`}
                style={{ width: `${weeklyTargetPct}%` }}
              />
            </div>
          </div>
        )}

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
              {lang === 'bm' ? `Tempoh: ${weekRangeLabel}` : `Window: ${weekRangeLabel}`}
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

      {/* Upcoming Payments & Academic Reminders */}
      <section className="glass-card rounded-2xl p-5 sm:p-6 flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <BellRing size={18} className="text-primary shrink-0" />
            <h2 className="text-base sm:text-[18px] leading-6 font-bold text-on-surface truncate">
              {t(lang, 'upcoming_payments')}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setQuickReminderOpen(true)}
            className="min-h-[44px] px-2 text-xs sm:text-sm font-semibold text-primary hover:underline whitespace-nowrap shrink-0"
          >
            + {t(lang, 'new_reminder')}
          </button>
        </div>

        {upcomingPayments.length === 0 ? (
          <div className="py-4 px-4 rounded-xl bg-surface-container-low/60 border border-dashed border-outline-variant/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-xs sm:text-sm text-on-surface-variant">
              {t(lang, 'no_upcoming_payments')}
            </p>
            <button
              type="button"
              onClick={() => setQuickReminderOpen(true)}
              className="min-h-[40px] px-3.5 rounded-xl bg-primary-fixed/60 text-on-primary-fixed-variant text-xs font-semibold hover:bg-primary-fixed whitespace-nowrap shrink-0 self-start sm:self-auto"
            >
              {lang === 'bm' ? 'Tambah Peringatan' : 'Add Reminder'}
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            {upcomingPayments.slice(0, 5).map((item) => {
              const targetTab: NavTab =
                item.source === 'debt'
                  ? 'debts'
                  : item.source === 'settlement'
                    ? 'groups'
                    : 'profile';
              const dueLabel = item.isOverdue
                ? lang === 'bm'
                  ? `Lewat ${Math.abs(item.daysUntil)} hari`
                  : `${Math.abs(item.daysUntil)}d overdue`
                : item.daysUntil === 0
                  ? lang === 'bm'
                    ? 'Hari Ini'
                    : 'Today'
                  : lang === 'bm'
                    ? `Dalam ${item.daysUntil} hari`
                    : `In ${item.daysUntil}d`;

              return (
                <div
                  key={item.id}
                  className="min-h-[56px] p-3 rounded-xl bg-surface-container-lowest/75 border border-outline-variant/30 flex items-center justify-between gap-3"
                >
                  <button
                    type="button"
                    onClick={() => onNavigate(targetTab)}
                    className="min-w-0 flex-1 text-left"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase shrink-0 ${
                          item.isOverdue
                            ? 'bg-error-container text-danger'
                            : item.daysUntil <= 3
                              ? 'bg-secondary-fixed text-on-secondary-fixed'
                              : 'bg-surface-container text-on-surface-variant'
                        }`}
                      >
                        {dueLabel}
                      </span>
                      <span className="text-sm font-semibold text-on-surface truncate">
                        {item.title}
                      </span>
                    </div>
                    <p className="text-xs text-on-surface-variant truncate mt-0.5">
                      {formatShortDate(item.dueDateKey, lang)}
                      {item.subtitle ? ` · ${item.subtitle}` : ''}
                    </p>
                  </button>

                  <div className="flex items-center gap-2 shrink-0">
                    {item.amount > 0 && (
                      <span className="text-sm font-bold text-on-surface tabular-nums whitespace-nowrap">
                        {formatRM(item.amount)}
                      </span>
                    )}
                    {item.source === 'reminder' && onToggleReminderDone && (
                      <button
                        type="button"
                        aria-label={`${t(lang, 'mark_done')} ${item.title}`}
                        onClick={() => onToggleReminderDone(item.sourceId)}
                        className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-xl bg-success/15 text-success hover:bg-success/25 flex items-center justify-center transition-colors"
                      >
                        <Check size={17} />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Category Budgets Progress Bars */}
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
                      : pct >= budgetAlertThresholdPct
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

      {/* Savings Goals Preview (Always discoverable with Create CTA) */}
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
            onClick={() => {
              if (savingsGoals.length > 0) {
                onNavigate('profile');
              } else {
                setQuickGoalOpen(true);
              }
            }}
            className="min-h-[44px] px-2 text-xs sm:text-sm font-semibold text-primary hover:underline whitespace-nowrap shrink-0"
          >
            {savingsGoals.length > 0
              ? lang === 'bm'
                ? 'Urus Tabung'
                : 'Manage Goals'
              : `+ ${t(lang, 'new_goal')}`}
          </button>
        </div>

        {savingsGoals.length === 0 ? (
          <div className="py-4 px-4 rounded-xl bg-surface-container-low/60 border border-dashed border-outline-variant/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-xs sm:text-sm text-on-surface-variant">
              {lang === 'bm'
                ? 'Belum ada tabung simpanan. Cipta sasaran untuk kecemasan atau buku semester.'
                : 'No savings goals yet. Create a tabung for emergencies, books, or travel.'}
            </p>
            <button
              type="button"
              onClick={() => setQuickGoalOpen(true)}
              className="min-h-[40px] px-3.5 rounded-xl bg-primary-fixed/60 text-on-primary-fixed-variant text-xs font-semibold hover:bg-primary-fixed whitespace-nowrap shrink-0 self-start sm:self-auto"
            >
              {t(lang, 'new_goal')}
            </button>
          </div>
        ) : (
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
        )}
      </section>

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

      {/* Debt & Lending Quick Card */}
      {debtSummary && (
        <section className="glass-card rounded-2xl p-4 sm:p-5 border border-outline-variant/40 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-primary-fixed/60 text-primary flex items-center justify-center shrink-0">
              <HandCoins size={20} />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-on-surface-variant">
                {t(lang, 'debts_title')}
              </p>
              {debtSummary.activeOwedCount + debtSummary.activeLentCount > 0 ? (
                <p className="text-sm font-semibold text-on-surface break-words mt-0.5 tabular-nums">
                  {t(lang, 'i_owe')}:{' '}
                  <span className="text-danger font-bold">
                    {formatRM(debtSummary.totalOwedRemaining)}
                  </span>{' '}
                  · {t(lang, 'owed_to_me')}:{' '}
                  <span className="text-success font-bold">
                    {formatRM(debtSummary.totalLentRemaining)}
                  </span>
                  {debtSummary.overdueCount > 0 && (
                    <span className="text-danger font-bold">
                      {' '}
                      · {debtSummary.overdueCount} {lang === 'bm' ? 'lewat' : 'overdue'}
                    </span>
                  )}
                </p>
              ) : (
                <p className="text-sm font-semibold text-on-surface break-words mt-0.5">
                  {lang === 'bm'
                    ? 'Tiada rekod hutang atau pinjaman aktif buat masa ini.'
                    : 'No active debt or lending records right now.'}
                </p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('debts')}
            className="min-h-[44px] px-4 rounded-xl bg-surface-container-low border border-outline-variant/50 text-primary text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-surface-container shrink-0 whitespace-nowrap"
          >
            <span>{t(lang, 'view_debts')}</span>
            <ArrowRight size={15} />
          </button>
        </section>
      )}

      {/* Mobile Smart Tip */}
      <section className="md:hidden glass-card rounded-2xl p-4 bg-primary-fixed/20 transition-colors flex flex-col gap-2">
        <button
          type="button"
          onClick={onCycleSmartTip}
          className="text-left flex flex-col gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-lg"
        >
          <div
            key={activeTip.id || activeTip.topicEn}
            className="smart-tip-enter flex flex-col gap-1.5"
          >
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

      {/* QUICK SAVINGS GOAL MODAL */}
      {quickGoalOpen && (
        <div
          className="fixed inset-0 z-50 bg-on-background/50 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setQuickGoalOpen(false);
          }}
        >
          <form
            onSubmit={handleSaveGoalSubmit}
            className="w-full max-w-md glass-card bg-surface-container-lowest/98 rounded-t-3xl sm:rounded-2xl p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:pb-6 flex flex-col gap-4 shadow-2xl max-h-[90dvh] overflow-y-auto sheet-enter"
          >
            <div className="w-10 h-1 rounded-full bg-outline-variant/50 mx-auto -mt-2 mb-1 sm:hidden" />
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                  <Target size={18} />
                </div>
                <h3 className="text-base sm:text-lg font-bold text-on-surface">
                  {lang === 'bm' ? 'Cipta Sasaran Simpanan' : 'New Savings Goal'}
                </h3>
              </div>
              <button
                type="button"
                aria-label={lang === 'bm' ? 'Tutup' : 'Close'}
                onClick={() => setQuickGoalOpen(false)}
                className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-full bg-surface-container-low flex items-center justify-center text-on-surface hover:bg-surface-container active:scale-95 transition-all"
              >
                <X size={16} />
              </button>
            </div>

            {/* Quick Student Goal Presets */}
            <div className="flex flex-col gap-1.5">
              <label className="text-[11px] font-semibold text-on-surface-variant uppercase tracking-wider">
                {lang === 'bm' ? 'Cadangan Pelajar' : 'Student Presets'}
              </label>
              <div className="flex flex-wrap gap-1.5">
                {[
                  { title: lang === 'bm' ? 'Simpanan Laptop' : 'New Laptop', amount: '2500' },
                  { title: lang === 'bm' ? 'Dana Kecemasan' : 'Emergency Fund', amount: '500' },
                  { title: lang === 'bm' ? 'Yuran Semester' : 'Semester Fees', amount: '800' },
                  { title: lang === 'bm' ? 'Balik Kampung' : 'Holiday Trip', amount: '300' },
                  { title: lang === 'bm' ? 'Deposit Rumah' : 'House Deposit', amount: '600' },
                ].map((preset) => (
                  <button
                    key={preset.title}
                    type="button"
                    onClick={() => {
                      setGoalTitle(preset.title);
                      setGoalTarget(preset.amount);
                    }}
                    className="min-h-[36px] px-2.5 py-1 rounded-lg text-xs font-semibold bg-surface-container-low hover:bg-surface-container text-on-surface border border-outline-variant/30 active:scale-95 transition-all"
                  >
                    {preset.title} (RM{preset.amount})
                  </button>
                ))}
              </div>
            </div>

            {/* Goal Name */}
            <div className="flex flex-col gap-1">
              <label className="text-xs font-semibold text-on-surface">
                {lang === 'bm' ? 'Nama Sasaran / Tabung' : 'Goal Name'} *
              </label>
              <input
                type="text"
                required
                maxLength={100}
                value={goalTitle}
                onChange={(e) => setGoalTitle(e.target.value)}
                placeholder={lang === 'bm' ? 'cth: Beli iPad Belajar' : 'e.g. Study Tablet'}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-surface-container-low border border-outline-variant/40 text-base sm:text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>

            {/* Target Amount */}
            <div className="flex flex-col gap-1">
              <label className="text-xs font-semibold text-on-surface">
                {lang === 'bm' ? 'Jumlah Sasaran (RM)' : 'Target Amount (RM)'} *
              </label>
              <input
                type="text"
                inputMode="decimal"
                required
                value={goalTarget}
                onChange={(e) => setGoalTarget(e.target.value)}
                placeholder="1000.00"
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-surface-container-low border border-outline-variant/40 text-base sm:text-sm font-semibold tabular-nums text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>

            {/* Initial Saved */}
            <div className="flex flex-col gap-1">
              <label className="text-xs font-semibold text-on-surface">
                {lang === 'bm'
                  ? 'Simpanan Semasa Sedia Ada (RM, pilihan)'
                  : 'Already Saved Amount (RM, optional)'}
              </label>
              <input
                type="text"
                inputMode="decimal"
                value={goalCurrent}
                onChange={(e) => setGoalCurrent(e.target.value)}
                placeholder="0.00"
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-surface-container-low border border-outline-variant/40 text-base sm:text-sm tabular-nums text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>

            {/* Target Date */}
            <div className="flex flex-col gap-1">
              <label className="text-xs font-semibold text-on-surface">
                {lang === 'bm' ? 'Tarikh Sasaran (Pilihan)' : 'Target Date (Optional)'}
              </label>
              <input
                type="date"
                value={goalDate}
                onChange={(e) => setGoalDate(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-surface-container-low border border-outline-variant/40 text-base sm:text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>

            {goalError && (
              <p role="alert" className="text-xs font-semibold text-danger">
                {goalError}
              </p>
            )}

            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => setQuickGoalOpen(false)}
                className="min-h-[44px] px-4 rounded-xl bg-surface-container-low text-on-surface text-xs font-semibold hover:bg-surface-container active:scale-95 transition-all"
              >
                {lang === 'bm' ? 'Batal' : 'Cancel'}
              </button>
              <button
                type="submit"
                className="flex-1 min-h-[44px] px-4 rounded-xl bg-primary text-on-primary text-xs font-bold hover:bg-primary-container active:scale-95 transition-all shadow-md inline-flex items-center justify-center gap-1.5"
              >
                <Target size={16} />
                <span>{lang === 'bm' ? 'Simpan Sasaran' : 'Save Goal'}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* QUICK ACADEMIC & BILL REMINDER MODAL */}
      {quickReminderOpen && (
        <div
          className="fixed inset-0 z-50 bg-on-background/50 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setQuickReminderOpen(false);
          }}
        >
          <form
            onSubmit={handleSaveReminderSubmit}
            className="w-full max-w-md glass-card bg-surface-container-lowest/98 rounded-t-3xl sm:rounded-2xl p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:pb-6 flex flex-col gap-4 shadow-2xl max-h-[90dvh] overflow-y-auto sheet-enter"
          >
            <div className="w-10 h-1 rounded-full bg-outline-variant/50 mx-auto -mt-2 mb-1 sm:hidden" />
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                  <BellRing size={18} />
                </div>
                <h3 className="text-base sm:text-lg font-bold text-on-surface">
                  {lang === 'bm' ? 'Peringatan Akademik & Bil' : 'Campus & Bill Reminder'}
                </h3>
              </div>
              <button
                type="button"
                aria-label={lang === 'bm' ? 'Tutup' : 'Close'}
                onClick={() => setQuickReminderOpen(false)}
                className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-full bg-surface-container-low flex items-center justify-center text-on-surface hover:bg-surface-container active:scale-95 transition-all"
              >
                <X size={16} />
              </button>
            </div>

            {/* Quick Reminder Presets */}
            <div className="flex flex-col gap-1.5">
              <label className="text-[11px] font-semibold text-on-surface-variant uppercase tracking-wider">
                {lang === 'bm' ? 'Pilihan Segera Pelajar' : 'Quick Presets'}
              </label>
              <div className="flex flex-wrap gap-1.5">
                {[
                  { title: lang === 'bm' ? 'Yuran Pengajian' : 'Tuition Fees', cat: 'tuition' as const },
                  { title: lang === 'bm' ? 'Sewa Bilik / Kolej' : 'Hostel Rent', cat: 'hostel' as const },
                  { title: lang === 'bm' ? 'Bil Wi-Fi' : 'Wi-Fi Bill', cat: 'bill' as const },
                  { title: lang === 'bm' ? 'Bil Elektrik & Air' : 'Utilities Bill', cat: 'bill' as const },
                  { title: lang === 'bm' ? 'Peperiksaan Akhir' : 'Final Exam', cat: 'other' as const },
                  { title: lang === 'bm' ? 'Ansuran PTPTN' : 'PTPTN Loan', cat: 'other' as const },
                ].map((preset) => (
                  <button
                    key={preset.title}
                    type="button"
                    onClick={() => {
                      setRemTitle(preset.title);
                      setRemCategory(preset.cat);
                    }}
                    className="min-h-[36px] px-2.5 py-1 rounded-lg text-xs font-semibold bg-surface-container-low hover:bg-surface-container text-on-surface border border-outline-variant/30 active:scale-95 transition-all"
                  >
                    {preset.title}
                  </button>
                ))}
              </div>
            </div>

            {/* Reminder Title */}
            <div className="flex flex-col gap-1">
              <label className="text-xs font-semibold text-on-surface">
                {lang === 'bm' ? 'Tajuk Peringatan' : 'Reminder Title'} *
              </label>
              <input
                type="text"
                required
                maxLength={100}
                value={remTitle}
                onChange={(e) => setRemTitle(e.target.value)}
                placeholder={lang === 'bm' ? 'cth: Bayar Sewa Bilik Mei' : 'e.g. Pay May Room Rent'}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-surface-container-low border border-outline-variant/40 text-base sm:text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>

            {/* Category */}
            <div className="flex flex-col gap-1">
              <label className="text-xs font-semibold text-on-surface">
                {lang === 'bm' ? 'Kategori' : 'Category'}
              </label>
              <select
                value={remCategory}
                onChange={(e) => setRemCategory(e.target.value as AcademicReminderCategory)}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-surface-container-low border border-outline-variant/40 text-base sm:text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
              >
                <option value="tuition">{lang === 'bm' ? 'Yuran Pengajian' : 'Tuition'}</option>
                <option value="hostel">{lang === 'bm' ? 'Kolej / Sewa' : 'Hostel / Rent'}</option>
                <option value="bill">{lang === 'bm' ? 'Bil Utiliti / Wi-Fi' : 'Utility / Wi-Fi Bill'}</option>
                <option value="registration">{lang === 'bm' ? 'Pendaftaran Kursus' : 'Registration'}</option>
                <option value="book">{lang === 'bm' ? 'Buku & Cetakan' : 'Books & Printing'}</option>
                <option value="other">{lang === 'bm' ? 'Lain-lain / Pinjaman' : 'Other / Loan'}</option>
              </select>
            </div>

            {/* Due Date */}
            <div className="flex flex-col gap-1">
              <label className="text-xs font-semibold text-on-surface">
                {lang === 'bm' ? 'Tarikh Akhir' : 'Due Date'} *
              </label>
              <input
                type="date"
                required
                value={remDueDate}
                onChange={(e) => setRemDueDate(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-surface-container-low border border-outline-variant/40 text-base sm:text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>

            {/* Amount */}
            <div className="flex flex-col gap-1">
              <label className="text-xs font-semibold text-on-surface">
                {lang === 'bm' ? 'Jumlah Anggaran (RM, jika ada)' : 'Estimated Amount (RM, optional)'}
              </label>
              <input
                type="text"
                inputMode="decimal"
                value={remAmount}
                onChange={(e) => setRemAmount(e.target.value)}
                placeholder="0.00"
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-surface-container-low border border-outline-variant/40 text-base sm:text-sm tabular-nums text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>

            {/* Notes */}
            <div className="flex flex-col gap-1">
              <label className="text-xs font-semibold text-on-surface">
                {lang === 'bm' ? 'Nota Tambahan (Pilihan)' : 'Notes (Optional)'}
              </label>
              <input
                type="text"
                maxLength={300}
                value={remNotes}
                onChange={(e) => setRemNotes(e.target.value)}
                placeholder={lang === 'bm' ? 'cth: Bayar melalui portal pelajar' : 'e.g. Pay via student portal'}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-surface-container-low border border-outline-variant/40 text-base sm:text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>

            {remError && (
              <p role="alert" className="text-xs font-semibold text-danger">
                {remError}
              </p>
            )}

            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => setQuickReminderOpen(false)}
                className="min-h-[44px] px-4 rounded-xl bg-surface-container-low text-on-surface text-xs font-semibold hover:bg-surface-container active:scale-95 transition-all"
              >
                {lang === 'bm' ? 'Batal' : 'Cancel'}
              </button>
              <button
                type="submit"
                className="flex-1 min-h-[44px] px-4 rounded-xl bg-primary text-on-primary text-xs font-bold hover:bg-primary-container active:scale-95 transition-all shadow-md inline-flex items-center justify-center gap-1.5"
              >
                <BellRing size={16} />
                <span>{lang === 'bm' ? 'Simpan Peringatan' : 'Save Reminder'}</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
};
