import type { PaymentMethod } from '../types';

export type DebtDirection = 'owed' | 'lent';

export type DebtStatus = 'active' | 'partially_paid' | 'settled' | 'cancelled';

export type DebtPaymentStatus = 'posted' | 'voided';

export type DebtCurrency = 'MYR';

export type DebtAdjustmentKind = 'fee' | 'interest' | 'discount' | 'waiver';

export type DebtInstallmentFrequency = 'weekly' | 'biweekly' | 'monthly';

export type DebtInstallmentStatus = 'pending' | 'partial' | 'paid';

export interface DebtRecord {
  id: string;
  ownerId: string;
  direction: DebtDirection;
  counterpartyName: string;
  counterpartyPhone: string;
  title: string;
  notes: string;
  currency: DebtCurrency;
  principalAmount: number;
  feeAmount: number;
  adjustmentAmount: number;
  totalAmount: number;
  paidAmount: number;
  remainingAmount: number;
  paymentCount: number;
  lastPaymentAmount: number;
  lastPaymentDateKey: string;
  lastPaymentAtMs: number;
  dueDateKey: string;
  createdDateKey: string;
  monthKey: string;
  status: DebtStatus;
  linkedGroupId: string;
  linkedSettlementId: string;
  settledAtMs: number;
  updatedAtMs: number;
  archived: boolean;
}

export type DebtListFilterStatus =
  | 'open'
  | 'overdue'
  | 'settled'
  | 'archived'
  | 'cancelled'
  | 'all';

export type DebtListSortBy =
  | 'newest'
  | 'due_soon'
  | 'highest_balance'
  | 'counterparty_asc';

export interface DebtCounterpartyGroup {
  key: string;
  name: string;
  phone: string;
  totalOwedRemaining: number;
  totalLentRemaining: number;
  netBalance: number;
  openCount: number;
  totalCount: number;
  debts: DebtRecord[];
}

export interface DebtPayment {
  id: string;
  ownerId: string;
  debtId: string;
  amount: number;
  paymentMethod: PaymentMethod;
  paidDateKey: string;
  paidAtMs: number;
  note: string;
  referenceCode: string;
  status: DebtPaymentStatus;
  voidReason: string;
  balanceBefore: number;
  balanceAfter: number;
}

export interface DebtAdjustment {
  id: string;
  ownerId: string;
  debtId: string;
  kind: DebtAdjustmentKind;
  signedAmount: number;
  note: string;
  effectiveDateKey: string;
  createdAtMs: number;
  totalBefore: number;
  totalAfter: number;
  balanceBefore: number;
  balanceAfter: number;
}

export interface DebtInstallment {
  id: string;
  ownerId: string;
  debtId: string;
  sequence: number;
  dueDateKey: string;
  amount: number;
  paidAmount: number;
  status: DebtInstallmentStatus;
  note: string;
  updatedAtMs: number;
}

export interface CreateDebtInput {
  id?: string;
  direction: DebtDirection;
  counterpartyName: string;
  counterpartyPhone?: string;
  title: string;
  notes?: string;
  principalAmount: number;
  feeAmount?: number;
  dueDateKey?: string;
  createdDateKey?: string;
  linkedGroupId?: string;
  linkedSettlementId?: string;
}

export interface UpdateDebtDetailsInput {
  counterpartyName?: string;
  counterpartyPhone?: string;
  title?: string;
  notes?: string;
  dueDateKey?: string;
}

export interface RecordDebtPaymentInput {
  paymentId?: string;
  amount: number;
  paymentMethod: PaymentMethod;
  paidDateKey?: string;
  paidAtMs?: number;
  note?: string;
  referenceCode?: string;
}

export interface RecordDebtAdjustmentInput {
  adjustmentId?: string;
  kind: DebtAdjustmentKind;
  amount: number;
  note?: string;
  effectiveDateKey?: string;
  createdAtMs?: number;
}

export interface GenerateInstallmentPlanInput {
  count: number;
  frequency: DebtInstallmentFrequency;
  startDateKey: string;
  note?: string;
}

export interface VoidDebtPaymentInput {
  voidReason?: string;
}

export interface DebtPaymentResult {
  debt: DebtRecord;
  payment: DebtPayment;
  idempotentReplay: boolean;
}

export interface DebtAdjustmentResult {
  debt: DebtRecord;
  adjustment: DebtAdjustment;
  idempotentReplay: boolean;
}

export interface DebtVoidResult {
  debt: DebtRecord;
  payment: DebtPayment;
  idempotentReplay: boolean;
}

export interface DebtPortfolioSummary {
  totalOwedPrincipalAndFees: number;
  totalOwedPaid: number;
  totalOwedRemaining: number;
  totalLentPrincipalAndFees: number;
  totalLentPaid: number;
  totalLentRemaining: number;
  /** Positive means others owe the user more than the user owes others. */
  netPosition: number;
  activeOwedCount: number;
  activeLentCount: number;
  settledCount: number;
  cancelledCount: number;
  overdueCount: number;
  dueSoonCount: number;
}

export interface DebtDueStatus {
  hasDueDate: boolean;
  daysUntilDue: number | null;
  isOverdue: boolean;
  isDueSoon: boolean;
}

export interface PaginatedResult<T, TCursor = unknown> {
  items: T[];
  nextCursor: TCursor | null;
  hasMore: boolean;
}

export interface DebtListQueryOptions {
  direction?: DebtDirection;
  status?: DebtStatus;
  pageSize?: number;
  cursor?: unknown;
}

export interface DebtPaymentQueryOptions {
  status?: DebtPaymentStatus;
  pageSize?: number;
  cursor?: unknown;
}

export interface DebtAdjustmentQueryOptions {
  pageSize?: number;
  cursor?: unknown;
}

export interface DebtInstallmentQueryOptions {
  pageSize?: number;
  cursor?: unknown;
}

export class DebtValidationError extends Error {
  readonly code: string;
  readonly field?: string;

  constructor(code: string, message: string, field?: string) {
    super(message);
    this.name = 'DebtValidationError';
    this.code = code;
    this.field = field;
  }
}

export class DebtConflictError extends Error {
  readonly code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = 'DebtConflictError';
    this.code = code;
  }
}

export class DebtNotFoundError extends Error {
  readonly path: string;

  constructor(message: string, path: string) {
    super(message);
    this.name = 'DebtNotFoundError';
    this.path = path;
  }
}
