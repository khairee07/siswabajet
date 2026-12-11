import { getMalaysiaDateParts, normalizePaymentMethod } from '../store';
import type { PaymentMethod } from '../types';
import { computeDebtTotalAmount, roundRM } from './calculations';
import {
  DebtValidationError,
  type CreateDebtInput,
  type DebtAdjustmentKind,
  type DebtDirection,
  type DebtInstallmentFrequency,
  type GenerateInstallmentPlanInput,
  type RecordDebtAdjustmentInput,
  type RecordDebtPaymentInput,
  type UpdateDebtDetailsInput,
  type VoidDebtPaymentInput,
} from './types';

/**
 * Field and amount bounds synchronized 1:1 with `firebase-blueprint.json` and `firestore.rules`.
 */
export const DEBT_FIELD_LIMITS = {
  idMaxLen: 128,
  counterpartyNameMaxLen: 80,
  counterpartyPhoneMaxLen: 30,
  titleMaxLen: 120,
  notesMaxLen: 300,
  paymentNoteMaxLen: 200,
  adjustmentNoteMaxLen: 200,
  installmentNoteMaxLen: 120,
  referenceCodeMaxLen: 64,
  voidReasonMaxLen: 120,
  minPrincipalRm: 0.01,
  maxPrincipalRm: 1_000_000,
  maxFeeRm: 500_000,
  maxTotalRm: 1_500_000,
  minPaymentRm: 0.01,
  minInstallments: 2,
  maxInstallments: 36,
  defaultPageSize: 20,
  maxPageSize: 50,
} as const;

const DOC_ID_PATTERN = /^[a-zA-Z0-9_-]{1,128}$/;
const DATE_KEY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

const VALID_DIRECTIONS: ReadonlySet<DebtDirection> = new Set(['owed', 'lent']);
const VALID_PAYMENT_METHODS: ReadonlySet<PaymentMethod> = new Set([
  'Cash',
  'DuitNow',
  'TNG eWallet',
  'Card',
  'Bank',
]);
const VALID_ADJUSTMENT_KINDS: ReadonlySet<DebtAdjustmentKind> = new Set([
  'fee',
  'interest',
  'discount',
  'waiver',
]);
const VALID_INSTALLMENT_FREQS: ReadonlySet<DebtInstallmentFrequency> = new Set([
  'weekly',
  'biweekly',
  'monthly',
]);

export function assertValidFirestoreId(id: string, fieldName = 'id'): string {
  const clean = typeof id === 'string' ? id.trim() : '';
  if (!DOC_ID_PATTERN.test(clean)) {
    throw new DebtValidationError(
      'INVALID_ID',
      `${fieldName} must be 1–128 alphanumeric, underscore, or hyphen characters.`,
      fieldName,
    );
  }
  return clean;
}

export function isValidCalendarDateKey(dateKey: string): boolean {
  if (!DATE_KEY_PATTERN.test(dateKey)) return false;
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

function assertValidRequiredDateKey(raw: string | undefined, fieldName: string): string {
  const value = (raw ?? getMalaysiaDateParts().dateKey).trim();
  if (!isValidCalendarDateKey(value)) {
    throw new DebtValidationError(
      'INVALID_DATE_KEY',
      `${fieldName} must be a valid YYYY-MM-DD calendar date.`,
      fieldName,
    );
  }
  return value;
}

function assertValidOptionalDateKey(raw: string | undefined, fieldName: string): string {
  const value = (raw ?? '').trim();
  if (!value) return '';
  if (!isValidCalendarDateKey(value)) {
    throw new DebtValidationError(
      'INVALID_DATE_KEY',
      `${fieldName} must be a valid YYYY-MM-DD calendar date or empty.`,
      fieldName,
    );
  }
  return value;
}

function assertNonEmptyTrimmedString(
  raw: string | undefined,
  maxLen: number,
  fieldName: string,
): string {
  const clean = typeof raw === 'string' ? raw.trim() : '';
  if (!clean) {
    throw new DebtValidationError(
      'REQUIRED_FIELD',
      `${fieldName} is required.`,
      fieldName,
    );
  }
  if (clean.length > maxLen) {
    throw new DebtValidationError(
      'STRING_TOO_LONG',
      `${fieldName} must be at most ${maxLen} characters.`,
      fieldName,
    );
  }
  return clean;
}

function assertOptionalTrimmedString(
  raw: string | undefined,
  maxLen: number,
  fieldName: string,
): string {
  const clean = typeof raw === 'string' ? raw.trim() : '';
  if (clean.length > maxLen) {
    throw new DebtValidationError(
      'STRING_TOO_LONG',
      `${fieldName} must be at most ${maxLen} characters.`,
      fieldName,
    );
  }
  return clean;
}

function assertAmountInRange(
  raw: number,
  min: number,
  max: number,
  fieldName: string,
): number {
  if (typeof raw !== 'number' || !Number.isFinite(raw)) {
    throw new DebtValidationError(
      'INVALID_AMOUNT',
      `${fieldName} must be a valid finite number.`,
      fieldName,
    );
  }
  const rounded = roundRM(raw);
  if (rounded < min || rounded > max) {
    throw new DebtValidationError(
      'AMOUNT_OUT_OF_RANGE',
      `${fieldName} must be between RM ${min.toFixed(2)} and RM ${max.toFixed(2)}.`,
      fieldName,
    );
  }
  return rounded;
}

export interface NormalizedCreateDebtData {
  id: string | undefined;
  direction: DebtDirection;
  counterpartyName: string;
  counterpartyPhone: string;
  title: string;
  notes: string;
  principalAmount: number;
  feeAmount: number;
  totalAmount: number;
  dueDateKey: string;
  createdDateKey: string;
  monthKey: string;
  linkedGroupId: string;
  linkedSettlementId: string;
}

export function validateCreateDebtInput(input: CreateDebtInput): NormalizedCreateDebtData {
  if (!VALID_DIRECTIONS.has(input.direction)) {
    throw new DebtValidationError(
      'INVALID_DIRECTION',
      'Debt direction must be either "owed" or "lent".',
      'direction',
    );
  }

  const id = input.id !== undefined ? assertValidFirestoreId(input.id, 'id') : undefined;
  const counterpartyName = assertNonEmptyTrimmedString(
    input.counterpartyName,
    DEBT_FIELD_LIMITS.counterpartyNameMaxLen,
    'counterpartyName',
  );
  const counterpartyPhone = assertOptionalTrimmedString(
    input.counterpartyPhone,
    DEBT_FIELD_LIMITS.counterpartyPhoneMaxLen,
    'counterpartyPhone',
  );
  const title = assertNonEmptyTrimmedString(
    input.title,
    DEBT_FIELD_LIMITS.titleMaxLen,
    'title',
  );
  const notes = assertOptionalTrimmedString(
    input.notes,
    DEBT_FIELD_LIMITS.notesMaxLen,
    'notes',
  );

  const principalAmount = assertAmountInRange(
    input.principalAmount,
    DEBT_FIELD_LIMITS.minPrincipalRm,
    DEBT_FIELD_LIMITS.maxPrincipalRm,
    'principalAmount',
  );
  const feeAmount = assertAmountInRange(
    input.feeAmount ?? 0,
    0,
    DEBT_FIELD_LIMITS.maxFeeRm,
    'feeAmount',
  );
  const totalAmount = computeDebtTotalAmount(principalAmount, feeAmount);
  if (totalAmount > DEBT_FIELD_LIMITS.maxTotalRm) {
    throw new DebtValidationError(
      'AMOUNT_OUT_OF_RANGE',
      `Total debt obligation cannot exceed RM ${DEBT_FIELD_LIMITS.maxTotalRm.toFixed(2)}.`,
      'totalAmount',
    );
  }

  const dueDateKey = assertValidOptionalDateKey(input.dueDateKey, 'dueDateKey');
  const createdDateKey = assertValidRequiredDateKey(input.createdDateKey, 'createdDateKey');
  const monthKey = createdDateKey.slice(0, 7);

  const linkedGroupId = input.linkedGroupId?.trim()
    ? assertValidFirestoreId(input.linkedGroupId, 'linkedGroupId')
    : '';
  const linkedSettlementId = input.linkedSettlementId?.trim()
    ? assertValidFirestoreId(input.linkedSettlementId, 'linkedSettlementId')
    : '';

  return {
    id,
    direction: input.direction,
    counterpartyName,
    counterpartyPhone,
    title,
    notes,
    principalAmount,
    feeAmount,
    totalAmount,
    dueDateKey,
    createdDateKey,
    monthKey,
    linkedGroupId,
    linkedSettlementId,
  };
}

export interface NormalizedUpdateDebtDetails {
  counterpartyName?: string;
  counterpartyPhone?: string;
  title?: string;
  notes?: string;
  dueDateKey?: string;
}

export function validateUpdateDebtDetailsInput(
  input: UpdateDebtDetailsInput,
): NormalizedUpdateDebtDetails {
  const patch: NormalizedUpdateDebtDetails = {};

  if (input.counterpartyName !== undefined) {
    patch.counterpartyName = assertNonEmptyTrimmedString(
      input.counterpartyName,
      DEBT_FIELD_LIMITS.counterpartyNameMaxLen,
      'counterpartyName',
    );
  }
  if (input.counterpartyPhone !== undefined) {
    patch.counterpartyPhone = assertOptionalTrimmedString(
      input.counterpartyPhone,
      DEBT_FIELD_LIMITS.counterpartyPhoneMaxLen,
      'counterpartyPhone',
    );
  }
  if (input.title !== undefined) {
    patch.title = assertNonEmptyTrimmedString(
      input.title,
      DEBT_FIELD_LIMITS.titleMaxLen,
      'title',
    );
  }
  if (input.notes !== undefined) {
    patch.notes = assertOptionalTrimmedString(
      input.notes,
      DEBT_FIELD_LIMITS.notesMaxLen,
      'notes',
    );
  }
  if (input.dueDateKey !== undefined) {
    patch.dueDateKey = assertValidOptionalDateKey(input.dueDateKey, 'dueDateKey');
  }

  if (Object.keys(patch).length === 0) {
    throw new DebtValidationError(
      'EMPTY_UPDATE',
      'At least one editable debt field must be provided.',
    );
  }

  return patch;
}

export interface NormalizedPaymentInput {
  paymentId: string | undefined;
  amount: number;
  paymentMethod: PaymentMethod;
  paidDateKey: string;
  paidAtMs: number;
  note: string;
  referenceCode: string;
}

export function validateRecordPaymentInput(
  input: RecordDebtPaymentInput,
): NormalizedPaymentInput {
  const paymentId =
    input.paymentId !== undefined
      ? assertValidFirestoreId(input.paymentId, 'paymentId')
      : undefined;

  const amount = assertAmountInRange(
    input.amount,
    DEBT_FIELD_LIMITS.minPaymentRm,
    DEBT_FIELD_LIMITS.maxTotalRm,
    'amount',
  );

  const normalizedMethod = normalizePaymentMethod(String(input.paymentMethod ?? 'DuitNow'));
  if (!VALID_PAYMENT_METHODS.has(normalizedMethod)) {
    throw new DebtValidationError(
      'INVALID_PAYMENT_METHOD',
      'Unsupported payment method.',
      'paymentMethod',
    );
  }

  const paidDateKey = assertValidRequiredDateKey(input.paidDateKey, 'paidDateKey');
  const paidAtMs =
    input.paidAtMs !== undefined
      ? Number.isFinite(input.paidAtMs) && input.paidAtMs > 0
        ? Math.round(input.paidAtMs)
        : (() => {
            throw new DebtValidationError(
              'INVALID_TIMESTAMP',
              'paidAtMs must be a positive epoch timestamp.',
              'paidAtMs',
            );
          })()
      : Date.now();

  const note = assertOptionalTrimmedString(
    input.note,
    DEBT_FIELD_LIMITS.paymentNoteMaxLen,
    'note',
  );
  const referenceCode = assertOptionalTrimmedString(
    input.referenceCode,
    DEBT_FIELD_LIMITS.referenceCodeMaxLen,
    'referenceCode',
  );

  return {
    paymentId,
    amount,
    paymentMethod: normalizedMethod,
    paidDateKey,
    paidAtMs,
    note,
    referenceCode,
  };
}

export function validateVoidPaymentInput(input?: VoidDebtPaymentInput): { voidReason: string } {
  const voidReason = assertOptionalTrimmedString(
    input?.voidReason,
    DEBT_FIELD_LIMITS.voidReasonMaxLen,
    'voidReason',
  );
  return { voidReason };
}

export function normalizePageSize(pageSize?: number): number {
  if (pageSize === undefined || !Number.isFinite(pageSize)) {
    return DEBT_FIELD_LIMITS.defaultPageSize;
  }
  return Math.max(1, Math.min(DEBT_FIELD_LIMITS.maxPageSize, Math.round(pageSize)));
}

export interface NormalizedAdjustmentInput {
  adjustmentId: string | undefined;
  kind: DebtAdjustmentKind;
  amount: number;
  note: string;
  effectiveDateKey: string;
  createdAtMs: number;
}

export function validateCreateAdjustmentInput(
  input: RecordDebtAdjustmentInput,
): NormalizedAdjustmentInput {
  const adjustmentId =
    input.adjustmentId !== undefined
      ? assertValidFirestoreId(input.adjustmentId, 'adjustmentId')
      : undefined;

  if (!VALID_ADJUSTMENT_KINDS.has(input.kind)) {
    throw new DebtValidationError(
      'INVALID_ADJUSTMENT_KIND',
      'Adjustment kind must be fee, interest, discount, or waiver.',
      'kind',
    );
  }

  const amount = assertAmountInRange(
    input.amount,
    DEBT_FIELD_LIMITS.minPaymentRm,
    DEBT_FIELD_LIMITS.maxFeeRm,
    'amount',
  );

  const note = assertOptionalTrimmedString(
    input.note,
    DEBT_FIELD_LIMITS.adjustmentNoteMaxLen,
    'note',
  );

  const effectiveDateKey = assertValidRequiredDateKey(
    input.effectiveDateKey,
    'effectiveDateKey',
  );

  const createdAtMs =
    input.createdAtMs !== undefined
      ? Number.isFinite(input.createdAtMs) && input.createdAtMs > 0
        ? Math.round(input.createdAtMs)
        : (() => {
            throw new DebtValidationError(
              'INVALID_TIMESTAMP',
              'createdAtMs must be a positive epoch timestamp.',
              'createdAtMs',
            );
          })()
      : Date.now();

  return {
    adjustmentId,
    kind: input.kind,
    amount,
    note,
    effectiveDateKey,
    createdAtMs,
  };
}

export interface NormalizedInstallmentPlanInput {
  count: number;
  frequency: DebtInstallmentFrequency;
  startDateKey: string;
  note: string;
}

export function validateGenerateInstallmentPlanInput(
  input: GenerateInstallmentPlanInput,
): NormalizedInstallmentPlanInput {
  if (
    typeof input.count !== 'number' ||
    !Number.isFinite(input.count) ||
    !Number.isInteger(input.count) ||
    input.count < DEBT_FIELD_LIMITS.minInstallments ||
    input.count > DEBT_FIELD_LIMITS.maxInstallments
  ) {
    throw new DebtValidationError(
      'INVALID_INSTALLMENT_COUNT',
      `Installment count must be between ${DEBT_FIELD_LIMITS.minInstallments} and ${DEBT_FIELD_LIMITS.maxInstallments}.`,
      'count',
    );
  }

  if (!VALID_INSTALLMENT_FREQS.has(input.frequency)) {
    throw new DebtValidationError(
      'INVALID_FREQUENCY',
      'Installment frequency must be weekly, biweekly, or monthly.',
      'frequency',
    );
  }

  const startDateKey = assertValidRequiredDateKey(input.startDateKey, 'startDateKey');
  const note = assertOptionalTrimmedString(
    input.note,
    DEBT_FIELD_LIMITS.installmentNoteMaxLen,
    'note',
  );

  return {
    count: input.count,
    frequency: input.frequency,
    startDateKey,
    note,
  };
}
