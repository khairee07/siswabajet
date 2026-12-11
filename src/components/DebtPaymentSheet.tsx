import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Loader2, X } from 'lucide-react';
import {
  DEBT_FIELD_LIMITS,
  DebtConflictError,
  DebtValidationError,
  fromSen,
  toSen,
  type DebtRecord,
  type RecordDebtPaymentInput,
} from '../debt';
import { formatRM, getMalaysiaDateParts, PAYMENT_METHODS, sanitizeDecimalDraft } from '../store';
import type { Language, PaymentMethod } from '../types';

interface DebtPaymentSheetProps {
  lang: Language;
  debt: DebtRecord | null;
  initialAmount?: number;
  onClose: () => void;
  onSubmitPayment: (debtId: string, input: RecordDebtPaymentInput) => Promise<void>;
}

function createAttemptPaymentId(): string {
  const rand =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 12)
      : Math.random().toString(36).slice(2, 12);
  return `pay-${Date.now()}-${rand}`;
}

export const DebtPaymentSheet: React.FC<DebtPaymentSheetProps> = ({
  lang,
  debt,
  initialAmount,
  onClose,
  onSubmitPayment,
}) => {
  const isBm = lang === 'bm';

  const [amountDraft, setAmountDraft] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('DuitNow');
  const [paidDateKey, setPaidDateKey] = useState(() => getMalaysiaDateParts().dateKey);
  const [referenceCode, setReferenceCode] = useState('');
  const [note, setNote] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Stable deterministic paymentId per payment attempt prevents duplicate double-posts on retries.
  const attemptPaymentIdRef = useRef<string>(createAttemptPaymentId());

  useEffect(() => {
    if (!debt) return;
    attemptPaymentIdRef.current = createAttemptPaymentId();
    if (
      typeof initialAmount === 'number' &&
      Number.isFinite(initialAmount) &&
      initialAmount > 0
    ) {
      const clampedSen = Math.min(toSen(debt.remainingAmount), Math.max(1, toSen(initialAmount)));
      setAmountDraft(fromSen(clampedSen).toFixed(2));
    } else {
      setAmountDraft('');
    }
    setPaymentMethod('DuitNow');
    setPaidDateKey(getMalaysiaDateParts().dateKey);
    setReferenceCode('');
    setNote('');
    setErrorMsg(null);
    setIsSubmitting(false);
  }, [debt, initialAmount]);

  useEffect(() => {
    if (!debt) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSubmitting) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [debt, isSubmitting, onClose]);

  if (!debt) return null;

  const isCollection = debt.direction === 'lent';
  const remainingSen = toSen(debt.remainingAmount);

  const applyPresetRatio = (ratio: number) => {
    setErrorMsg(null);
    if (ratio >= 1) {
      setAmountDraft(debt.remainingAmount.toFixed(2));
      return;
    }
    const presetSen = Math.max(1, Math.min(remainingSen, Math.round(remainingSen * ratio)));
    setAmountDraft(fromSen(presetSen).toFixed(2));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setErrorMsg(null);

    const trimmed = amountDraft.trim();
    if (!trimmed || !/^\d+(\.\d{1,2})?$/.test(trimmed)) {
      setErrorMsg(
        isBm
          ? 'Sila masukkan jumlah sah dengan maksimum 2 titik perpuluhan.'
          : 'Please enter a valid RM amount with up to 2 decimal places.',
      );
      return;
    }

    const parsedAmount = Number.parseFloat(trimmed);
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setErrorMsg(
        isBm
          ? 'Jumlah bayaran mestilah lebih daripada RM 0.00.'
          : 'Payment amount must be greater than RM 0.00.',
      );
      return;
    }

    const parsedSen = toSen(parsedAmount);
    if (parsedSen > remainingSen) {
      setErrorMsg(
        isBm
          ? `Jumlah melebihi baki tertunggak (${formatRM(debt.remainingAmount)}).`
          : `Amount exceeds remaining balance of ${formatRM(debt.remainingAmount)}.`,
      );
      return;
    }

    setIsSubmitting(true);
    try {
      await onSubmitPayment(debt.id, {
        paymentId: attemptPaymentIdRef.current,
        amount: fromSen(parsedSen),
        paymentMethod,
        paidDateKey,
        paidAtMs: Date.now(),
        referenceCode: referenceCode.trim(),
        note: note.trim(),
      });
      onClose();
    } catch (err) {
      if (err instanceof DebtConflictError || err instanceof DebtValidationError) {
        setErrorMsg(err.message);
      } else {
        const msg = err instanceof Error ? err.message : String(err);
        if (msg.toLowerCase().includes('offline') || msg.toLowerCase().includes('unavailable')) {
          setErrorMsg(
            isBm
              ? 'Sambungan internet diperlukan untuk merekodkan bayaran dengan selamat.'
              : 'An online connection is required to process payments safely.',
          );
        } else {
          setErrorMsg(
            msg ||
              (isBm
                ? 'Gagal merekodkan bayaran. Sila cuba lagi.'
                : 'Failed to record payment. Please try again.'),
          );
        }
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={() => {
        if (!isSubmitting) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="debt-payment-title"
    >
      <div
        className="sheet-enter w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl max-h-[88dvh] bg-surface-container-lowest border border-outline-variant/40 shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sm:hidden pt-2.5 flex justify-center shrink-0">
          <span className="w-10 h-1.5 rounded-full bg-outline-variant/60" />
        </div>

        <div className="px-5 py-4 border-b border-outline-variant/25 flex items-center justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <h2 id="debt-payment-title" className="text-lg font-bold text-on-surface truncate">
              {isCollection
                ? isBm
                  ? 'Rekod Kutipan'
                  : 'Record Collection'
                : isBm
                  ? 'Rekod Bayaran'
                  : 'Record Payment'}
            </h2>
            <p className="text-xs text-on-surface-variant mt-0.5 truncate">
              {debt.counterpartyName} · {debt.title}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label={isBm ? 'Tutup' : 'Close'}
            className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-xl bg-surface-container-low text-on-surface-variant hover:text-on-surface flex items-center justify-center shrink-0"
          >
            <X size={20} />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] space-y-4"
        >
          {/* Remaining Balance Summary Strip */}
          <div className="rounded-xl p-3.5 bg-surface-container-low border border-outline-variant/35 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <span className="text-xs text-on-surface-variant block">
                {isBm ? 'Baki Tertunggak' : 'Remaining Balance'}
              </span>
              <span className="text-xl font-bold text-on-surface tabular-nums">
                {formatRM(debt.remainingAmount)}
              </span>
            </div>
            <div className="text-right text-xs text-on-surface-variant tabular-nums shrink-0">
              <div>
                {isBm ? 'Sudah dibayar' : 'Paid'}: {formatRM(debt.paidAmount)}
              </div>
              <div>
                {isBm ? 'Jumlah' : 'Total'}: {formatRM(debt.totalAmount)}
              </div>
            </div>
          </div>

          {/* Amount Input */}
          <div className="space-y-2">
            <label htmlFor="debt-payment-amount" className="text-xs font-semibold text-on-surface-variant block">
              {isBm ? 'Jumlah Bayaran (RM) *' : 'Payment Amount (RM) *'}
            </label>
            <div className="relative flex items-center">
              <span className="absolute left-3.5 text-base font-bold text-on-surface-variant">RM</span>
              <input
                id="debt-payment-amount"
                type="text"
                inputMode="decimal"
                value={amountDraft}
                onChange={(e) => {
                  setErrorMsg(null);
                  setAmountDraft(sanitizeDecimalDraft(e.target.value));
                }}
                placeholder={debt.remainingAmount.toFixed(2)}
                className="w-full min-h-[54px] pl-12 pr-4 rounded-xl bg-surface-container-low border border-outline-variant/50 text-2xl font-bold tabular-nums text-on-surface placeholder:text-on-surface-variant/45 focus:outline-none focus:border-primary"
                required
              />
            </div>

            {/* Quick Partial / Full Presets */}
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => applyPresetRatio(0.25)}
                className="min-h-[36px] px-3 rounded-lg bg-surface-container-low border border-outline-variant/40 text-xs font-semibold text-on-surface hover:bg-surface-container tabular-nums"
              >
                25%
              </button>
              <button
                type="button"
                onClick={() => applyPresetRatio(0.5)}
                className="min-h-[36px] px-3 rounded-lg bg-surface-container-low border border-outline-variant/40 text-xs font-semibold text-on-surface hover:bg-surface-container tabular-nums"
              >
                50%
              </button>
              <button
                type="button"
                onClick={() => applyPresetRatio(1)}
                className="min-h-[36px] px-3 rounded-lg bg-primary-fixed/60 border border-primary/30 text-xs font-bold text-on-primary-fixed-variant hover:bg-primary-fixed inline-flex items-center gap-1 tabular-nums"
              >
                <CheckCircle2 size={13} />
                <span>
                  {isBm ? 'Bayar Penuh' : 'Full Balance'} ({formatRM(debt.remainingAmount)})
                </span>
              </button>
            </div>
          </div>

          {/* Method + Date */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-semibold text-on-surface-variant">
                {isBm ? 'Kaedah Bayaran' : 'Payment Method'}
              </span>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                className="w-full min-h-[44px] px-3 rounded-xl bg-surface-container-low border border-outline-variant/50 text-base text-on-surface focus:outline-none focus:border-primary"
              >
                {PAYMENT_METHODS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-semibold text-on-surface-variant">
                {isBm ? 'Tarikh Bayaran' : 'Payment Date'}
              </span>
              <input
                type="date"
                value={paidDateKey}
                onChange={(e) => setPaidDateKey(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-surface-container-low border border-outline-variant/50 text-base text-on-surface focus:outline-none focus:border-primary"
                required
              />
            </label>
          </div>

          {/* Reference & Note */}
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-on-surface-variant">
              {isBm ? 'No. Rujukan (Pilihan)' : 'Reference Code (Optional)'}
            </span>
            <input
              type="text"
              maxLength={DEBT_FIELD_LIMITS.referenceCodeMaxLen}
              value={referenceCode}
              onChange={(e) => setReferenceCode(e.target.value)}
              placeholder={isBm ? 'cth. DuitNow REF12345' : 'e.g. DuitNow REF12345'}
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-surface-container-low border border-outline-variant/50 text-base text-on-surface placeholder:text-on-surface-variant/60 focus:outline-none focus:border-primary"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-on-surface-variant">
              {isBm ? 'Nota (Pilihan)' : 'Note (Optional)'}
            </span>
            <input
              type="text"
              maxLength={DEBT_FIELD_LIMITS.paymentNoteMaxLen}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={isBm ? 'cth. Ansuran pertama' : 'e.g. First installment'}
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-surface-container-low border border-outline-variant/50 text-base text-on-surface placeholder:text-on-surface-variant/60 focus:outline-none focus:border-primary"
            />
          </label>

          {errorMsg && (
            <div
              role="alert"
              className="rounded-xl px-3.5 py-2.5 bg-error-container/70 border border-danger/30 text-sm text-danger font-medium"
            >
              {errorMsg}
            </div>
          )}

          <div className="pt-1 flex items-center gap-3">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={onClose}
              className="min-h-[48px] px-4 rounded-xl bg-surface-container-low border border-outline-variant/50 text-sm font-semibold text-on-surface hover:bg-surface-container transition-colors"
            >
              {isBm ? 'Batal' : 'Cancel'}
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex-1 min-h-[48px] px-5 rounded-xl bg-primary text-on-primary text-sm font-bold hover:bg-primary-container disabled:opacity-60 inline-flex items-center justify-center gap-2 shadow-sm transition-all"
            >
              {isSubmitting && <Loader2 size={17} className="animate-spin" />}
              <span>
                {isCollection
                  ? isBm
                    ? 'Sahkan Kutipan'
                    : 'Confirm Collection'
                  : isBm
                    ? 'Sahkan Bayaran'
                    : 'Confirm Payment'}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
