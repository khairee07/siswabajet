import React, { useState } from 'react';
import { t, translateCategory } from '../i18n';
import { formatRM, getMonthLabel, getShortMonth } from '../store';
import type { AiInsightTip, ExpenseCategory, Language } from '../types';

interface InsightsViewProps {
  lang: Language;
  totalSpent: number;
  categoryTotals: Record<ExpenseCategory, number>;
  monthlyTrendHistory: Array<{ month: string; amount: number }>;
  aiTips: AiInsightTip[];
  onRefreshAiTips: () => Promise<void>;
  onOpenAiChat: () => void;
  onOpenReceiptScanner: () => void;
}

const CATEGORY_COLORS: Array<{ key: ExpenseCategory; color: string; dotClass: string }> = [
  { key: 'Food & Drink', color: '#00685f', dotClass: 'bg-primary' },
  { key: 'Groceries', color: '#008378', dotClass: 'bg-primary-container' },
  { key: 'Transport', color: '#fea619', dotClass: 'bg-secondary-container' },
  { key: 'Utilities', color: '#924628', dotClass: 'bg-tertiary' },
];

export const InsightsView: React.FC<InsightsViewProps> = ({
  lang,
  totalSpent,
  categoryTotals,
  monthlyTrendHistory,
  aiTips,
  onRefreshAiTips,
  onOpenAiChat,
  onOpenReceiptScanner,
}) => {
  const [refreshing, setRefreshing] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  const circumference = 2 * Math.PI * 46; // ~289.03
  const safeTotal = totalSpent > 0 ? totalSpent : 1;

  // Build SVG donut segments
  let cumulativeOffset = 0;
  const donutSegments = CATEGORY_COLORS.map((cat) => {
    const val = categoryTotals[cat.key] ?? 0;
    const pct = totalSpent > 0 ? Math.round((val / safeTotal) * 100) : 0;
    const length = totalSpent > 0 ? (val / safeTotal) * circumference : 0;
    const seg = {
      ...cat,
      value: val,
      pct,
      dashArray: `${length.toFixed(2)} ${circumference.toFixed(2)}`,
      dashOffset: -cumulativeOffset,
    };
    cumulativeOffset += length;
    return seg;
  });

  const fallbackHistory =
    monthlyTrendHistory.length > 0
      ? monthlyTrendHistory
      : [-5, -4, -3, -2, -1].map((offset) => ({
          month: getShortMonth(lang, offset),
          amount: 0,
        }));

  const allMonths = [
    ...fallbackHistory,
    { month: getShortMonth(lang, 0), amount: Math.round(totalSpent) },
  ];
  const maxBar = Math.max(...allMonths.map((m) => m.amount), 100);
  const prevAmount = fallbackHistory[fallbackHistory.length - 1]?.amount ?? 0;
  const pctChange = prevAmount > 0 ? ((totalSpent - prevAmount) / prevAmount) * 100 : 0;

  const handleRefresh = async () => {
    setRefreshing(true);
    setAiError(null);
    try {
      await onRefreshAiTips();
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Unable to refresh AI insights.');
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <>
      {/* Page Header */}
      <section className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-[28px] leading-9 font-bold text-on-surface tracking-tight">
            {t(lang, 'insights_ai')}
          </h1>
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-primary-fixed/60 text-on-primary-fixed-variant text-xs font-semibold">
            <span className="material-symbols-outlined text-[16px]">calendar_month</span>
            <span>{getMonthLabel(lang)}</span>
          </span>
        </div>
        <p className="text-sm text-on-surface-variant">{t(lang, 'insights_subtitle')}</p>
      </section>

      {/* Top 2-Column Grid */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left Card: Category Breakdown Donut Chart */}
        <article className="glass-card rounded-2xl p-6 flex flex-col justify-between gap-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-[18px] leading-6 font-semibold text-on-surface">
                {t(lang, 'cat_breakdown')}
              </h2>
              <p className="text-xs text-on-surface-variant">{t(lang, 'cat_subtitle')}</p>
            </div>
            <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-surface-container-low text-primary">
              <span className="material-symbols-outlined text-[20px]">donut_large</span>
            </span>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-between gap-6">
            {/* SVG Donut Chart */}
            <div className="relative w-48 h-48 shrink-0 flex items-center justify-center">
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
                  stroke="rgba(211,228,254,0.5)"
                  strokeWidth="14"
                />
                {donutSegments.map((seg) => (
                  <circle
                    key={seg.key}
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
                <span className="text-[20px] leading-7 font-bold text-on-surface tabular-nums">
                  {formatRM(totalSpent)}
                </span>
              </div>
            </div>

            {/* Legend */}
            <div className="flex-1 w-full flex flex-col gap-2">
              {donutSegments.map((seg) => (
                <div
                  key={seg.key}
                  className="flex items-center justify-between p-2.5 rounded-xl bg-surface-container-lowest/60"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className={`w-3 h-3 rounded-full shrink-0 ${seg.dotClass}`} />
                    <span className="text-sm text-on-surface truncate">
                      {translateCategory(lang, seg.key)}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-xs text-on-surface-variant tabular-nums">
                      {formatRM(seg.value)}
                    </span>
                    <span className="text-sm font-semibold text-on-surface tabular-nums w-10 text-right">
                      {seg.pct}%
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </article>

        {/* Right Card: 6-Month Spending Trend Bar Chart */}
        <article className="glass-card rounded-2xl p-6 flex flex-col justify-between gap-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-[18px] leading-6 font-semibold text-on-surface">
                {t(lang, 'trend_title')}
              </h2>
              <p className="text-xs text-on-surface-variant">{t(lang, 'trend_subtitle')}</p>
            </div>
            <span
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-surface-container-low text-xs font-semibold tabular-nums ${
                pctChange <= 0 ? 'text-success' : 'text-warning'
              }`}
            >
              <span className="material-symbols-outlined text-[16px]">
                {pctChange <= 0 ? 'trending_down' : 'trending_up'}
              </span>
              <span>
                {pctChange > 0 ? '+' : ''}
                {pctChange.toFixed(1)}%
              </span>
            </span>
          </div>

          <div className="flex items-end justify-between gap-2 h-48 pt-4 px-1">
            {allMonths.map((item, index) => {
              const isCurrent = index === allMonths.length - 1;
              const heightPct = Math.max(12, Math.min(95, Math.round((item.amount / maxBar) * 90)));
              return (
                <div
                  key={item.month}
                  className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end group"
                >
                  <span
                    className={`text-[11px] tabular-nums transition-opacity ${
                      isCurrent
                        ? 'text-primary font-bold opacity-100'
                        : 'text-on-surface-variant font-medium opacity-0 group-hover:opacity-100'
                    }`}
                  >
                    RM {item.amount}
                  </span>
                  <div
                    className={`w-full max-w-[40px] rounded-t-xl transition-colors ${
                      isCurrent
                        ? 'bg-primary-container shadow-sm'
                        : 'bg-surface-variant group-hover:bg-primary-fixed-dim'
                    }`}
                    style={{ height: `${heightPct}%` }}
                  />
                  <span
                    className={`text-xs ${
                      isCurrent ? 'text-primary font-bold' : 'text-on-surface-variant font-semibold'
                    }`}
                  >
                    {item.month}
                  </span>
                </div>
              );
            })}
          </div>
        </article>
      </section>

      {/* AI-Generated Campus Insights Glassmorphism Card */}
      <section className="glass-card rounded-2xl p-6 flex flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-primary-fixed text-on-primary-fixed-variant flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[22px]">auto_awesome</span>
            </div>
            <div>
              <h2 className="text-[18px] leading-6 font-semibold text-on-surface">
                {t(lang, 'ai_insights_title')}
              </h2>
              <p className="text-xs text-on-surface-variant">{t(lang, 'ai_insights_sub')}</p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-secondary-fixed text-on-secondary-fixed-variant text-xs font-semibold">
              <span className="material-symbols-outlined text-[16px]">psychology</span>
              <span>Dijana AI / AI-generated</span>
            </span>
            <button
              type="button"
              disabled={refreshing}
              onClick={handleRefresh}
              className="min-h-[36px] px-3.5 rounded-full bg-surface-container-lowest/80 border border-outline-variant/60 text-xs font-semibold text-primary hover:bg-surface-container disabled:opacity-60 inline-flex items-center gap-1.5 transition-all"
            >
              <span
                className={`material-symbols-outlined text-[16px] ${
                  refreshing ? 'animate-spin' : ''
                }`}
              >
                refresh
              </span>
              <span>{refreshing ? (lang === 'en' ? 'Analyzing...' : 'Menganalisis...') : t(lang, 'refresh_ai')}</span>
            </button>
          </div>
        </div>

        {aiError && (
          <div className="p-3.5 rounded-xl bg-error-container text-on-error-container text-xs font-medium flex items-center gap-2">
            <span className="material-symbols-outlined text-[18px]">error</span>
            <span>{aiError}</span>
          </div>
        )}

        {/* 3 Practical Bilingual-Friendly Tips */}
        {aiTips.length === 0 ? (
          <div className="rounded-xl bg-surface-container-low/70 border border-outline-variant/40 p-6 text-center flex flex-col items-center gap-3">
            <span className="material-symbols-outlined text-[28px] text-primary">auto_awesome</span>
            <p className="text-sm font-semibold text-on-surface">
              {lang === 'en'
                ? 'No AI insights generated yet for your account.'
                : 'Belum ada tip AI dijana untuk akaun anda.'}
            </p>
            <p className="text-xs text-on-surface-variant max-w-md">
              {lang === 'en'
                ? 'Log a few expenses or click Refresh AI Tips to get personalized Malaysian campus saving tips.'
                : 'Rekod beberapa perbelanjaan atau klik Jana Semula Tip AI untuk cadangan penjimatan kampus.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {aiTips.map((tip, idx) => {
              const isWarning = tip.badgeTone === 'warning';
              return (
                <div
                  key={`${tip.title}-${idx}`}
                  className="rounded-xl bg-surface-container-lowest/75 p-4 flex flex-col gap-2.5 border border-outline-variant/30"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center justify-center w-9 h-9 rounded-lg ${
                        isWarning
                          ? 'bg-secondary-fixed text-on-secondary-fixed-variant'
                          : 'bg-primary-fixed/60 text-on-primary-fixed-variant'
                      }`}
                    >
                      <span className="material-symbols-outlined text-[20px]">{tip.icon}</span>
                    </span>
                    <span
                      className={`text-[11px] font-semibold px-2.5 py-1 rounded-full tabular-nums ${
                        isWarning
                          ? 'text-warning bg-secondary-fixed/50'
                          : 'text-success bg-surface-container-low'
                      }`}
                    >
                      {tip.badge}
                    </span>
                  </div>
                  <h3 className="text-sm font-semibold text-on-surface">{tip.title}</h3>
                  <p className="text-xs leading-[18px] text-on-surface-variant">{tip.description}</p>
                </div>
              );
            })}
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-4 pt-1">
          <button
            type="button"
            onClick={onOpenAiChat}
            className="min-h-[44px] px-6 rounded-xl bg-primary-container hover:bg-primary text-on-primary text-sm font-semibold flex items-center gap-2 shadow-sm transition-all duration-200 active:scale-95 whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-[20px]">smart_toy</span>
            <span>{t(lang, 'ask_ai_assistant')}</span>
          </button>
          <button
            type="button"
            onClick={onOpenReceiptScanner}
            className="min-h-[44px] px-6 rounded-xl bg-surface-container-lowest/80 hover:bg-surface-container text-primary border border-primary text-sm font-semibold flex items-center gap-2 transition-all duration-200 active:scale-95 whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-[20px]">document_scanner</span>
            <span>{t(lang, 'scan_receipt')}</span>
          </button>
        </div>
      </section>
    </>
  );
};
