import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowDownLeft,
  Calculator,
  Camera,
  CheckCircle2,
  Delete,
  PlusCircle,
  Sparkles,
  X,
} from 'lucide-react';
import { t, translateCategory } from '../i18n';
import {
  dateKeyToMs,
  evaluateSimpleCalculatorInput,
  formatRM,
  formatShortDate,
  getMalaysiaDateParts,
  normalizeCategoryName,
  normalizePaymentMethod,
  PAYMENT_METHODS,
  sanitizeDecimalDraft,
  suggestCategoryFromHistory,
  validateAmountInput,
} from '../store';
import type {
  CategoryBudget,
  Expense,
  ExpenseCategory,
  IncomeSource,
  IncomeSourceType,
  Language,
  PaymentMethod,
} from '../types';
import { CategoryIcon } from './CategoryIcon';

interface QuickAddModalProps {
  lang: Language;
  isOpen: boolean;
  categories: CategoryBudget[];
  expenses?: Expense[];
  editingExpense?: Expense | null;
  defaultDateKey?: string;
  initialMode?: 'expense' | 'income';
  onClose: () => void;
  onSave: (
    payload: {
      amount: number;
      category: ExpenseCategory;
      paymentMethod: PaymentMethod;
      description: string;
      notes?: string;
      dateKey: string;
      dateMs: number;
      monthKey: string;
      dateLabel: string;
      isOneOff: boolean;
    },
    editingId?: string,
  ) => void;
  onAddIncome?: (src: Omit<IncomeSource, 'id'>) => void;
  onOpenReceiptScanner?: () => void;
}

interface SavedConfirmationState {
  mode: 'expense' | 'income';
  amount: number;
  description: string;
  categoryOrType: string;
  paymentMethod?: PaymentMethod;
}

const KEYPAD_KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', 'backspace'] as const;
const CALC_OPERATORS = ['+', '-', '×', '÷'] as const;

export const QuickAddModal: React.FC<QuickAddModalProps> = ({
  lang,
  isOpen,
  categories,
  expenses = [],
  editingExpense,
  defaultDateKey,
  initialMode = 'expense',
  onClose,
  onSave,
  onAddIncome,
  onOpenReceiptScanner,
}) => {
  const todayParts = getMalaysiaDateParts();
  const initialDate = defaultDateKey || todayParts.dateKey;
  const defaultCat = categories[0]?.name || 'Makan';

  const [entryMode, setEntryMode] = useState<'expense' | 'income'>(initialMode);
  const [rawAmount, setRawAmount] = useState('');
  const [calcOpen, setCalcOpen] = useState(false);
  const [category, setCategory] = useState<ExpenseCategory>(defaultCat);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('DuitNow');
  const [description, setDescription] = useState('');
  const [notes, setNotes] = useState('');
  const [notesOpen, setNotesOpen] = useState(false);
  const [dateKey, setDateKey] = useState(initialDate);
  const [isOneOff, setIsOneOff] = useState(false);

  // Income mode state
  const [incomeType, setIncomeType] = useState<IncomeSourceType>('allowance');
  const [incomeRecurring, setIncomeRecurring] = useState(false);

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [categoryTouchedManually, setCategoryTouchedManually] = useState(false);
  const [autoSuggestedCat, setAutoSuggestedCat] = useState<ExpenseCategory | null>(null);
  const [savedConfirmation, setSavedConfirmation] = useState<SavedConfirmationState | null>(null);
  const [sessionAddedCount, setSessionAddedCount] = useState(0);

  const amountInputRef = useRef<HTMLInputElement | null>(null);
  const addAnotherBtnRef = useRef<HTMLButtonElement | null>(null);
  const submittingRef = useRef(false);

  useEffect(() => {
    if (!isOpen) return;
    submittingRef.current = false;
    if (editingExpense) {
      setEntryMode('expense');
      setRawAmount(editingExpense.amount.toFixed(2));
      setCategory(normalizeCategoryName(editingExpense.category));
      setPaymentMethod(normalizePaymentMethod(editingExpense.paymentMethod));
      setDescription(editingExpense.description);
      setNotes(editingExpense.notes ?? '');
      setNotesOpen(Boolean(editingExpense.notes));
      setDateKey(editingExpense.dateKey || getMalaysiaDateParts().dateKey);
      setIsOneOff(editingExpense.isOneOff);
      setCategoryTouchedManually(true);
    } else {
      setEntryMode(initialMode);
      setRawAmount('');
      setCategory(categories[0]?.name || 'Makan');
      setPaymentMethod('DuitNow');
      setDescription('');
      setNotes('');
      setNotesOpen(false);
      setDateKey(defaultDateKey || getMalaysiaDateParts().dateKey);
      setIsOneOff(false);
      setIncomeType('allowance');
      setIncomeRecurring(false);
      setCategoryTouchedManually(false);
    }
    setCalcOpen(false);
    setAutoSuggestedCat(null);
    setSavedConfirmation(null);
    setSessionAddedCount(0);
    setErrorMsg(null);

    const timer = window.setTimeout(() => {
      amountInputRef.current?.focus();
    }, 60);
    return () => window.clearTimeout(timer);
  }, [isOpen, editingExpense, defaultDateKey, categories, initialMode]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const hasCalcOperators = (val: string) => /[+\-*/×÷]/.test(val);

  const handleAmountChange = (nextVal: string) => {
    setErrorMsg(null);
    if (calcOpen || hasCalcOperators(nextVal)) {
      const cleaned = nextVal.replace(/[^0-9.+\-*/×÷]/g, '').slice(0, 32);
      setRawAmount(cleaned);
      return;
    }
    setRawAmount(sanitizeDecimalDraft(nextVal));
  };

  const handleEvaluateExpression = (): number | null => {
    const res = evaluateSimpleCalculatorInput(rawAmount);
    if (res.value === null) {
      if (res.error === 'division_by_zero') {
        setErrorMsg(lang === 'bm' ? 'Tidak boleh bahagi dengan sifar.' : 'Cannot divide by zero.');
      } else {
        setErrorMsg(
          lang === 'bm' ? 'Ungkapan jumlah tidak sah.' : 'Enter a valid RM amount or expression.',
        );
      }
      return null;
    }
    setRawAmount(res.value.toFixed(2));
    setErrorMsg(null);
    return res.value;
  };

  const handleKeypad = (key: string) => {
    setErrorMsg(null);
    if (key === 'backspace') {
      setRawAmount((prev) => prev.slice(0, -1));
      return;
    }
    if (key === '.') {
      setRawAmount((prev) => {
        const lastSegment = prev.split(/[+\-*/×÷]/).pop() ?? '';
        if (lastSegment.includes('.')) return prev;
        return prev ? `${prev}.` : '0.';
      });
      return;
    }
    setRawAmount((prev) => {
      if (!calcOpen && !hasCalcOperators(prev)) {
        if (prev === '0') return key;
        const parts = prev.split('.');
        if (parts.length === 2 && parts[1].length >= 2) return prev;
        if (prev.length >= 9) return prev;
        return prev + key;
      }
      if (prev.length >= 32) return prev;
      return prev + key;
    });
  };

  const handleCalcOperator = (op: (typeof CALC_OPERATORS)[number]) => {
    setErrorMsg(null);
    setRawAmount((prev) => {
      const trimmed = prev.trim();
      if (!trimmed) return '';
      if (/[+\-*/×÷]$/.test(trimmed)) {
        return trimmed.slice(0, -1) + op;
      }
      return trimmed + op;
    });
  };

  const handleDescriptionChange = (nextVal: string) => {
    setDescription(nextVal);
    if (!editingExpense && entryMode === 'expense' && !categoryTouchedManually) {
      const suggestion = suggestCategoryFromHistory(
        nextVal,
        expenses,
        categories.map((c) => c.name),
      );
      if (suggestion) {
        setCategory(suggestion.category);
        setAutoSuggestedCat(suggestion.category);
      } else {
        setAutoSuggestedCat(null);
      }
    }
  };

  const handleAddAnother = () => {
    submittingRef.current = false;
    setSavedConfirmation(null);
    setRawAmount('');
    setCategory(categories[0]?.name || 'Makan');
    setPaymentMethod('DuitNow');
    setDescription('');
    setNotes('');
    setNotesOpen(false);
    setDateKey(defaultDateKey || getMalaysiaDateParts().dateKey);
    setIsOneOff(false);
    setCategoryTouchedManually(false);
    setAutoSuggestedCat(null);
    setErrorMsg(null);
    window.setTimeout(() => {
      amountInputRef.current?.focus();
    }, 30);
  };

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (submittingRef.current) return;

    let amountSource = rawAmount;
    if (hasCalcOperators(rawAmount)) {
      const evaluated = handleEvaluateExpression();
      if (evaluated === null) {
        amountInputRef.current?.focus();
        return;
      }
      amountSource = evaluated.toFixed(2);
    }

    const check = validateAmountInput(amountSource, lang);
    if (!check.valid) {
      setErrorMsg(check.error || null);
      amountInputRef.current?.focus();
      return;
    }

    submittingRef.current = true;
    window.setTimeout(() => {
      submittingRef.current = false;
    }, 450);

    const cleanDateKey = /^\d{4}-\d{2}-\d{2}$/.test(dateKey)
      ? dateKey
      : getMalaysiaDateParts().dateKey;

    if (entryMode === 'income' && onAddIncome && !editingExpense) {
      const fallbackIncomeLabel =
        incomeType === 'ptptn'
          ? 'PTPTN'
          : incomeType === 'jpa'
            ? 'JPA'
            : incomeType === 'mara'
              ? 'MARA'
              : incomeType === 'part_time'
                ? lang === 'bm'
                  ? 'Kerja Sambilan'
                  : 'Part-time'
                : lang === 'bm'
                  ? 'Elaun'
                  : 'Allowance';
      const finalName = description.trim() || fallbackIncomeLabel;
      onAddIncome({
        name: finalName.slice(0, 80),
        monthlyAmount: check.value,
        sourceType: incomeType,
        icon: 'payments',
        isRecurring: incomeRecurring,
        isSemesterSmoothed: false,
        semesterTotal: 0,
        semesterMonths: 1,
        dateMs: dateKeyToMs(cleanDateKey),
        dateKey: cleanDateKey,
        monthKey: incomeRecurring ? 'recurring' : cleanDateKey.slice(0, 7),
      });
      setSessionAddedCount((c) => c + 1);
      setSavedConfirmation({
        mode: 'income',
        amount: check.value,
        description: finalName,
        categoryOrType: fallbackIncomeLabel,
      });
      window.setTimeout(() => {
        addAnotherBtnRef.current?.focus();
      }, 30);
      return;
    }

    const matchedCat = categories.find((c) => c.name === category);
    const fallbackNote = matchedCat
      ? translateCategory(lang, matchedCat.name, matchedCat.nameBm)
      : translateCategory(lang, category);
    const finalDescription = description.trim() || fallbackNote;
    const trimmedNotes = notes.trim().slice(0, 300);

    onSave(
      {
        amount: check.value,
        category,
        paymentMethod,
        description: finalDescription.slice(0, 120),
        notes: trimmedNotes || undefined,
        dateKey: cleanDateKey,
        dateMs: dateKeyToMs(cleanDateKey),
        monthKey: cleanDateKey.slice(0, 7),
        dateLabel: formatShortDate(cleanDateKey, lang),
        isOneOff,
      },
      editingExpense?.id,
    );

    if (editingExpense) {
      onClose();
    } else {
      setSessionAddedCount((c) => c + 1);
      setSavedConfirmation({
        mode: 'expense',
        amount: check.value,
        description: finalDescription,
        categoryOrType: category,
        paymentMethod,
      });
      window.setTimeout(() => {
        addAnotherBtnRef.current?.focus();
      }, 30);
    }
  };

  const savedCategoryObj =
    savedConfirmation?.mode === 'expense'
      ? categories.find((c) => c.name === savedConfirmation.categoryOrType)
      : undefined;

  return (
    <div
      className="fixed inset-0 z-50 bg-on-background/45 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      {savedConfirmation ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="quick-add-saved-title"
          className="w-full max-w-md bg-surface-container-lowest/98 backdrop-blur-xl rounded-t-3xl sm:rounded-2xl border border-outline-variant/40 shadow-2xl p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:pb-6 flex flex-col gap-5 sm:my-auto max-h-[85dvh] overflow-y-auto text-center sheet-enter"
        >
          <div className="w-10 h-1 rounded-full bg-outline-variant/50 mx-auto -mt-2 sm:hidden" />
          <div className="flex justify-end">
            <button
              type="button"
              aria-label={lang === 'bm' ? 'Tutup modal' : 'Close modal'}
              onClick={onClose}
              className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-full bg-surface-container-low hover:bg-surface-container text-on-surface-variant flex items-center justify-center transition-all"
            >
              <X size={18} />
            </button>
          </div>

          <div className="flex flex-col items-center gap-2 -mt-4">
            <div className="w-14 h-14 rounded-2xl bg-success/15 text-success flex items-center justify-center">
              <CheckCircle2 size={30} />
            </div>
            <h2 id="quick-add-saved-title" className="text-xl font-bold text-on-surface">
              {savedConfirmation.mode === 'income'
                ? lang === 'bm'
                  ? 'Pendapatan Disimpan!'
                  : 'Income Saved!'
                : lang === 'bm'
                  ? 'Perbelanjaan Disimpan!'
                  : 'Expense Saved!'}
            </h2>
            <p
              className={`text-2xl font-bold tabular-nums ${
                savedConfirmation.mode === 'income' ? 'text-success' : 'text-primary'
              }`}
            >
              {savedConfirmation.mode === 'income' ? '+' : ''}
              {formatRM(savedConfirmation.amount)}
            </p>
            <p className="text-sm text-on-surface-variant">
              {savedConfirmation.description} ·{' '}
              {savedConfirmation.mode === 'income'
                ? savedConfirmation.categoryOrType
                : `${translateCategory(lang, savedConfirmation.categoryOrType, savedCategoryObj?.nameBm)} · ${savedConfirmation.paymentMethod}`}
            </p>
            {sessionAddedCount > 1 && (
              <span className="mt-1 px-2.5 py-0.5 rounded-full bg-primary-fixed text-on-primary-fixed-variant text-xs font-semibold tabular-nums">
                {lang === 'bm'
                  ? `${sessionAddedCount} rekod ditambah`
                  : `${sessionAddedCount} entries added`}
              </span>
            )}
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
            <button
              ref={addAnotherBtnRef}
              type="button"
              onClick={handleAddAnother}
              className="flex-1 min-h-[48px] px-4 rounded-xl bg-primary hover:bg-primary-container text-on-primary text-sm font-semibold shadow-md flex items-center justify-center gap-2 transition-all active:scale-[0.99] whitespace-nowrap"
            >
              <PlusCircle size={18} />
              <span>{lang === 'bm' ? 'Tambah lagi' : 'Add another'}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="min-h-[48px] px-5 rounded-xl bg-surface-container-low hover:bg-surface-container text-on-surface text-sm font-semibold transition-all whitespace-nowrap"
            >
              {lang === 'bm' ? 'Selesai' : 'Done'}
            </button>
          </div>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          role="dialog"
          aria-modal="true"
          aria-labelledby="quick-add-modal-title"
          className="w-full max-w-lg bg-surface-container-lowest/98 backdrop-blur-xl rounded-t-3xl sm:rounded-2xl border border-outline-variant/40 shadow-2xl p-5 sm:p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:pb-6 flex flex-col gap-4 sm:my-auto max-h-[85dvh] overflow-y-auto sheet-enter"
        >
          <div className="w-10 h-1 rounded-full bg-outline-variant/50 mx-auto -mt-1.5 sm:hidden" />

          {/* Modal Header */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                  entryMode === 'income'
                    ? 'bg-success/15 text-success'
                    : 'bg-primary-fixed/60 text-primary'
                }`}
              >
                {entryMode === 'income' ? <ArrowDownLeft size={22} /> : <PlusCircle size={22} />}
              </div>
              <h2
                id="quick-add-modal-title"
                className="text-lg sm:text-[20px] leading-7 font-bold text-on-surface truncate"
              >
                {editingExpense
                  ? lang === 'bm'
                    ? 'Sunting Perbelanjaan'
                    : 'Edit Expense'
                  : entryMode === 'income'
                    ? t(lang, 'add_income')
                    : t(lang, 'quick_add')}
              </h2>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {!editingExpense && entryMode === 'expense' && onOpenReceiptScanner && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenReceiptScanner();
                  }}
                  className="min-h-[44px] px-3 rounded-xl bg-surface-container-low hover:bg-surface-container text-primary text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
                >
                  <Camera size={15} />
                  <span className="hidden xs:inline">{t(lang, 'scan_receipt')}</span>
                </button>
              )}
              <button
                type="button"
                aria-label={lang === 'bm' ? 'Tutup modal' : 'Close modal'}
                onClick={onClose}
                className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-full bg-surface-container-low hover:bg-surface-container text-on-surface-variant flex items-center justify-center transition-all shrink-0"
              >
                <X size={18} />
              </button>
            </div>
          </div>

          {/* Entry Type Switcher (only when adding a new record) */}
          {!editingExpense && onAddIncome && (
            <div
              role="tablist"
              aria-label={lang === 'bm' ? 'Jenis transaksi' : 'Transaction type'}
              className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-surface-container-low border border-outline-variant/40"
            >
              <button
                type="button"
                role="tab"
                aria-selected={entryMode === 'expense'}
                onClick={() => {
                  setEntryMode('expense');
                  setErrorMsg(null);
                }}
                className={`min-h-[40px] rounded-lg text-xs font-semibold transition-all ${
                  entryMode === 'expense'
                    ? 'bg-primary text-on-primary shadow-xs'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                {lang === 'bm' ? 'Perbelanjaan' : 'Expense'}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={entryMode === 'income'}
                onClick={() => {
                  setEntryMode('income');
                  setErrorMsg(null);
                }}
                className={`min-h-[40px] rounded-lg text-xs font-semibold transition-all ${
                  entryMode === 'income'
                    ? 'bg-success text-white shadow-xs'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                {lang === 'bm' ? 'Pendapatan' : 'Income'}
              </button>
            </div>
          )}

          {/* 1. Large RM Amount Input + Optional Calculator Toggle */}
          <div className="bg-surface-container-low/80 rounded-2xl py-3 px-4 border border-outline-variant/40 flex flex-col items-center justify-center gap-2">
            <div className="w-full flex items-center justify-between gap-2">
              <span className="w-9" aria-hidden="true" />
              <label
                htmlFor="quick-add-amount"
                className="text-xs font-semibold text-on-surface-variant"
              >
                {t(lang, 'amount')} (RM)
              </label>
              <button
                type="button"
                onClick={() => setCalcOpen((v) => !v)}
                aria-pressed={calcOpen}
                aria-label={t(lang, 'calculator')}
                title={t(lang, 'calculator')}
                className={`w-9 h-9 rounded-lg flex items-center justify-center transition-colors ${
                  calcOpen
                    ? 'bg-primary text-on-primary'
                    : 'bg-surface-container-lowest/80 text-on-surface-variant hover:text-primary border border-outline-variant/40'
                }`}
              >
                <Calculator size={15} />
              </button>
            </div>

            <div className="flex items-baseline justify-center gap-1.5 w-full">
              <span className="text-2xl font-bold text-on-surface-variant select-none">RM</span>
              <input
                ref={amountInputRef}
                id="quick-add-amount"
                type="text"
                inputMode={calcOpen ? 'text' : 'decimal'}
                autoFocus
                value={rawAmount}
                onChange={(e) => handleAmountChange(e.target.value)}
                placeholder="0.00"
                className="w-52 text-center text-[32px] sm:text-[36px] leading-[42px] font-bold text-on-surface placeholder:text-outline/50 bg-transparent outline-none tabular-nums"
              />
            </div>

            {calcOpen && (
              <div className="w-full flex items-center justify-center gap-1.5 pt-1 flex-wrap">
                {CALC_OPERATORS.map((op) => (
                  <button
                    key={op}
                    type="button"
                    onClick={() => handleCalcOperator(op)}
                    className="min-w-[44px] min-h-[38px] px-3 rounded-lg bg-surface-container-lowest border border-outline-variant/50 text-sm font-bold text-on-surface hover:bg-surface-container transition-colors"
                  >
                    {op}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={handleEvaluateExpression}
                  className="min-w-[48px] min-h-[38px] px-3 rounded-lg bg-primary text-on-primary text-sm font-bold hover:bg-primary-container transition-colors"
                >
                  =
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRawAmount('');
                    setErrorMsg(null);
                  }}
                  className="min-h-[38px] px-2.5 rounded-lg bg-error-container/60 text-danger text-xs font-bold hover:bg-error-container transition-colors"
                >
                  AC
                </button>
              </div>
            )}
          </div>

          {errorMsg && (
            <p role="alert" className="text-xs font-semibold text-danger text-center">
              {errorMsg}
            </p>
          )}

          {entryMode === 'expense' ? (
            <>
              {/* 2. Category Icon Grid */}
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-on-surface-variant">
                    {t(lang, 'category')}
                  </span>
                  {autoSuggestedCat && category === autoSuggestedCat && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-primary-fixed/60 text-on-primary-fixed-variant text-[11px] font-semibold">
                      <Sparkles size={10} />
                      <span>
                        Auto:{' '}
                        {translateCategory(
                          lang,
                          autoSuggestedCat,
                          categories.find((c) => c.name === autoSuggestedCat)?.nameBm,
                        )}
                      </span>
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-4 gap-2">
                  {categories.map((cat) => {
                    const active = category === cat.name;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => {
                          setCategory(cat.name);
                          setCategoryTouchedManually(true);
                          setAutoSuggestedCat(null);
                        }}
                        className={`min-h-[60px] px-1.5 py-2 rounded-xl flex flex-col items-center justify-center gap-1.5 transition-all active:scale-95 min-w-0 border ${
                          active
                            ? 'bg-primary-fixed/65 border-primary text-primary shadow-xs ring-1 ring-primary/30'
                            : 'bg-surface-container-lowest border-outline-variant/50 text-on-surface-variant hover:bg-surface-container-low'
                        }`}
                      >
                        <span
                          className="w-7 h-7 rounded-lg flex items-center justify-center text-white shrink-0"
                          style={{ backgroundColor: cat.color || '#00685f' }}
                        >
                          <CategoryIcon icon={cat.icon} size={14} />
                        </span>
                        <span className="text-[11px] font-semibold truncate max-w-full leading-tight">
                          {translateCategory(lang, cat.name, cat.nameBm).split(' ')[0]}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 3. Date & Description */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="flex flex-col gap-1">
                  <label
                    htmlFor="expense-date"
                    className="text-xs font-semibold text-on-surface-variant"
                  >
                    {t(lang, 'date')}
                  </label>
                  <input
                    id="expense-date"
                    type="date"
                    value={dateKey}
                    onChange={(e) => setDateKey(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-xl bg-surface-container-lowest border border-outline-variant text-on-surface text-base sm:text-sm focus:outline-none focus:border-primary"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label
                    htmlFor="expense-description"
                    className="text-xs font-semibold text-on-surface-variant"
                  >
                    {lang === 'bm' ? 'Perkara / Kedai' : 'Item / Merchant'}
                  </label>
                  <input
                    id="expense-description"
                    type="text"
                    maxLength={120}
                    value={description}
                    onChange={(e) => handleDescriptionChange(e.target.value)}
                    placeholder={lang === 'en' ? 'e.g. Nasi lemak kafe' : 'cth. Nasi lemak kafe'}
                    className="w-full min-h-[44px] px-3 rounded-xl bg-surface-container-lowest border border-outline-variant text-on-surface placeholder:text-outline text-base sm:text-sm focus:outline-none focus:border-primary"
                  />
                </div>
              </div>

              {/* Optional Notes */}
              {notesOpen ? (
                <div className="flex flex-col gap-1">
                  <label
                    htmlFor="expense-notes"
                    className="text-xs font-semibold text-on-surface-variant"
                  >
                    {t(lang, 'expense_notes')}
                  </label>
                  <input
                    id="expense-notes"
                    type="text"
                    maxLength={300}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder={
                      lang === 'bm'
                        ? 'cth. Kongsi dengan kawan atau nombor rujukan'
                        : 'e.g. Shared lunch or receipt reference'
                    }
                    className="w-full min-h-[44px] px-3 rounded-xl bg-surface-container-lowest border border-outline-variant text-on-surface placeholder:text-outline text-base sm:text-sm focus:outline-none focus:border-primary"
                  />
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setNotesOpen(true)}
                  className="self-start text-xs font-semibold text-primary hover:underline min-h-[32px]"
                >
                  + {t(lang, 'expense_notes')}
                </button>
              )}

              {/* Payment Method Chips */}
              <div className="flex flex-col gap-1.5">
                <span className="text-xs font-semibold text-on-surface-variant">
                  {t(lang, 'payment_method')}
                </span>
                <div className="flex flex-wrap gap-2">
                  {PAYMENT_METHODS.map((pm) => {
                    const active = paymentMethod === pm;
                    return (
                      <button
                        key={pm}
                        type="button"
                        onClick={() => setPaymentMethod(pm)}
                        className={`min-h-[40px] px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all active:scale-95 whitespace-nowrap ${
                          active
                            ? 'bg-primary text-on-primary shadow-sm'
                            : 'bg-surface-container-lowest border border-outline-variant/60 text-on-surface-variant hover:bg-surface-container-low'
                        }`}
                      >
                        {pm}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* One-off Toggle */}
              <div className="flex items-center justify-between gap-4 py-0.5">
                <button
                  type="button"
                  onClick={() => setIsOneOff((v) => !v)}
                  className="text-sm text-on-surface text-left cursor-pointer select-none min-h-[44px] flex items-center"
                >
                  {t(lang, 'one_off_label')}
                </button>
                <button
                  type="button"
                  role="switch"
                  aria-checked={isOneOff}
                  onClick={() => setIsOneOff((v) => !v)}
                  className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ${
                    isOneOff ? 'bg-primary' : 'bg-outline-variant'
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-surface-container-lowest shadow-sm transition duration-200 ${
                      isOneOff ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            </>
          ) : (
            <>
              {/* Income Mode Fields */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="flex flex-col gap-1">
                  <label
                    htmlFor="income-date"
                    className="text-xs font-semibold text-on-surface-variant"
                  >
                    {t(lang, 'date')}
                  </label>
                  <input
                    id="income-date"
                    type="date"
                    value={dateKey}
                    onChange={(e) => setDateKey(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-xl bg-surface-container-lowest border border-outline-variant text-on-surface text-base sm:text-sm focus:outline-none focus:border-primary"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label
                    htmlFor="income-type"
                    className="text-xs font-semibold text-on-surface-variant"
                  >
                    {lang === 'bm' ? 'Jenis Sumber' : 'Source Type'}
                  </label>
                  <select
                    id="income-type"
                    value={incomeType}
                    onChange={(e) => setIncomeType(e.target.value as IncomeSourceType)}
                    className="w-full min-h-[44px] px-3 rounded-xl bg-surface-container-lowest border border-outline-variant text-on-surface text-base sm:text-sm font-semibold focus:outline-none focus:border-primary"
                  >
                    <option value="allowance">
                      {lang === 'bm' ? 'Elaun Keluarga' : 'Family Allowance'}
                    </option>
                    <option value="ptptn">PTPTN</option>
                    <option value="jpa">JPA</option>
                    <option value="mara">MARA</option>
                    <option value="part_time">{lang === 'bm' ? 'Kerja Sambilan' : 'Part-time'}</option>
                    <option value="other">{lang === 'bm' ? 'Lain-lain' : 'Other'}</option>
                  </select>
                </div>
              </div>

              <div className="flex flex-col gap-1">
                <label
                  htmlFor="income-name"
                  className="text-xs font-semibold text-on-surface-variant"
                >
                  {lang === 'bm' ? 'Nama Sumber Pendapatan' : 'Income Name / Note'}
                </label>
                <input
                  id="income-name"
                  type="text"
                  maxLength={80}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder={
                    lang === 'bm'
                      ? 'cth. Elaun Bulanan / Kerja Sambilan'
                      : 'e.g. Monthly Allowance / Freelance'
                  }
                  className="w-full min-h-[44px] px-3 rounded-xl bg-surface-container-lowest border border-outline-variant text-on-surface placeholder:text-outline text-base sm:text-sm focus:outline-none focus:border-primary"
                />
              </div>

              <label className="flex items-center gap-2.5 text-sm font-medium text-on-surface cursor-pointer min-h-[44px]">
                <input
                  type="checkbox"
                  checked={incomeRecurring}
                  onChange={(e) => setIncomeRecurring(e.target.checked)}
                  className="h-4 w-4 rounded text-primary"
                />
                <span>
                  {lang === 'bm'
                    ? 'Berulang setiap bulan dalam bajet'
                    : 'Repeats monthly in recurring income'}
                </span>
              </label>
            </>
          )}

          {/* Compact Touch Keypad */}
          <div className="grid grid-cols-3 gap-1.5">
            {KEYPAD_KEYS.map((key) => (
              <button
                key={key}
                type="button"
                aria-label={key === 'backspace' ? 'Backspace' : key}
                onClick={() => handleKeypad(key)}
                className="min-h-[44px] rounded-xl bg-surface-container-low/80 hover:bg-surface-container text-on-surface text-base font-semibold tabular-nums flex items-center justify-center transition-all active:scale-95"
              >
                {key === 'backspace' ? (
                  <Delete size={18} className="text-on-surface-variant" />
                ) : (
                  key
                )}
              </button>
            ))}
          </div>

          {/* Big Save Button */}
          <button
            type="submit"
            className={`w-full min-h-[48px] rounded-xl text-base font-semibold shadow-md flex items-center justify-center gap-2 transition-all active:scale-[0.99] whitespace-nowrap shrink-0 ${
              entryMode === 'income'
                ? 'bg-success hover:opacity-95 text-white'
                : 'bg-primary hover:bg-primary-container text-on-primary'
            }`}
          >
            <CheckCircle2 size={19} />
            <span>
              {editingExpense
                ? lang === 'bm'
                  ? 'Kemaskini Belanja'
                  : 'Update Expense'
                : entryMode === 'income'
                  ? lang === 'bm'
                    ? 'Simpan Pendapatan'
                    : 'Save Income'
                  : t(lang, 'save_expense')}
            </span>
          </button>
        </form>
      )}
    </div>
  );
};
