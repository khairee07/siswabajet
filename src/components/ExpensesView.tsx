import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Download,
  FileSpreadsheet,
  Filter,
  Pencil,
  Plus,
  Receipt,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { t, translateCategory } from '../i18n';
import {
  addDaysToDateKey,
  exportExpensesToCsv,
  exportExpensesToXlsx,
  formatCycleLabel,
  formatGroupDateHeading,
  formatRM,
  formatShortDate,
  getMalaysiaDateParts,
  isDateInCycle,
  normalizeCategoryName,
  PAYMENT_METHODS,
  type BudgetCycleRange,
} from '../store';
import type { CategoryBudget, Expense, Language, PaymentMethod } from '../types';
import { CategoryIcon } from './CategoryIcon';
import { useAndroidBackHandler } from '../utils/androidBack';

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
  isLoading?: boolean;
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
  isLoading = false,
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
  const [confirmDeleteExp, setConfirmDeleteExp] = useState<Expense | null>(null);

  useAndroidBackHandler(Boolean(confirmDeleteExp), () => {
    setConfirmDeleteExp(null);
    return true;
  });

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

  const periodOptions: Array<{ id: PeriodMode; en: string; bm: string }> = [
    {
      id: 'month',
      en: cycleRange.mode === 'payday' ? 'Cycle' : 'Month',
      bm: cycleRange.mode === 'payday' ? 'Kitaran' : 'Bulan',
    },
    { id: 'week', en: 'Week', bm: 'Minggu' },
    { id: 'day', en: 'Today', bm: 'Hari ini' },
    { id: 'year', en: 'Year', bm: 'Tahun' },
  ];

  return (
    <>
      {/* Header */}
      <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 min-w-0">
        <div className="min-w-0">
          <h1 className="text-[24px] sm:text-[28px] leading-tight tracking-[-0.015em] font-bold text-on-surface">
            {t(lang, 'all_expenses')}
          </h1>
          <p className="text-sm text-on-surface-variant mt-0.5 tabular-nums break-words">
            {monthLabel} ·{' '}
            {lang === 'en'
              ? `${filtered.length} items · ${formatRM(filteredTotal)}`
              : `${filtered.length} rekod · ${formatRM(filteredTotal)}`}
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
            className="min-h-[44px] px-3.5 rounded-xl glass-card text-on-surface text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-surface-container-lowest active:scale-[0.98] transition-all disabled:opacity-45"
          >
            <FileSpreadsheet size={15} className="text-primary" />
            <span>Excel</span>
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
            className="min-h-[44px] px-3.5 rounded-xl glass-card text-on-surface text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-surface-container-lowest active:scale-[0.98] transition-all disabled:opacity-45"
          >
            <Download size={15} />
            <span>CSV</span>
          </button>
          <button
            type="button"
            onClick={onOpenQuickAdd}
            className="min-h-[44px] px-4 rounded-xl bg-primary text-on-primary text-sm font-semibold inline-flex items-center gap-1.5 shadow-sm hover:bg-primary-container active:scale-[0.98] transition-all"
          >
            <Plus size={18} />
            <span>{t(lang, 'quick_add')}</span>
          </button>
        </div>
      </section>

      {/* Search + Single Horizontal Scrollable Filter Chip Row */}
      <section className="glass-card rounded-2xl p-4 flex flex-col gap-3 min-w-0">
        <div className="flex items-center gap-2 w-full min-w-0">
          <div className="relative flex-1 min-w-0">
            <Search size={16} className="text-outline absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t(lang, 'search_expenses')}
              className="w-full min-h-[44px] pl-10 pr-3 rounded-xl bg-surface-container-lowest border border-outline-variant/60 text-base sm:text-sm text-on-surface placeholder:text-outline focus:outline-none focus:border-primary"
            />
          </div>
          <button
            type="button"
            aria-label={lang === 'bm' ? 'Tapis lanjut' : 'More filters'}
            onClick={() => setFiltersExpanded((v) => !v)}
            className={`min-h-[44px] min-w-[44px] px-3.5 rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors shrink-0 ${
              filtersExpanded
                ? 'bg-primary text-on-primary border-primary'
                : 'bg-surface-container-lowest border-outline-variant/60 text-on-surface-variant'
            }`}
          >
            <Filter size={15} />
            <span className="hidden sm:inline">{lang === 'bm' ? 'Tapis' : 'Filters'}</span>
          </button>
        </div>

        {/* One Horizontally Scrollable Filter Chip Row (Date Range + Categories) */}
        <div className="flex items-center gap-2 overflow-x-auto scrollbar-hide pb-0.5 -mx-1 px-1">
          {periodOptions.map((p) => {
            const active = periodMode === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => setPeriodMode(p.id)}
                className={`min-h-[40px] px-3.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 border transition-all ${
                  active
                    ? 'bg-primary text-on-primary border-primary shadow-xs'
                    : 'bg-surface-container-lowest border-outline-variant/60 text-on-surface-variant hover:bg-surface-container-low'
                }`}
              >
                {lang === 'bm' ? p.bm : p.en}
              </button>
            );
          })}

          <span aria-hidden="true" className="h-5 w-px bg-outline-variant/50 shrink-0 mx-0.5" />

          <button
            type="button"
            onClick={() => setCategoryFilter('All')}
            className={`min-h-[40px] px-3.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 border transition-all ${
              categoryFilter === 'All'
                ? 'bg-secondary-container text-on-secondary-fixed border-secondary-container'
                : 'bg-surface-container-lowest border-outline-variant/60 text-on-surface-variant hover:bg-surface-container-low'
            }`}
          >
            {lang === 'bm' ? 'Semua Kategori' : 'All Categories'}
          </button>

          {categories.map((cat) => {
            const active = categoryFilter === cat.name;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategoryFilter(active ? 'All' : cat.name)}
                className={`min-h-[40px] px-3.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 border transition-all ${
                  active
                    ? 'bg-secondary-container text-on-secondary-fixed border-secondary-container shadow-xs'
                    : 'bg-surface-container-lowest border-outline-variant/60 text-on-surface-variant hover:bg-surface-container-low'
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
              <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                {t(lang, 'payment_method')}
              </label>
              <select
                value={paymentFilter}
                onChange={(e) => setPaymentFilter(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl bg-surface-container-lowest border border-outline-variant text-base sm:text-sm"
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
              <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                {lang === 'bm' ? 'Dari Tarikh' : 'From Date'}
              </label>
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl bg-surface-container-lowest border border-outline-variant text-base sm:text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                {lang === 'bm' ? 'Hingga Tarikh' : 'To Date'}
              </label>
              <input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl bg-surface-container-lowest border border-outline-variant text-base sm:text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                Min (RM)
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                placeholder="0.00"
                value={minAmount}
                onChange={(e) => setMinAmount(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl bg-surface-container-lowest border border-outline-variant text-base sm:text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                Max (RM)
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                placeholder="0.00"
                value={maxAmount}
                onChange={(e) => setMaxAmount(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl bg-surface-container-lowest border border-outline-variant text-base sm:text-sm tabular-nums"
              />
            </div>
          </div>
        )}
      </section>

      {/* Loading Skeleton or Stacked Date-Grouped Transaction Cards */}
      {isLoading ? (
        <section className="flex flex-col gap-3 animate-pulse">
          {[1, 2, 3, 4].map((idx) => (
            <div
              key={idx}
              className="glass-card rounded-2xl p-4 flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 flex-1">
                <div className="w-10 h-10 rounded-xl bg-surface-container-high" />
                <div className="space-y-2 flex-1">
                  <div className="h-4 w-36 rounded bg-surface-container-high" />
                  <div className="h-3 w-24 rounded bg-surface-container-low" />
                </div>
              </div>
              <div className="h-4 w-16 rounded bg-surface-container-high" />
            </div>
          ))}
        </section>
      ) : grouped.length === 0 ? (
        <section className="glass-card rounded-2xl py-12 px-5 text-center flex flex-col items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-surface-container-low text-primary flex items-center justify-center">
            <Receipt size={22} />
          </div>
          <div className="space-y-1 max-w-sm">
            <p className="text-base font-bold text-on-surface">
              {isPastMonth && !hasPeriodRecords && !hasActiveFilters
                ? lang === 'bm'
                  ? `Tiada rekod disimpan untuk ${monthLabel}`
                  : `No records saved for ${monthLabel}`
                : expenses.length === 0
                  ? lang === 'en'
                    ? 'No expenses logged yet'
                    : 'Tiada perbelanjaan direkodkan lagi'
                  : hasActiveFilters
                    ? lang === 'en'
                      ? 'No matching expenses found'
                      : 'Tiada perbelanjaan sepadan'
                    : lang === 'en'
                      ? `No expenses in ${monthLabel}`
                      : `Tiada perbelanjaan dalam ${monthLabel}`}
            </p>
            <p className="text-sm text-on-surface-variant">
              {isPastMonth && !hasPeriodRecords && !hasActiveFilters
                ? lang === 'bm'
                  ? 'Anda tidak menyimpan sebarang perbelanjaan atau transaksi pada bulan lepas ini.'
                  : 'You did not save any expenses or transactions in this previous period.'
                : expenses.length === 0
                  ? lang === 'en'
                    ? 'Record DuitNow, TNG eWallet, or cash spending in seconds using Add Expense.'
                    : 'Rekod perbelanjaan DuitNow, TNG eWallet, atau tunai dalam beberapa saat.'
                  : hasActiveFilters
                    ? lang === 'en'
                      ? 'Try clearing your search or category filters to see all transactions.'
                      : 'Cuba kosongkan carian atau penapis kategori untuk melihat semua transaksi.'
                    : lang === 'en'
                      ? 'Switch period chips above or add a new expense.'
                      : 'Tukar penapis tempoh di atas atau tambah perbelanjaan baharu.'}
            </p>
          </div>
          {hasActiveFilters ? (
            <button
              type="button"
              onClick={resetFilters}
              className="min-h-[44px] px-4 rounded-xl bg-surface-container-low text-primary text-sm font-semibold hover:bg-surface-container"
            >
              {lang === 'en' ? 'Reset filters' : 'Tetap semula penapis'}
            </button>
          ) : (
            <div className="flex flex-wrap items-center justify-center gap-2">
              {isPastMonth && !hasPeriodRecords && onBackToCurrentMonth && (
                <button
                  type="button"
                  onClick={onBackToCurrentMonth}
                  className="min-h-[44px] px-4 rounded-xl bg-primary-fixed/60 text-on-primary-fixed-variant text-sm font-semibold hover:bg-primary-fixed"
                >
                  {t(lang, 'back_to_this_month')}
                </button>
              )}
              <button
                type="button"
                onClick={onOpenQuickAdd}
                className="min-h-[44px] px-5 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container inline-flex items-center gap-1.5"
              >
                <Plus size={16} />
                <span>{t(lang, 'quick_add')}</span>
              </button>
            </div>
          )}
        </section>
      ) : (
        <section className="flex flex-col gap-5 min-w-0">
          {grouped.map(([dateKey, items]) => {
            const daySum = items.reduce((acc, i) => acc + i.amount, 0);
            return (
              <div key={dateKey} className="flex flex-col gap-2.5 min-w-0">
                {/* Sticky Day Header */}
                <div className="sticky top-[calc(58px+env(safe-area-inset-top))] md:top-[58px] z-10 flex items-center justify-between px-3 py-2 rounded-xl bg-surface/92 backdrop-blur-md border border-outline-variant/25 shadow-2xs gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-on-surface-variant truncate">
                    {formatGroupDateHeading(dateKey, today.dateKey, yesterdayKey, lang)}
                  </span>
                  <span className="text-xs sm:text-sm font-bold text-on-surface tabular-nums shrink-0">
                    -{formatRM(daySum)}
                  </span>
                </div>

                {/* Stacked Expense Cards */}
                <div className="flex flex-col gap-2.5">
                  {items.map((exp) => {
                    const normalized = normalizeCategoryName(exp.category);
                    const cat = categories.find((c) => c.name === normalized);
                    const isSwiping = swipeState?.id === exp.id;
                    const offsetX = isSwiping ? swipeState.offsetX : 0;
                    const readyToDelete = offsetX <= -72;
                    return (
                      <div
                        key={exp.id}
                        className="relative overflow-hidden rounded-2xl touch-pan-y"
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
                              setConfirmDeleteExp(exp);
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
                          className={`glass-card rounded-2xl p-3.5 sm:p-4 flex items-center justify-between gap-3 min-w-0 ${
                            isSwiping ? '' : 'transition-transform duration-200'
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0 flex-1">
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
                                {formatShortDate(exp.dateKey, lang)} · {exp.paymentMethod}
                              </p>
                              {exp.notes && exp.notes.trim() !== exp.description.trim() && (
                                <p className="text-[11px] text-on-surface-variant/85 truncate mt-0.5">
                                  {exp.notes}
                                </p>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            <span className="text-sm sm:text-base font-bold text-danger tabular-nums whitespace-nowrap mr-1">
                              -{formatRM(exp.amount)}
                            </span>
                            <button
                              type="button"
                              aria-label={`Edit ${exp.description}`}
                              onClick={() => onEditExpense(exp)}
                              className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-xl text-outline hover:text-primary hover:bg-primary-fixed/30 flex items-center justify-center transition-colors"
                            >
                              <Pencil size={16} />
                            </button>
                            <button
                              type="button"
                              aria-label={`Delete ${exp.description}`}
                              onClick={() => setConfirmDeleteExp(exp)}
                              className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-xl text-outline hover:text-danger hover:bg-error-container/50 flex items-center justify-center transition-colors"
                            >
                              <Trash2 size={16} />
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
        </section>
      )}

      {/* Delete Expense Confirmation Bottom Sheet */}
      {confirmDeleteExp && (
        <div
          className="fixed inset-0 z-50 bg-on-background/45 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setConfirmDeleteExp(null);
          }}
        >
          <div
            role="alertdialog"
            aria-modal="true"
            className="w-full max-w-sm glass-card bg-surface-container-lowest/98 rounded-t-3xl sm:rounded-2xl p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:pb-6 flex flex-col gap-4 shadow-2xl max-h-[85dvh] overflow-y-auto sheet-enter"
          >
            <div className="w-10 h-1 rounded-full bg-outline-variant/50 mx-auto -mt-2 sm:hidden" />
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-error-container text-danger flex items-center justify-center shrink-0">
                  <AlertTriangle size={20} />
                </div>
                <h3 className="text-base font-bold text-on-surface truncate">
                  {lang === 'bm' ? 'Padam Perbelanjaan?' : 'Delete Expense?'}
                </h3>
              </div>
              <button
                type="button"
                aria-label={lang === 'bm' ? 'Tutup' : 'Close'}
                onClick={() => setConfirmDeleteExp(null)}
                className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-full bg-surface-container-low flex items-center justify-center text-on-surface-variant shrink-0"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-3.5 rounded-xl bg-surface-container-low/80 border border-outline-variant/30 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-on-surface truncate">
                  {confirmDeleteExp.description}
                </p>
                <p className="text-xs text-on-surface-variant">
                  {formatShortDate(confirmDeleteExp.dateKey, lang)} · {confirmDeleteExp.paymentMethod}
                </p>
              </div>
              <span className="text-sm font-bold text-danger tabular-nums shrink-0">
                -{formatRM(confirmDeleteExp.amount)}
              </span>
            </div>

            <div className="flex items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setConfirmDeleteExp(null)}
                className="flex-1 min-h-[44px] px-4 rounded-xl bg-surface-container-low text-on-surface text-sm font-semibold hover:bg-surface-container"
              >
                {lang === 'bm' ? 'Batal' : 'Cancel'}
              </button>
              <button
                type="button"
                onClick={() => {
                  const target = confirmDeleteExp;
                  setConfirmDeleteExp(null);
                  onDeleteExpense(target);
                }}
                className="flex-1 min-h-[44px] px-4 rounded-xl bg-danger text-white text-sm font-semibold hover:opacity-90 inline-flex items-center justify-center gap-1.5"
              >
                <Trash2 size={15} />
                <span>{lang === 'bm' ? 'Padam' : 'Delete'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
