import {
  addDaysToDateKey,
  diffDateKeys,
  getDaysInMonth,
  getMalaysiaDateParts,
} from '../store';
import {
  DebtConflictError,
  DebtValidationError,
  type DebtAdjustmentKind,
  type DebtDueStatus,
  type DebtInstallment,
  type DebtInstallmentFrequency,
  type DebtInstallmentStatus,
  type DebtPortfolioSummary,
  type DebtRecord,
  type DebtStatus,
} from './types';

/**
 * Financial precision constant: 1 MYR = 100 sen.
 * All intermediate additions, subtractions, and comparisons execute in integer sen
 * to eliminate IEEE-754 floating-point rounding drift (e.g., 0.1 + 0.2 !== 0.3).
 */
export const SEN_PER_RINGGIT = 100;

/** Days before due date when an unpaid debt is flagged as due soon. */
export const DEBT_DUE_SOON_WINDOW_DAYS = 3;

/**
 * Convert a Ringgit Malaysia (RM) floating-point number to exact integer sen.
 * Rejects NaN and Infinity to protect ledger integrity.
 */
export function toSen(amountRm: number): number {
  if (!Number.isFinite(amountRm)) {
    throw new DebtValidationError('INVALID_NUMBER', 'Monetary amount must be a finite number.');
  }
  return Math.round((amountRm + Number.EPSILON) * SEN_PER_RINGGIT);
}

/**
 * Convert integer sen back into a normalized 2-decimal RM number.
 */
export function fromSen(sen: number): number {
  if (!Number.isFinite(sen)) {
    throw new DebtValidationError('INVALID_NUMBER', 'Sen value must be a finite number.');
  }
  return Math.round(sen) / SEN_PER_RINGGIT;
}

/**
 * Normalize an arbitrary finite RM amount to 2 decimal places.
 */
export function roundRM(amountRm: number): number {
  return fromSen(toSen(amountRm));
}

/**
 * Compute the total debt obligation = principalAmount + feeAmount + adjustmentAmount (in RM).
 * Principal remains untouched when later fees or waivers are added (Part 8 accounting rule).
 */
export function computeDebtTotalAmount(
  principalAmount: number,
  feeAmount = 0,
  adjustmentAmount = 0,
): number {
  const principalSen = toSen(principalAmount);
  const feeSen = toSen(feeAmount);
  const adjustmentSen = toSen(adjustmentAmount);
  if (principalSen <= 0) {
    throw new DebtValidationError(
      'INVALID_PRINCIPAL',
      'Principal amount must be greater than RM 0.00.',
      'principalAmount',
    );
  }
  if (feeSen < 0) {
    throw new DebtValidationError(
      'INVALID_FEE',
      'Fee amount cannot be negative.',
      'feeAmount',
    );
  }
  const totalSen = principalSen + feeSen + adjustmentSen;
  if (totalSen <= 0) {
    throw new DebtValidationError(
      'INVALID_TOTAL',
      'Total obligation after adjustments must stay above RM 0.00.',
      'adjustmentAmount',
    );
  }
  return fromSen(totalSen);
}

/**
 * Derive authoritative remaining balance from total obligation and cumulative paid amount.
 * Cancelled debts carry RM 0.00 remaining obligation.
 */
export function computeDebtRemainingAmount(
  totalAmount: number,
  paidAmount: number,
  status: DebtStatus = 'active',
): number {
  if (status === 'cancelled') return 0;
  const totalSen = toSen(totalAmount);
  const paidSen = Math.max(0, toSen(paidAmount));
  return fromSen(Math.max(0, totalSen - paidSen));
}

/**
 * Derive the canonical lifecycle status for an uncancelled debt from its sen totals:
 * - remaining === 0          -> 'settled'
 * - paid > 0 && remaining>0  -> 'partially_paid'
 * - paid === 0               -> 'active'
 */
export function deriveDebtStatusFromAmounts(
  totalAmount: number,
  paidAmount: number,
): Exclude<DebtStatus, 'cancelled'> {
  const totalSen = toSen(totalAmount);
  const paidSen = Math.max(0, toSen(paidAmount));
  const remainingSen = Math.max(0, totalSen - paidSen);
  if (remainingSen === 0) return 'settled';
  if (paidSen > 0) return 'partially_paid';
  return 'active';
}

export interface PaymentApplicationResult {
  totalAmount: number;
  paidAmount: number;
  remainingAmount: number;
  paymentCount: number;
  balanceBefore: number;
  balanceAfter: number;
  nextStatus: Exclude<DebtStatus, 'cancelled'>;
  settledNow: boolean;
}

/**
 * Pure financial state transition for applying a repayment/receipt to a debt.
 *
 * Formulas (executed in integer sen):
 *   balanceBeforeSen = max(0, totalSen - previousPaidSen)
 *   validate 0 < paymentSen <= balanceBeforeSen
 *   nextPaidSen      = previousPaidSen + paymentSen
 *   balanceAfterSen  = totalSen - nextPaidSen
 *   nextStatus       = balanceAfterSen === 0 ? 'settled' : 'partially_paid'
 *
 * Throws DebtConflictError if the debt is settled/cancelled or the payment exceeds remaining balance.
 */
export function applyPaymentToDebtState(
  debt: Pick<DebtRecord, 'totalAmount' | 'paidAmount' | 'paymentCount' | 'status'>,
  paymentAmount: number,
): PaymentApplicationResult {
  if (debt.status === 'cancelled') {
    throw new DebtConflictError('DEBT_CANCELLED', 'Cannot record a payment on a cancelled debt.');
  }
  if (debt.status === 'settled') {
    throw new DebtConflictError('DEBT_ALREADY_SETTLED', 'This debt is already fully settled.');
  }

  const totalSen = toSen(debt.totalAmount);
  const prevPaidSen = Math.max(0, toSen(debt.paidAmount));
  const balanceBeforeSen = Math.max(0, totalSen - prevPaidSen);
  const paymentSen = toSen(paymentAmount);

  if (paymentSen <= 0) {
    throw new DebtValidationError(
      'INVALID_PAYMENT_AMOUNT',
      'Payment amount must be greater than RM 0.00.',
      'amount',
    );
  }
  if (balanceBeforeSen <= 0) {
    throw new DebtConflictError('DEBT_ALREADY_SETTLED', 'No remaining balance left to pay.');
  }
  if (paymentSen > balanceBeforeSen) {
    throw new DebtConflictError(
      'OVERPAYMENT_NOT_ALLOWED',
      `Payment of RM ${fromSen(paymentSen).toFixed(2)} exceeds remaining balance of RM ${fromSen(balanceBeforeSen).toFixed(2)}.`,
    );
  }

  const nextPaidSen = prevPaidSen + paymentSen;
  const balanceAfterSen = Math.max(0, totalSen - nextPaidSen);
  const nextStatus: Exclude<DebtStatus, 'cancelled'> =
    balanceAfterSen === 0 ? 'settled' : 'partially_paid';

  return {
    totalAmount: fromSen(totalSen),
    paidAmount: fromSen(nextPaidSen),
    remainingAmount: fromSen(balanceAfterSen),
    paymentCount: Math.max(0, Math.round(debt.paymentCount || 0)) + 1,
    balanceBefore: fromSen(balanceBeforeSen),
    balanceAfter: fromSen(balanceAfterSen),
    nextStatus,
    settledNow: nextStatus === 'settled',
  };
}

export interface PaymentVoidResult {
  paidAmount: number;
  remainingAmount: number;
  paymentCount: number;
  nextStatus: Exclude<DebtStatus, 'cancelled'>;
}

/**
 * Pure financial state transition for voiding/reversing an earlier posted payment.
 *
 * Formulas (executed in integer sen):
 *   nextPaidSen      = max(0, previousPaidSen - voidedPaymentSen)
 *   nextRemainingSen = max(0, totalSen - nextPaidSen)
 *   nextPaymentCount = max(0, paymentCount - 1)
 *   nextStatus       = nextRemainingSen === 0 ? 'settled' : nextPaidSen > 0 ? 'partially_paid' : 'active'
 */
export function reversePaymentFromDebtState(
  debt: Pick<DebtRecord, 'totalAmount' | 'paidAmount' | 'paymentCount' | 'status'>,
  voidedPaymentAmount: number,
): PaymentVoidResult {
  if (debt.status === 'cancelled') {
    throw new DebtConflictError('DEBT_CANCELLED', 'Cannot void a payment on a cancelled debt.');
  }
  const paymentSen = toSen(voidedPaymentAmount);
  if (paymentSen <= 0) {
    throw new DebtValidationError(
      'INVALID_PAYMENT_AMOUNT',
      'Voided payment amount must be positive.',
    );
  }

  const totalSen = toSen(debt.totalAmount);
  const prevPaidSen = Math.max(0, toSen(debt.paidAmount));
  if (paymentSen > prevPaidSen) {
    throw new DebtConflictError(
      'VOID_EXCEEDS_PAID',
      'Cannot void more than total recorded paid amount.',
    );
  }

  const nextPaidSen = Math.max(0, prevPaidSen - paymentSen);
  const nextRemainingSen = Math.max(0, totalSen - nextPaidSen);
  const nextPaymentCount = Math.max(0, Math.round(debt.paymentCount || 0) - 1);
  const nextStatus = deriveDebtStatusFromAmounts(fromSen(totalSen), fromSen(nextPaidSen));

  return {
    paidAmount: fromSen(nextPaidSen),
    remainingAmount: fromSen(nextRemainingSen),
    paymentCount: nextPaymentCount,
    nextStatus,
  };
}

/**
 * Compute integer payoff percentage (0..100).
 */
export function computeDebtProgressPct(
  debt: Pick<DebtRecord, 'totalAmount' | 'paidAmount' | 'status'>,
): number {
  if (debt.status === 'settled') return 100;
  if (debt.status === 'cancelled') return 0;
  const totalSen = toSen(debt.totalAmount);
  if (totalSen <= 0) return 0;
  const paidSen = Math.max(0, toSen(debt.paidAmount));
  return Math.min(100, Math.max(0, Math.round((paidSen / totalSen) * 100)));
}

/**
 * Evaluate overdue / due-soon state relative to Malaysia calendar date (Asia/Kuala_Lumpur).
 */
export function computeDebtDueStatus(
  debt: Pick<DebtRecord, 'dueDateKey' | 'remainingAmount' | 'status'>,
  todayDateKey: string = getMalaysiaDateParts().dateKey,
): DebtDueStatus {
  const dueKey = (debt.dueDateKey || '').trim();
  if (!dueKey || !/^\d{4}-\d{2}-\d{2}$/.test(dueKey)) {
    return {
      hasDueDate: false,
      daysUntilDue: null,
      isOverdue: false,
      isDueSoon: false,
    };
  }

  const daysUntilDue = diffDateKeys(todayDateKey, dueKey);
  const isUnpaidOpen =
    debt.status !== 'settled' && debt.status !== 'cancelled' && toSen(debt.remainingAmount) > 0;

  return {
    hasDueDate: true,
    daysUntilDue,
    isOverdue: isUnpaidOpen && daysUntilDue < 0,
    isDueSoon: isUnpaidOpen && daysUntilDue >= 0 && daysUntilDue <= DEBT_DUE_SOON_WINDOW_DAYS,
  };
}

/**
 * Aggregate portfolio totals across debt records using integer sen arithmetic.
 * Cancelled records are counted separately and excluded from financial obligations.
 *
 * netPosition = totalLentRemaining - totalOwedRemaining
 *   > 0 => net creditor (others owe you more)
 *   < 0 => net debtor (you owe others more)
 */
export function computeDebtPortfolioSummary(
  debts: ReadonlyArray<DebtRecord>,
  todayDateKey: string = getMalaysiaDateParts().dateKey,
): DebtPortfolioSummary {
  let owedTotalSen = 0;
  let owedPaidSen = 0;
  let owedRemainingSen = 0;
  let lentTotalSen = 0;
  let lentPaidSen = 0;
  let lentRemainingSen = 0;

  let activeOwedCount = 0;
  let activeLentCount = 0;
  let settledCount = 0;
  let cancelledCount = 0;
  let overdueCount = 0;
  let dueSoonCount = 0;

  for (const debt of debts) {
    if (debt.status === 'cancelled') {
      cancelledCount += 1;
      continue;
    }

    const totalSen = Math.max(0, toSen(debt.totalAmount));
    const paidSen = Math.min(totalSen, Math.max(0, toSen(debt.paidAmount)));
    const remainingSen = Math.max(0, totalSen - paidSen);

    if (debt.direction === 'owed') {
      owedTotalSen += totalSen;
      owedPaidSen += paidSen;
      owedRemainingSen += remainingSen;
      if (debt.status !== 'settled' && remainingSen > 0) {
        activeOwedCount += 1;
      }
    } else {
      lentTotalSen += totalSen;
      lentPaidSen += paidSen;
      lentRemainingSen += remainingSen;
      if (debt.status !== 'settled' && remainingSen > 0) {
        activeLentCount += 1;
      }
    }

    if (debt.status === 'settled' || remainingSen === 0) {
      settledCount += 1;
    } else {
      const due = computeDebtDueStatus(debt, todayDateKey);
      if (due.isOverdue) overdueCount += 1;
      if (due.isDueSoon) dueSoonCount += 1;
    }
  }

  const netPositionSen = lentRemainingSen - owedRemainingSen;

  return {
    totalOwedPrincipalAndFees: fromSen(owedTotalSen),
    totalOwedPaid: fromSen(owedPaidSen),
    totalOwedRemaining: fromSen(owedRemainingSen),
    totalLentPrincipalAndFees: fromSen(lentTotalSen),
    totalLentPaid: fromSen(lentPaidSen),
    totalLentRemaining: fromSen(lentRemainingSen),
    netPosition: fromSen(netPositionSen),
    activeOwedCount,
    activeLentCount,
    settledCount,
    cancelledCount,
    overdueCount,
    dueSoonCount,
  };
}

export interface DebtAdjustmentApplicationResult {
  signedAmount: number;
  adjustmentAmount: number;
  totalBefore: number;
  totalAfter: number;
  balanceBefore: number;
  balanceAfter: number;
  nextStatus: Exclude<DebtStatus, 'cancelled'>;
  settledNow: boolean;
}

/**
 * Pure financial state transition for applying a fee, interest charge, discount, or waiver
 * WITHOUT mutating `principalAmount` or rewriting historical posted payments.
 */
export function applyAdjustmentToDebtState(
  debt: Pick<
    DebtRecord,
    'principalAmount' | 'feeAmount' | 'adjustmentAmount' | 'totalAmount' | 'paidAmount' | 'status'
  >,
  kind: DebtAdjustmentKind,
  positiveAmountRm: number,
): DebtAdjustmentApplicationResult {
  if (debt.status === 'cancelled') {
    throw new DebtConflictError(
      'DEBT_CANCELLED',
      'Cannot apply a financial adjustment to a cancelled debt.',
    );
  }

  const magnitudeSen = toSen(positiveAmountRm);
  if (magnitudeSen <= 0) {
    throw new DebtValidationError(
      'INVALID_ADJUSTMENT_AMOUNT',
      'Adjustment amount must be greater than RM 0.00.',
      'amount',
    );
  }

  const signedSen = kind === 'fee' || kind === 'interest' ? magnitudeSen : -magnitudeSen;
  const principalSen = toSen(debt.principalAmount);
  const feeSen = toSen(debt.feeAmount);
  const prevAdjSen = toSen(debt.adjustmentAmount ?? 0);
  const nextAdjSen = prevAdjSen + signedSen;
  const paidSen = Math.max(0, toSen(debt.paidAmount));
  const totalBeforeSen = toSen(debt.totalAmount);
  const totalAfterSen = principalSen + feeSen + nextAdjSen;

  if (totalAfterSen <= 0) {
    throw new DebtConflictError(
      'ADJUSTMENT_EXCEEDS_TOTAL',
      'Adjustment would reduce total obligation to RM 0.00 or below. Use Cancel for unpaid mistakes.',
    );
  }
  if (totalAfterSen < paidSen) {
    throw new DebtConflictError(
      'ADJUSTMENT_BELOW_PAID',
      `Adjustment cannot reduce total obligation (${fromSen(totalAfterSen).toFixed(2)}) below already paid amount (${fromSen(paidSen).toFixed(2)}).`,
    );
  }

  const balanceBeforeSen = Math.max(0, totalBeforeSen - paidSen);
  const balanceAfterSen = Math.max(0, totalAfterSen - paidSen);
  const nextStatus = deriveDebtStatusFromAmounts(fromSen(totalAfterSen), fromSen(paidSen));

  return {
    signedAmount: fromSen(signedSen),
    adjustmentAmount: fromSen(nextAdjSen),
    totalBefore: fromSen(totalBeforeSen),
    totalAfter: fromSen(totalAfterSen),
    balanceBefore: fromSen(balanceBeforeSen),
    balanceAfter: fromSen(balanceAfterSen),
    nextStatus,
    settledNow: nextStatus === 'settled' && balanceAfterSen === 0,
  };
}

/**
 * Advance a YYYY-MM-DD date key by `monthsOffset` whole calendar months in Malaysia time,
 * clamping day-of-month cleanly for short/leap months (e.g. Jan 31 + 1m -> Feb 28/29).
 */
export function addMonthsClampedDateKey(startDateKey: string, monthsOffset: number): string {
  const [y, m, d] = startDateKey.split('-').map(Number);
  const targetFirst = new Date(Date.UTC(y || 2026, (m || 1) - 1 + monthsOffset, 1));
  const targetYear = targetFirst.getUTCFullYear();
  const targetMonth = targetFirst.getUTCMonth() + 1;
  const maxDay = getDaysInMonth(targetYear, targetMonth);
  const clampedDay = Math.max(1, Math.min(maxDay, d || 1));
  return `${targetYear}-${String(targetMonth).padStart(2, '0')}-${String(clampedDay).padStart(2, '0')}`;
}

export interface GeneratedInstallmentItem {
  sequence: number;
  dueDateKey: string;
  amount: number;
  note: string;
}

/**
 * Split a monetary amount across `count` installment terms using integer sen math
 * so the sum of all terms ALWAYS equals `totalAmountRm` down to RM 0.01.
 */
export function generateInstallmentSchedule(
  totalAmountRm: number,
  count: number,
  frequency: DebtInstallmentFrequency,
  startDateKey: string,
  note = '',
): GeneratedInstallmentItem[] {
  const safeCount = Math.round(count);
  if (!Number.isInteger(safeCount) || safeCount < 2 || safeCount > 36) {
    throw new DebtValidationError(
      'INVALID_INSTALLMENT_COUNT',
      'Installment count must be between 2 and 36 terms.',
      'count',
    );
  }
  const totalSen = toSen(totalAmountRm);
  if (totalSen < safeCount) {
    throw new DebtValidationError(
      'TOO_MANY_INSTALLMENTS',
      `Amount RM ${fromSen(totalSen).toFixed(2)} is too small to split across ${safeCount} installments.`,
      'count',
    );
  }

  const baseSen = Math.floor(totalSen / safeCount);
  const remainderSen = totalSen - baseSen * safeCount;
  const cleanNote = note.trim().slice(0, 120);

  return Array.from({ length: safeCount }, (_, idx) => {
    const seq = idx + 1;
    const termSen = idx === safeCount - 1 ? baseSen + remainderSen : baseSen;
    const dueDateKey =
      frequency === 'weekly'
        ? addDaysToDateKey(startDateKey, idx * 7)
        : frequency === 'biweekly'
          ? addDaysToDateKey(startDateKey, idx * 14)
          : addMonthsClampedDateKey(startDateKey, idx);

    return {
      sequence: seq,
      dueDateKey,
      amount: fromSen(termSen),
      note: cleanNote,
    };
  });
}

/**
 * Project cumulative `paidAmountRm` sequentially across ordered installments in integer sen
 * without rewriting historical payments or mutating past payment timestamps.
 */
export function allocatePaidAmountToInstallments(
  installments: ReadonlyArray<DebtInstallment>,
  paidAmountRm: number,
): DebtInstallment[] {
  let poolSen = Math.max(0, toSen(paidAmountRm));
  const sorted = installments.slice().sort((a, b) => a.sequence - b.sequence);

  return sorted.map((item) => {
    const targetSen = Math.max(1, toSen(item.amount));
    const allocatedSen = Math.min(targetSen, poolSen);
    poolSen = Math.max(0, poolSen - allocatedSen);

    const status: DebtInstallmentStatus =
      allocatedSen >= targetSen ? 'paid' : allocatedSen > 0 ? 'partial' : 'pending';

    return {
      ...item,
      paidAmount: fromSen(allocatedSen),
      status,
    };
  });
}
