import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  BarChart3,
  Bot,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  HandCoins,
  PieChart as PieChartIcon,
  Plus,
  Printer,
  RefreshCw,
  ScanLine,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { computeDebtPortfolioSummary, type DebtRecord } from '../debt';
import { t, translateCategory } from '../i18n';
import {
  addDaysToDateKey,
  computeYearlyReportMetrics,
  EMPTY_STATE,
  formatCampusName,
  formatCycleLabel,
  formatRM,
  formatShortDate,
  formatShortDayMonth,
  formatShortWeekdayDay,
  getBudgetCycleRange,
  getMalaysiaDateParts,
  getShortMonthFromKey,
  isDateInCycle,
  normalizeCategoryName,
  parseMonthKey,
  type BudgetCycleRange,
} from '../store';
import type {
  AcademicReminder,
  AiInsightTip,
  BudgetCycleMode,
  CategoryBudget,
  Expense,
  FixedCommitment,
  GroupBill,
  GroupSettlement,
  IncomeSource,
  Language,
  SavingsGoal,
  SemesterPlan,
} from '../types';
import { MonthSelector } from './MonthSelector';

type ReportScope = 'period' | 'semester' | 'yearly';

interface InsightsViewProps {
  lang: Language;
  now?: Date;
  todayMonthKey: string;
  selectedMonthKey: string;
  cycleMode: BudgetCycleMode;
  paydayDay: number;
  cycleRange: BudgetCycleRange;
  isPastMonth?: boolean;
  hasPeriodRecords?: boolean;
  onShiftMonth: (delta: number) => void;
  onBackToCurrentMonth: () => void;
  totalIncome: number;
  totalCommitments?: number;
  totalSpent: number;
  dailySafeToSpend: number;
  dailySafeToSpendEnabled?: boolean;
  budgetLimitsEnabled?: boolean;
  budgetAlertThresholdPct?: number;
  categories: CategoryBudget[];
  categoryTotals: Record<string, number>;
  expenses: Expense[];
  incomeSources?: IncomeSource[];
  monthlyAllowance?: number;
  commitments?: FixedCommitment[];
  groupBills?: GroupBill[];
  settlements?: GroupSettlement[];
  savingsGoals?: SavingsGoal[];
  semesters?: SemesterPlan[];
  debts?: DebtRecord[];
  academicReminders?: AcademicReminder[];
  userName?: string;
  campus?: string;
  aiTips: AiInsightTip[];
  onRefreshAiTips: () => Promise<void>;
  onOpenAiChat: () => void;
  onOpenReceiptScanner: () => void;
  onOpenQuickAdd?: () => void;
  onOpenIncomeAdd?: () => void;
}

export const InsightsView: React.FC<InsightsViewProps> = ({
  lang,
  now,
  todayMonthKey,
  selectedMonthKey,
  cycleMode,
  paydayDay,
  cycleRange,
  isPastMonth = false,
  hasPeriodRecords = true,
  onShiftMonth,
  onBackToCurrentMonth,
  totalIncome,
  totalCommitments = 0,
  totalSpent,
  dailySafeToSpend,
  dailySafeToSpendEnabled = true,
  budgetLimitsEnabled = true,
  budgetAlertThresholdPct = 80,
  categories,
  categoryTotals,
  expenses,
  incomeSources = [],
  monthlyAllowance = 0,
  commitments = [],
  groupBills = [],
  settlements = [],
  savingsGoals = [],
  semesters = [],
  debts = [],
  academicReminders = [],
  userName = 'Siswa User',
  campus = 'UiTM Kota Kinabalu',
  aiTips,
  onRefreshAiTips,
  onOpenAiChat,
  onOpenReceiptScanner,
  onOpenQuickAdd,
  onOpenIncomeAdd,
}) => {
  const [refreshing, setRefreshing] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [selectedDateKey, setSelectedDateKey] = useState<string | null>(null);
  const [reportScope, setReportScope] = useState<ReportScope>('period');
  const [breakdownOpen, setBreakdownOpen] = useState(false);
  const [selectedSemesterId, setSelectedSemesterId] = useState<string>(
    () => semesters.find((s) => s.isActive)?.id ?? semesters[0]?.id ?? '',
  );

  useEffect(() => {
    setSelectedDateKey(null);
  }, [selectedMonthKey, cycleRange.startDateKey]);

  useEffect(() => {
    if (semesters.length === 0) {
      if (reportScope === 'semester') setReportScope('period');
      setSelectedSemesterId('');
      return;
    }
    if (!semesters.some((s) => s.id === selectedSemesterId)) {
      setSelectedSemesterId(semesters.find((s) => s.isActive)?.id ?? semesters[0].id);
    }
  }, [semesters, selectedSemesterId, reportScope]);

  const { year } = parseMonthKey(selectedMonthKey);
  const daysInMonth = cycleRange.daysInCycle;
  const monthLabel = formatCycleLabel(selectedMonthKey, cycleMode, paydayDay, lang);
  const isEmptyPastMonth = isPastMonth && !hasPeriodRecords;
  const todayDateKey = getMalaysiaDateParts().dateKey;

  const activeScopeSemester = useMemo(
    () => semesters.find((s) => s.id === selectedSemesterId) ?? semesters[0] ?? null,
    [semesters, selectedSemesterId],
  );

  // Scoped metrics (Selected Period | Semester Summary | Yearly Overview)
  const scopedReport = useMemo(() => {
    if (reportScope === 'semester' && activeScopeSemester) {
      const startKey = activeScopeSemester.startDateKey;
      const endKey =
        activeScopeSemester.endDateKey >= startKey ? activeScopeSemester.endDateKey : startKey;
      const sParsed = parseMonthKey(startKey.slice(0, 7));
      const eParsed = parseMonthKey(endKey.slice(0, 7));
      const monthsCovered = Math.max(
        1,
        (eParsed.year - sParsed.year) * 12 + (eParsed.month - sParsed.month) + 1,
      );

      const scopedExpenses = expenses.filter(
        (e) => e.dateKey && e.dateKey >= startKey && e.dateKey <= endKey,
      );
      const spent = scopedExpenses.reduce((acc, e) => acc + e.amount, 0);

      const recurringMonthly = incomeSources
        .filter((s) => s.isRecurring === true || s.monthKey === 'recurring')
        .reduce((acc, s) => acc + s.monthlyAmount, 0);
      const baseMonthly = recurringMonthly > 0 ? recurringMonthly : monthlyAllowance;
      const recurringIncome = Math.round(baseMonthly * monthsCovered * 100) / 100;
      const oneOffIncome = Math.round(
        incomeSources
          .filter(
            (s) =>
              !(s.isRecurring === true || s.monthKey === 'recurring') &&
              s.dateKey >= startKey &&
              s.dateKey <= endKey,
          )
          .reduce((acc, s) => acc + s.monthlyAmount, 0) * 100,
      ) / 100;
      const income = Math.round((recurringIncome + oneOffIncome) * 100) / 100;
      const monthlyComm = commitments.reduce((acc, c) => acc + c.amount, 0);
      const commTotal = Math.round(monthlyComm * monthsCovered * 100) / 100;
      const spentTotal = Math.round(spent * 100) / 100;
      const totalOutflow = Math.round((commTotal + spentTotal) * 100) / 100;
      const netCashFlow = Math.round((income - totalOutflow) * 100) / 100;
      const savingsRate = income > 0 ? Math.round((netCashFlow / income) * 100) : 0;
      const commitmentsPct = income > 0 ? Math.min(100, Math.round((commTotal / income) * 100)) : 0;
      const spentPct = income > 0 ? Math.min(100, Math.round((spentTotal / income) * 100)) : 0;
      const outflowPct = income > 0 ? Math.round((totalOutflow / income) * 100) : 0;

      const totals: Record<string, number> = {};
      for (const cat of categories) totals[cat.name] = 0;
      for (const exp of scopedExpenses) {
        const norm = normalizeCategoryName(exp.category);
        totals[norm] = (totals[norm] ?? 0) + exp.amount;
      }
      return {
        label: `${activeScopeSemester.name} (${formatShortDate(startKey, lang)} – ${formatShortDate(endKey, lang)})`,
        income,
        recurringIncome,
        oneOffIncome,
        commitments: commTotal,
        spent: spentTotal,
        totalOutflow,
        netCashFlow,
        savingsRate,
        commitmentsPct,
        spentPct,
        outflowPct,
        expenses: scopedExpenses,
        categoryTotals: totals,
        semesterBudget: activeScopeSemester.budgetAmount,
      };
    }

    if (reportScope === 'yearly') {
      const yearly = computeYearlyReportMetrics(
        {
          ...EMPTY_STATE,
          user: {
            ...EMPTY_STATE.user,
            budgetCycleMode: cycleMode,
            paydayDay,
            monthlyAllowance,
          },
          categories,
          expenses,
          incomeSources,
          commitments,
          groupBills,
          settlements,
        },
        year,
        now ?? new Date(),
      );
      const countLabel =
        yearly.activeMonthsCount > 0
          ? lang === 'bm'
            ? `Ringkasan Tahun ${year} · ${yearly.activeMonthsCount} bulan aktif`
            : `${year} Yearly Overview · ${yearly.activeMonthsCount} ${yearly.activeMonthsCount === 1 ? 'month' : 'months'}`
          : lang === 'bm'
            ? `Ringkasan Tahun ${year}`
            : `${year} Yearly Overview`;
      const income = yearly.income;
      const recurringIncome = yearly.recurringIncome;
      const oneOffIncome = yearly.oneOffIncome;
      const commTotal = yearly.commitments;
      const spentTotal = yearly.spent;
      const totalOutflow = Math.round((commTotal + spentTotal) * 100) / 100;
      const netCashFlow = yearly.netCashFlow;
      const savingsRate = income > 0 ? Math.round((netCashFlow / income) * 100) : 0;
      const commitmentsPct = income > 0 ? Math.min(100, Math.round((commTotal / income) * 100)) : 0;
      const spentPct = income > 0 ? Math.min(100, Math.round((spentTotal / income) * 100)) : 0;
      const outflowPct = income > 0 ? Math.round((totalOutflow / income) * 100) : 0;

      return {
        label: countLabel,
        income,
        recurringIncome,
        oneOffIncome,
        commitments: commTotal,
        spent: spentTotal,
        totalOutflow,
        netCashFlow,
        savingsRate,
        commitmentsPct,
        spentPct,
        outflowPct,
        expenses: yearly.expenses,
        categoryTotals: yearly.categoryTotals,
        semesterBudget: 0,
      };
    }

    const periodExpenses = expenses.filter((e) =>
      e.dateKey ? isDateInCycle(e.dateKey, cycleRange) : e.monthKey === selectedMonthKey,
    );
    const recurringMonthly = incomeSources
      .filter((s) => s.isRecurring === true || s.monthKey === 'recurring')
      .reduce((acc, s) => acc + s.monthlyAmount, 0);
    const baseMonthly = recurringMonthly > 0 ? recurringMonthly : monthlyAllowance;
    const recurringIncome = isEmptyPastMonth ? 0 : baseMonthly;
    const oneOffIncome = incomeSources
      .filter(
        (s) =>
          !(s.isRecurring === true || s.monthKey === 'recurring') &&
          (s.dateKey ? isDateInCycle(s.dateKey, cycleRange) : s.monthKey === selectedMonthKey),
      )
      .reduce((acc, s) => acc + s.monthlyAmount, 0);
    const income = Math.round(totalIncome * 100) / 100;
    const commTotal = Math.round(totalCommitments * 100) / 100;
    const spentTotal = Math.round(totalSpent * 100) / 100;
    const totalOutflow = Math.round((commTotal + spentTotal) * 100) / 100;
    const netCashFlow = Math.round((income - totalOutflow) * 100) / 100;
    const savingsRate = income > 0 ? Math.round((netCashFlow / income) * 100) : 0;
    const commitmentsPct = income > 0 ? Math.min(100, Math.round((commTotal / income) * 100)) : 0;
    const spentPct = income > 0 ? Math.min(100, Math.round((spentTotal / income) * 100)) : 0;
    const outflowPct = income > 0 ? Math.round((totalOutflow / income) * 100) : 0;

    return {
      label: monthLabel,
      income,
      recurringIncome,
      oneOffIncome,
      commitments: commTotal,
      spent: spentTotal,
      totalOutflow,
      netCashFlow,
      savingsRate,
      commitmentsPct,
      spentPct,
      outflowPct,
      expenses: periodExpenses,
      categoryTotals,
      semesterBudget: 0,
    };
  }, [
    reportScope,
    activeScopeSemester,
    expenses,
    incomeSources,
    monthlyAllowance,
    commitments,
    groupBills,
    settlements,
    categories,
    lang,
    year,
    now,
    cycleMode,
    paydayDay,
    cycleRange,
    selectedMonthKey,
    monthLabel,
    totalIncome,
    totalCommitments,
    totalSpent,
    categoryTotals,
    isEmptyPastMonth,
  ]);

  const debtPortfolio = useMemo(() => computeDebtPortfolioSummary(debts), [debts]);

  const savingsSummary = useMemo(() => {
    const target = savingsGoals.reduce((acc, g) => acc + g.targetAmount, 0);
    const saved = savingsGoals.reduce((acc, g) => acc + g.currentAmount, 0);
    const pct = target > 0 ? Math.min(100, Math.round((saved / target) * 100)) : 0;
    return { target, saved, pct };
  }, [savingsGoals]);

  const budgetedCategories = useMemo(
    () =>
      budgetLimitsEnabled
        ? categories
            .filter((c) => c.monthlyBudget > 0)
            .map((c) => {
              const spentAmt = scopedReport.categoryTotals[c.name] ?? 0;
              const pct = Math.round((spentAmt / c.monthlyBudget) * 100);
              return {
                ...c,
                spentAmt,
                pct,
              };
            })
        : [],
    [budgetLimitsEnabled, categories, scopedReport.categoryTotals],
  );

  // 1. Category Donut Data (follows active reportScope)
  const circumference = 2 * Math.PI * 46;
  const scopedTotalSpent = scopedReport.spent;
  const safeTotal = scopedTotalSpent > 0 ? scopedTotalSpent : 1;

  const donutSegments = useMemo(() => {
    let cumulativeOffset = 0;
    return categories
      .map((cat) => {
        const val = scopedReport.categoryTotals[cat.name] ?? 0;
        const pct = scopedTotalSpent > 0 ? Math.round((val / safeTotal) * 100) : 0;
        const length = scopedTotalSpent > 0 ? (val / safeTotal) * circumference : 0;
        const seg = {
          id: cat.id,
          name: cat.name,
          nameBm: cat.nameBm,
          color: cat.color || '#00685f',
          value: val,
          pct,
          dashArray: `${length.toFixed(2)} ${circumference.toFixed(2)}`,
          dashOffset: -cumulativeOffset,
        };
        cumulativeOffset += length;
        return seg;
      })
      .filter((s) => s.value > 0 || scopedTotalSpent === 0)
      .slice(0, 8);
  }, [categories, scopedReport.categoryTotals, scopedTotalSpent, safeTotal, circumference]);

  // 2. Daily Spending Bar Chart Data (Days in active cycle/month)
  const dailySeries = useMemo(() => {
    const byDateKey = new Map<string, number>();
    for (const e of expenses) {
      if (!e.dateKey || !isDateInCycle(e.dateKey, cycleRange)) continue;
      byDateKey.set(e.dateKey, (byDateKey.get(e.dateKey) ?? 0) + e.amount);
    }
    return Array.from({ length: daysInMonth }, (_, idx) => {
      const dateKey = addDaysToDateKey(cycleRange.startDateKey, idx);
      return {
        day: idx + 1,
        dateKey,
        label: formatShortDayMonth(dateKey, lang),
        fullDateLabel: formatShortWeekdayDay(dateKey, lang),
        amount: Math.round((byDateKey.get(dateKey) ?? 0) * 100) / 100,
      };
    });
  }, [expenses, cycleRange, daysInMonth, lang]);

  const showDailyLimit = dailySafeToSpendEnabled && dailySafeToSpend > 0;

  const dailyChartStats = useMemo(() => {
    let peakDay: (typeof dailySeries)[number] | null = null;
    let latestSpentDay: (typeof dailySeries)[number] | null = null;
    let activeDays = 0;

    for (const d of dailySeries) {
      if (d.amount > 0) {
        activeDays += 1;
        latestSpentDay = d;
        if (!peakDay || d.amount > peakDay.amount) {
          peakDay = d;
        }
      }
    }

    const rawMax = Math.max(
      peakDay?.amount ?? 0,
      showDailyLimit ? dailySafeToSpend * 1.15 : 0,
      10,
    );
    const step = rawMax <= 40 ? 10 : rawMax <= 120 ? 20 : rawMax <= 300 ? 50 : 100;
    const niceMax = Math.max(20, Math.ceil(rawMax / step) * step);
    const avgActive = activeDays > 0 ? totalSpent / activeDays : 0;

    const chosenDay =
      (selectedDateKey ? dailySeries.find((d) => d.dateKey === selectedDateKey) : null) ??
      latestSpentDay ??
      peakDay ??
      dailySeries[0];
    const chosenIndex = chosenDay
      ? Math.max(
          0,
          dailySeries.findIndex((d) => d.dateKey === chosenDay.dateKey),
        )
      : 0;

    const tickIndices = Array.from(
      new Set([
        0,
        Math.floor((dailySeries.length - 1) / 3),
        Math.floor(((dailySeries.length - 1) * 2) / 3),
        Math.max(0, dailySeries.length - 1),
      ]),
    );
    const xTicks = tickIndices.map((idx) => dailySeries[idx]).filter(Boolean);

    return {
      peakDay,
      activeDays,
      avgActive,
      niceMax,
      chosenDay,
      chosenIndex,
      xTicks,
    };
  }, [dailySeries, showDailyLimit, dailySafeToSpend, totalSpent, selectedDateKey]);

  const stepSelectedDay = (delta: number) => {
    if (dailySeries.length === 0) return;
    const nextIdx = Math.max(
      0,
      Math.min(dailySeries.length - 1, dailyChartStats.chosenIndex + delta),
    );
    const target = dailySeries[nextIdx];
    if (target) setSelectedDateKey(target.dateKey);
  };

  // 3. Yearly Jan–Dec Bar Chart for selected year
  const yearlyBars = useMemo(() => {
    return Array.from({ length: 12 }, (_, idx) => {
      const mKey = `${year}-${String(idx + 1).padStart(2, '0')}`;
      const barRange = getBudgetCycleRange(mKey, cycleMode, paydayDay);
      const amount = expenses
        .filter((e) => (e.dateKey ? isDateInCycle(e.dateKey, barRange) : e.monthKey === mKey))
        .reduce((acc, e) => acc + e.amount, 0);
      return {
        monthKey: mKey,
        label: getShortMonthFromKey(mKey, lang),
        amount: Math.round(amount * 100) / 100,
      };
    });
  }, [expenses, year, lang, cycleMode, paydayDay]);

  const maxYearly = Math.max(...yearlyBars.map((b) => b.amount), 50);

  // 4. Instant Local Insights
  const localInsights = useMemo(() => {
    const insights: Array<{ title: string; body: string; tone: 'good' | 'warn' | 'info' }> = [];
    if (totalSpent <= 0) {
      insights.push({
        title: isEmptyPastMonth
          ? lang === 'bm'
            ? `Tiada rekod disimpan untuk ${monthLabel}`
            : `No records saved for ${monthLabel}`
          : lang === 'bm'
            ? 'Belum ada perbelanjaan'
            : 'No spending yet',
        body: isEmptyPastMonth
          ? lang === 'bm'
            ? 'Anda tidak menyimpan sebarang perbelanjaan atau pendapatan untuk tempoh lepas ini.'
            : 'No expenses or income records were saved for this previous period.'
          : lang === 'bm'
            ? `Rekod perbelanjaan untuk melihat pecahan kategori bagi ${monthLabel}.`
            : `Log an expense to unlock category breakdown insights for ${monthLabel}.`,
        tone: 'info',
      });
      return insights;
    }

    const sortedCats = Object.entries(categoryTotals)
      .filter(([, amt]) => amt > 0)
      .sort((a, b) => b[1] - a[1]);

    if (sortedCats.length > 0) {
      const [topCatName, topAmt] = sortedCats[0];
      const topPct = Math.round((topAmt / totalSpent) * 100);
      const matched = categories.find((c) => c.name === normalizeCategoryName(topCatName));
      const catLabel = translateCategory(lang, topCatName, matched?.nameBm);
      insights.push({
        title:
          lang === 'bm'
            ? `${topPct}% belanja ke ${catLabel}`
            : `${topPct}% spent on ${catLabel}`,
        body:
          lang === 'bm'
            ? `Jumlah ${formatRM(topAmt)} dalam kategori tertinggi anda.`
            : `${formatRM(topAmt)} went to your highest category.`,
        tone: topPct >= 50 ? 'warn' : 'info',
      });
    }

    if (totalIncome > 0) {
      const ratio = Math.round((totalSpent / totalIncome) * 100);
      const balanceAmt = Math.round((totalIncome - totalSpent) * 100) / 100;
      insights.push({
        title:
          lang === 'bm'
            ? `${ratio}% pendapatan digunakan`
            : `${ratio}% of income used`,
        body: showDailyLimit
          ? lang === 'bm'
            ? `Had harian selamat ialah ${formatRM(dailySafeToSpend)}/hari.`
            : `Your daily pace is ${formatRM(dailySafeToSpend)}/day.`
          : lang === 'bm'
            ? `Baki pendapatan ialah ${formatRM(balanceAmt)}.`
            : `Remaining balance is ${formatRM(balanceAmt)}.`,
        tone: ratio >= 85 ? 'warn' : 'good',
      });
    }

    return insights;
  }, [totalSpent, categoryTotals, categories, lang, monthLabel, totalIncome, showDailyLimit, dailySafeToSpend]);

  const handleRefresh = async () => {
    setRefreshing(true);
    setAiError(null);
    try {
      await onRefreshAiTips();
    } catch (err) {
      setAiError(
        err instanceof Error
          ? err.message
          : lang === 'bm'
            ? 'Gagal mengemaskini tip AI.'
            : 'Unable to refresh AI insights.',
      );
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <>
      {/* Page Header + Print Report CTA */}
      <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 min-w-0">
        <div className="min-w-0">
          <h1 className="text-[24px] sm:text-[28px] leading-tight font-bold text-on-surface tracking-tight">
            {t(lang, 'insights_ai')}
          </h1>
          <p className="text-sm text-on-surface-variant">{t(lang, 'insights_subtitle')}</p>
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="no-print min-h-[44px] px-4 rounded-xl bg-surface-container-lowest border border-outline-variant/60 text-primary text-xs font-semibold hover:bg-surface-container inline-flex items-center justify-center gap-2 shrink-0 self-start sm:self-auto"
        >
          <Printer size={15} />
          <span>{t(lang, 'print_report')}</span>
        </button>
      </section>

      {/* Reporting Scope Selector */}
      <section className="no-print flex flex-col gap-3 min-w-0">
        <div
          role="tablist"
          aria-label={lang === 'bm' ? 'Skop Laporan' : 'Report Scope'}
          className={`grid ${semesters.length > 0 ? 'grid-cols-3' : 'grid-cols-2'} gap-1.5 p-1 rounded-2xl bg-surface-container-low border border-outline-variant/40`}
        >
          <button
            type="button"
            role="tab"
            aria-selected={reportScope === 'period'}
            onClick={() => setReportScope('period')}
            className={`min-h-[44px] px-3 rounded-xl text-xs font-semibold transition-all ${
              reportScope === 'period'
                ? 'bg-primary text-on-primary shadow-sm'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            {lang === 'bm' ? 'Tempoh Semasa' : 'Selected Period'}
          </button>
          {semesters.length > 0 && (
            <button
              type="button"
              role="tab"
              aria-selected={reportScope === 'semester'}
              onClick={() => setReportScope('semester')}
              className={`min-h-[44px] px-3 rounded-xl text-xs font-semibold transition-all ${
                reportScope === 'semester'
                  ? 'bg-primary text-on-primary shadow-sm'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              {lang === 'bm' ? 'Ringkasan Semester' : 'Semester Summary'}
            </button>
          )}
          <button
            type="button"
            role="tab"
            aria-selected={reportScope === 'yearly'}
            onClick={() => setReportScope('yearly')}
            className={`min-h-[44px] px-3 rounded-xl text-xs font-semibold transition-all ${
              reportScope === 'yearly'
                ? 'bg-primary text-on-primary shadow-sm'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            {lang === 'bm' ? `Tahunan (${year})` : `Yearly (${year})`}
          </button>
        </div>

        {reportScope === 'semester' && semesters.length > 1 && (
          <div className="flex items-center justify-between gap-3 glass-card rounded-2xl px-4 py-2.5">
            <span className="text-xs font-semibold text-on-surface-variant">
              {t(lang, 'semester_plans')}:
            </span>
            <select
              value={activeScopeSemester?.id || ''}
              onChange={(e) => setSelectedSemesterId(e.target.value)}
              className="min-h-[40px] px-3 rounded-xl bg-surface-container-low border border-outline-variant text-xs font-bold text-on-surface"
            >
              {semesters.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
        )}
      </section>

      {/* Month Selector (shown for Selected Period and Yearly scopes) */}
      {reportScope !== 'semester' && (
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

      {/* Income vs Expenses & Net Cash Flow Summary */}
      <section className="glass-card rounded-2xl p-5 sm:p-6 flex flex-col gap-4 min-w-0">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-base sm:text-[18px] leading-6 font-bold text-on-surface">
                {t(lang, 'income_vs_expense')}
              </h2>
              {/* Financial Health Status Badge */}
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold shrink-0 ${
                  scopedReport.netCashFlow > 0
                    ? 'bg-success/15 border border-success/30 text-success'
                    : scopedReport.netCashFlow < 0
                      ? 'bg-danger/15 border border-danger/30 text-danger'
                      : 'bg-surface-container-high border border-outline-variant/40 text-on-surface-variant'
                }`}
              >
                {scopedReport.netCashFlow > 0 ? (
                  <>
                    <TrendingUp size={13} />
                    <span>
                      +{formatRM(scopedReport.netCashFlow)} · {t(lang, 'surplus')} ({scopedReport.savingsRate}%)
                    </span>
                  </>
                ) : scopedReport.netCashFlow < 0 ? (
                  <>
                    <AlertTriangle size={13} />
                    <span>
                      -{formatRM(Math.abs(scopedReport.netCashFlow))} · {t(lang, 'deficit')}
                    </span>
                  </>
                ) : (
                  <>
                    <ShieldCheck size={13} />
                    <span>{t(lang, 'break_even')}</span>
                  </>
                )}
              </span>
            </div>
            <p className="text-xs text-on-surface-variant break-words mt-0.5">{scopedReport.label}</p>
          </div>

          <div className="flex items-center gap-2 shrink-0 self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setBreakdownOpen((prev) => !prev)}
              aria-expanded={breakdownOpen}
              className="min-h-[40px] px-3 rounded-xl bg-surface-container-low border border-outline-variant/50 text-xs font-semibold text-primary hover:bg-surface-container flex items-center gap-1.5 transition-colors"
            >
              <span>{breakdownOpen ? t(lang, 'hide_breakdown') : t(lang, 'view_breakdown')}</span>
              {breakdownOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            </button>
            <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-surface-container-low text-primary shrink-0">
              <Wallet size={18} />
            </span>
          </div>
        </div>

        {/* 4 Overview Metrics */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="p-3.5 rounded-xl bg-surface-container-low/75 border border-outline-variant/30 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between text-[11px] font-semibold text-on-surface-variant">
                <span>{t(lang, 'income')}</span>
                <span className="text-success inline-flex items-center">
                  <ArrowDownRight size={13} />
                </span>
              </div>
              <p className="text-base sm:text-lg font-bold text-success tabular-nums mt-0.5">
                {formatRM(scopedReport.income)}
              </p>
            </div>
            <p className="text-[10px] text-on-surface-variant mt-1.5 truncate">
              {lang === 'bm'
                ? `${formatRM(scopedReport.recurringIncome)} tetap · ${formatRM(scopedReport.oneOffIncome)} lain`
                : `${formatRM(scopedReport.recurringIncome)} fixed · ${formatRM(scopedReport.oneOffIncome)} other`}
            </p>
          </div>

          <div className="p-3.5 rounded-xl bg-surface-container-low/75 border border-outline-variant/30 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between text-[11px] font-semibold text-on-surface-variant">
                <span>{t(lang, 'commitments')}</span>
                <span className="text-on-surface-variant inline-flex items-center">
                  <ArrowUpRight size={13} />
                </span>
              </div>
              <p className="text-base sm:text-lg font-bold text-on-surface tabular-nums mt-0.5">
                {formatRM(scopedReport.commitments)}
              </p>
            </div>
            <p className="text-[10px] text-on-surface-variant mt-1.5">
              {scopedReport.commitmentsPct}% {lang === 'bm' ? 'daripada pendapatan' : 'of income'}
            </p>
          </div>

          <div className="p-3.5 rounded-xl bg-surface-container-low/75 border border-outline-variant/30 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between text-[11px] font-semibold text-on-surface-variant">
                <span>{t(lang, 'total_spent')}</span>
                <span className="text-danger inline-flex items-center">
                  <ArrowUpRight size={13} />
                </span>
              </div>
              <p className="text-base sm:text-lg font-bold text-danger tabular-nums mt-0.5">
                {formatRM(scopedReport.spent)}
              </p>
            </div>
            <p className="text-[10px] text-on-surface-variant mt-1.5">
              {scopedReport.spentPct}% {lang === 'bm' ? 'daripada pendapatan' : 'of income'}
            </p>
          </div>

          <div
            className={`p-3.5 rounded-xl border flex flex-col justify-between ${
              scopedReport.netCashFlow < 0
                ? 'bg-danger/10 border-danger/30'
                : 'bg-primary-fixed/30 border-primary/25'
            }`}
          >
            <div>
              <div className="flex items-center justify-between text-[11px] font-semibold text-on-surface-variant">
                <span>{t(lang, 'net_cash_flow')}</span>
                <span className={scopedReport.netCashFlow < 0 ? 'text-danger' : 'text-primary'}>
                  {scopedReport.netCashFlow < 0 ? <AlertTriangle size={13} /> : <ShieldCheck size={13} />}
                </span>
              </div>
              <p
                className={`text-base sm:text-lg font-bold tabular-nums mt-0.5 ${
                  scopedReport.netCashFlow < 0 ? 'text-danger' : 'text-primary'
                }`}
              >
                {scopedReport.netCashFlow < 0 ? '-' : '+'}
                {formatRM(Math.abs(scopedReport.netCashFlow))}
              </p>
            </div>
            <p className="text-[10px] text-on-surface-variant mt-1.5">
              {scopedReport.netCashFlow >= 0
                ? lang === 'bm'
                  ? `Baki simpanan (${scopedReport.savingsRate}%)`
                  : `Retained buffer (${scopedReport.savingsRate}%)`
                : lang === 'bm'
                  ? 'Defisit melebihi pendapatan'
                  : 'Outflow exceeds income'}
            </p>
          </div>
        </div>

        {/* Dual Visual Bar Gauge: Inflow vs Outflow */}
        {(scopedReport.income > 0 || scopedReport.totalOutflow > 0) && (
          <div className="flex flex-col gap-2 p-3.5 rounded-xl bg-surface-container-low/65 border border-outline-variant/25">
            <div className="flex items-center justify-between text-xs font-semibold">
              <span className="text-on-surface-variant">{t(lang, 'inflow_vs_outflow')}:</span>
              <span className="tabular-nums text-on-surface">
                {lang === 'bm' ? 'Keluar' : 'Outflow'} {formatRM(scopedReport.totalOutflow)} /{' '}
                {lang === 'bm' ? 'Masuk' : 'Inflow'} {formatRM(scopedReport.income)}
              </span>
            </div>

            {/* Stacked Outflow Bar against Inflow */}
            <div className="w-full h-3 rounded-full bg-surface-container-high overflow-hidden flex relative">
              {scopedReport.commitments > 0 && (
                <div
                  className="h-full bg-outline-variant transition-all"
                  style={{
                    width: `${Math.min(
                      100,
                      Math.round(
                        (scopedReport.commitments /
                          (scopedReport.income || scopedReport.totalOutflow)) *
                          100,
                      ),
                    )}%`,
                  }}
                  title={`${t(lang, 'commitments')}: ${formatRM(scopedReport.commitments)}`}
                />
              )}
              {scopedReport.spent > 0 && (
                <div
                  className={`h-full transition-all ${
                    scopedReport.netCashFlow < 0 ? 'bg-danger' : 'bg-primary'
                  }`}
                  style={{
                    width: `${Math.min(
                      100,
                      Math.round(
                        (scopedReport.spent /
                          (scopedReport.income || scopedReport.totalOutflow)) *
                          100,
                      ),
                    )}%`,
                  }}
                  title={`${t(lang, 'total_spent')}: ${formatRM(scopedReport.spent)}`}
                />
              )}
              {scopedReport.netCashFlow > 0 && (
                <div
                  className="h-full bg-success/40 transition-all flex-1"
                  title={`${t(lang, 'surplus')}: ${formatRM(scopedReport.netCashFlow)}`}
                />
              )}
            </div>

            {/* Visual Legend */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-on-surface-variant pt-1">
              <div className="flex items-center gap-3 flex-wrap">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-outline-variant" />
                  <span>{t(lang, 'commitments')}</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className={`w-2.5 h-2.5 rounded-sm ${
                      scopedReport.netCashFlow < 0 ? 'bg-danger' : 'bg-primary'
                    }`}
                  />
                  <span>{t(lang, 'total_spent')}</span>
                </span>
                {scopedReport.netCashFlow > 0 && (
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-sm bg-success/60" />
                    <span>{t(lang, 'surplus')}</span>
                  </span>
                )}
              </div>
              <span className="text-[10px] tabular-nums">
                {scopedReport.outflowPct}% {lang === 'bm' ? 'digunakan' : 'consumed'}
              </span>
            </div>
          </div>
        )}

        {/* Expandable Breakdown Drawer */}
        {breakdownOpen && (
          <div className="rounded-xl bg-surface-container-low/80 border border-outline-variant/35 p-4 flex flex-col gap-4 text-xs">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Left Column: Inflow Sources */}
              <div className="flex flex-col gap-2.5 p-3 rounded-lg bg-surface-container-lowest/80 border border-outline-variant/25">
                <div className="flex items-center justify-between font-bold text-on-surface border-b border-outline-variant/30 pb-2">
                  <span className="flex items-center gap-1.5">
                    <Wallet size={14} className="text-success" />
                    <span>{t(lang, 'total_inflow')}</span>
                  </span>
                  <span className="text-success font-extrabold tabular-nums">
                    {formatRM(scopedReport.income)}
                  </span>
                </div>

                <div className="flex flex-col gap-1.5 pt-1 text-on-surface-variant">
                  <div className="flex items-center justify-between">
                    <span>{t(lang, 'recurring_allowance')}</span>
                    <span className="font-semibold text-on-surface tabular-nums">
                      {formatRM(scopedReport.recurringIncome)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>{t(lang, 'additional_income')}</span>
                    <span className="font-semibold text-on-surface tabular-nums">
                      {formatRM(scopedReport.oneOffIncome)}
                    </span>
                  </div>
                </div>

                {onOpenIncomeAdd && reportScope === 'period' && (
                  <button
                    type="button"
                    onClick={onOpenIncomeAdd}
                    className="mt-2 min-h-[36px] px-3 rounded-lg bg-success/15 border border-success/30 text-success text-[11px] font-bold hover:bg-success/25 flex items-center justify-center gap-1"
                  >
                    <Plus size={13} />
                    <span>{t(lang, 'add_income')}</span>
                  </button>
                )}
              </div>

              {/* Right Column: Outflow Allocation */}
              <div className="flex flex-col gap-2.5 p-3 rounded-lg bg-surface-container-lowest/80 border border-outline-variant/25">
                <div className="flex items-center justify-between font-bold text-on-surface border-b border-outline-variant/30 pb-2">
                  <span className="flex items-center gap-1.5">
                    <ArrowUpRight size={14} className="text-danger" />
                    <span>{t(lang, 'total_outflow')}</span>
                  </span>
                  <span className="text-danger font-extrabold tabular-nums">
                    {formatRM(scopedReport.totalOutflow)}
                  </span>
                </div>

                <div className="flex flex-col gap-1.5 pt-1 text-on-surface-variant">
                  <div className="flex items-center justify-between">
                    <span>{t(lang, 'commitments')}</span>
                    <span className="font-semibold text-on-surface tabular-nums">
                      {formatRM(scopedReport.commitments)} ({scopedReport.commitmentsPct}%)
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>{t(lang, 'flexible_spending')}</span>
                    <span className="font-semibold text-on-surface tabular-nums">
                      {formatRM(scopedReport.spent)} ({scopedReport.spentPct}%)
                    </span>
                  </div>
                  <div className="flex items-center justify-between border-t border-outline-variant/25 pt-1.5 font-bold">
                    <span>{t(lang, 'net_cash_flow')}</span>
                    <span
                      className={`tabular-nums ${
                        scopedReport.netCashFlow < 0 ? 'text-danger' : 'text-primary'
                      }`}
                    >
                      {scopedReport.netCashFlow < 0 ? '-' : '+'}
                      {formatRM(Math.abs(scopedReport.netCashFlow))}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Student Financial Verdict Callout */}
            <div
              className={`p-3 rounded-xl border flex items-start gap-2.5 leading-relaxed ${
                scopedReport.netCashFlow >= 0
                  ? 'bg-primary-fixed/20 border-primary/25 text-on-surface'
                  : 'bg-danger/10 border-danger/25 text-on-surface'
              }`}
            >
              <div
                className={`p-1.5 rounded-lg shrink-0 mt-0.5 ${
                  scopedReport.netCashFlow >= 0
                    ? 'bg-primary text-on-primary'
                    : 'bg-danger text-on-danger'
                }`}
              >
                <Sparkles size={14} />
              </div>
              <div className="min-w-0">
                <p className="font-bold text-xs text-on-surface">
                  {t(lang, 'cash_flow_verdict')}
                </p>
                <p className="text-[11px] text-on-surface-variant mt-0.5">
                  {scopedReport.income <= 0 && scopedReport.spent <= 0
                    ? lang === 'bm'
                      ? 'Belum ada rekod pendapatan atau perbelanjaan untuk tempoh ini. Rekod transaksi anda untuk melihat analisis lengkap.'
                      : 'No income or expense records saved for this period. Log transactions to see complete cash flow analytics.'
                    : scopedReport.netCashFlow >= scopedReport.income * 0.2 && scopedReport.income > 0
                      ? lang === 'bm'
                        ? `Aliran tunai anda sangat sihat! Anda berjaya mengekalkan ${formatRM(scopedReport.netCashFlow)} (${scopedReport.savingsRate}%) daripada jumlah elaun anda. Pertimbangkan untuk memindahkan lebihan ini ke Tabung Simpanan atau dana kecemasan.`
                        : `Your cash flow is thriving! You retained ${formatRM(scopedReport.netCashFlow)} (${scopedReport.savingsRate}%) of your income. Consider moving some surplus into your savings goals or emergency cushion.`
                      : scopedReport.netCashFlow >= 0 && scopedReport.income > 0
                        ? lang === 'bm'
                          ? `Aliran tunai positif sebanyak ${formatRM(scopedReport.netCashFlow)} (${scopedReport.savingsRate}% dari pendapatan), tetapi margin anda agak tipis. Pantau perbelanjaan harian agar tidak terlebih bajet.`
                          : `Positive cash flow of ${formatRM(scopedReport.netCashFlow)} (${scopedReport.savingsRate}% of income), but your remaining buffer is slim. Keep daily spending in check.`
                        : lang === 'bm'
                          ? `Amaran: Anda berada dalam defisit sebanyak ${formatRM(Math.abs(scopedReport.netCashFlow))}. Jumlah komitmen dan belanja telah melebihi pendapatan anda. Semak kategori tertinggi anda untuk mengurangkan kos bukan keperluan.`
                          : `Warning: You are running a deficit of ${formatRM(Math.abs(scopedReport.netCashFlow))}. Outflows exceed your income. Review your top spending categories to curb non-essential expenses.`}
                </p>
              </div>
            </div>
          </div>
        )}

        <p className="text-[11px] text-on-surface-variant">
          {lang === 'bm'
            ? 'Nota: Prinsipal & bayaran balik hutang dijejak berasingan dalam Hutang & Pinjaman dan tidak dikira dua kali di sini.'
            : 'Note: Debt principal & repayments are tracked separately in Debts and are not double-counted here.'}
        </p>
      </section>

      {/* Instant Smart Insights */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-3.5 min-w-0">
        {localInsights.map((ins, i) => (
          <div
            key={i}
            className="glass-card rounded-2xl p-4 flex items-start gap-3 border border-outline-variant/30 min-w-0"
          >
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                ins.tone === 'warn'
                  ? 'bg-secondary-fixed text-warning'
                  : ins.tone === 'good'
                    ? 'bg-success/15 text-success'
                    : 'bg-primary-fixed/60 text-primary'
              }`}
            >
              <Sparkles size={18} />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-on-surface break-words">{ins.title}</h2>
              <p className="text-xs sm:text-sm text-on-surface-variant mt-0.5 leading-relaxed break-words">
                {ins.body}
              </p>
            </div>
          </div>
        ))}
      </section>

      {/* Top Grid: Category Donut + Daily Trend */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-4 min-w-0">
        {/* Category Breakdown Donut Chart — Donut centered above vertical category list */}
        <article className="glass-card rounded-2xl p-5 sm:p-6 flex flex-col gap-5 min-w-0 overflow-hidden">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <h2 className="text-base sm:text-[18px] leading-6 font-bold text-on-surface truncate">
                {t(lang, 'cat_breakdown')}
              </h2>
              <p className="text-xs text-on-surface-variant truncate">{scopedReport.label}</p>
            </div>
            <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-surface-container-low text-primary shrink-0">
              <PieChartIcon size={18} />
            </span>
          </div>

          {scopedTotalSpent <= 0 ? (
            <div className="py-8 px-4 rounded-xl bg-surface-container-low/60 border border-dashed border-outline-variant/50 text-center flex flex-col items-center gap-2.5 my-auto">
              <div className="w-11 h-11 rounded-2xl bg-primary-fixed/60 text-primary flex items-center justify-center">
                <PieChartIcon size={20} />
              </div>
              <p className="text-sm font-semibold text-on-surface">
                {reportScope === 'period' && isEmptyPastMonth
                  ? lang === 'bm'
                    ? `Tiada rekod disimpan untuk ${monthLabel}`
                    : `No records saved for ${monthLabel}`
                  : lang === 'bm'
                    ? `Tiada perbelanjaan dalam ${scopedReport.label}`
                    : `No spending recorded for ${scopedReport.label}`}
              </p>
              <p className="text-xs sm:text-sm text-on-surface-variant max-w-xs">
                {reportScope === 'period' && isEmptyPastMonth
                  ? lang === 'bm'
                    ? 'Tiada transaksi atau rekod bajet disimpan pada bulan lepas ini.'
                    : 'No transactions or budget records were saved in this previous period.'
                  : lang === 'bm'
                    ? 'Carta pecahan kategori akan muncul selepas anda merekodkan perbelanjaan.'
                    : 'Your category breakdown ring will populate as soon as you log an expense.'}
              </p>
              {reportScope === 'period' && isEmptyPastMonth ? (
                <button
                  type="button"
                  onClick={onBackToCurrentMonth}
                  className="mt-1 min-h-[44px] px-4 rounded-xl bg-primary-fixed/60 text-on-primary-fixed-variant text-xs font-semibold hover:bg-primary-fixed"
                >
                  {t(lang, 'back_to_this_month')}
                </button>
              ) : onOpenQuickAdd ? (
                <button
                  type="button"
                  onClick={onOpenQuickAdd}
                  className="mt-1 min-h-[44px] px-4 rounded-xl bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container inline-flex items-center gap-1.5"
                >
                  <Plus size={14} />
                  <span>{t(lang, 'quick_add')}</span>
                </button>
              ) : null}
            </div>
          ) : (
            <div className="flex flex-col items-center gap-5 w-full min-w-0">
              {/* Centered Donut */}
              <div className="relative w-40 h-40 shrink-0 flex items-center justify-center">
                <svg
                  aria-label="Category Breakdown Donut Chart"
                  className="w-full h-full -rotate-90"
                  role="img"
                  viewBox="0 0 120 120"
                >
                  <circle
                    cx="60"
                    cy="60"
                    fill="none"
                    r="46"
                    stroke="rgba(188,201,198,0.28)"
                    strokeWidth="14"
                  />
                  {donutSegments.map((seg) => (
                    <circle
                      key={seg.id}
                      cx="60"
                      cy="60"
                      fill="none"
                      r="46"
                      stroke={seg.color}
                      strokeDasharray={seg.dashArray}
                      strokeDashoffset={seg.dashOffset}
                      strokeLinecap="butt"
                      strokeWidth="14"
                    />
                  ))}
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-4">
                  <span className="text-[11px] font-medium text-on-surface-variant">
                    {t(lang, 'total_spent')}
                  </span>
                  <span className="text-base sm:text-[18px] leading-6 font-bold text-on-surface tabular-nums">
                    {formatRM(scopedTotalSpent)}
                  </span>
                </div>
              </div>

              {/* Vertical Category List Underneath */}
              <div className="w-full flex flex-col gap-2">
                {donutSegments.map((seg) => (
                  <div
                    key={seg.id}
                    className="flex flex-col gap-1.5 p-2.5 rounded-xl bg-surface-container-low/75 min-w-0"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-3 h-3 rounded-full shrink-0"
                          style={{ backgroundColor: seg.color }}
                        />
                        <span className="text-xs sm:text-sm font-medium text-on-surface truncate">
                          {translateCategory(lang, seg.name, seg.nameBm)}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0 tabular-nums">
                        <span className="text-xs sm:text-sm font-semibold text-on-surface">
                          {formatRM(seg.value)}
                        </span>
                        <span className="text-xs font-bold text-on-surface-variant w-8 text-right">
                          {seg.pct}%
                        </span>
                      </div>
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-surface-container-high overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{ width: `${seg.pct}%`, backgroundColor: seg.color }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </article>

        {/* Daily Spending Bar Chart */}
        <article className="glass-card rounded-2xl p-5 sm:p-6 flex flex-col justify-between gap-4 min-w-0 overflow-hidden">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <h2 className="text-base sm:text-[18px] leading-6 font-bold text-on-surface truncate">
                {lang === 'bm' ? 'Corak Perbelanjaan Harian' : 'Daily Spending Trend'}
              </h2>
              <p className="text-xs text-on-surface-variant truncate">{monthLabel}</p>
            </div>
            <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-surface-container-low text-primary shrink-0">
              <TrendingUp size={18} />
            </span>
          </div>

          {dailySeries.every((d) => d.amount <= 0) ? (
            <div className="py-8 px-4 rounded-xl bg-surface-container-low/60 border border-dashed border-outline-variant/50 text-center flex flex-col items-center gap-2 my-auto">
              <div className="w-11 h-11 rounded-2xl bg-primary-fixed/60 text-primary flex items-center justify-center">
                <TrendingUp size={20} />
              </div>
              <p className="text-sm font-semibold text-on-surface">
                {lang === 'bm' ? 'Belum ada corak harian' : 'No daily trend data yet'}
              </p>
              <p className="text-xs sm:text-sm text-on-surface-variant max-w-xs">
                {lang === 'bm'
                  ? `Graf bar harian untuk ${monthLabel} akan dipaparkan selepas transaksi pertama anda.`
                  : `Your daily spending bar chart for ${monthLabel} will appear once you log transactions.`}
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-3 w-full min-w-0">
              {/* Interactive Selected-Day Readout with Mobile Arrow Navigation */}
              <div className="rounded-xl bg-surface-container-low/85 border border-outline-variant/30 p-1.5 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => stepSelectedDay(-1)}
                  disabled={dailyChartStats.chosenIndex <= 0}
                  aria-label={lang === 'bm' ? 'Hari sebelumnya' : 'Previous day'}
                  className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-lg bg-surface-container-lowest border border-outline-variant/45 text-on-surface hover:bg-surface-container disabled:opacity-35 disabled:pointer-events-none flex items-center justify-center shrink-0 transition-colors"
                >
                  <ChevronLeft size={18} />
                </button>

                <div className="min-w-0 flex-1 text-center px-1">
                  <div className="flex items-center justify-center gap-1.5 flex-wrap text-xs sm:text-sm">
                    <span className="font-semibold text-on-surface truncate">
                      {dailyChartStats.chosenDay?.fullDateLabel}
                    </span>
                    <span aria-hidden="true" className="text-outline">
                      ·
                    </span>
                    <span
                      className={`font-bold tabular-nums ${
                        dailyChartStats.chosenDay &&
                        showDailyLimit &&
                        dailyChartStats.chosenDay.amount > dailySafeToSpend
                          ? 'text-warning'
                          : 'text-primary'
                      }`}
                    >
                      {formatRM(dailyChartStats.chosenDay?.amount ?? 0)}
                    </span>
                  </div>
                  <div className="flex items-center justify-center gap-2 text-[11px] text-on-surface-variant tabular-nums mt-0.5 flex-wrap">
                    <span>
                      {lang === 'bm' ? 'Hari' : 'Day'} {dailyChartStats.chosenIndex + 1}/
                      {dailySeries.length}
                    </span>
                    {dailyChartStats.peakDay && (
                      <>
                        <span aria-hidden="true">·</span>
                        <button
                          type="button"
                          onClick={() => setSelectedDateKey(dailyChartStats.peakDay!.dateKey)}
                          className="hover:text-primary underline decoration-dotted underline-offset-2"
                        >
                          {lang === 'bm' ? 'Tertinggi:' : 'Peak:'}{' '}
                          <strong className="text-on-surface font-semibold">
                            {formatRM(dailyChartStats.peakDay.amount)}
                          </strong>
                        </button>
                      </>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => stepSelectedDay(1)}
                  disabled={dailyChartStats.chosenIndex >= dailySeries.length - 1}
                  aria-label={lang === 'bm' ? 'Hari seterusnya' : 'Next day'}
                  className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-lg bg-surface-container-lowest border border-outline-variant/45 text-on-surface hover:bg-surface-container disabled:opacity-35 disabled:pointer-events-none flex items-center justify-center shrink-0 transition-colors"
                >
                  <ChevronRight size={18} />
                </button>
              </div>

              {/* Full-width Responsive Bar Chart */}
              <div className="flex items-stretch gap-1.5 pt-1 w-full min-w-0">
                <div className="flex flex-col justify-between text-[10px] text-on-surface-variant tabular-nums text-right pr-1 py-0.5 select-none shrink-0 w-10">
                  <span>{Math.round(dailyChartStats.niceMax)}</span>
                  <span>{Math.round(dailyChartStats.niceMax / 2)}</span>
                  <span>0</span>
                </div>

                <div
                  className="relative flex-1 min-w-0 h-36 border-b border-outline-variant/50 flex items-end"
                  onKeyDown={(e) => {
                    if (e.key === 'ArrowLeft') {
                      e.preventDefault();
                      stepSelectedDay(-1);
                    } else if (e.key === 'ArrowRight') {
                      e.preventDefault();
                      stepSelectedDay(1);
                    }
                  }}
                >
                  <div
                    aria-hidden="true"
                    className="absolute inset-x-0 top-0 border-t border-dashed border-outline-variant/35 pointer-events-none"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-x-0 top-1/2 border-t border-dashed border-outline-variant/35 pointer-events-none"
                  />

                  {showDailyLimit && dailySafeToSpend <= dailyChartStats.niceMax && (
                    <div
                      aria-hidden="true"
                      style={{
                        bottom: `${Math.min(98, (dailySafeToSpend / dailyChartStats.niceMax) * 100)}%`,
                      }}
                      className="absolute inset-x-0 border-t border-dashed border-primary/70 pointer-events-none z-10"
                    />
                  )}

                  <div className="relative z-20 w-full h-full flex items-end gap-[2px]">
                    {dailySeries.map((d) => {
                      const isChosen = dailyChartStats.chosenDay?.dateKey === d.dateKey;
                      const isOverLimit = showDailyLimit && d.amount > dailySafeToSpend;
                      const heightPct =
                        d.amount > 0
                          ? Math.max(6, Math.min(100, (d.amount / dailyChartStats.niceMax) * 100))
                          : 2;
                      return (
                        <button
                          key={d.dateKey}
                          type="button"
                          onMouseEnter={() => setSelectedDateKey(d.dateKey)}
                          onFocus={() => setSelectedDateKey(d.dateKey)}
                          onClick={() => setSelectedDateKey(d.dateKey)}
                          aria-pressed={isChosen}
                          aria-label={`${d.fullDateLabel}: ${formatRM(d.amount)}`}
                          className={`flex-1 h-full flex flex-col justify-end items-center focus:outline-none group min-w-0 rounded-t-sm transition-colors ${
                            isChosen ? 'bg-primary/10' : ''
                          }`}
                        >
                          <span
                            style={{ height: `${heightPct}%` }}
                            className={`w-full max-w-[12px] rounded-t-sm transition-all ${
                              d.amount <= 0
                                ? isChosen
                                  ? 'bg-primary/55 ring-2 ring-primary/35'
                                  : 'bg-surface-container-high/70 group-hover:bg-primary/30'
                                : isOverLimit
                                  ? isChosen
                                    ? 'bg-warning ring-2 ring-warning/45'
                                    : 'bg-warning/80 group-hover:bg-warning'
                                  : isChosen
                                    ? 'bg-primary ring-2 ring-primary/45'
                                    : 'bg-primary/75 group-hover:bg-primary'
                            }`}
                          />
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* X-Axis Labels + Legend Strictly Below */}
              <div className="flex items-center justify-between text-[10px] text-on-surface-variant tabular-nums pl-11">
                {dailyChartStats.xTicks.map((tick) => (
                  <span key={tick.dateKey}>{tick.label}</span>
                ))}
              </div>

              <div className="flex flex-col gap-1.5 text-[11px] text-on-surface-variant pt-2 border-t border-outline-variant/25">
                {showDailyLimit && (
                  <div className="flex flex-wrap items-center gap-3 tabular-nums">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-sm bg-primary/80" />
                      <span>{lang === 'bm' ? 'Dalam had' : 'Within limit'}</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-sm bg-warning/85" />
                      <span>{lang === 'bm' ? 'Melebihi had' : 'Above limit'}</span>
                    </span>
                    <span>
                      ({formatRM(dailySafeToSpend)}/{lang === 'bm' ? 'hari' : 'day'})
                    </span>
                  </div>
                )}
              </div>
            </div>
          )}
        </article>
      </section>

      {/* Yearly Jan–Dec Bar Chart */}
      <section className="glass-card rounded-2xl p-5 sm:p-6 flex flex-col gap-4 min-w-0 overflow-hidden">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h2 className="text-base sm:text-[18px] leading-6 font-bold text-on-surface truncate">
              {lang === 'bm' ? `Ringkasan Tahunan (${year})` : `Yearly Spending (${year})`}
            </h2>
            <p className="text-xs text-on-surface-variant truncate">
              {lang === 'bm' ? 'Januari hingga Disember' : 'January to December'}
            </p>
          </div>
          <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-surface-container-low text-primary shrink-0">
            <BarChart3 size={18} />
          </span>
        </div>

        {yearlyBars.every((b) => b.amount <= 0) ? (
          <p className="text-sm text-on-surface-variant py-3 text-center">
            {lang === 'bm'
              ? `Belum ada perbelanjaan direkodkan untuk tahun ${year}.`
              : `No spending recorded for ${year} yet.`}
          </p>
        ) : (
          <div className="grid grid-cols-12 items-end gap-1 sm:gap-2 h-36 pt-3 w-full">
            {yearlyBars.map((bar) => {
              const isSelected = bar.monthKey === selectedMonthKey;
              const heightPct =
                bar.amount > 0 ? Math.max(10, Math.min(95, Math.round((bar.amount / maxYearly) * 90))) : 5;
              return (
                <div
                  key={bar.monthKey}
                  className="flex flex-col items-center gap-1 h-full justify-end min-w-0"
                >
                  <div
                    className={`w-full max-w-[28px] rounded-t-md transition-all ${
                      isSelected
                        ? 'bg-primary shadow-sm'
                        : bar.amount > 0
                          ? 'bg-primary-fixed-dim/70'
                          : 'bg-surface-container-high/50'
                    }`}
                    style={{ height: `${heightPct}%` }}
                  />
                  <span
                    className={`text-[10px] sm:text-[11px] truncate max-w-full ${
                      isSelected ? 'text-primary font-bold' : 'text-on-surface-variant font-medium'
                    }`}
                  >
                    {bar.label.slice(0, 3)}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* AI Coaching + Receipt Scanner */}
      <section className="glass-card rounded-2xl p-5 sm:p-6 flex flex-col gap-4 min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-primary-fixed text-on-primary-fixed-variant flex items-center justify-center shrink-0">
              <Sparkles size={20} />
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-[18px] leading-6 font-bold text-on-surface truncate">
                {t(lang, 'ai_insights_title')}
              </h2>
              <p className="text-xs text-on-surface-variant truncate">{t(lang, 'ai_insights_sub')}</p>
            </div>
          </div>

          <button
            type="button"
            disabled={refreshing}
            onClick={handleRefresh}
            className="min-h-[44px] px-4 rounded-full bg-surface-container-lowest border border-outline-variant/60 text-xs font-semibold text-primary hover:bg-surface-container disabled:opacity-60 inline-flex items-center gap-1.5 shrink-0"
          >
            <RefreshCw size={14} className={refreshing ? 'animate-spin' : ''} />
            <span>
              {refreshing ? (lang === 'en' ? 'Analyzing...' : 'Menganalisis...') : t(lang, 'refresh_ai')}
            </span>
          </button>
        </div>

        {aiError && (
          <div className="p-3.5 rounded-xl bg-error-container text-on-error-container text-xs sm:text-sm font-medium">
            {aiError}
          </div>
        )}

        {refreshing ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 animate-pulse">
            {[1, 2, 3].map((idx) => (
              <div
                key={idx}
                className="rounded-2xl bg-surface-container-low/75 p-4 flex flex-col gap-2.5 border border-outline-variant/30"
              >
                <div className="h-5 w-20 rounded-full bg-surface-container-high" />
                <div className="h-4 w-3/4 rounded bg-surface-container-high" />
                <div className="h-3 w-full rounded bg-surface-container-high/70" />
                <div className="h-3 w-5/6 rounded bg-surface-container-high/70" />
              </div>
            ))}
          </div>
        ) : aiTips.length === 0 ? (
          <div className="rounded-xl bg-surface-container-low/60 border border-dashed border-outline-variant/50 p-4 text-sm text-on-surface-variant leading-relaxed">
            {lang === 'bm'
              ? 'Belum ada tip AI dijana lagi. Tekan "Jana Tip AI" di atas untuk cadangan bajet peribadi.'
              : 'No AI tips generated yet. Tap "Generate AI Tips" above for 3 tailored campus suggestions.'}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
            {aiTips.map((tip, idx) => (
              <div
                key={`${tip.title}-${idx}`}
                className="rounded-2xl bg-surface-container-low/75 p-4 flex flex-col gap-2 border border-outline-variant/30 min-w-0"
              >
                <span
                  className={`self-start text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${
                    tip.badgeTone === 'warning'
                      ? 'text-warning bg-secondary-fixed/50'
                      : 'text-success bg-surface-container-lowest'
                  }`}
                >
                  {tip.badge}
                </span>
                <h3 className="text-sm font-bold text-on-surface break-words">{tip.title}</h3>
                <p className="text-xs sm:text-sm leading-relaxed text-on-surface-variant line-clamp-3 break-words">
                  {tip.description}
                </p>
              </div>
            ))}
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
          <button
            type="button"
            onClick={onOpenAiChat}
            className="flex-1 min-h-[48px] px-5 rounded-xl bg-primary text-on-primary text-sm font-semibold flex items-center justify-center gap-2 shadow-sm hover:bg-primary-container"
          >
            <Bot size={17} />
            <span>{t(lang, 'ask_ai_assistant')}</span>
          </button>
          <button
            type="button"
            onClick={onOpenReceiptScanner}
            className="flex-1 min-h-[48px] px-5 rounded-xl bg-surface-container-lowest border border-primary text-primary text-sm font-semibold flex items-center justify-center gap-2 hover:bg-primary-fixed/25"
          >
            <ScanLine size={17} />
            <span>{t(lang, 'scan_receipt')}</span>
          </button>
        </div>
      </section>

      {/* Budget Performance Bars (Period scope when Category Limits enabled) */}
      {budgetLimitsEnabled && budgetedCategories.length > 0 && reportScope === 'period' && (
        <section className="glass-card rounded-2xl p-5 sm:p-6 flex flex-col gap-3.5 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base sm:text-[18px] leading-6 font-bold text-on-surface">
                {lang === 'bm' ? 'Prestasi Had Bajet Kategori' : 'Budget Performance by Category'}
              </h2>
              <p className="text-xs text-on-surface-variant">
                {lang === 'bm'
                  ? `Amaran pada ${budgetAlertThresholdPct}% penggunaan`
                  : `Alerts trigger at ${budgetAlertThresholdPct}% usage`}
              </p>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {budgetedCategories.map((cat) => {
              const barPct = Math.min(100, cat.pct);
              const isOver = cat.pct > 100;
              const isWarn = !isOver && cat.pct >= budgetAlertThresholdPct;
              return (
                <div
                  key={cat.id}
                  className="p-3.5 rounded-xl bg-surface-container-low/75 border border-outline-variant/30 flex flex-col gap-2"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-on-surface truncate">
                      {translateCategory(lang, cat.name, cat.nameBm)}
                    </span>
                    <span
                      className={`font-bold tabular-nums shrink-0 ${
                        isOver ? 'text-danger' : isWarn ? 'text-warning' : 'text-on-surface'
                      }`}
                    >
                      {formatRM(cat.spentAmt)} / {formatRM(cat.monthlyBudget)} ({cat.pct}%)
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-surface-container-high overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        isOver ? 'bg-danger' : isWarn ? 'bg-warning' : 'bg-primary'
                      }`}
                      style={{ width: `${barPct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Savings Progress + Debt Portfolio Summary */}
      {(savingsGoals.length > 0 || debts.length > 0) && (
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-4 min-w-0">
          {savingsGoals.length > 0 && (
            <article className="glass-card rounded-2xl p-5 sm:p-6 flex flex-col gap-3.5 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <h2 className="text-base font-bold text-on-surface truncate">
                    {t(lang, 'savings_goal')}
                  </h2>
                  <p className="text-xs text-on-surface-variant tabular-nums">
                    {formatRM(savingsSummary.saved)} / {formatRM(savingsSummary.target)} (
                    {savingsSummary.pct}%)
                  </p>
                </div>
                <span className="w-10 h-10 rounded-xl bg-success/15 text-success flex items-center justify-center shrink-0">
                  <Target size={18} />
                </span>
              </div>
              <div className="flex flex-col gap-2.5">
                {savingsGoals.map((goal) => {
                  const pct =
                    goal.targetAmount > 0
                      ? Math.min(100, Math.round((goal.currentAmount / goal.targetAmount) * 100))
                      : 0;
                  return (
                    <div
                      key={goal.id}
                      className="p-3 rounded-xl bg-surface-container-low/75 border border-outline-variant/30 flex flex-col gap-1.5"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-semibold text-on-surface truncate">{goal.title}</span>
                        <span className="font-bold text-success tabular-nums shrink-0">
                          {formatRM(goal.currentAmount)} / {formatRM(goal.targetAmount)} ({pct}%)
                        </span>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-surface-container-high overflow-hidden">
                        <div className="h-full rounded-full bg-success" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </article>
          )}

          {debts.length > 0 && (
            <article className="glass-card rounded-2xl p-5 sm:p-6 flex flex-col gap-3.5 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <h2 className="text-base font-bold text-on-surface truncate">
                    {t(lang, 'debts_title')}
                  </h2>
                  <p className="text-xs text-on-surface-variant">
                    {lang === 'bm'
                      ? 'Diasingkan daripada pendapatan & belanja bulanan'
                      : 'Tracked separately from monthly income & spending'}
                  </p>
                </div>
                <span className="w-10 h-10 rounded-xl bg-surface-container-low text-primary flex items-center justify-center shrink-0">
                  <HandCoins size={18} />
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2.5">
                <div className="p-3 rounded-xl bg-surface-container-low/75 border border-outline-variant/30">
                  <p className="text-[11px] font-semibold text-on-surface-variant">
                    {t(lang, 'i_owe')}
                  </p>
                  <p className="text-sm font-bold text-danger tabular-nums mt-0.5">
                    {formatRM(debtPortfolio.totalOwedRemaining)}
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-surface-container-low/75 border border-outline-variant/30">
                  <p className="text-[11px] font-semibold text-on-surface-variant">
                    {t(lang, 'owed_to_me')}
                  </p>
                  <p className="text-sm font-bold text-success tabular-nums mt-0.5">
                    {formatRM(debtPortfolio.totalLentRemaining)}
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-surface-container-low/75 border border-outline-variant/30">
                  <p className="text-[11px] font-semibold text-on-surface-variant">
                    {t(lang, 'net_position')}
                  </p>
                  <p
                    className={`text-sm font-bold tabular-nums mt-0.5 ${
                      debtPortfolio.netPosition < 0 ? 'text-danger' : 'text-primary'
                    }`}
                  >
                    {debtPortfolio.netPosition < 0 ? '-' : '+'}
                    {formatRM(Math.abs(debtPortfolio.netPosition))}
                  </p>
                </div>
              </div>
              <p className="text-xs text-on-surface-variant">
                {lang === 'bm'
                  ? `${debtPortfolio.activeOwedCount + debtPortfolio.activeLentCount} rekod aktif · ${debtPortfolio.overdueCount} tertunggak · ${debtPortfolio.settledCount} selesai`
                  : `${debtPortfolio.activeOwedCount + debtPortfolio.activeLentCount} active · ${debtPortfolio.overdueCount} overdue · ${debtPortfolio.settledCount} settled`}
              </p>
            </article>
          )}
        </section>
      )}

      {/* Printable Financial Report (PDF / Print Statement) */}
      <div id="financial-report-printable" className="hidden print:block space-y-5 text-slate-900">
        <div className="border-b-2 border-slate-300 pb-3 flex items-start justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-slate-900">
              SiswaBajet — {lang === 'bm' ? 'Penyata Kewangan Pelajar' : 'Student Financial Statement'}
            </h1>
            <p className="text-sm text-slate-700 mt-0.5">
              {userName} · {formatCampusName(campus) || 'UiTM Kota Kinabalu'}
            </p>
          </div>
          <div className="text-right text-xs text-slate-600">
            <p className="font-semibold text-slate-800">{scopedReport.label}</p>
            <p>
              {lang === 'bm' ? 'Dijana pada:' : 'Generated:'} {todayDateKey}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-4 gap-3 border border-slate-300 rounded-lg p-3 bg-slate-50">
          <div>
            <p className="text-[11px] uppercase text-slate-600 font-semibold">{t(lang, 'income')}</p>
            <p className="text-sm font-bold tabular-nums">{formatRM(scopedReport.income)}</p>
          </div>
          <div>
            <p className="text-[11px] uppercase text-slate-600 font-semibold">
              {t(lang, 'commitments')}
            </p>
            <p className="text-sm font-bold tabular-nums">{formatRM(scopedReport.commitments)}</p>
          </div>
          <div>
            <p className="text-[11px] uppercase text-slate-600 font-semibold">
              {t(lang, 'total_spent')}
            </p>
            <p className="text-sm font-bold tabular-nums">{formatRM(scopedReport.spent)}</p>
          </div>
          <div>
            <p className="text-[11px] uppercase text-slate-600 font-semibold">
              {t(lang, 'net_cash_flow')}
            </p>
            <p className="text-sm font-bold tabular-nums">
              {scopedReport.netCashFlow < 0 ? '-' : ''}
              {formatRM(Math.abs(scopedReport.netCashFlow))}
            </p>
          </div>
        </div>

        <div>
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-700 mb-2">
            {t(lang, 'cat_breakdown')}
          </h2>
          <table className="w-full text-xs border-collapse border border-slate-300">
            <thead>
              <tr className="bg-slate-100 text-left">
                <th className="border border-slate-300 px-2.5 py-1.5">
                  {t(lang, 'category')}
                </th>
                <th className="border border-slate-300 px-2.5 py-1.5 text-right">
                  {t(lang, 'amount')} (RM)
                </th>
                <th className="border border-slate-300 px-2.5 py-1.5 text-right">%</th>
              </tr>
            </thead>
            <tbody>
              {donutSegments.map((seg) => (
                <tr key={seg.id}>
                  <td className="border border-slate-300 px-2.5 py-1.5">
                    {translateCategory(lang, seg.name, seg.nameBm)}
                  </td>
                  <td className="border border-slate-300 px-2.5 py-1.5 text-right tabular-nums">
                    {formatRM(seg.value)}
                  </td>
                  <td className="border border-slate-300 px-2.5 py-1.5 text-right tabular-nums">
                    {seg.pct}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {savingsGoals.length > 0 && (
          <div>
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-700 mb-1.5">
              {t(lang, 'savings_goal')}
            </h2>
            <ul className="text-xs space-y-1">
              {savingsGoals.map((g) => (
                <li key={g.id}>
                  {g.title}: {formatRM(g.currentAmount)} / {formatRM(g.targetAmount)}
                </li>
              ))}
            </ul>
          </div>
        )}

        {debts.length > 0 && (
          <div className="border-t border-slate-300 pt-2 text-xs text-slate-700">
            <strong>{t(lang, 'debts_title')}:</strong> {t(lang, 'i_owe')}{' '}
            {formatRM(debtPortfolio.totalOwedRemaining)} · {t(lang, 'owed_to_me')}{' '}
            {formatRM(debtPortfolio.totalLentRemaining)} (
            {lang === 'bm'
              ? 'dikecualikan daripada pendapatan/perbelanjaan biasa'
              : 'excluded from ordinary income/expenses'}
            )
          </div>
        )}

        {academicReminders.filter((r) => r.status === 'pending').length > 0 && (
          <div className="text-xs text-slate-700">
            <strong>{t(lang, 'academic_reminders')}:</strong>{' '}
            {academicReminders
              .filter((r) => r.status === 'pending')
              .slice(0, 5)
              .map((r) => `${r.title} (${r.dueDateKey}${r.amount > 0 ? ` · ${formatRM(r.amount)}` : ''})`)
              .join('; ')}
          </div>
        )}
      </div>
    </>
  );
};
