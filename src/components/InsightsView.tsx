import React, { useMemo, useState } from 'react';
import {
  BarChart3,
  Bot,
  PieChart as PieChartIcon,
  Plus,
  RefreshCw,
  ScanLine,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { t, translateCategory } from '../i18n';
import {
  addDaysToDateKey,
  formatCycleLabel,
  formatRM,
  formatShortDayMonth,
  formatShortWeekdayDay,
  getBudgetCycleRange,
  getShortMonthFromKey,
  isDateInCycle,
  normalizeCategoryName,
  parseMonthKey,
  type BudgetCycleRange,
} from '../store';
import type { AiInsightTip, BudgetCycleMode, CategoryBudget, Expense, Language } from '../types';
import { MonthSelector } from './MonthSelector';

interface InsightsViewProps {
  lang: Language;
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
  totalSpent: number;
  dailySafeToSpend: number;
  dailySafeToSpendEnabled?: boolean;
  budgetLimitsEnabled?: boolean;
  categories: CategoryBudget[];
  categoryTotals: Record<string, number>;
  expenses: Expense[];
  aiTips: AiInsightTip[];
  onRefreshAiTips: () => Promise<void>;
  onOpenAiChat: () => void;
  onOpenReceiptScanner: () => void;
  onOpenQuickAdd?: () => void;
}

export const InsightsView: React.FC<InsightsViewProps> = ({
  lang,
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
  totalSpent,
  dailySafeToSpend,
  dailySafeToSpendEnabled = true,
  categories,
  categoryTotals,
  expenses,
  aiTips,
  onRefreshAiTips,
  onOpenAiChat,
  onOpenReceiptScanner,
  onOpenQuickAdd,
}) => {
  const [refreshing, setRefreshing] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [selectedDateKey, setSelectedDateKey] = useState<string | null>(null);

  const { year } = parseMonthKey(selectedMonthKey);
  const daysInMonth = cycleRange.daysInCycle;
  const monthLabel = formatCycleLabel(selectedMonthKey, cycleMode, paydayDay, lang);
  const isEmptyPastMonth = isPastMonth && !hasPeriodRecords;

  // 1. Category Donut Data
  const circumference = 2 * Math.PI * 46;
  const safeTotal = totalSpent > 0 ? totalSpent : 1;

  const donutSegments = useMemo(() => {
    let cumulativeOffset = 0;
    return categories
      .map((cat) => {
        const val = categoryTotals[cat.name] ?? 0;
        const pct = totalSpent > 0 ? Math.round((val / safeTotal) * 100) : 0;
        const length = totalSpent > 0 ? (val / safeTotal) * circumference : 0;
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
      .filter((s) => s.value > 0 || totalSpent === 0)
      .slice(0, 8);
  }, [categories, categoryTotals, totalSpent, safeTotal, circumference]);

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
      xTicks,
    };
  }, [dailySeries, showDailyLimit, dailySafeToSpend, totalSpent, selectedDateKey]);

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
      {/* Page Header */}
      <section className="flex flex-col gap-1 min-w-0">
        <h1 className="text-[24px] sm:text-[28px] leading-tight font-bold text-on-surface tracking-tight">
          {t(lang, 'insights_ai')}
        </h1>
        <p className="text-sm text-on-surface-variant">{t(lang, 'insights_subtitle')}</p>
      </section>

      {/* Month Selector (same as Dashboard) */}
      <MonthSelector
        lang={lang}
        todayMonthKey={todayMonthKey}
        selectedMonthKey={selectedMonthKey}
        cycleMode={cycleMode}
        paydayDay={paydayDay}
        onShiftMonth={onShiftMonth}
        onBackToCurrentMonth={onBackToCurrentMonth}
      />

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
              <p className="text-xs text-on-surface-variant truncate">{monthLabel}</p>
            </div>
            <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-surface-container-low text-primary shrink-0">
              <PieChartIcon size={18} />
            </span>
          </div>

          {totalSpent <= 0 ? (
            <div className="py-8 px-4 rounded-xl bg-surface-container-low/60 border border-dashed border-outline-variant/50 text-center flex flex-col items-center gap-2.5 my-auto">
              <div className="w-11 h-11 rounded-2xl bg-primary-fixed/60 text-primary flex items-center justify-center">
                <PieChartIcon size={20} />
              </div>
              <p className="text-sm font-semibold text-on-surface">
                {isEmptyPastMonth
                  ? lang === 'bm'
                    ? `Tiada rekod disimpan untuk ${monthLabel}`
                    : `No records saved for ${monthLabel}`
                  : lang === 'bm'
                    ? `Tiada perbelanjaan dalam ${monthLabel}`
                    : `No spending recorded for ${monthLabel}`}
              </p>
              <p className="text-xs sm:text-sm text-on-surface-variant max-w-xs">
                {isEmptyPastMonth
                  ? lang === 'bm'
                    ? 'Tiada transaksi atau rekod bajet disimpan pada bulan lepas ini.'
                    : 'No transactions or budget records were saved in this previous period.'
                  : lang === 'bm'
                    ? 'Carta pecahan kategori akan muncul selepas anda merekodkan perbelanjaan.'
                    : 'Your category breakdown ring will populate as soon as you log an expense.'}
              </p>
              {isEmptyPastMonth ? (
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
                    {formatRM(totalSpent)}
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
              {/* Interactive Selected-Day Readout */}
              <div className="rounded-xl bg-surface-container-low/80 px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-1.5 min-w-0">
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
                {dailyChartStats.peakDay && (
                  <span className="text-[11px] text-on-surface-variant tabular-nums">
                    {lang === 'bm' ? 'Tertinggi:' : 'Peak:'}{' '}
                    <strong className="text-on-surface font-semibold">
                      {formatRM(dailyChartStats.peakDay.amount)}
                    </strong>
                  </span>
                )}
              </div>

              {/* Full-width Responsive Bar Chart */}
              <div className="flex items-stretch gap-1.5 pt-1 w-full min-w-0">
                <div className="flex flex-col justify-between text-[10px] text-on-surface-variant tabular-nums text-right pr-1 py-0.5 select-none shrink-0 w-10">
                  <span>{Math.round(dailyChartStats.niceMax)}</span>
                  <span>{Math.round(dailyChartStats.niceMax / 2)}</span>
                  <span>0</span>
                </div>

                <div className="relative flex-1 min-w-0 h-36 border-b border-outline-variant/50 flex items-end">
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
                          aria-label={`${d.fullDateLabel}: ${formatRM(d.amount)}`}
                          className="flex-1 h-full flex flex-col justify-end items-center focus:outline-none group min-w-0"
                        >
                          <span
                            style={{ height: `${heightPct}%` }}
                            className={`w-full max-w-[12px] rounded-t-sm transition-all ${
                              d.amount <= 0
                                ? isChosen
                                  ? 'bg-primary/40'
                                  : 'bg-surface-container-high/70 group-hover:bg-primary/30'
                                : isOverLimit
                                  ? isChosen
                                    ? 'bg-warning ring-2 ring-warning/35'
                                    : 'bg-warning/80 group-hover:bg-warning'
                                  : isChosen
                                    ? 'bg-primary ring-2 ring-primary/35'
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
    </>
  );
};
