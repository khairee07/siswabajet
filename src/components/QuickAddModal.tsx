import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Delete, PlusCircle, Sparkles, X } from 'lucide-react';
import { t, translateCategory } from '../i18n';
import {
  dateKeyToMs,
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
  onClose: () => void;
  onSave: (
    payload: {
      amount: number;
      category: ExpenseCategory;
      paymentMethod: PaymentMethod;
      description: string;
      dateKey: string;
      dateMs: number;
      monthKey: string;
      dateLabel: string;
      isOneOff: boolean;
    },
    editingId?: string,
  ) => void;
}

interface SavedConfirmationState {
  amount: number;
  description: string;
  category: ExpenseCategory;
  paymentMethod: PaymentMethod;
}

const KEYPAD_KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', 'backspace'] as const;

export const QuickAddModal: React.FC<QuickAddModalProps> = ({
  lang,
  isOpen,
  categories,
  expenses = [],
  editingExpense,
  defaultDateKey,
  onClose,
  onSave,
}) => {
  const todayParts = getMalaysiaDateParts();
  const initialDate = defaultDateKey || todayParts.dateKey;
  const defaultCat = categories[0]?.name || 'Makan';

  const [rawAmount, setRawAmount] = useState('');
  const [category, setCategory] = useState<ExpenseCategory>(defaultCat);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('DuitNow');
  const [description, setDescription] = useState('');
  const [dateKey, setDateKey] = useState(initialDate);
  const [isOneOff, setIsOneOff] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [categoryTouchedManually, setCategoryTouchedManually] = useState(false);
  const [autoSuggestedCat, setAutoSuggestedCat] = useState<ExpenseCategory | null>(null);
  const [savedConfirmation, setSavedConfirmation] = useState<SavedConfirmationState | null>(null);
  const [sessionAddedCount, setSessionAddedCount] = useState(0);

  const amountInputRef = useRef<HTMLInputElement | null>(null);
  const addAnotherBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    if (editingExpense) {
      setRawAmount(editingExpense.amount.toFixed(2));
      setCategory(normalizeCategoryName(editingExpense.category));
      setPaymentMethod(normalizePaymentMethod(editingExpense.paymentMethod));
      setDescription(editingExpense.description);
      setDateKey(editingExpense.dateKey || getMalaysiaDateParts().dateKey);
      setIsOneOff(editingExpense.isOneOff);
      setCategoryTouchedManually(true);
    } else {
      setRawAmount('');
      setCategory(categories[0]?.name || 'Makan');
      setPaymentMethod('DuitNow');
      setDescription('');
      setDateKey(defaultDateKey || getMalaysiaDateParts().dateKey);
      setIsOneOff(false);
      setCategoryTouchedManually(false);
    }
    setAutoSuggestedCat(null);
    setSavedConfirmation(null);
    setSessionAddedCount(0);
    setErrorMsg(null);

    const timer = window.setTimeout(() => {
      amountInputRef.current?.focus();
    }, 60);
    return () => window.clearTimeout(timer);
  }, [isOpen, editingExpense, defaultDateKey, categories]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleKeypad = (key: string) => {
    setErrorMsg(null);
    if (key === 'backspace') {
      setRawAmount((prev) => prev.slice(0, -1));
      return;
    }
    if (key === '.') {
      setRawAmount((prev) => {
        if (prev.includes('.')) return prev;
        return prev ? `${prev}.` : '0.';
      });
      return;
    }
    setRawAmount((prev) => {
      if (prev === '0') return key;
      const parts = prev.split('.');
      if (parts.length === 2 && parts[1].length >= 2) return prev;
      if (prev.length >= 9) return prev;
      return prev + key;
    });
  };

  const handleDescriptionChange = (nextVal: string) => {
    setDescription(nextVal);
    if (!editingExpense && !categoryTouchedManually) {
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
    setSavedConfirmation(null);
    setRawAmount('');
    setCategory(categories[0]?.name || 'Makan');
    setPaymentMethod('DuitNow');
    setDescription('');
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
    const check = validateAmountInput(rawAmount, lang);
    if (!check.valid) {
      setErrorMsg(check.error || null);
      amountInputRef.current?.focus();
      return;
    }
    const cleanDateKey = /^\d{4}-\d{2}-\d{2}$/.test(dateKey)
      ? dateKey
      : getMalaysiaDateParts().dateKey;
    const matchedCat = categories.find((c) => c.name === category);
    const fallbackNote = matchedCat
      ? translateCategory(lang, matchedCat.name, matchedCat.nameBm)
      : translateCategory(lang, category);
    const finalDescription = description.trim() || fallbackNote;

    onSave(
      {
        amount: check.value,
        category,
        paymentMethod,
        description: finalDescription,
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
        amount: check.value,
        description: finalDescription,
        category,
        paymentMethod,
      });
      window.setTimeout(() => {
        addAnotherBtnRef.current?.focus();
      }, 30);
    }
  };

  const savedCategoryObj = savedConfirmation
    ? categories.find((c) => c.name === savedConfirmation.category)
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
              {lang === 'bm' ? 'Perbelanjaan Disimpan!' : 'Expense Saved!'}
            </h2>
            <p className="text-2xl font-bold text-primary tabular-nums">
              {formatRM(savedConfirmation.amount)}
            </p>
            <p className="text-sm text-on-surface-variant">
              {savedConfirmation.description} ·{' '}
              {translateCategory(lang, savedConfirmation.category, savedCategoryObj?.nameBm)} ·{' '}
              {savedConfirmation.paymentMethod}
            </p>
            {sessionAddedCount > 1 && (
              <span className="mt-1 px-2.5 py-0.5 rounded-full bg-primary-fixed text-on-primary-fixed-variant text-xs font-semibold tabular-nums">
                {lang === 'bm'
                  ? `${sessionAddedCount} perbelanjaan ditambah`
                  : `${sessionAddedCount} expenses added`}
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
              <div className="w-10 h-10 rounded-xl bg-primary-fixed/60 flex items-center justify-center text-primary shrink-0">
                <PlusCircle size={22} />
              </div>
              <h2 id="quick-add-modal-title" className="text-lg sm:text-[20px] leading-7 font-bold text-on-surface truncate">
                {editingExpense
                  ? lang === 'bm'
                    ? 'Sunting Perbelanjaan'
                    : 'Edit Expense'
                  : t(lang, 'quick_add')}
              </h2>
            </div>
            <button
              type="button"
              aria-label={lang === 'bm' ? 'Tutup modal' : 'Close modal'}
              onClick={onClose}
              className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-full bg-surface-container-low hover:bg-surface-container text-on-surface-variant flex items-center justify-center transition-all shrink-0"
            >
              <X size={18} />
            </button>
          </div>

          {/* 1. Large RM Amount Input FIRST */}
          <div className="bg-surface-container-low/80 rounded-2xl py-3.5 px-5 border border-outline-variant/40 flex flex-col items-center justify-center">
            <label htmlFor="quick-add-amount" className="text-xs font-semibold text-on-surface-variant mb-1">
              {t(lang, 'amount')} (RM)
            </label>
            <div className="flex items-baseline justify-center gap-1.5 w-full">
              <span className="text-2xl font-bold text-on-surface-variant select-none">RM</span>
              <input
                ref={amountInputRef}
                id="quick-add-amount"
                type="text"
                inputMode="decimal"
                autoFocus
                value={rawAmount}
                onChange={(e) => {
                  setErrorMsg(null);
                  setRawAmount(sanitizeDecimalDraft(e.target.value));
                }}
                placeholder="0.00"
                className="w-44 text-center text-[36px] leading-[44px] font-bold text-on-surface placeholder:text-outline/50 bg-transparent outline-none tabular-nums"
              />
            </div>
          </div>

          {errorMsg && (
            <p role="alert" className="text-xs font-semibold text-danger text-center">
              {errorMsg}
            </p>
          )}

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

          {/* 3. Date & Note */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="flex flex-col gap-1">
              <label htmlFor="expense-date" className="text-xs font-semibold text-on-surface-variant">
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
              <label htmlFor="expense-description" className="text-xs font-semibold text-on-surface-variant">
                {t(lang, 'description')}
              </label>
              <input
                id="expense-description"
                type="text"
                value={description}
                onChange={(e) => handleDescriptionChange(e.target.value)}
                placeholder={lang === 'en' ? 'e.g. Nasi lemak kafe' : 'cth. Nasi lemak kafe'}
                className="w-full min-h-[44px] px-3 rounded-xl bg-surface-container-lowest border border-outline-variant text-on-surface placeholder:text-outline text-base sm:text-sm focus:outline-none focus:border-primary"
              />
            </div>
          </div>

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
            className="w-full min-h-[48px] rounded-xl bg-primary hover:bg-primary-container text-on-primary text-base font-semibold shadow-md flex items-center justify-center gap-2 transition-all active:scale-[0.99] whitespace-nowrap shrink-0"
          >
            <CheckCircle2 size={19} />
            <span>
              {editingExpense
                ? lang === 'bm'
                  ? 'Kemaskini Belanja'
                  : 'Update Expense'
                : t(lang, 'save_expense')}
            </span>
          </button>
        </form>
      )}
    </div>
  );
};
