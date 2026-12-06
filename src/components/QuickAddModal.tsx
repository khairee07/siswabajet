import React, { useEffect, useState } from 'react';
import { t, translateCategory } from '../i18n';
import type { ExpenseCategory, Language, PaymentMethod } from '../types';

interface QuickAddModalProps {
  lang: Language;
  isOpen: boolean;
  onClose: () => void;
  onSave: (payload: {
    amount: number;
    category: ExpenseCategory;
    paymentMethod: PaymentMethod;
    description: string;
    isOneOff: boolean;
  }) => void;
}

const CATEGORIES: Array<{ id: ExpenseCategory; icon: string }> = [
  { id: 'Food & Drink', icon: 'restaurant' },
  { id: 'Transport', icon: 'directions_bus' },
  { id: 'Groceries', icon: 'shopping_basket' },
  { id: 'Utilities', icon: 'bolt' },
];

const PAYMENT_METHODS: Array<{ id: PaymentMethod; icon: string }> = [
  { id: 'DuitNow QR', icon: 'qr_code_scanner' },
  { id: 'TNG eWallet', icon: 'account_balance_wallet' },
  { id: 'Cash', icon: 'payments' },
];

const KEYPAD_KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', 'backspace'] as const;

export const QuickAddModal: React.FC<QuickAddModalProps> = ({
  lang,
  isOpen,
  onClose,
  onSave,
}) => {
  const [rawAmount, setRawAmount] = useState('12.50');
  const [category, setCategory] = useState<ExpenseCategory>('Food & Drink');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('DuitNow QR');
  const [description, setDescription] = useState('');
  const [isOneOff, setIsOneOff] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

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

  const handleSave = () => {
    const num = Number.parseFloat(rawAmount);
    if (!Number.isFinite(num) || num <= 0) {
      setErrorMsg(
        lang === 'en' ? 'Enter an amount greater than RM 0.00' : 'Masukkan jumlah melebihi RM 0.00',
      );
      return;
    }
    onSave({
      amount: Math.round(num * 100) / 100,
      category,
      paymentMethod,
      description: description.trim() || translateCategory(lang, category),
      isOneOff,
    });
    setRawAmount('12.50');
    setDescription('');
    setIsOneOff(false);
    setErrorMsg(null);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-on-background/35 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="quick-add-modal-title"
        className="w-full max-w-lg bg-surface-container-lowest/90 backdrop-blur-xl rounded-2xl border border-surface-container-lowest/70 shadow-2xl p-6 flex flex-col gap-4 my-auto"
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-primary-fixed/60 flex items-center justify-center text-primary">
              <span className="material-symbols-outlined">add_card</span>
            </div>
            <h2 id="quick-add-modal-title" className="text-[22px] leading-7 font-bold text-on-surface">
              {t(lang, 'quick_add')}
            </h2>
          </div>
          <button
            type="button"
            aria-label="Close modal"
            onClick={onClose}
            className="w-11 h-11 rounded-full bg-surface-container-low/80 hover:bg-surface-container text-on-surface-variant flex items-center justify-center transition-all duration-150 active:scale-95"
          >
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        {/* Large Amount Display */}
        <div className="bg-surface-container-low/70 rounded-2xl py-4 px-6 border border-outline-variant/40 flex flex-col items-center justify-center">
          <span className="text-xs font-semibold text-on-surface-variant mb-1">
            {t(lang, 'amount')}
          </span>
          <div className="text-[40px] leading-[48px] font-bold text-on-surface tabular-nums tracking-tight">
            RM {rawAmount || '0'}
          </div>
        </div>

        {errorMsg && (
          <p className="text-xs font-semibold text-danger text-center">{errorMsg}</p>
        )}

        {/* Category Chips */}
        <div className="flex flex-col gap-1.5">
          <span className="text-xs font-semibold text-on-surface-variant">
            {t(lang, 'category')}
          </span>
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map((cat) => {
              const active = category === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategory(cat.id)}
                  className={`min-h-[42px] px-3.5 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1.5 transition-all duration-150 active:scale-95 whitespace-nowrap ${
                    active
                      ? 'bg-primary text-on-primary shadow-sm'
                      : 'bg-surface-container-lowest/80 border border-outline-variant/60 text-on-surface-variant hover:bg-surface-container-low'
                  }`}
                >
                  <span className="material-symbols-outlined text-[18px]">{cat.icon}</span>
                  <span>{translateCategory(lang, cat.id)}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Payment Method Chips */}
        <div className="flex flex-col gap-1.5">
          <span className="text-xs font-semibold text-on-surface-variant">
            {t(lang, 'payment_method')}
          </span>
          <div className="flex flex-wrap gap-2">
            {PAYMENT_METHODS.map((pm) => {
              const active = paymentMethod === pm.id;
              return (
                <button
                  key={pm.id}
                  type="button"
                  onClick={() => setPaymentMethod(pm.id)}
                  className={`min-h-[42px] px-3.5 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1.5 transition-all duration-150 active:scale-95 whitespace-nowrap ${
                    active
                      ? 'bg-primary text-on-primary shadow-sm'
                      : 'bg-surface-container-lowest/80 border border-outline-variant/60 text-on-surface-variant hover:bg-surface-container-low'
                  }`}
                >
                  <span className="material-symbols-outlined text-[18px]">{pm.icon}</span>
                  <span>{pm.id}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Description Input */}
        <div className="flex flex-col gap-1.5">
          <label htmlFor="expense-description" className="text-xs font-semibold text-on-surface-variant">
            {t(lang, 'description')}
          </label>
          <input
            id="expense-description"
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={lang === 'en' ? 'e.g. Nasi lemak kafe' : 'cth. Nasi lemak kafe'}
            className="w-full min-h-[44px] px-4 rounded-xl bg-surface-container-lowest/80 border border-outline-variant text-on-surface placeholder:text-outline text-sm focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all"
          />
        </div>

        {/* One-off Purchase Toggle Switch */}
        <div className="flex items-center justify-between gap-4 py-1">
          <button
            type="button"
            onClick={() => setIsOneOff((v) => !v)}
            className="text-sm text-on-surface text-left cursor-pointer select-none"
          >
            {t(lang, 'one_off_label')}
          </button>
          <button
            type="button"
            role="switch"
            aria-checked={isOneOff}
            onClick={() => setIsOneOff((v) => !v)}
            className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-primary/30 ${
              isOneOff ? 'bg-primary' : 'bg-outline-variant'
            }`}
          >
            <span
              className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-surface-container-lowest shadow-sm transition duration-200 ease-in-out ${
                isOneOff ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        {/* 3x4 Numeric Keypad */}
        <div className="grid grid-cols-3 gap-2">
          {KEYPAD_KEYS.map((key) => (
            <button
              key={key}
              type="button"
              aria-label={key === 'backspace' ? 'Backspace' : key}
              onClick={() => handleKeypad(key)}
              className="min-h-[48px] rounded-xl bg-surface-container-low/80 hover:bg-surface-container text-on-surface text-[18px] font-semibold tabular-nums flex items-center justify-center transition-all duration-100 active:scale-95"
            >
              {key === 'backspace' ? (
                <span className="material-symbols-outlined text-on-surface-variant">backspace</span>
              ) : (
                key
              )}
            </button>
          ))}
        </div>

        {/* Save Expense Button */}
        <button
          type="button"
          onClick={handleSave}
          className="w-full min-h-[48px] rounded-xl bg-primary hover:bg-primary-container text-on-primary text-sm font-semibold shadow-md flex items-center justify-center gap-2 transition-all duration-150 active:scale-[0.99] whitespace-nowrap"
        >
          <span className="material-symbols-outlined text-[20px]">check_circle</span>
          <span>{t(lang, 'save_expense')}</span>
        </button>
      </section>
    </div>
  );
};
