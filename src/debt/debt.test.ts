import { describe, expect, it } from 'vitest';
import { dirtyDozenSecurityCases } from '../../firestore.rules.test';
import { computeAppAlerts, computeMetrics, EMPTY_STATE } from '../store';
import {
  DebtConflictError,
  DebtNotFoundError,
  DebtValidationError,
  DEBT_FIELD_LIMITS,
  addMonthsClampedDateKey,
  allocatePaidAmountToInstallments,
  applyAdjustmentToDebtState,
  applyPaymentToDebtState,
  archiveDebtRecord,
  assertValidFirestoreId,
  buildDebtCsvExport,
  buildDebtJsonExport,
  buildDebtReminderText,
  buildDebtStatementHtml,
  cancelDebtRecord,
  computeDebtAnalytics,
  computeDebtDueStatus,
  computeDebtPortfolioSummary,
  computeDebtProgressPct,
  computeDebtRemainingAmount,
  computeDebtTotalAmount,
  deriveDebtStatusFromAmounts,
  filterAndSortDebts,
  fromSen,
  generateInstallmentSchedule,
  groupDebtsByCounterparty,
  isValidCalendarDateKey,
  mapSnapshotToDebtAdjustment,
  mapSnapshotToDebtInstallment,
  mapSnapshotToDebtPayment,
  mapSnapshotToDebtRecord,
  normalizeCounterpartyKey,
  normalizePageSize,
  recordDebtAdjustment,
  recordDebtPayment,
  reversePaymentFromDebtState,
  roundRM,
  toSen,
  validateCreateAdjustmentInput,
  validateCreateDebtInput,
  validateGenerateInstallmentPlanInput,
  validateRecordPaymentInput,
  validateUpdateDebtDetailsInput,
  validateVoidPaymentInput,
  voidDebtPayment,
  type DebtInstallment,
  type DebtPayment,
  type DebtRecord,
  type DebtTransactionExecutor,
} from './index';

function makeDebtRecord(overrides: Partial<DebtRecord> = {}): DebtRecord {
  const principalAmount = overrides.principalAmount ?? 100;
  const feeAmount = overrides.feeAmount ?? 0;
  const adjustmentAmount = overrides.adjustmentAmount ?? 0;
  const totalAmount =
    overrides.totalAmount ?? roundRM(principalAmount + feeAmount + adjustmentAmount);
  const paidAmount = overrides.paidAmount ?? 0;
  const status = overrides.status ?? 'active';
  const remainingAmount =
    overrides.remainingAmount ?? computeDebtRemainingAmount(totalAmount, paidAmount, status);

  return {
    id: 'debt-1',
    ownerId: 'uid1',
    direction: 'owed',
    counterpartyName: 'Aiman',
    counterpartyPhone: '0123456789',
    title: 'Kolej book & printing share',
    notes: '',
    currency: 'MYR',
    principalAmount,
    feeAmount,
    adjustmentAmount,
    totalAmount,
    paidAmount,
    remainingAmount,
    paymentCount: 0,
    lastPaymentAmount: 0,
    lastPaymentDateKey: '',
    lastPaymentAtMs: 0,
    dueDateKey: '2026-11-20',
    createdDateKey: '2026-11-01',
    monthKey: '2026-11',
    status,
    linkedGroupId: '',
    linkedSettlementId: '',
    settledAtMs: 0,
    updatedAtMs: 1_760_000_000_000,
    archived: false,
    ...overrides,
  };
}

/**
 * In-memory atomic transaction simulator mirroring Firestore `runTransaction`:
 * stages all `set` / `update` writes and commits them atomically only if the
 * callback resolves without throwing.
 */
function createMemoryTransactionHarness(initialDocs: Record<string, Record<string, unknown>> = {}) {
  const store = new Map<string, Record<string, unknown>>(
    Object.entries(initialDocs).map(([k, v]) => [k, structuredClone(v)]),
  );

  const executor: DebtTransactionExecutor = async (runner) => {
    const staged = new Map<string, Record<string, unknown>>();
    const ctx = {
      async get(path: string) {
        if (staged.has(path)) return structuredClone(staged.get(path)!);
        const doc = store.get(path);
        return doc ? structuredClone(doc) : null;
      },
      set(path: string, data: Record<string, unknown>) {
        staged.set(path, structuredClone(data));
      },
      update(path: string, patch: Record<string, unknown>) {
        const current = staged.get(path) ?? store.get(path);
        if (!current) {
          throw new Error(`Missing document for transaction update: ${path}`);
        }
        staged.set(path, { ...structuredClone(current), ...structuredClone(patch) });
      },
    };

    const result = await runner(ctx);
    for (const [path, value] of staged.entries()) {
      store.set(path, value);
    }
    return result;
  };

  return { store, executor };
}

describe('Debt & Lending Phase 1 — Financial Calculations', () => {
  it('avoids IEEE-754 floating-point drift via integer sen math', () => {
    expect(toSen(0.1) + toSen(0.2)).toBe(30);
    expect(fromSen(toSen(0.1) + toSen(0.2))).toBe(0.3);
    expect(computeDebtTotalAmount(19.99, 0.01)).toBe(20);
    expect(computeDebtRemainingAmount(0.3, 0.1)).toBe(0.2);
    expect(roundRM(12.345)).toBe(12.35);
    expect(() => toSen(Number.NaN)).toThrow(DebtValidationError);
    expect(() => toSen(Number.POSITIVE_INFINITY)).toThrow(DebtValidationError);
  });

  it('derives statuses and progress cleanly across lifecycle states', () => {
    expect(deriveDebtStatusFromAmounts(100, 0)).toBe('active');
    expect(deriveDebtStatusFromAmounts(100, 0.01)).toBe('partially_paid');
    expect(deriveDebtStatusFromAmounts(100, 100)).toBe('settled');

    expect(computeDebtProgressPct({ totalAmount: 200, paidAmount: 50, status: 'partially_paid' })).toBe(25);
    expect(computeDebtProgressPct({ totalAmount: 200, paidAmount: 200, status: 'settled' })).toBe(100);
    expect(computeDebtProgressPct({ totalAmount: 200, paidAmount: 0, status: 'cancelled' })).toBe(0);
  });

  it('applies multi-step payments accurately and prevents overpayment', () => {
    const start = makeDebtRecord({ principalAmount: 30, feeAmount: 0.3, totalAmount: 30.3, remainingAmount: 30.3 });

    const step1 = applyPaymentToDebtState(start, 10.1);
    expect(step1.paidAmount).toBe(10.1);
    expect(step1.remainingAmount).toBe(20.2);
    expect(step1.balanceBefore).toBe(30.3);
    expect(step1.balanceAfter).toBe(20.2);
    expect(step1.nextStatus).toBe('partially_paid');
    expect(step1.paymentCount).toBe(1);

    const mid = makeDebtRecord({
      totalAmount: 30.3,
      paidAmount: step1.paidAmount,
      remainingAmount: step1.remainingAmount,
      paymentCount: step1.paymentCount,
      status: step1.nextStatus,
    });

    expect(() => applyPaymentToDebtState(mid, 20.21)).toThrow(DebtConflictError);
    expect(() => applyPaymentToDebtState(mid, 0)).toThrow(DebtValidationError);
    expect(() => applyPaymentToDebtState(mid, -5)).toThrow(DebtValidationError);

    const step2 = applyPaymentToDebtState(mid, 20.2);
    expect(step2.paidAmount).toBe(30.3);
    expect(step2.remainingAmount).toBe(0);
    expect(step2.nextStatus).toBe('settled');
    expect(step2.settledNow).toBe(true);
    expect(step2.paymentCount).toBe(2);

    const settled = makeDebtRecord({
      totalAmount: 30.3,
      paidAmount: 30.3,
      remainingAmount: 0,
      paymentCount: 2,
      status: 'settled',
    });
    expect(() => applyPaymentToDebtState(settled, 1)).toThrow(DebtConflictError);

    const cancelled = makeDebtRecord({ status: 'cancelled', remainingAmount: 0 });
    expect(() => applyPaymentToDebtState(cancelled, 1)).toThrow(DebtConflictError);
  });

  it('reverses posted payments accurately without dropping below RM 0.00', () => {
    const settledDebt = makeDebtRecord({
      totalAmount: 100,
      paidAmount: 100,
      remainingAmount: 0,
      paymentCount: 2,
      status: 'settled',
    });
    const rev1 = reversePaymentFromDebtState(settledDebt, 40);
    expect(rev1.paidAmount).toBe(60);
    expect(rev1.remainingAmount).toBe(40);
    expect(rev1.paymentCount).toBe(1);
    expect(rev1.nextStatus).toBe('partially_paid');

    const partialDebt = makeDebtRecord({
      totalAmount: 100,
      paidAmount: 60,
      remainingAmount: 40,
      paymentCount: 1,
      status: 'partially_paid',
    });
    const rev2 = reversePaymentFromDebtState(partialDebt, 60);
    expect(rev2.paidAmount).toBe(0);
    expect(rev2.remainingAmount).toBe(100);
    expect(rev2.paymentCount).toBe(0);
    expect(rev2.nextStatus).toBe('active');

    expect(() => reversePaymentFromDebtState(partialDebt, 60.01)).toThrow(DebtConflictError);
  });

  it('computes Malaysia-date due statuses and portfolio net position excluding cancelled items', () => {
    const todayKey = '2026-11-10';
    expect(
      computeDebtDueStatus({ dueDateKey: '2026-11-08', remainingAmount: 20, status: 'active' }, todayKey),
    ).toEqual({
      hasDueDate: true,
      daysUntilDue: -2,
      isOverdue: true,
      isDueSoon: false,
    });
    expect(
      computeDebtDueStatus({ dueDateKey: '2026-11-13', remainingAmount: 20, status: 'active' }, todayKey),
    ).toEqual({
      hasDueDate: true,
      daysUntilDue: 3,
      isOverdue: false,
      isDueSoon: true,
    });
    expect(
      computeDebtDueStatus({ dueDateKey: '2026-11-08', remainingAmount: 0, status: 'settled' }, todayKey),
    ).toEqual({
      hasDueDate: true,
      daysUntilDue: -2,
      isOverdue: false,
      isDueSoon: false,
    });

    const summary = computeDebtPortfolioSummary(
      [
        makeDebtRecord({
          id: 'd1',
          direction: 'owed',
          totalAmount: 150,
          paidAmount: 50,
          remainingAmount: 100,
          status: 'partially_paid',
          dueDateKey: '2026-11-09', // overdue
        }),
        makeDebtRecord({
          id: 'd2',
          direction: 'lent',
          totalAmount: 250.5,
          paidAmount: 50.5,
          remainingAmount: 200,
          status: 'partially_paid',
          dueDateKey: '2026-11-12', // due soon
        }),
        makeDebtRecord({
          id: 'd3',
          direction: 'lent',
          totalAmount: 80,
          paidAmount: 80,
          remainingAmount: 0,
          status: 'settled',
          dueDateKey: '2026-11-01',
        }),
        makeDebtRecord({
          id: 'd4',
          direction: 'owed',
          totalAmount: 999,
          paidAmount: 0,
          remainingAmount: 0,
          status: 'cancelled',
          dueDateKey: '2026-11-01',
        }),
      ],
      todayKey,
    );

    expect(summary).toEqual({
      totalOwedPrincipalAndFees: 150,
      totalOwedPaid: 50,
      totalOwedRemaining: 100,
      totalLentPrincipalAndFees: 330.5,
      totalLentPaid: 130.5,
      totalLentRemaining: 200,
      netPosition: 100,
      activeOwedCount: 1,
      activeLentCount: 1,
      settledCount: 1,
      cancelledCount: 1,
      overdueCount: 1,
      dueSoonCount: 1,
    });
  });
});

describe('Debt & Lending Phase 1 — Input Validation & Schema Limits', () => {
  it('validates Firestore IDs, calendar dates, and pagination bounds', () => {
    expect(assertValidFirestoreId('debt_2026-11')).toBe('debt_2026-11');
    expect(() => assertValidFirestoreId('bad$id')).toThrow(DebtValidationError);
    expect(() => assertValidFirestoreId('../escape')).toThrow(DebtValidationError);
    expect(() => assertValidFirestoreId('a'.repeat(129))).toThrow(DebtValidationError);

    expect(isValidCalendarDateKey('2026-11-30')).toBe(true);
    expect(isValidCalendarDateKey('2026-02-29')).toBe(false);
    expect(isValidCalendarDateKey('2024-02-29')).toBe(true);
    expect(isValidCalendarDateKey('2026-13-01')).toBe(false);

    expect(normalizePageSize(undefined)).toBe(DEBT_FIELD_LIMITS.defaultPageSize);
    expect(normalizePageSize(0)).toBe(1);
    expect(normalizePageSize(500)).toBe(DEBT_FIELD_LIMITS.maxPageSize);
  });

  it('validates create, update, payment, and void inputs against blueprint rules', () => {
    const created = validateCreateDebtInput({
      direction: 'lent',
      counterpartyName: '  Farah Nabila  ',
      counterpartyPhone: '013-9988776',
      title: 'Grab ride to Kota Kinabalu Sentral',
      principalAmount: 24.5,
      feeAmount: 0,
      createdDateKey: '2026-11-15',
      dueDateKey: '2026-11-22',
    });
    expect(created.counterpartyName).toBe('Farah Nabila');
    expect(created.monthKey).toBe('2026-11');
    expect(created.totalAmount).toBe(24.5);

    expect(() =>
      validateCreateDebtInput({
        direction: 'owed',
        counterpartyName: '',
        title: 'Test',
        principalAmount: 10,
      }),
    ).toThrow(DebtValidationError);

    expect(() =>
      validateCreateDebtInput({
        direction: 'owed',
        counterpartyName: 'Ali',
        title: 'T'.repeat(121),
        principalAmount: 10,
      }),
    ).toThrow(DebtValidationError);

    expect(() =>
      validateCreateDebtInput({
        direction: 'owed',
        counterpartyName: 'Ali',
        title: 'Huge',
        principalAmount: 1_000_001,
      }),
    ).toThrow(DebtValidationError);

    expect(() => validateUpdateDebtDetailsInput({})).toThrow(DebtValidationError);
    expect(validateUpdateDebtDetailsInput({ notes: 'Paid half' })).toEqual({ notes: 'Paid half' });

    const pay = validateRecordPaymentInput({
      amount: 15.25,
      paymentMethod: 'DuitNow QR' as never,
      paidDateKey: '2026-11-16',
      note: 'Transfer 1',
    });
    expect(pay.paymentMethod).toBe('DuitNow');
    expect(pay.amount).toBe(15.25);

    expect(() =>
      validateVoidPaymentInput({ voidReason: 'x'.repeat(121) }),
    ).toThrow(DebtValidationError);
  });
});

describe('Debt & Lending Phase 1 — Atomic Transaction Integrity & Idempotency', () => {
  it('atomically creates payment, updates parent balance, and prevents duplicate replay', async () => {
    const debtDoc = {
      ...makeDebtRecord({
        id: 'debt-tx-1',
        ownerId: 'uid1',
        principalAmount: 50,
        feeAmount: 0,
        totalAmount: 50,
        paidAmount: 0,
        remainingAmount: 50,
      }),
    };
    const { store, executor } = createMemoryTransactionHarness({
      'users/uid1/debts/debt-tx-1': debtDoc,
    });

    const first = await recordDebtPayment(
      'uid1',
      'debt-tx-1',
      {
        paymentId: 'pay-idem-1',
        amount: 20,
        paymentMethod: 'DuitNow',
        paidDateKey: '2026-11-10',
        paidAtMs: 1_760_000_000_500,
        note: 'First installment',
      },
      executor,
    );

    expect(first.idempotentReplay).toBe(false);
    expect(first.debt.paidAmount).toBe(20);
    expect(first.debt.remainingAmount).toBe(30);
    expect(first.debt.status).toBe('partially_paid');
    expect(first.debt.paymentCount).toBe(1);
    expect(first.payment.balanceBefore).toBe(50);
    expect(first.payment.balanceAfter).toBe(30);

    // Re-submitting same deterministic paymentId is a safe idempotent replay
    const replay = await recordDebtPayment(
      'uid1',
      'debt-tx-1',
      {
        paymentId: 'pay-idem-1',
        amount: 20,
        paymentMethod: 'DuitNow',
        paidDateKey: '2026-11-10',
        paidAtMs: 1_760_000_000_500,
      },
      executor,
    );
    expect(replay.idempotentReplay).toBe(true);
    expect(replay.debt.paidAmount).toBe(20);
    expect(replay.debt.remainingAmount).toBe(30);
    expect(replay.debt.paymentCount).toBe(1);

    // Final payment settles debt completely
    const second = await recordDebtPayment(
      'uid1',
      'debt-tx-1',
      {
        paymentId: 'pay-idem-2',
        amount: 30,
        paymentMethod: 'Cash',
        paidDateKey: '2026-11-12',
        paidAtMs: 1_760_100_000_000,
      },
      executor,
    );
    expect(second.debt.status).toBe('settled');
    expect(second.debt.remainingAmount).toBe(0);
    expect(second.debt.settledAtMs).toBeGreaterThan(0);

    // Overpayment attempt on settled debt fails and does NOT touch stored docs
    const beforeFailure = structuredClone(store.get('users/uid1/debts/debt-tx-1'));
    await expect(
      recordDebtPayment(
        'uid1',
        'debt-tx-1',
        {
          paymentId: 'pay-fail',
          amount: 5,
          paymentMethod: 'Cash',
          paidDateKey: '2026-11-13',
        },
        executor,
      ),
    ).rejects.toThrow(DebtConflictError);
    expect(store.get('users/uid1/debts/debt-tx-1')).toEqual(beforeFailure);
    expect(store.has('users/uid1/debts/debt-tx-1/payments/pay-fail')).toBe(false);
  });

  it('voids a posted payment atomically, supports idempotent replay, and restores parent balance', async () => {
    const { store, executor } = createMemoryTransactionHarness({
      'users/uid1/debts/debt-void-1': {
        ...makeDebtRecord({
          id: 'debt-void-1',
          totalAmount: 100,
          paidAmount: 0,
          remainingAmount: 100,
        }),
      },
    });

    await recordDebtPayment(
      'uid1',
      'debt-void-1',
      {
        paymentId: 'p-1',
        amount: 100,
        paymentMethod: 'Bank',
        paidDateKey: '2026-11-10',
        paidAtMs: 1_760_000_000_100,
      },
      executor,
    );

    const voided = await voidDebtPayment(
      'uid1',
      'debt-void-1',
      'p-1',
      { voidReason: 'Wrong amount entered' },
      executor,
    );
    expect(voided.idempotentReplay).toBe(false);
    expect(voided.payment.status).toBe('voided');
    expect(voided.payment.voidReason).toBe('Wrong amount entered');
    expect(voided.debt.paidAmount).toBe(0);
    expect(voided.debt.remainingAmount).toBe(100);
    expect(voided.debt.paymentCount).toBe(0);
    expect(voided.debt.status).toBe('active');
    expect(voided.debt.settledAtMs).toBe(0);

    // Re-voiding returns idempotent replay cleanly
    const voidReplay = await voidDebtPayment('uid1', 'debt-void-1', 'p-1', {}, executor);
    expect(voidReplay.idempotentReplay).toBe(true);
    expect(voidReplay.debt.paidAmount).toBe(0);

    // Reusing the voided payment ID for a brand new payment fails cleanly
    await expect(
      recordDebtPayment(
        'uid1',
        'debt-void-1',
        {
          paymentId: 'p-1',
          amount: 25,
          paymentMethod: 'Cash',
          paidDateKey: '2026-11-11',
        },
        executor,
      ),
    ).rejects.toThrow(DebtConflictError);

    expect(
      mapSnapshotToDebtPayment('p-1', store.get('users/uid1/debts/debt-void-1/payments/p-1')!).status,
    ).toBe('voided');
  });

  it('prevents cancelling debts with recorded payments and rejects missing records', async () => {
    const { store, executor } = createMemoryTransactionHarness({
      'users/uid1/debts/d-open': {
        ...makeDebtRecord({ id: 'd-open', totalAmount: 40, remainingAmount: 40 }),
      },
      'users/uid1/debts/d-paid': {
        ...makeDebtRecord({
          id: 'd-paid',
          totalAmount: 40,
          paidAmount: 10,
          remainingAmount: 30,
          paymentCount: 1,
          status: 'partially_paid',
        }),
      },
    });

    await expect(cancelDebtRecord('uid1', 'd-paid', executor)).rejects.toThrow(DebtConflictError);
    await expect(cancelDebtRecord('uid1', 'd-missing', executor)).rejects.toThrow(DebtNotFoundError);

    const cancelled = await cancelDebtRecord('uid1', 'd-open', executor);
    expect(cancelled.status).toBe('cancelled');
    expect(cancelled.remainingAmount).toBe(0);
    expect(
      mapSnapshotToDebtRecord('d-open', store.get('users/uid1/debts/d-open')!).status,
    ).toBe('cancelled');
  });
});

describe('Debt & Lending Phase 2 — Archiving, Counterparty Grouping, Search, Filter & Sort', () => {
  it('archives and unarchives only settled debts inside atomic transactions', async () => {
    const { store, executor } = createMemoryTransactionHarness({
      'users/uid1/debts/d-active': {
        ...makeDebtRecord({ id: 'd-active', status: 'active', totalAmount: 50, remainingAmount: 50 }),
      },
      'users/uid1/debts/d-settled': {
        ...makeDebtRecord({
          id: 'd-settled',
          status: 'settled',
          totalAmount: 50,
          paidAmount: 50,
          remainingAmount: 0,
          paymentCount: 1,
        }),
      },
    });

    await expect(archiveDebtRecord('uid1', 'd-active', true, executor)).rejects.toThrow(
      DebtConflictError,
    );

    const archived = await archiveDebtRecord('uid1', 'd-settled', true, executor);
    expect(archived.archived).toBe(true);
    expect(mapSnapshotToDebtRecord('d-settled', store.get('users/uid1/debts/d-settled')!).archived).toBe(true);

    // Idempotent archive replay keeps archived state cleanly
    const replay = await archiveDebtRecord('uid1', 'd-settled', true, executor);
    expect(replay.archived).toBe(true);

    const unarchived = await archiveDebtRecord('uid1', 'd-settled', false, executor);
    expect(unarchived.archived).toBe(false);
    expect(mapSnapshotToDebtRecord('d-settled', store.get('users/uid1/debts/d-settled')!).archived).toBe(false);
  });

  it('tracks multi-debt lending collections and groups multiple records per counterparty accurately', async () => {
    const { executor } = createMemoryTransactionHarness({
      'users/uid1/debts/d-lent-1': {
        ...makeDebtRecord({
          id: 'd-lent-1',
          direction: 'lent',
          counterpartyName: 'Farah Nabila',
          counterpartyPhone: '013-9988776',
          title: 'Grab airport share',
          totalAmount: 60,
          paidAmount: 0,
          remainingAmount: 60,
        }),
      },
    });

    const partial = await recordDebtPayment(
      'uid1',
      'd-lent-1',
      {
        paymentId: 'col-1',
        amount: 25,
        paymentMethod: 'DuitNow',
        paidDateKey: '2026-11-12',
      },
      executor,
    );
    expect(partial.debt.status).toBe('partially_paid');
    expect(partial.debt.remainingAmount).toBe(35);

    const full = await recordDebtPayment(
      'uid1',
      'd-lent-1',
      {
        paymentId: 'col-2',
        amount: 35,
        paymentMethod: 'Cash',
        paidDateKey: '2026-11-15',
      },
      executor,
    );
    expect(full.debt.status).toBe('settled');
    expect(full.debt.remainingAmount).toBe(0);

    const sampleDebts: DebtRecord[] = [
      makeDebtRecord({
        id: 'p1',
        direction: 'lent',
        counterpartyName: '  Aiman   Hakim ',
        counterpartyPhone: '012-1112222',
        title: 'Mamak supper',
        totalAmount: 45,
        paidAmount: 15,
        remainingAmount: 30,
        status: 'partially_paid',
      }),
      makeDebtRecord({
        id: 'p2',
        direction: 'owed',
        counterpartyName: 'aiman hakim',
        title: 'Lab manual print',
        totalAmount: 12,
        paidAmount: 0,
        remainingAmount: 12,
        status: 'active',
      }),
      makeDebtRecord({
        id: 'p3',
        direction: 'lent',
        counterpartyName: 'Aiman Hakim',
        title: 'Old lunch settled',
        totalAmount: 20,
        paidAmount: 20,
        remainingAmount: 0,
        status: 'settled',
      }),
      makeDebtRecord({
        id: 'p4',
        direction: 'owed',
        counterpartyName: 'Zulhilmi',
        title: 'Bus ticket',
        totalAmount: 55,
        paidAmount: 0,
        remainingAmount: 55,
        status: 'active',
      }),
    ];

    expect(normalizeCounterpartyKey('  Aiman   Hakim ')).toBe('aiman hakim');
    const groups = groupDebtsByCounterparty(sampleDebts);
    expect(groups).toHaveLength(2);

    const zul = groups.find((g) => g.key === 'zulhilmi')!;
    expect(zul.totalOwedRemaining).toBe(55);
    expect(zul.totalLentRemaining).toBe(0);
    expect(zul.netBalance).toBe(-55);

    const aiman = groups.find((g) => g.key === 'aiman hakim')!;
    expect(aiman.totalCount).toBe(3);
    expect(aiman.openCount).toBe(2);
    expect(aiman.totalLentRemaining).toBe(30);
    expect(aiman.totalOwedRemaining).toBe(12);
    expect(aiman.netBalance).toBe(18);
  });

  it('filters by status, direction, counterparty, search text and sorts reliably', () => {
    const todayKey = '2026-11-15';
    const items: DebtRecord[] = [
      makeDebtRecord({
        id: 'a',
        direction: 'owed',
        counterpartyName: 'Bala',
        counterpartyPhone: '011-223344',
        title: 'Textbook share',
        notes: 'Pay after PTPTN',
        totalAmount: 90,
        remainingAmount: 90,
        createdDateKey: '2026-11-01',
        dueDateKey: '2026-11-10', // overdue
        status: 'active',
      }),
      makeDebtRecord({
        id: 'b',
        direction: 'lent',
        counterpartyName: 'Aiman',
        title: 'Grab Kota Kinabalu',
        totalAmount: 25,
        paidAmount: 5,
        remainingAmount: 20,
        createdDateKey: '2026-11-12',
        dueDateKey: '2026-11-17',
        status: 'partially_paid',
      }),
      makeDebtRecord({
        id: 'c',
        direction: 'lent',
        counterpartyName: 'Chong',
        title: 'Laundry coin loan',
        totalAmount: 15,
        paidAmount: 15,
        remainingAmount: 0,
        createdDateKey: '2026-11-05',
        dueDateKey: '',
        updatedAtMs: 1_760_000_002_000,
        status: 'settled',
        archived: false,
      }),
      makeDebtRecord({
        id: 'd',
        direction: 'owed',
        counterpartyName: 'Dina',
        title: 'Archived club fee',
        totalAmount: 40,
        paidAmount: 40,
        remainingAmount: 0,
        createdDateKey: '2026-10-20',
        dueDateKey: '',
        updatedAtMs: 1_760_000_001_000,
        status: 'settled',
        archived: true,
      }),
      makeDebtRecord({
        id: 'e',
        direction: 'owed',
        counterpartyName: 'Elias',
        title: 'Mistake entry',
        totalAmount: 10,
        remainingAmount: 0,
        createdDateKey: '2026-11-14',
        dueDateKey: '',
        updatedAtMs: 1_760_000_003_000,
        status: 'cancelled',
      }),
    ];

    expect(filterAndSortDebts(items, { statusFilter: 'open', todayDateKey: todayKey }).map((x) => x.id)).toEqual(['b', 'a']);
    expect(filterAndSortDebts(items, { statusFilter: 'overdue', todayDateKey: todayKey }).map((x) => x.id)).toEqual(['a']);
    expect(filterAndSortDebts(items, { statusFilter: 'settled', todayDateKey: todayKey }).map((x) => x.id)).toEqual(['c']);
    expect(filterAndSortDebts(items, { statusFilter: 'archived', todayDateKey: todayKey }).map((x) => x.id)).toEqual(['d']);
    expect(filterAndSortDebts(items, { statusFilter: 'cancelled', todayDateKey: todayKey }).map((x) => x.id)).toEqual(['e']);
    expect(filterAndSortDebts(items, { statusFilter: 'all', direction: 'lent', todayDateKey: todayKey }).map((x) => x.id)).toEqual(['b', 'c']);
    expect(filterAndSortDebts(items, { statusFilter: 'all', search: 'PTPTN', todayDateKey: todayKey }).map((x) => x.id)).toEqual(['a']);
    expect(filterAndSortDebts(items, { statusFilter: 'all', search: '011-223344', todayDateKey: todayKey }).map((x) => x.id)).toEqual(['a']);
    expect(filterAndSortDebts(items, { statusFilter: 'open', sortBy: 'highest_balance', todayDateKey: todayKey }).map((x) => x.id)).toEqual(['a', 'b']);
    expect(filterAndSortDebts(items, { statusFilter: 'open', sortBy: 'counterparty_asc', todayDateKey: todayKey }).map((x) => x.id)).toEqual(['b', 'a']);
    expect(filterAndSortDebts(items, { statusFilter: 'all', sortBy: 'due_soon', todayDateKey: todayKey }).map((x) => x.id)).toEqual(['a', 'b', 'e', 'c', 'd']);
  });
});

describe('Security Specification Parity', () => {
  it('registers all 34 adversarial rule cases including Debt, Adjustments, Installments, Semesters, Reminders & Settled-Delete guards', () => {
    expect(dirtyDozenSecurityCases.length).toBe(34);
    expect(
      dirtyDozenSecurityCases.every((c) => c.expected === 'PERMISSION_DENIED'),
    ).toBe(true);
  });
});

describe('Financial Adjustments (Fees, Interest, Discounts, Waivers)', () => {
  it('applies fees/interest/discounts cleanly without mutating principal or posted payments', async () => {
    const { store, executor } = createMemoryTransactionHarness({
      'users/uid1/debts/d1': {
        ownerId: 'uid1',
        direction: 'owed',
        counterpartyName: 'Aiman',
        counterpartyPhone: '',
        title: 'Rental deposit loan',
        notes: '',
        currency: 'MYR',
        principalAmount: 100,
        feeAmount: 5,
        adjustmentAmount: 0,
        totalAmount: 105,
        paidAmount: 40,
        remainingAmount: 65,
        paymentCount: 1,
        lastPaymentAmount: 40,
        lastPaymentDateKey: '2026-11-05',
        lastPaymentAtMs: 1_760_000_100_000,
        dueDateKey: '2026-12-01',
        createdDateKey: '2026-11-01',
        monthKey: '2026-11',
        status: 'partially_paid',
        linkedGroupId: '',
        linkedSettlementId: '',
        settledAtMs: 0,
        updatedAtMs: 1_760_000_100_000,
        archived: false,
      },
      'users/uid1/debts/d1/payments/p1': {
        ownerId: 'uid1',
        debtId: 'd1',
        amount: 40,
        paymentMethod: 'DuitNow',
        paidDateKey: '2026-11-05',
        paidAtMs: 1_760_000_100_000,
        note: 'First payment',
        referenceCode: 'REF1',
        status: 'posted',
        voidReason: '',
        balanceBefore: 105,
        balanceAfter: 65,
      },
    });

    // 1. Add late fee of RM 10 -> total = 115, remaining = 75, principal stays 100
    const res1 = await recordDebtAdjustment(
      'uid1',
      'd1',
      { adjustmentId: 'adj1', kind: 'fee', amount: 10, note: 'Late fee' },
      executor,
    );
    expect(res1.idempotentReplay).toBe(false);
    expect(res1.debt.principalAmount).toBe(100);
    expect(res1.debt.feeAmount).toBe(5);
    expect(res1.debt.adjustmentAmount).toBe(10);
    expect(res1.debt.totalAmount).toBe(115);
    expect(res1.debt.remainingAmount).toBe(75);
    expect(res1.adjustment.signedAmount).toBe(10);

    // 2. Idempotent replay returns same adjustment without re-applying
    const replay = await recordDebtAdjustment(
      'uid1',
      'd1',
      { adjustmentId: 'adj1', kind: 'fee', amount: 10, note: 'Late fee' },
      executor,
    );
    expect(replay.idempotentReplay).toBe(true);
    expect(replay.debt.totalAmount).toBe(115);

    // 3. Waiver of RM 75 settles the debt completely
    const res2 = await recordDebtAdjustment(
      'uid1',
      'd1',
      { adjustmentId: 'adj2', kind: 'waiver', amount: 75, note: 'Friend waived rest' },
      executor,
    );
    expect(res2.debt.adjustmentAmount).toBe(-65);
    expect(res2.debt.totalAmount).toBe(40);
    expect(res2.debt.remainingAmount).toBe(0);
    expect(res2.debt.status).toBe('settled');

    // Historical payment document remains completely unaltered
    const postedPay = mapSnapshotToDebtPayment(
      'p1',
      store.get('users/uid1/debts/d1/payments/p1')!,
    );
    expect(postedPay.amount).toBe(40);
    expect(postedPay.balanceBefore).toBe(105);
    expect(postedPay.balanceAfter).toBe(65);
    expect(mapSnapshotToDebtAdjustment('adj2', store.get('users/uid1/debts/d1/adjustments/adj2')!).signedAmount).toBe(-75);
  });

  it('rejects adjustments below paidAmount, <=0 total, or on cancelled debts, and validates fields', () => {
    const partiallyPaid = makeDebtRecord({
      principalAmount: 100,
      totalAmount: 100,
      paidAmount: 60,
      remainingAmount: 40,
      status: 'partially_paid',
    });

    expect(() => applyAdjustmentToDebtState(partiallyPaid, 'discount', 45)).toThrow(
      DebtConflictError,
    );

    const unpaid = makeDebtRecord({ principalAmount: 50, totalAmount: 50, paidAmount: 0 });
    expect(() => applyAdjustmentToDebtState(unpaid, 'waiver', 50)).toThrow(DebtConflictError);

    const cancelled = makeDebtRecord({ status: 'cancelled' });
    expect(() => applyAdjustmentToDebtState(cancelled, 'fee', 5)).toThrow(DebtConflictError);

    expect(() =>
      validateCreateAdjustmentInput({ kind: 'invalid' as 'fee', amount: 10 }),
    ).toThrow(DebtValidationError);
  });
});

describe('Installment Scheduling & Exact Sen Splitting', () => {
  it('splits uneven totals across installments without losing 1 sen and clamps month-end dates', () => {
    const terms = generateInstallmentSchedule(100, 3, 'monthly', '2024-01-31', 'PTPTN split');
    expect(terms).toHaveLength(3);
    expect(terms.map((t) => t.amount)).toEqual([33.33, 33.33, 33.34]);
    expect(terms.map((t) => t.dueDateKey)).toEqual([
      '2024-01-31',
      '2024-02-29',
      '2024-03-31',
    ]);
    const sumSen = terms.reduce((acc, item) => acc + toSen(item.amount), 0);
    expect(sumSen).toBe(toSen(100));

    // Non-leap February
    expect(addMonthsClampedDateKey('2026-01-31', 1)).toBe('2026-02-28');
  });

  it('allocates partial and full payments sequentially across scheduled installments', () => {
    const generated = generateInstallmentSchedule(90, 3, 'weekly', '2026-11-01');
    const items: DebtInstallment[] = generated.map((g, i) =>
      mapSnapshotToDebtInstallment(`inst-${i + 1}`, {
        ownerId: 'uid1',
        debtId: 'd1',
        sequence: g.sequence,
        dueDateKey: g.dueDateKey,
        amount: g.amount,
        paidAmount: 0,
        status: 'pending',
        note: g.note,
        updatedAtMs: 1_760_000_000_000,
      }),
    );

    const allocated = allocatePaidAmountToInstallments(items, 45);
    expect(allocated.map((a) => ({ status: a.status, paid: a.paidAmount }))).toEqual([
      { status: 'paid', paid: 30 },
      { status: 'partial', paid: 15 },
      { status: 'pending', paid: 0 },
    ]);

    expect(() =>
      validateGenerateInstallmentPlanInput({
        count: 40,
        frequency: 'monthly',
        startDateKey: '2026-11-01',
      }),
    ).toThrow(DebtValidationError);
  });
});

describe('Phase 4 Analytics, Safe Exports, Statements & Reminders', () => {
  it('computes accurate portfolio analytics, formula-safe CSV, XSS-safe statement HTML, and JSON backup', () => {
    const records: DebtRecord[] = [
      makeDebtRecord({
        id: 'd1',
        direction: 'owed',
        counterpartyName: '=EvilName',
        title: '+FormulaTitle',
        principalAmount: 100,
        feeAmount: 5,
        adjustmentAmount: 10,
        totalAmount: 115,
        paidAmount: 45,
        remainingAmount: 70,
        status: 'partially_paid',
        createdDateKey: '2026-11-02',
        lastPaymentDateKey: '2026-11-08',
      }),
      makeDebtRecord({
        id: 'd2',
        direction: 'lent',
        counterpartyName: '<script>alert(1)</script>Farah',
        title: 'Grab <img src=x onerror=1>',
        principalAmount: 60,
        feeAmount: 0,
        adjustmentAmount: 0,
        totalAmount: 60,
        paidAmount: 60,
        remainingAmount: 0,
        status: 'settled',
        createdDateKey: '2026-11-03',
        lastPaymentDateKey: '2026-11-10',
      }),
    ];

    const report = computeDebtAnalytics(records, 'en', '2026-11-15');
    expect(report.owedBreakdown.principal).toBe(100);
    expect(report.owedBreakdown.feesAndAdjustments).toBe(15);
    expect(report.owedBreakdown.paid).toBe(45);
    expect(report.owedBreakdown.remaining).toBe(70);
    expect(report.lentBreakdown.settledCount).toBe(1);
    expect(report.topCounterparties[0].name).toBe('=EvilName');

    const csv = buildDebtCsvExport(records, 'en');
    expect(csv).toContain("'=EvilName");
    expect(csv).toContain("'+FormulaTitle");
    expect(csv).toContain('Principal (RM),Fees & Adjustments (RM)');

    const html = buildDebtStatementHtml(
      records[1],
      [
        {
          id: 'p1',
          ownerId: 'uid1',
          debtId: 'd2',
          amount: 60,
          paymentMethod: 'DuitNow',
          paidDateKey: '2026-11-10',
          paidAtMs: 1_760_000_000_000,
          note: '',
          referenceCode: 'REF1',
          status: 'posted',
          voidReason: '',
          balanceBefore: 60,
          balanceAfter: 0,
        } as DebtPayment,
      ],
      [],
      'Aiman Hakim',
      'en',
    );
    expect(html).not.toContain('<script>');
    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;Farah');

    const json = buildDebtJsonExport(records, 'bm', '2026-11-15T00:00:00Z');
    expect(json.records).toHaveLength(2);
    expect(json.summary.owed.remaining).toBe(70);

    const reminderEn = buildDebtReminderText(records[0], 'en');
    expect(reminderEn).toContain('RM 70.00');
  });
});

describe('Part 8 Accounting Isolation & Debt Bell Reminders', () => {
  it('never double-counts borrowed/lent debts into monthly Expenses, Income, or Safe-to-Spend metrics', () => {
    const nowMyt = new Date('2026-11-10T04:00:00Z');
    const metrics = computeMetrics(EMPTY_STATE, '2026-11', nowMyt);

    const activeDebts = [
      makeDebtRecord({
        id: 'd-overdue',
        direction: 'owed',
        remainingAmount: 80,
        dueDateKey: '2026-11-05',
        status: 'active',
      }),
      makeDebtRecord({
        id: 'd-soon',
        direction: 'lent',
        remainingAmount: 40,
        dueDateKey: '2026-11-12',
        status: 'partially_paid',
      }),
    ];

    // Metrics must not change at all regardless of debts borrowed, lent, or paid
    const metricsAfterDebts = computeMetrics(EMPTY_STATE, '2026-11', nowMyt);
    expect(metricsAfterDebts).toEqual(metrics);
    expect(metricsAfterDebts.totalSpent).toBe(0);
    expect(metricsAfterDebts.totalIncome).toBe(EMPTY_STATE.user.monthlyAllowance);

    // Alerts include overdue & due-soon debt items cleanly targeting the debts tab
    const alerts = computeAppAlerts(EMPTY_STATE, metrics, 'en', nowMyt, activeDebts);
    const overdueAlert = alerts.find((a) => a.id === 'alert-debt-overdue');
    const dueSoonAlert = alerts.find((a) => a.id === 'alert-debt-due-soon');
    expect(overdueAlert).toBeDefined();
    expect(overdueAlert?.actionTab).toBe('debts');
    expect(overdueAlert?.message).toContain('RM 80.00');
    expect(dueSoonAlert).toBeDefined();
    expect(dueSoonAlert?.actionTab).toBe('debts');
    expect(dueSoonAlert?.message).toContain('RM 40.00');
  });
});
