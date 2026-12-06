import React, { useMemo, useState } from 'react';
import { t, translateCategory } from '../i18n';
import { formatRM } from '../store';
import type { Expense, ExpenseCategory, Language } from '../types';

interface ExpensesViewProps {
  lang: Language;
  expenses: Expense[];
  onDeleteExpense: (id: string) => void;
  onOpenQuickAdd: () => void;
}

const FILTERS: Array<'All' | ExpenseCategory> = [
  'All',
  'Food & Drink',
  'Groceries',
  'Transport',
  'Utilities',
];

function getIcon(category: ExpenseCategory) {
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

export const ExpensesView: React.FC<ExpensesViewProps> = ({
  lang,
  expenses,
  onDeleteExpense,
  onOpenQuickAdd,
}) => {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'All' | ExpenseCategory>('All');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return expenses.filter((e) => {
      const catMatch = categoryFilter === 'All' || e.category === categoryFilter;
      const textMatch =
        !q ||
        e.description.toLowerCase().includes(q) ||
        e.category.toLowerCase().includes(q) ||
        e.paymentMethod.toLowerCase().includes(q);
      return catMatch && textMatch;
    });
  }, [expenses, search, categoryFilter]);

  const filteredTotal = useMemo(
    () => filtered.reduce((acc, e) => acc + e.amount, 0),
    [filtered],
  );

  return (
    <>
      {/* Header */}
      <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-[28px] leading-9 tracking-[-0.015em] font-bold text-on-surface">
            {t(lang, 'all_expenses')}
          </h1>
          <p className="text-sm text-on-surface-variant mt-1">
            {lang === 'en'
              ? `${filtered.length} transactions · Total ${formatRM(filteredTotal)}`
              : `${filtered.length} transaksi · Jumlah ${formatRM(filteredTotal)}`}
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenQuickAdd}
          className="min-h-[44px] px-4 rounded-xl bg-primary text-on-primary text-sm font-semibold inline-flex items-center justify-center gap-1.5 shadow-sm hover:bg-primary-container active:scale-95 transition-all whitespace-nowrap shrink-0"
        >
          <span className="material-symbols-outlined text-[20px]">add</span>
          <span>{t(lang, 'quick_add')}</span>
        </button>
      </section>

      {/* Search & Category Filter Controls */}
      <section className="glass-card rounded-2xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <span className="material-symbols-outlined text-[20px] text-outline absolute left-3 top-1/2 -translate-y-1/2">
            search
          </span>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t(lang, 'search_expenses')}
            className="w-full min-h-[42px] pl-10 pr-4 rounded-xl bg-surface-container-lowest/80 border border-outline-variant/60 text-sm text-on-surface placeholder:text-outline focus:outline-none focus:border-primary"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
          {FILTERS.map((cat) => {
            const active = categoryFilter === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`min-h-[38px] px-3.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-primary text-on-primary shadow-sm'
                    : 'bg-surface-container-low text-on-surface-variant hover:bg-surface-container'
                }`}
              >
                {cat === 'All' ? (lang === 'en' ? 'All' : 'Semua') : translateCategory(lang, cat)}
              </button>
            );
          })}
        </div>
      </section>

      {/* Ledger Table / List */}
      <section className="glass-card rounded-2xl p-4 md:p-6">
        {filtered.length === 0 ? (
          <div className="py-12 text-center flex flex-col items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-surface-container-low text-primary flex items-center justify-center">
              <span className="material-symbols-outlined text-[24px]">receipt_long</span>
            </div>
            <p className="text-sm font-semibold text-on-surface">
              {expenses.length === 0
                ? lang === 'en'
                  ? 'No expenses logged yet'
                  : 'Tiada perbelanjaan direkodkan lagi'
                : lang === 'en'
                  ? 'No matching expenses found'
                  : 'Tiada perbelanjaan sepadan'}
            </p>
            {expenses.length === 0 ? (
              <button
                type="button"
                onClick={onOpenQuickAdd}
                className="min-h-[40px] px-4 rounded-xl bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container"
              >
                {t(lang, 'quick_add')}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setCategoryFilter('All');
                }}
                className="min-h-[40px] px-4 rounded-xl bg-surface-container-low text-primary text-xs font-semibold hover:bg-surface-container"
              >
                {lang === 'en' ? 'Reset filters' : 'Tetap semula penapis'}
              </button>
            )}
          </div>
        ) : (
          <div className="divide-y divide-outline-variant/25">
            {filtered.map((exp) => {
              const visual = getIcon(exp.category);
              return (
                <div
                  key={exp.id}
                  className="py-3 px-2 flex items-center justify-between gap-4 hover:bg-surface-container/35 rounded-xl transition-colors"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${visual.bg}`}
                    >
                      <span className="material-symbols-outlined text-[20px]">{visual.icon}</span>
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-on-surface truncate">
                        {exp.description}
                      </p>
                      <p className="text-xs text-on-surface-variant truncate">
                        {translateCategory(lang, exp.category)} · {exp.paymentMethod} ·{' '}
                        {exp.dateLabel}
                        {exp.isOneOff
                          ? lang === 'en'
                            ? ' · One-off'
                            : ' · Sekali sahaja'
                          : ''}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-sm font-semibold text-danger tabular-nums whitespace-nowrap">
                      -{formatRM(exp.amount)}
                    </span>
                    <button
                      type="button"
                      aria-label={`Delete ${exp.description}`}
                      onClick={() => onDeleteExpense(exp.id)}
                      className="w-9 h-9 rounded-lg text-outline hover:text-danger hover:bg-error-container/50 flex items-center justify-center transition-colors"
                    >
                      <span className="material-symbols-outlined text-[18px]">delete</span>
                    </button>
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
