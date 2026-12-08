import React, { useMemo, useRef, useState } from 'react';
import {
  Download,
  FileSpreadsheet,
  Filter,
  Pencil,
  Plus,
  Receipt,
  RotateCcw,
  Search,
  Trash2,
} from 'lucide-react';
import { t, translateCategory } from '../i18n';
import {
  addDaysToDateKey,
  exportExpensesToCsv,
  exportExpensesToXlsx,
  formatCycleLabel,
  formatGroupDateHeading,
  formatRM,
  getMalaysiaDateParts,
  isDateInCycle,
  normalizeCategoryName,
  PAYMENT_METHODS,
  type BudgetCycleRange,
} from '../store';
import type { CategoryBudget, Expense, Language, PaymentMethod } from '../types';
import { CategoryIcon } from './CategoryIcon';

type PeriodMode = 'day' | 'week' | 'month' | 'year';

interface ExpensesViewProps {
  lang: Language;
  now?: Date;
  expenses: Expense[];
  categories: CategoryBudget[];
  selectedMonthKey: string;
  cycleRange: BudgetCycleRange;
  isPastMonth?: boolean;
  hasPeriodRecords?: boolean;
  onBackToCurrentMonth?: () => void;
  onEditExpense: (expense: Expense) => void;
  onDeleteExpense: (expense: Expense) => void;
  onOpenQuickAdd: () => void;
}

export const ExpensesView: React.FC<ExpensesViewProps> = ({
  lang,
  now,
  expenses,
  categories,
  selectedMonthKey,
  cycleRange,
  isPastMonth = false,
  hasPeriodRecords = true,
  onBackToCurrentMonth,
  onEditExpense,
  onDeleteExpense,
  onOpenQuickAdd,
}) => {
  const today = getMalaysiaDateParts(now);
  const yesterdayKey = addDaysToDateKey(today.dateKey, -1);
  const weekAgoKey = addDaysToDateKey(today.dateKey, -6);

  const [periodMode, setPeriodMode] = useState<PeriodMode>('month');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [paymentFilter, setPaymentFilter] = useState<string>('All');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [minAmount, setMinAmount] = useState('');
  const [maxAmount, setMaxAmount] = useState('');
  const [filtersExpanded, setFiltersExpanded] = useState(false);

  // Mobile touch swipe-to-delete state
  const [swipeState, setSwipeState] = useState<{ id: string; offsetX: number } | null>(null);
  const touchGestureRef = useRef<{
    id: string;
    startX: number;
    startY: number;
    direction: 'horizontal' | 'vertical' | null;
  } | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const minVal = minAmount ? Number.parseFloat(minAmount) : null;
    const maxVal = maxAmount ? Number.parseFloat(maxAmount) : null;
    const selectedYear = selectedMonthKey.slice(0, 4);

    return expenses.filter((e) => {
      if (periodMode === 'day' && e.dateKey !== today.dateKey) return false;
      if (periodMode === 'week' && (e.dateKey < weekAgoKey || e.dateKey > today.dateKey)) {
        return false;
      }
      if (periodMode === 'month') {
        if (e.dateKey ? !isDateInCycle(e.dateKey, cycleRange) : e.monthKey !== selectedMonthKey) {
          return false;
        }
      }
      if (periodMode === 'year' && !e.monthKey.startsWith(selectedYear)) return false;

      const normalizedCat = normalizeCategoryName(e.category);
      if (categoryFilter !== 'All' && normalizedCat !== categoryFilter) return false;
      if (paymentFilter !== 'All' && e.paymentMethod !== paymentFilter) return false;
      if (dateFrom && e.dateKey < dateFrom) return false;
      if (dateTo && e.dateKey > dateTo) return false;
      if (minVal !== null && Number.isFinite(minVal) && e.amount < minVal) return false;
      if (maxVal !== null && Number.isFinite(maxVal) && e.amount > maxVal) return false;

      if (q) {
        const hit =
          e.description.toLowerCase().includes(q) ||
          normalizedCat.toLowerCase().includes(q) ||
          e.paymentMethod.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [
    expenses,
    periodMode,
    today.dateKey,
    weekAgoKey,
    selectedMonthKey,
    cycleRange,
    categoryFilter,
    paymentFilter,
    dateFrom,
    dateTo,
    minAmount,
    maxAmount,
    search,
  ]);

  const filteredTotal = useMemo(
    () => filtered.reduce((acc, e) => acc + e.amount, 0),
    [filtered],
  );

  // Group transactions by dateKey (Today, Yesterday, or formatted date)
  const grouped = useMemo(() => {
    const map = new Map<string, Expense[]>();
    for (const exp of filtered) {
      const key = exp.dateKey || today.dateKey;
      const list = map.get(key);
      if (list) list.push(exp);
      else map.set(key, [exp]);
    }
    return Array.from(map.entries()).sort((a, b) => (a[0] < b[0] ? 1 : -1));
  }, [filtered, today.dateKey]);

  const hasActiveFilters = Boolean(
    search.trim() ||
      categoryFilter !== 'All' ||
      paymentFilter !== 'All' ||
      dateFrom ||
      dateTo ||
      minAmount ||
      maxAmount,
  );

  const resetFilters = () => {
    setSearch('');
    setCategoryFilter('All');
    setPaymentFilter('All');
    setDateFrom('');
    setDateTo('');
    setMinAmount('');
    setMaxAmount('');
  };

  const monthLabel = formatCycleLabel(
    selectedMonthKey,
    cycleRange.mode,
    cycleRange.paydayDay,
    lang,
  );
  const isEmptyPastPeriod = periodMode === 'month' && isPastMonth && !hasPeriodRecords;
  const backToCurrentLabel =
    cycleRange.mode === 'payday'
      ? lang === 'bm'
        ? 'Kembali ke kitaran ini'
        : 'Back to this cycle'
      : lang === 'bm'
        ? 'Kembali ke Bulan Ini'
        : 'Back to This Month';

  return (
    <>
      {/* Header */}
      <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-[28px] leading-9 tracking-[-0.015em] font-bold text-on-surface">
            {t(lang, 'all_expenses')}
          </h1>
          <p className="text-sm text-on-surface-variant mt-1 tabular-nums">
            {lang === 'en'
              ? `${filtered.length} transactions · Total ${formatRM(filteredTotal)}`
              : `${filtered.length} transaksi · Jumlah ${formatRM(filteredTotal)}`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={filtered.length === 0}
            onClick={() =>
              exportExpensesToXlsx(
                filtered,
                cycleRange.mode === 'payday'
                  ? `siswabajet-${cycleRange.startDateKey}-to-${cycleRange.endDateKey}.xlsx`
                  : `siswabajet-${selectedMonthKey}.xlsx`,
                { lang, categories },
              )
            }
            className="min-h-[42px] px-3.5 rounded-xl glass-card text-on-surface text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-surface-container-lowest active:scale-[0.98] transition-all disabled:opacity-45"
          >
            <FileSpreadsheet size={15} className="text-primary" />
            <span>{lang === 'bm' ? 'Excel (.xlsx)' : 'Excel (.xlsx)'}</span>
          </button>
          <button
            type="button"
            disabled={filtered.length === 0}
            onClick={() =>
              exportExpensesToCsv(
                filtered,
                cycleRange.mode === 'payday'
                  ? `siswabajet-${cycleRange.startDateKey}-to-${cycleRange.endDateKey}.csv`
                  : `siswabajet-${selectedMonthKey}.csv`,
                { lang, categories },
              )
            }
            className="min-h-[42px] px-3.5 rounded-xl glass-card text-on-surface text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-surface-container-lowest active:scale-[0.98] transition-all disabled:opacity-45"
          >
            <Download size={15} />
            <span>{lang === 'bm' ? 'CSV' : 'CSV'}</span>
          </button>
          <button
            type="button"
            onClick={onOpenQuickAdd}
            className="min-h-[42px] px-4 rounded-xl bg-primary text-on-primary text-sm font-semibold inline-flex items-center gap-1.5 shadow-sm hover:bg-primary-container active:scale-[0.98] transition-all"
          >
            <Plus size={18} />
            <span>{t(lang, 'quick_add')}</span>
          </button>
        </div>
      </section>

      {/* Period Selector + Search + Advanced Filter Toggle */}
      <section className="glass-card rounded-2xl p-4 flex flex-col gap-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          {/* Period Tabs: Day / Week / Month (or Cycle) / Year */}
          <div className="inline-flex p-1 rounded-xl bg-surface-container-low border border-outline-variant/40 gap-1 shrink-0">
            {(
              [
                { id: 'day', en: 'Day', bm: 'Hari' },
                { id: 'week', en: 'Week', bm: 'Minggu' },
                {
                  id: 'month',
                  en: cycleRange.mode === 'payday' ? 'Cycle' : 'Month',
                  bm: cycleRange.mode === 'payday' ? 'Kitaran' : 'Bulan',
                },
                { id: 'year', en: 'Year', bm: 'Tahun' },
              ] as Array<{ id: PeriodMode; en: string; bm: string }>
            ).map((p) => {
              const active = periodMode === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPeriodMode(p.id)}
                  className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold transition-all ${
                    active
                      ? 'bg-surface-container-lowest text-primary shadow-sm'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  {lang === 'bm' ? p.bm : p.en}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 flex-1 max-w-lg">
            <div className="relative flex-1">
              <Search size={16} className="text-outline absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t(lang, 'search_expenses')}
                className="w-full min-h-[40px] pl-9 pr-3 rounded-xl bg-surface-container-lowest border border-outline-variant/60 text-sm text-on-surface placeholder:text-outline focus:outline-none focus:border-primary"
              />
            </div>
            <button
              type="button"
              onClick={() => setFiltersExpanded((v) => !v)}
              className={`min-h-[40px] px-3 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                filtersExpanded
                  ? 'bg-primary text-on-primary border-primary'
                  : 'bg-surface-container-lowest border-outline-variant/60 text-on-surface-variant'
              }`}
            >
              <Filter size={14} />
              <span>{lang === 'bm' ? 'Tapis' : 'Filters'}</span>
            </button>
          </div>
        </div>

        {/* Category Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setCategoryFilter('All')}
            className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 ${
              categoryFilter === 'All'
                ? 'bg-primary text-on-primary'
                : 'bg-surface-container-low text-on-surface-variant hover:bg-surface-container'
            }`}
          >
            {lang === 'bm' ? 'Semua' : 'All'}
          </button>
          {categories.map((cat) => {
            const active = categoryFilter === cat.name;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategoryFilter(cat.name)}
                className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 ${
                  active
                    ? 'bg-primary text-on-primary'
                    : 'bg-surface-container-low text-on-surface-variant hover:bg-surface-container'
                }`}
              >
                <CategoryIcon icon={cat.icon} size={13} />
                <span>{translateCategory(lang, cat.name, cat.nameBm)}</span>
              </button>
            );
          })}
        </div>

        {/* Expandable Advanced Filters */}
        {filtersExpanded && (
          <div className="pt-3 border-t border-outline-variant/30 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">
                {t(lang, 'payment_method')}
              </label>
              <select
                value={paymentFilter}
                onChange={(e) => setPaymentFilter(e.target.value)}
                className="w-full min-h-[38px] px-2.5 rounded-lg bg-surface-container-lowest border border-outline-variant text-xs"
              >
                <option value="All">{lang === 'bm' ? 'Semua' : 'All'}</option>
                {PAYMENT_METHODS.map((pm: PaymentMethod) => (
                  <option key={pm} value={pm}>
                    {pm}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">
                {lang === 'bm' ? 'Dari Tarikh' : 'From Date'}
              </label>
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="w-full min-h-[38px] px-2.5 rounded-lg bg-surface-container-lowest border border-outline-variant text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">
                {lang === 'bm' ? 'Hingga Tarikh' : 'To Date'}
              </label>
              <input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="w-full min-h-[38px] px-2.5 rounded-lg bg-surface-container-lowest border border-outline-variant text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">
                Min (RM)
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                placeholder="0.00"
                value={minAmount}
                onChange={(e) => setMinAmount(e.target.value)}
                className="w-full min-h-[38px] px-2.5 rounded-lg bg-surface-container-lowest border border-outline-variant text-xs tabular-nums"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">
                Max (RM)
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                placeholder="0.00"
                value={maxAmount}
                onChange={(e) => setMaxAmount(e.target.value)}
                className="w-full min-h-[38px] px-2.5 rounded-lg bg-surface-container-lowest border border-outline-variant text-xs tabular-nums"
              />
            </div>
          </div>
        )}
      </section>

      {/* Date-Grouped Transactions List */}
      <section className="glass-card rounded-2xl p-4 md:p-6">
        {grouped.length === 0 ? (
          <div className="py-12 text-center flex flex-col items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-surface-container-low text-primary flex items-center justify-center">
              <Receipt size={22} />
            </div>
            <div className="space-y-1 max-w-sm">
              <p className="text-sm font-semibold text-on-surface">
                {isEmptyPastPeriod && !hasActiveFilters
                  ? lang === 'en'
                    ? `No saved records for ${monthLabel}`
                    : `Tiada rekod disimpan untuk ${monthLabel}`
                  : expenses.length === 0
                    ? lang === 'en'
                      ? 'No expenses logged yet'
                      : 'Tiada perbelanjaan direkodkan lagi'
                    : hasActiveFilters
                      ? lang === 'en'
                        ? 'No matching expenses found'
                        : 'Tiada perbelanjaan sepadan'
                      : lang === 'en'
                        ? 'No expenses in this period'
                        : 'Tiada perbelanjaan dalam tempoh ini'}
              </p>
              <p className="text-xs text-on-surface-variant">
                {isEmptyPastPeriod && !hasActiveFilters
                  ? lang === 'en'
                    ? 'There are no saved transactions for this previous period.'
                    : 'Tiada transaksi yang disimpan untuk tempoh lepas ini.'
                  : expenses.length === 0
                    ? lang === 'en'
                      ? 'Record DuitNow, TNG eWallet, or cash spending in seconds using Quick Add.'
                      : 'Rekod perbelanjaan DuitNow, TNG eWallet, atau tunai dalam beberapa saat menggunakan Tambah Pantas.'
                    : hasActiveFilters
                      ? lang === 'en'
                        ? 'Try clearing your search or category filters to see all transactions.'
                        : 'Cuba kosongkan carian atau penapis kategori untuk melihat semua transaksi.'
                      : lang === 'en'
                        ? 'Switch period tabs above or add a new expense for this timeframe.'
                        : 'Tukar tab tempoh di atas atau tambah perbelanjaan baharu untuk tempoh ini.'}
              </p>
            </div>
            {isEmptyPastPeriod && !hasActiveFilters ? (
              <div className="flex flex-wrap items-center justify-center gap-2">
                {onBackToCurrentMonth && (
                  <button
                    type="button"
                    onClick={onBackToCurrentMonth}
                    className="min-h-[42px] px-4 rounded-xl bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container inline-flex items-center gap-1.5"
                  >
                    <RotateCcw size={14} />
                    <span>{backToCurrentLabel}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={onOpenQuickAdd}
                  className="min-h-[42px] px-4 rounded-xl bg-surface-container-low border border-outline-variant/60 text-primary text-xs font-semibold hover:bg-surface-container inline-flex items-center gap-1.5"
                >
                  <Plus size={15} />
                  <span>{t(lang, 'quick_add')}</span>
                </button>
              </div>
            ) : expenses.length === 0 || !hasActiveFilters ? (
              <button
                type="button"
                onClick={onOpenQuickAdd}
                className="min-h-[40px] px-4 rounded-xl bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container inline-flex items-center gap-1.5"
              >
                <Plus size={15} />
                <span>{t(lang, 'quick_add')}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={resetFilters}
                className="min-h-[40px] px-4 rounded-xl bg-surface-container-low text-primary text-xs font-semibold hover:bg-surface-container"
              >
                {lang === 'en' ? 'Reset filters' : 'Tetap semula penapis'}
              </button>
            )}
          </div>
        ) : (
          <div className="flex flex-col gap-6">
            {grouped.map(([dateKey, items]) => {
              const daySum = items.reduce((acc, i) => acc + i.amount, 0);
              return (
                <div key={dateKey} className="flex flex-col gap-2">
                  <div className="flex items-center justify-between px-2 pb-1 border-b border-outline-variant/25 gap-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-on-surface-variant">
                      {formatGroupDateHeading(dateKey, today.dateKey, yesterdayKey, lang)}
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="sm:hidden text-[10px] text-outline">
                        {lang === 'bm' ? 'Leret kiri untuk padam' : 'Swipe left to delete'}
                      </span>
                      <span className="text-xs font-bold text-on-surface tabular-nums">
                        -{formatRM(daySum)}
                      </span>
                    </div>
                  </div>
                  <div className="divide-y divide-outline-variant/20">
                    {items.map((exp) => {
                      const normalized = normalizeCategoryName(exp.category);
                      const cat = categories.find((c) => c.name === normalized);
                      const isSwiping = swipeState?.id === exp.id;
                      const offsetX = isSwiping ? swipeState.offsetX : 0;
                      const readyToDelete = offsetX <= -72;
                      return (
                        <div
                          key={exp.id}
                          className="relative overflow-hidden rounded-xl touch-pan-y"
                        >
                          {offsetX < 0 && (
                            <div
                              aria-hidden="true"
                              className={`absolute inset-y-0 right-0 w-32 flex items-center justify-end pr-4 gap-1.5 text-white text-xs font-bold transition-colors ${
                                readyToDelete ? 'bg-danger' : 'bg-danger/80'
                              }`}
                            >
                              <Trash2 size={15} />
                              <span>{lang === 'bm' ? 'Padam' : 'Delete'}</span>
                            </div>
                          )}
                          <div
                            onTouchStart={(e) => {
                              const touch = e.touches[0];
                              if (!touch) return;
                              touchGestureRef.current = {
                                id: exp.id,
                                startX: touch.clientX,
                                startY: touch.clientY,
                                direction: null,
                              };
                            }}
                            onTouchMove={(e) => {
                              const g = touchGestureRef.current;
                              const touch = e.touches[0];
                              if (!g || g.id !== exp.id || !touch) return;
                              const dx = touch.clientX - g.startX;
                              const dy = touch.clientY - g.startY;
                              if (!g.direction) {
                                if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) {
                                  g.direction = 'vertical';
                                  return;
                                }
                                if (dx < -10 && Math.abs(dx) > Math.abs(dy)) {
                                  g.direction = 'horizontal';
                                }
                              }
                              if (g.direction === 'horizontal') {
                                const clamped = Math.max(-116, Math.min(0, dx));
                                setSwipeState({ id: exp.id, offsetX: clamped });
                              }
                            }}
                            onTouchEnd={() => {
                              const g = touchGestureRef.current;
                              touchGestureRef.current = null;
                              if (
                                g &&
                                g.id === exp.id &&
                                g.direction === 'horizontal' &&
                                swipeState?.id === exp.id &&
                                swipeState.offsetX <= -72
                              ) {
                                setSwipeState(null);
                                onDeleteExpense(exp);
                                return;
                              }
                              setSwipeState((prev) => (prev?.id === exp.id ? null : prev));
                            }}
                            onTouchCancel={() => {
                              touchGestureRef.current = null;
                              setSwipeState((prev) => (prev?.id === exp.id ? null : prev));
                            }}
                            style={{
                              transform: offsetX !== 0 ? `translateX(${offsetX}px)` : undefined,
                            }}
                            className={`relative py-3 px-2 flex items-center justify-between gap-3 bg-surface-container-lowest/90 hover:bg-surface-container/35 rounded-xl ${
                              isSwiping ? '' : 'transition-transform duration-200'
                            }`}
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
                                  {exp.description}
                                </p>
                                <p className="text-xs text-on-surface-variant truncate">
                                  {translateCategory(lang, normalized, cat?.nameBm)} ·{' '}
                                  {exp.paymentMethod}
                                  {exp.isOneOff
                                    ? lang === 'en'
                                      ? ' · One-off'
                                      : ' · Sekali sahaja'
                                    : ''}
                                </p>
                              </div>
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              <span className="text-sm font-semibold text-danger tabular-nums whitespace-nowrap mr-1">
                                -{formatRM(exp.amount)}
                              </span>
                              <button
                                type="button"
                                aria-label={`Edit ${exp.description}`}
                                onClick={() => onEditExpense(exp)}
                                className="w-9 h-9 rounded-lg text-outline hover:text-primary hover:bg-primary-fixed/30 flex items-center justify-center transition-colors"
                              >
                                <Pencil size={15} />
                              </button>
                              <button
                                type="button"
                                aria-label={`Delete ${exp.description}`}
                                onClick={() => onDeleteExpense(exp)}
                                className="w-9 h-9 rounded-lg text-outline hover:text-danger hover:bg-error-container/50 flex items-center justify-center transition-colors"
                              >
                                <Trash2 size={15} />
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </>
  );
};
