import {
  collection,
  deleteDoc,
  doc,
  documentId,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  startAfter,
  updateDoc,
  where,
  writeBatch,
  type DocumentData,
  type DocumentReference,
  type DocumentSnapshot,
  type QueryConstraint,
  type QueryDocumentSnapshot,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { normalizePaymentMethod } from '../store';
import {
  allocatePaidAmountToInstallments,
  applyAdjustmentToDebtState,
  applyPaymentToDebtState,
  computeDebtRemainingAmount,
  generateInstallmentSchedule,
  reversePaymentFromDebtState,
  roundRM,
} from './calculations';
import {
  DebtConflictError,
  DebtNotFoundError,
  type CreateDebtInput,
  type DebtAdjustment,
  type DebtAdjustmentKind,
  type DebtAdjustmentQueryOptions,
  type DebtAdjustmentResult,
  type DebtDirection,
  type DebtInstallment,
  type DebtInstallmentQueryOptions,
  type DebtInstallmentStatus,
  type DebtListQueryOptions,
  type DebtPayment,
  type DebtPaymentQueryOptions,
  type DebtPaymentResult,
  type DebtPaymentStatus,
  type DebtRecord,
  type DebtStatus,
  type DebtVoidResult,
  type GenerateInstallmentPlanInput,
  type PaginatedResult,
  type RecordDebtAdjustmentInput,
  type RecordDebtPaymentInput,
  type UpdateDebtDetailsInput,
  type VoidDebtPaymentInput,
} from './types';
import {
  assertValidFirestoreId,
  normalizePageSize,
  validateCreateAdjustmentInput,
  validateCreateDebtInput,
  validateGenerateInstallmentPlanInput,
  validateRecordPaymentInput,
  validateUpdateDebtDetailsInput,
  validateVoidPaymentInput,
} from './validation';

const VALID_DEBT_STATUSES: ReadonlySet<DebtStatus> = new Set([
  'active',
  'partially_paid',
  'settled',
  'cancelled',
]);

function generateSafeId(prefix: string): string {
  const rand =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 12)
      : Math.random().toString(36).slice(2, 12);
  return `${prefix}-${Date.now()}-${rand}`;
}

export function mapSnapshotToDebtRecord(
  id: string,
  data: DocumentData,
): DebtRecord {
  const direction: DebtDirection = data.direction === 'lent' ? 'lent' : 'owed';
  const status: DebtStatus = VALID_DEBT_STATUSES.has(data.status as DebtStatus)
    ? (data.status as DebtStatus)
    : 'active';
  const principalAmount = roundRM(Number(data.principalAmount ?? 0));
  const feeAmount = roundRM(Number(data.feeAmount ?? 0));
  const adjustmentAmount = roundRM(Number(data.adjustmentAmount ?? 0));
  const totalAmount = roundRM(
    Number(data.totalAmount ?? principalAmount + feeAmount + adjustmentAmount),
  );
  const paidAmount = roundRM(Math.max(0, Number(data.paidAmount ?? 0)));
  const remainingAmount =
    data.remainingAmount !== undefined
      ? roundRM(Math.max(0, Number(data.remainingAmount)))
      : computeDebtRemainingAmount(totalAmount, paidAmount, status);

  return {
    id,
    ownerId: String(data.ownerId ?? ''),
    direction,
    counterpartyName: String(data.counterpartyName ?? ''),
    counterpartyPhone: String(data.counterpartyPhone ?? ''),
    title: String(data.title ?? ''),
    notes: String(data.notes ?? ''),
    currency: 'MYR',
    principalAmount,
    feeAmount,
    adjustmentAmount,
    totalAmount,
    paidAmount,
    remainingAmount,
    paymentCount: Math.max(0, Math.round(Number(data.paymentCount ?? 0))),
    lastPaymentAmount: roundRM(Math.max(0, Number(data.lastPaymentAmount ?? 0))),
    lastPaymentDateKey: String(data.lastPaymentDateKey ?? ''),
    lastPaymentAtMs: Math.max(0, Math.round(Number(data.lastPaymentAtMs ?? 0))),
    dueDateKey: String(data.dueDateKey ?? ''),
    createdDateKey: String(data.createdDateKey ?? ''),
    monthKey: String(data.monthKey ?? ''),
    status,
    linkedGroupId: String(data.linkedGroupId ?? ''),
    linkedSettlementId: String(data.linkedSettlementId ?? ''),
    settledAtMs: Math.max(0, Math.round(Number(data.settledAtMs ?? 0))),
    updatedAtMs: Math.max(0, Math.round(Number(data.updatedAtMs ?? 0))),
    archived: data.archived === true,
  };
}

export function mapSnapshotToDebtPayment(
  id: string,
  data: DocumentData,
): DebtPayment {
  const status: DebtPaymentStatus = data.status === 'voided' ? 'voided' : 'posted';
  return {
    id,
    ownerId: String(data.ownerId ?? ''),
    debtId: String(data.debtId ?? ''),
    amount: roundRM(Math.max(0, Number(data.amount ?? 0))),
    paymentMethod: normalizePaymentMethod(String(data.paymentMethod ?? 'DuitNow')),
    paidDateKey: String(data.paidDateKey ?? ''),
    paidAtMs: Math.max(0, Math.round(Number(data.paidAtMs ?? 0))),
    note: String(data.note ?? ''),
    referenceCode: String(data.referenceCode ?? ''),
    status,
    voidReason: String(data.voidReason ?? ''),
    balanceBefore: roundRM(Math.max(0, Number(data.balanceBefore ?? 0))),
    balanceAfter: roundRM(Math.max(0, Number(data.balanceAfter ?? 0))),
  };
}

const VALID_ADJUSTMENT_KIND_SET: ReadonlySet<DebtAdjustmentKind> = new Set([
  'fee',
  'interest',
  'discount',
  'waiver',
]);

export function mapSnapshotToDebtAdjustment(
  id: string,
  data: DocumentData,
): DebtAdjustment {
  const rawKind = String(data.kind ?? 'fee') as DebtAdjustmentKind;
  return {
    id,
    ownerId: String(data.ownerId ?? ''),
    debtId: String(data.debtId ?? ''),
    kind: VALID_ADJUSTMENT_KIND_SET.has(rawKind) ? rawKind : 'fee',
    signedAmount: roundRM(Number(data.signedAmount ?? 0)),
    note: String(data.note ?? ''),
    effectiveDateKey: String(data.effectiveDateKey ?? ''),
    createdAtMs: Math.max(0, Math.round(Number(data.createdAtMs ?? 0))),
    totalBefore: roundRM(Math.max(0, Number(data.totalBefore ?? 0))),
    totalAfter: roundRM(Math.max(0, Number(data.totalAfter ?? 0))),
    balanceBefore: roundRM(Math.max(0, Number(data.balanceBefore ?? 0))),
    balanceAfter: roundRM(Math.max(0, Number(data.balanceAfter ?? 0))),
  };
}

export function mapSnapshotToDebtInstallment(
  id: string,
  data: DocumentData,
): DebtInstallment {
  const rawStatus = String(data.status ?? 'pending');
  const status: DebtInstallmentStatus =
    rawStatus === 'paid' || rawStatus === 'partial' ? rawStatus : 'pending';
  return {
    id,
    ownerId: String(data.ownerId ?? ''),
    debtId: String(data.debtId ?? ''),
    sequence: Math.max(1, Math.round(Number(data.sequence ?? 1))),
    dueDateKey: String(data.dueDateKey ?? ''),
    amount: roundRM(Math.max(0, Number(data.amount ?? 0))),
    paidAmount: roundRM(Math.max(0, Number(data.paidAmount ?? 0))),
    status,
    note: String(data.note ?? ''),
    updatedAtMs: Math.max(0, Math.round(Number(data.updatedAtMs ?? 0))),
  };
}

/**
 * Abstract transaction context used by atomic payment/void executors.
 * Production uses Firestore `runTransaction(db, ...)`; unit tests can supply an
 * in-memory atomic runner to verify idempotency and rollback guarantees deterministically.
 */
export interface DebtTransactionContext {
  get(path: string): Promise<DocumentData | null>;
  set(path: string, data: Record<string, unknown>): void;
  update(path: string, patch: Record<string, unknown>): void;
}

export type DebtTransactionExecutor = <T>(
  runner: (ctx: DebtTransactionContext) => Promise<T>,
) => Promise<T>;

const firestoreTransactionExecutor: DebtTransactionExecutor = async (runner) => {
  return runTransaction(db, async (tx) => {
    const ctx: DebtTransactionContext = {
      async get(path: string) {
        const snap = await tx.get(doc(db, path));
        return snap.exists() ? snap.data() : null;
      },
      set(path: string, data: Record<string, unknown>) {
        tx.set(doc(db, path), data);
      },
      update(path: string, patch: Record<string, unknown>) {
        tx.update(doc(db, path), patch);
      },
    };
    return runner(ctx);
  });
};

function rethrowKnownDebtError(
  error: unknown,
  op: OperationType,
  path: string,
): never {
  if (
    error instanceof DebtConflictError ||
    error instanceof DebtNotFoundError ||
    (error instanceof Error && error.name === 'DebtValidationError')
  ) {
    throw error;
  }
  handleFirestoreError(error, op, path);
}

/**
 * Create a new Debt or Lending record under `/users/{uid}/debts/{debtId}`.
 */
export async function createDebtRecord(
  uid: string,
  input: CreateDebtInput,
): Promise<DebtRecord> {
  const safeUid = assertValidFirestoreId(uid, 'uid');
  const normalized = validateCreateDebtInput(input);
  const debtId = normalized.id ?? generateSafeId('debt');
  const path = `users/${safeUid}/debts/${debtId}`;
  const nowMs = Date.now();

  const record: DebtRecord = {
    id: debtId,
    ownerId: safeUid,
    direction: normalized.direction,
    counterpartyName: normalized.counterpartyName,
    counterpartyPhone: normalized.counterpartyPhone,
    title: normalized.title,
    notes: normalized.notes,
    currency: 'MYR',
    principalAmount: normalized.principalAmount,
    feeAmount: normalized.feeAmount,
    adjustmentAmount: 0,
    totalAmount: normalized.totalAmount,
    paidAmount: 0,
    remainingAmount: normalized.totalAmount,
    paymentCount: 0,
    lastPaymentAmount: 0,
    lastPaymentDateKey: '',
    lastPaymentAtMs: 0,
    dueDateKey: normalized.dueDateKey,
    createdDateKey: normalized.createdDateKey,
    monthKey: normalized.monthKey,
    status: 'active',
    linkedGroupId: normalized.linkedGroupId,
    linkedSettlementId: normalized.linkedSettlementId,
    settledAtMs: 0,
    updatedAtMs: nowMs,
    archived: false,
  };

  try {
    await setDoc(doc(db, 'users', safeUid, 'debts', debtId), {
      ownerId: record.ownerId,
      direction: record.direction,
      counterpartyName: record.counterpartyName,
      counterpartyPhone: record.counterpartyPhone,
      title: record.title,
      notes: record.notes,
      currency: record.currency,
      principalAmount: record.principalAmount,
      feeAmount: record.feeAmount,
      adjustmentAmount: record.adjustmentAmount,
      totalAmount: record.totalAmount,
      paidAmount: record.paidAmount,
      remainingAmount: record.remainingAmount,
      paymentCount: record.paymentCount,
      lastPaymentAmount: record.lastPaymentAmount,
      lastPaymentDateKey: record.lastPaymentDateKey,
      lastPaymentAtMs: record.lastPaymentAtMs,
      dueDateKey: record.dueDateKey,
      createdDateKey: record.createdDateKey,
      monthKey: record.monthKey,
      status: record.status,
      linkedGroupId: record.linkedGroupId,
      linkedSettlementId: record.linkedSettlementId,
      settledAtMs: record.settledAtMs,
      updatedAtMs: record.updatedAtMs,
      archived: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return record;
  } catch (error) {
    rethrowKnownDebtError(error, OperationType.CREATE, path);
  }
}

/**
 * Fetch a single debt document directly by ID without loading payment history.
 */
export async function fetchDebtById(
  uid: string,
  debtId: string,
): Promise<DebtRecord | null> {
  const safeUid = assertValidFirestoreId(uid, 'uid');
  const safeDebtId = assertValidFirestoreId(debtId, 'debtId');
  const path = `users/${safeUid}/debts/${safeDebtId}`;
  try {
    const snap: DocumentSnapshot = await getDoc(
      doc(db, 'users', safeUid, 'debts', safeDebtId),
    );
    if (!snap.exists()) return null;
    return mapSnapshotToDebtRecord(snap.id, snap.data());
  } catch (error) {
    rethrowKnownDebtError(error, OperationType.GET, path);
  }
}

/**
 * Update non-financial metadata (counterparty details, title, notes, due date).
 * Financial balances (`principalAmount`, `feeAmount`, `paidAmount`, `remainingAmount`)
 * cannot be edited here to protect payment ledger integrity.
 */
export async function updateDebtDetails(
  uid: string,
  debtId: string,
  input: UpdateDebtDetailsInput,
): Promise<void> {
  const safeUid = assertValidFirestoreId(uid, 'uid');
  const safeDebtId = assertValidFirestoreId(debtId, 'debtId');
  const patch = validateUpdateDebtDetailsInput(input);
  const path = `users/${safeUid}/debts/${safeDebtId}`;

  try {
    await updateDoc(doc(db, 'users', safeUid, 'debts', safeDebtId), {
      ...patch,
      updatedAtMs: Date.now(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    rethrowKnownDebtError(error, OperationType.UPDATE, path);
  }
}

/**
 * Cancel an unpaid debt with zero posted payments.
 * Debts with active payments must reverse/void payments or remain closed via `settled`
 * to keep financial history auditable.
 */
export async function cancelDebtRecord(
  uid: string,
  debtId: string,
  executor: DebtTransactionExecutor = firestoreTransactionExecutor,
): Promise<DebtRecord> {
  const safeUid = assertValidFirestoreId(uid, 'uid');
  const safeDebtId = assertValidFirestoreId(debtId, 'debtId');
  const debtPath = `users/${safeUid}/debts/${safeDebtId}`;

  try {
    return await executor(async (ctx) => {
      const rawDebt = await ctx.get(debtPath);
      if (!rawDebt) {
        throw new DebtNotFoundError('Debt record not found.', debtPath);
      }
      const debt = mapSnapshotToDebtRecord(safeDebtId, rawDebt);
      if (debt.status === 'cancelled') {
        return debt;
      }
      if (debt.status === 'settled') {
        throw new DebtConflictError(
          'DEBT_ALREADY_SETTLED',
          'Settled debts cannot be cancelled.',
        );
      }
      if (debt.paymentCount > 0 || debt.paidAmount > 0) {
        throw new DebtConflictError(
          'DEBT_HAS_PAYMENTS',
          'Cannot cancel a debt that has active recorded payments. Void payments first.',
        );
      }

      const nowMs = Date.now();
      ctx.update(debtPath, {
        status: 'cancelled',
        remainingAmount: 0,
        updatedAtMs: nowMs,
        updatedAt: serverTimestamp(),
      });

      return {
        ...debt,
        status: 'cancelled',
        remainingAmount: 0,
        updatedAtMs: nowMs,
      };
    });
  } catch (error) {
    rethrowKnownDebtError(error, OperationType.UPDATE, debtPath);
  }
}

/**
 * Archive or unarchive a settled debt record.
 * Only settled debts can be archived so unpaid obligations stay visible.
 */
export async function archiveDebtRecord(
  uid: string,
  debtId: string,
  archived = true,
  executor: DebtTransactionExecutor = firestoreTransactionExecutor,
): Promise<DebtRecord> {
  const safeUid = assertValidFirestoreId(uid, 'uid');
  const safeDebtId = assertValidFirestoreId(debtId, 'debtId');
  const debtPath = `users/${safeUid}/debts/${safeDebtId}`;

  try {
    return await executor(async (ctx) => {
      const rawDebt = await ctx.get(debtPath);
      if (!rawDebt) {
        throw new DebtNotFoundError('Debt record not found.', debtPath);
      }
      const debt = mapSnapshotToDebtRecord(safeDebtId, rawDebt);
      if (debt.status !== 'settled') {
        throw new DebtConflictError(
          'ONLY_SETTLED_CAN_ARCHIVE',
          'Only settled debts can be archived.',
        );
      }
      if (debt.archived === archived) {
        return debt;
      }

      const nowMs = Date.now();
      ctx.update(debtPath, {
        archived,
        updatedAtMs: nowMs,
        updatedAt: serverTimestamp(),
      });

      return {
        ...debt,
        archived,
        updatedAtMs: nowMs,
      };
    });
  } catch (error) {
    rethrowKnownDebtError(error, OperationType.UPDATE, debtPath);
  }
}

/**
 * Atomically record a payment against `/users/{uid}/debts/{debtId}` and create an
 * immutable payment ledger document under `/users/{uid}/debts/{debtId}/payments/{paymentId}`.
 *
 * Integrity mechanisms:
 * 1. Idempotent replay protection: if `paymentId` already exists, returns the existing
 *    posted payment without double-incrementing `paidAmount`.
 * 2. Authoritative balance check inside `runTransaction`: rejects overpayments,
 *    settled debts, and cancelled debts against the latest server snapshot.
 * 3. Server timestamps (`serverTimestamp()`) on both documents for audit ordering.
 */
export async function recordDebtPayment(
  uid: string,
  debtId: string,
  input: RecordDebtPaymentInput,
  executor: DebtTransactionExecutor = firestoreTransactionExecutor,
): Promise<DebtPaymentResult> {
  const safeUid = assertValidFirestoreId(uid, 'uid');
  const safeDebtId = assertValidFirestoreId(debtId, 'debtId');
  const normalized = validateRecordPaymentInput(input);
  const paymentId = normalized.paymentId ?? generateSafeId('pay');

  const debtPath = `users/${safeUid}/debts/${safeDebtId}`;
  const paymentPath = `${debtPath}/payments/${paymentId}`;

  try {
    return await executor(async (ctx) => {
      const [rawDebt, rawExistingPayment] = await Promise.all([
        ctx.get(debtPath),
        ctx.get(paymentPath),
      ]);

      if (!rawDebt) {
        throw new DebtNotFoundError('Debt record not found.', debtPath);
      }

      const currentDebt = mapSnapshotToDebtRecord(safeDebtId, rawDebt);

      if (rawExistingPayment) {
        const existingPayment = mapSnapshotToDebtPayment(paymentId, rawExistingPayment);
        if (existingPayment.status === 'posted') {
          return {
            debt: currentDebt,
            payment: existingPayment,
            idempotentReplay: true,
          };
        }
        throw new DebtConflictError(
          'PAYMENT_ID_CONFLICT',
          'Payment ID already exists in a voided state. Generate a new payment ID.',
        );
      }

      const applied = applyPaymentToDebtState(currentDebt, normalized.amount);
      const nowMs = Date.now();
      const settledAtMs = applied.settledNow ? nowMs : 0;

      const paymentRecord: DebtPayment = {
        id: paymentId,
        ownerId: safeUid,
        debtId: safeDebtId,
        amount: normalized.amount,
        paymentMethod: normalized.paymentMethod,
        paidDateKey: normalized.paidDateKey,
        paidAtMs: normalized.paidAtMs,
        note: normalized.note,
        referenceCode: normalized.referenceCode,
        status: 'posted',
        voidReason: '',
        balanceBefore: applied.balanceBefore,
        balanceAfter: applied.balanceAfter,
      };

      ctx.set(paymentPath, {
        ownerId: paymentRecord.ownerId,
        debtId: paymentRecord.debtId,
        amount: paymentRecord.amount,
        paymentMethod: paymentRecord.paymentMethod,
        paidDateKey: paymentRecord.paidDateKey,
        paidAtMs: paymentRecord.paidAtMs,
        note: paymentRecord.note,
        referenceCode: paymentRecord.referenceCode,
        status: paymentRecord.status,
        voidReason: paymentRecord.voidReason,
        balanceBefore: paymentRecord.balanceBefore,
        balanceAfter: paymentRecord.balanceAfter,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      ctx.update(debtPath, {
        paidAmount: applied.paidAmount,
        remainingAmount: applied.remainingAmount,
        paymentCount: applied.paymentCount,
        lastPaymentAmount: paymentRecord.amount,
        lastPaymentDateKey: paymentRecord.paidDateKey,
        lastPaymentAtMs: paymentRecord.paidAtMs,
        status: applied.nextStatus,
        settledAtMs,
        updatedAtMs: nowMs,
        updatedAt: serverTimestamp(),
      });

      return {
        debt: {
          ...currentDebt,
          paidAmount: applied.paidAmount,
          remainingAmount: applied.remainingAmount,
          paymentCount: applied.paymentCount,
          lastPaymentAmount: paymentRecord.amount,
          lastPaymentDateKey: paymentRecord.paidDateKey,
          lastPaymentAtMs: paymentRecord.paidAtMs,
          status: applied.nextStatus,
          settledAtMs,
          updatedAtMs: nowMs,
        },
        payment: paymentRecord,
        idempotentReplay: false,
      };
    });
  } catch (error) {
    rethrowKnownDebtError(error, OperationType.WRITE, paymentPath);
  }
}

/**
 * Atomically void/reverse a previously posted payment and restore the parent debt balance.
 * Never hard-deletes payment records so the financial ledger remains auditable.
 */
export async function voidDebtPayment(
  uid: string,
  debtId: string,
  paymentId: string,
  input?: VoidDebtPaymentInput,
  executor: DebtTransactionExecutor = firestoreTransactionExecutor,
): Promise<DebtVoidResult> {
  const safeUid = assertValidFirestoreId(uid, 'uid');
  const safeDebtId = assertValidFirestoreId(debtId, 'debtId');
  const safePaymentId = assertValidFirestoreId(paymentId, 'paymentId');
  const { voidReason } = validateVoidPaymentInput(input);

  const debtPath = `users/${safeUid}/debts/${safeDebtId}`;
  const paymentPath = `${debtPath}/payments/${safePaymentId}`;

  try {
    return await executor(async (ctx) => {
      const [rawDebt, rawPayment] = await Promise.all([
        ctx.get(debtPath),
        ctx.get(paymentPath),
      ]);

      if (!rawDebt) {
        throw new DebtNotFoundError('Debt record not found.', debtPath);
      }
      if (!rawPayment) {
        throw new DebtNotFoundError('Payment record not found.', paymentPath);
      }

      const currentDebt = mapSnapshotToDebtRecord(safeDebtId, rawDebt);
      const currentPayment = mapSnapshotToDebtPayment(safePaymentId, rawPayment);

      if (currentPayment.status === 'voided') {
        return {
          debt: currentDebt,
          payment: currentPayment,
          idempotentReplay: true,
        };
      }

      const reversed = reversePaymentFromDebtState(currentDebt, currentPayment.amount);
      const nowMs = Date.now();
      const settledAtMs = reversed.nextStatus === 'settled' ? currentDebt.settledAtMs : 0;

      ctx.update(paymentPath, {
        status: 'voided',
        voidReason,
        updatedAt: serverTimestamp(),
      });

      ctx.update(debtPath, {
        paidAmount: reversed.paidAmount,
        remainingAmount: reversed.remainingAmount,
        paymentCount: reversed.paymentCount,
        status: reversed.nextStatus,
        settledAtMs,
        updatedAtMs: nowMs,
        updatedAt: serverTimestamp(),
      });

      return {
        debt: {
          ...currentDebt,
          paidAmount: reversed.paidAmount,
          remainingAmount: reversed.remainingAmount,
          paymentCount: reversed.paymentCount,
          status: reversed.nextStatus,
          settledAtMs,
          updatedAtMs: nowMs,
        },
        payment: {
          ...currentPayment,
          status: 'voided',
          voidReason,
        },
        idempotentReplay: false,
      };
    });
  } catch (error) {
    rethrowKnownDebtError(error, OperationType.UPDATE, paymentPath);
  }
}

/**
 * Cursor-paginated debt list query (`limit(pageSize + 1)` lookahead pattern).
 * Reads only parent debt documents; never reads `/payments` subcollections.
 */
export async function fetchDebtsPage(
  uid: string,
  options: DebtListQueryOptions = {},
): Promise<PaginatedResult<DebtRecord, QueryDocumentSnapshot>> {
  const safeUid = assertValidFirestoreId(uid, 'uid');
  const pageSize = normalizePageSize(options.pageSize);
  const collectionPath = `users/${safeUid}/debts`;

  try {
    const constraints: QueryConstraint[] = [where('ownerId', '==', safeUid)];
    if (options.direction) {
      constraints.push(where('direction', '==', options.direction));
    }
    if (options.status) {
      constraints.push(where('status', '==', options.status));
    }

    if (options.status && options.status !== 'settled' && options.status !== 'cancelled' && !options.direction) {
      constraints.push(orderBy('dueDateKey', 'asc'));
      constraints.push(orderBy(documentId(), 'asc'));
    } else {
      constraints.push(orderBy('createdAt', 'desc'));
      constraints.push(orderBy(documentId(), 'desc'));
    }

    if (options.cursor) {
      constraints.push(startAfter(options.cursor));
    }
    constraints.push(limit(pageSize + 1));

    const snap = await getDocs(query(collection(db, collectionPath), ...constraints));
    const hasMore = snap.docs.length > pageSize;
    const pageDocs = hasMore ? snap.docs.slice(0, pageSize) : snap.docs;
    const items = pageDocs.map((d) => mapSnapshotToDebtRecord(d.id, d.data()));
    const nextCursor = hasMore ? pageDocs[pageDocs.length - 1] ?? null : null;

    return { items, nextCursor, hasMore };
  } catch (error) {
    rethrowKnownDebtError(error, OperationType.LIST, collectionPath);
  }
}

/**
 * Cursor-paginated payment history query for a single debt (`limit(pageSize + 1)` lookahead).
 * Uses `paidAtMs DESC, __name__ DESC` so even large repayment histories load in predictable
 * bounded pages without `onSnapshot` listener bloat.
 */
export async function fetchDebtPaymentsPage(
  uid: string,
  debtId: string,
  options: DebtPaymentQueryOptions = {},
): Promise<PaginatedResult<DebtPayment, QueryDocumentSnapshot>> {
  const safeUid = assertValidFirestoreId(uid, 'uid');
  const safeDebtId = assertValidFirestoreId(debtId, 'debtId');
  const pageSize = normalizePageSize(options.pageSize);
  const collectionPath = `users/${safeUid}/debts/${safeDebtId}/payments`;

  try {
    const constraints: QueryConstraint[] = [where('ownerId', '==', safeUid)];
    if (options.status) {
      constraints.push(where('status', '==', options.status));
    }
    constraints.push(orderBy('paidAtMs', 'desc'));
    constraints.push(orderBy(documentId(), 'desc'));
    if (options.cursor) {
      constraints.push(startAfter(options.cursor));
    }
    constraints.push(limit(pageSize + 1));

    const snap = await getDocs(query(collection(db, collectionPath), ...constraints));
    const hasMore = snap.docs.length > pageSize;
    const pageDocs = hasMore ? snap.docs.slice(0, pageSize) : snap.docs;
    const items = pageDocs.map((d) => mapSnapshotToDebtPayment(d.id, d.data()));
    const nextCursor = hasMore ? pageDocs[pageDocs.length - 1] ?? null : null;

    return { items, nextCursor, hasMore };
  } catch (error) {
    rethrowKnownDebtError(error, OperationType.LIST, collectionPath);
  }
}

/**
 * Atomically apply a separate financial adjustment (fee, interest, discount, or waiver)
 * WITHOUT modifying `principalAmount` or rewriting historical payment ledger entries.
 */
export async function recordDebtAdjustment(
  uid: string,
  debtId: string,
  input: RecordDebtAdjustmentInput,
  executor: DebtTransactionExecutor = firestoreTransactionExecutor,
): Promise<DebtAdjustmentResult> {
  const safeUid = assertValidFirestoreId(uid, 'uid');
  const safeDebtId = assertValidFirestoreId(debtId, 'debtId');
  const normalized = validateCreateAdjustmentInput(input);
  const adjustmentId = normalized.adjustmentId ?? generateSafeId('adj');

  const debtPath = `users/${safeUid}/debts/${safeDebtId}`;
  const adjustmentPath = `${debtPath}/adjustments/${adjustmentId}`;

  try {
    return await executor(async (ctx) => {
      const [rawDebt, rawExistingAdj] = await Promise.all([
        ctx.get(debtPath),
        ctx.get(adjustmentPath),
      ]);

      if (!rawDebt) {
        throw new DebtNotFoundError('Debt record not found.', debtPath);
      }

      const currentDebt = mapSnapshotToDebtRecord(safeDebtId, rawDebt);
      if (rawExistingAdj) {
        return {
          debt: currentDebt,
          adjustment: mapSnapshotToDebtAdjustment(adjustmentId, rawExistingAdj),
          idempotentReplay: true,
        };
      }

      const applied = applyAdjustmentToDebtState(
        currentDebt,
        normalized.kind,
        normalized.amount,
      );
      const nowMs = Date.now();
      const settledAtMs = applied.settledNow
        ? currentDebt.settledAtMs || nowMs
        : applied.nextStatus === 'settled'
          ? currentDebt.settledAtMs
          : 0;

      const adjustment: DebtAdjustment = {
        id: adjustmentId,
        ownerId: safeUid,
        debtId: safeDebtId,
        kind: normalized.kind,
        signedAmount: applied.signedAmount,
        note: normalized.note,
        effectiveDateKey: normalized.effectiveDateKey,
        createdAtMs: normalized.createdAtMs,
        totalBefore: applied.totalBefore,
        totalAfter: applied.totalAfter,
        balanceBefore: applied.balanceBefore,
        balanceAfter: applied.balanceAfter,
      };

      ctx.set(adjustmentPath, {
        ownerId: adjustment.ownerId,
        debtId: adjustment.debtId,
        kind: adjustment.kind,
        signedAmount: adjustment.signedAmount,
        note: adjustment.note,
        effectiveDateKey: adjustment.effectiveDateKey,
        createdAtMs: adjustment.createdAtMs,
        totalBefore: adjustment.totalBefore,
        totalAfter: adjustment.totalAfter,
        balanceBefore: adjustment.balanceBefore,
        balanceAfter: adjustment.balanceAfter,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      ctx.update(debtPath, {
        adjustmentAmount: applied.adjustmentAmount,
        totalAmount: applied.totalAfter,
        remainingAmount: applied.balanceAfter,
        status: applied.nextStatus,
        settledAtMs,
        updatedAtMs: nowMs,
        updatedAt: serverTimestamp(),
      });

      return {
        debt: {
          ...currentDebt,
          adjustmentAmount: applied.adjustmentAmount,
          totalAmount: applied.totalAfter,
          remainingAmount: applied.balanceAfter,
          status: applied.nextStatus,
          settledAtMs,
          updatedAtMs: nowMs,
        },
        adjustment,
        idempotentReplay: false,
      };
    });
  } catch (error) {
    rethrowKnownDebtError(error, OperationType.WRITE, adjustmentPath);
  }
}

/**
 * Cursor-paginated adjustments history for a single debt (`createdAtMs DESC, __name__ DESC`).
 */
export async function fetchDebtAdjustmentsPage(
  uid: string,
  debtId: string,
  options: DebtAdjustmentQueryOptions = {},
): Promise<PaginatedResult<DebtAdjustment, QueryDocumentSnapshot>> {
  const safeUid = assertValidFirestoreId(uid, 'uid');
  const safeDebtId = assertValidFirestoreId(debtId, 'debtId');
  const pageSize = normalizePageSize(options.pageSize);
  const collectionPath = `users/${safeUid}/debts/${safeDebtId}/adjustments`;

  try {
    const constraints: QueryConstraint[] = [
      where('ownerId', '==', safeUid),
      orderBy('createdAtMs', 'desc'),
      orderBy(documentId(), 'desc'),
    ];
    if (options.cursor) {
      constraints.push(startAfter(options.cursor));
    }
    constraints.push(limit(pageSize + 1));

    const snap = await getDocs(query(collection(db, collectionPath), ...constraints));
    const hasMore = snap.docs.length > pageSize;
    const pageDocs = hasMore ? snap.docs.slice(0, pageSize) : snap.docs;
    const items = pageDocs.map((d) => mapSnapshotToDebtAdjustment(d.id, d.data()));
    const nextCursor = hasMore ? pageDocs[pageDocs.length - 1] ?? null : null;

    return { items, nextCursor, hasMore };
  } catch (error) {
    rethrowKnownDebtError(error, OperationType.LIST, collectionPath);
  }
}

async function collectSubcollectionRefs(
  collectionPath: string,
  uid: string,
): Promise<DocumentReference[]> {
  const PAGE = 200;
  const refs: DocumentReference[] = [];
  let cursor: QueryDocumentSnapshot | undefined;
  for (;;) {
    const q = cursor
      ? query(
          collection(db, collectionPath),
          where('ownerId', '==', uid),
          startAfter(cursor),
          limit(PAGE),
        )
      : query(collection(db, collectionPath), where('ownerId', '==', uid), limit(PAGE));
    const snap = await getDocs(q);
    snap.docs.forEach((d) => refs.push(d.ref));
    if (snap.docs.length < PAGE) break;
    cursor = snap.docs[snap.docs.length - 1];
  }
  return refs;
}

/**
 * Generate and replace the scheduled installments subcollection for a debt record.
 * Allocates any already-paid amount sequentially in sen so progress is immediately accurate.
 */
export async function saveDebtInstallmentSchedule(
  uid: string,
  debtId: string,
  input: GenerateInstallmentPlanInput,
): Promise<DebtInstallment[]> {
  const safeUid = assertValidFirestoreId(uid, 'uid');
  const safeDebtId = assertValidFirestoreId(debtId, 'debtId');
  const normalized = validateGenerateInstallmentPlanInput(input);
  const debtPath = `users/${safeUid}/debts/${safeDebtId}`;
  const installmentsPath = `${debtPath}/installments`;

  try {
    const debt = await fetchDebtById(safeUid, safeDebtId);
    if (!debt) {
      throw new DebtNotFoundError('Debt record not found.', debtPath);
    }
    if (debt.status === 'cancelled') {
      throw new DebtConflictError(
        'DEBT_CANCELLED',
        'Cannot create installments for a cancelled debt.',
      );
    }

    const generated = generateInstallmentSchedule(
      debt.totalAmount,
      normalized.count,
      normalized.frequency,
      normalized.startDateKey,
      normalized.note,
    );

    const nowMs = Date.now();
    const rawItems: DebtInstallment[] = generated.map((g) => ({
      id: `inst-${String(g.sequence).padStart(2, '0')}-${nowMs}`,
      ownerId: safeUid,
      debtId: safeDebtId,
      sequence: g.sequence,
      dueDateKey: g.dueDateKey,
      amount: g.amount,
      paidAmount: 0,
      status: 'pending',
      note: g.note,
      updatedAtMs: nowMs,
    }));

    const allocated = allocatePaidAmountToInstallments(rawItems, debt.paidAmount);
    const existingRefs = await collectSubcollectionRefs(installmentsPath, safeUid);

    const batch = writeBatch(db);
    existingRefs.forEach((ref) => batch.delete(ref));
    for (const item of allocated) {
      batch.set(doc(db, installmentsPath, item.id), {
        ownerId: item.ownerId,
        debtId: item.debtId,
        sequence: item.sequence,
        dueDateKey: item.dueDateKey,
        amount: item.amount,
        paidAmount: item.paidAmount,
        status: item.status,
        note: item.note,
        updatedAtMs: item.updatedAtMs,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();

    return allocated;
  } catch (error) {
    rethrowKnownDebtError(error, OperationType.WRITE, installmentsPath);
  }
}

/**
 * Clear all scheduled installments for a debt record.
 */
export async function clearDebtInstallments(uid: string, debtId: string): Promise<number> {
  const safeUid = assertValidFirestoreId(uid, 'uid');
  const safeDebtId = assertValidFirestoreId(debtId, 'debtId');
  const installmentsPath = `users/${safeUid}/debts/${safeDebtId}/installments`;

  try {
    const refs = await collectSubcollectionRefs(installmentsPath, safeUid);
    const CHUNK = 400;
    for (let i = 0; i < refs.length; i += CHUNK) {
      const batch = writeBatch(db);
      refs.slice(i, i + CHUNK).forEach((r) => batch.delete(r));
      await batch.commit();
    }
    return refs.length;
  } catch (error) {
    rethrowKnownDebtError(error, OperationType.DELETE, installmentsPath);
  }
}

/**
 * Cursor-paginated installment terms for a debt record (`sequence ASC, __name__ ASC`).
 */
export async function fetchDebtInstallmentsPage(
  uid: string,
  debtId: string,
  options: DebtInstallmentQueryOptions = {},
): Promise<PaginatedResult<DebtInstallment, QueryDocumentSnapshot>> {
  const safeUid = assertValidFirestoreId(uid, 'uid');
  const safeDebtId = assertValidFirestoreId(debtId, 'debtId');
  const pageSize = normalizePageSize(options.pageSize);
  const collectionPath = `users/${safeUid}/debts/${safeDebtId}/installments`;

  try {
    const constraints: QueryConstraint[] = [
      where('ownerId', '==', safeUid),
      orderBy('sequence', 'asc'),
      orderBy(documentId(), 'asc'),
    ];
    if (options.cursor) {
      constraints.push(startAfter(options.cursor));
    }
    constraints.push(limit(pageSize + 1));

    const snap = await getDocs(query(collection(db, collectionPath), ...constraints));
    const hasMore = snap.docs.length > pageSize;
    const pageDocs = hasMore ? snap.docs.slice(0, pageSize) : snap.docs;
    const items = pageDocs.map((d) => mapSnapshotToDebtInstallment(d.id, d.data()));
    const nextCursor = hasMore ? pageDocs[pageDocs.length - 1] ?? null : null;

    return { items, nextCursor, hasMore };
  } catch (error) {
    rethrowKnownDebtError(error, OperationType.LIST, collectionPath);
  }
}

/**
 * Permanently delete a SETTLED debt record and its child subcollections
 * (`payments`, `adjustments`, `installments`).
 * Rejects unsettled/open/cancelled debts to preserve financial accountability.
 */
export async function deleteSettledDebtRecord(
  uid: string,
  debtId: string,
): Promise<number> {
  const safeUid = assertValidFirestoreId(uid, 'uid');
  const safeDebtId = assertValidFirestoreId(debtId, 'debtId');
  const debtPath = `users/${safeUid}/debts/${safeDebtId}`;

  try {
    const existing = await fetchDebtById(safeUid, safeDebtId);
    if (!existing) {
      throw new DebtNotFoundError('Debt record not found.', debtPath);
    }
    if (existing.status !== 'settled') {
      throw new DebtConflictError(
        'ONLY_SETTLED_CAN_DELETE',
        'Only settled debts can be permanently deleted.',
      );
    }

    const [paymentRefs, adjustmentRefs, installmentRefs] = await Promise.all([
      collectSubcollectionRefs(`${debtPath}/payments`, safeUid),
      collectSubcollectionRefs(`${debtPath}/adjustments`, safeUid),
      collectSubcollectionRefs(`${debtPath}/installments`, safeUid),
    ]);

    const childRefs = [...paymentRefs, ...adjustmentRefs, ...installmentRefs];
    const CHUNK = 400;
    // Delete children first while parent status == 'settled' satisfies subcollection delete rules.
    for (let i = 0; i < childRefs.length; i += CHUNK) {
      const batch = writeBatch(db);
      childRefs.slice(i, i + CHUNK).forEach((r) => batch.delete(r));
      await batch.commit();
    }

    await deleteDoc(doc(db, 'users', safeUid, 'debts', safeDebtId));
    return childRefs.length + 1;
  } catch (error) {
    rethrowKnownDebtError(error, OperationType.DELETE, debtPath);
  }
}

/**
 * Collect and delete all `/debts` and nested `/payments`, `/adjustments`, `/installments`
 * documents owned by `uid` during account deletion.
 */
export async function deleteAllUserDebts(uid: string): Promise<number> {
  const safeUid = assertValidFirestoreId(uid, 'uid');
  const debtsPath = `users/${safeUid}/debts`;

  try {
    const childRefs: DocumentReference[] = [];
    const debtRefs: DocumentReference[] = [];
    let debtCursor: QueryDocumentSnapshot | undefined;
    const PAGE = 200;

    for (;;) {
      const q = debtCursor
        ? query(
            collection(db, debtsPath),
            where('ownerId', '==', safeUid),
            startAfter(debtCursor),
            limit(PAGE),
          )
        : query(collection(db, debtsPath), where('ownerId', '==', safeUid), limit(PAGE));

      const debtSnap = await getDocs(q);
      for (const debtDoc of debtSnap.docs) {
        const subPrefix = `${debtsPath}/${debtDoc.id}`;
        const [payRefs, adjRefs, instRefs] = await Promise.all([
          collectSubcollectionRefs(`${subPrefix}/payments`, safeUid),
          collectSubcollectionRefs(`${subPrefix}/adjustments`, safeUid),
          collectSubcollectionRefs(`${subPrefix}/installments`, safeUid),
        ]);
        childRefs.push(...payRefs, ...adjRefs, ...instRefs);
        debtRefs.push(debtDoc.ref);
      }

      if (debtSnap.docs.length < PAGE) break;
      debtCursor = debtSnap.docs[debtSnap.docs.length - 1];
    }

    const allRefs = [...childRefs, ...debtRefs];
    const CHUNK = 400;
    for (let i = 0; i < allRefs.length; i += CHUNK) {
      const batch = writeBatch(db);
      allRefs.slice(i, i + CHUNK).forEach((ref) => batch.delete(ref));
      await batch.commit();
    }

    return allRefs.length;
  } catch (error) {
    rethrowKnownDebtError(error, OperationType.DELETE, debtsPath);
  }
}
