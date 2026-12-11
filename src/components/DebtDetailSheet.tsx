import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Archive,
  ArchiveRestore,
  Ban,
  CalendarClock,
  CheckCircle2,
  Copy,
  Download,
  Edit3,
  FileText,
  History,
  Loader2,
  Plus,
  PlusCircle,
  Printer,
  RotateCcw,
  SlidersHorizontal,
  Trash2,
  X,
} from 'lucide-react';
import {
  DEBT_FIELD_LIMITS,
  allocatePaidAmountToInstallments,
  buildDebtReminderText,
  clearDebtInstallments,
  computeDebtDueStatus,
  computeDebtProgressPct,
  downloadDebtStatementHtml,
  fetchDebtAdjustmentsPage,
  fetchDebtInstallmentsPage,
  fetchDebtPaymentsPage,
  fromSen,
  recordDebtAdjustment,
  saveDebtInstallmentSchedule,
  toSen,
  type DebtAdjustment,
  type DebtAdjustmentKind,
  type DebtInstallment,
  type DebtInstallmentFrequency,
  type DebtPayment,
  type DebtRecord,
  type RecordDebtAdjustmentInput,
} from '../debt';
import {
  formatRM,
  formatShortDate,
  getMalaysiaDateParts,
  sanitizeDecimalDraft,
} from '../store';
import type { Language } from '../types';
import { useAndroidBackHandler } from '../utils/androidBack';

interface DebtDetailSheetProps {
  lang: Language;
  uid: string;
  accountHolderName: string;
  debt: DebtRecord | null;
  onClose: () => void;
  onOpenRecordPayment: (debt: DebtRecord, initialAmount?: number) => void;
  onOpenEditDetails: (debt: DebtRecord) => void;
  onArchiveToggle: (debt: DebtRecord, archived: boolean) => Promise<void>;
  onCancelDebt: (debt: DebtRecord) => Promise<void>;
  onVoidPayment: (debtId: string, paymentId: string, reason: string) => Promise<void>;
  onDebtUpdated: (updatedDebt: DebtRecord) => void;
  onDeleteSettledDebt: (debt: DebtRecord) => Promise<void>;
  onShowToast: (msg: string) => void;
}

export const DebtDetailSheet: React.FC<DebtDetailSheetProps> = ({
  lang,
  uid,
  accountHolderName,
  debt,
  onClose,
  onOpenRecordPayment,
  onOpenEditDetails,
  onArchiveToggle,
  onCancelDebt,
  onVoidPayment,
  onDebtUpdated,
  onDeleteSettledDebt,
  onShowToast,
}) => {
  const isBm = lang === 'bm';

  // Payment history pagination
  const [payments, setPayments] = useState<DebtPayment[]>([]);
  const [nextCursor, setNextCursor] = useState<unknown>(null);
  const [hasMore, setHasMore] = useState(false);
  const [loadingPayments, setLoadingPayments] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [historyError, setHistoryError] = useState<string | null>(null);

  // Installment schedule
  const [installments, setInstallments] = useState<DebtInstallment[]>([]);
  const [loadingInstallments, setLoadingInstallments] = useState(false);
  const [installmentFormOpen, setInstallmentFormOpen] = useState(false);
  const [instCount, setInstCount] = useState(3);
  const [instFreq, setInstFreq] = useState<DebtInstallmentFrequency>('monthly');
  const [instStartDateKey, setInstStartDateKey] = useState(
    () => getMalaysiaDateParts().dateKey,
  );
  const [instNote, setInstNote] = useState('');
  const [savingInstallments, setSavingInstallments] = useState(false);

  // Financial adjustments
  const [adjustments, setAdjustments] = useState<DebtAdjustment[]>([]);
  const [adjCursor, setAdjCursor] = useState<unknown>(null);
  const [adjHasMore, setAdjHasMore] = useState(false);
  const [loadingAdjustments, setLoadingAdjustments] = useState(false);
  const [loadingMoreAdj, setLoadingMoreAdj] = useState(false);
  const [adjFormOpen, setAdjFormOpen] = useState(false);
  const [adjKind, setAdjKind] = useState<DebtAdjustmentKind>('fee');
  const [adjAmountDraft, setAdjAmountDraft] = useState('');
  const [adjDateKey, setAdjDateKey] = useState(() => getMalaysiaDateParts().dateKey);
  const [adjNote, setAdjNote] = useState('');
  const [savingAdj, setSavingAdj] = useState(false);

  // Confirmations, statement & feedback
  const [confirmCancelOpen, setConfirmCancelOpen] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [statementOpen, setStatementOpen] = useState(false);
  const [reminderCopied, setReminderCopied] = useState(false);
  const [actionBusy, setActionBusy] = useState(false);
  const [voidTarget, setVoidTarget] = useState<DebtPayment | null>(null);
  const [voidReason, setVoidReason] = useState('');
  const [actionError, setActionError] = useState<string | null>(null);

  useAndroidBackHandler(statementOpen, () => {
    setStatementOpen(false);
    return true;
  });
  useAndroidBackHandler(confirmCancelOpen, () => {
    if (!actionBusy) setConfirmCancelOpen(false);
    return true;
  });
  useAndroidBackHandler(confirmDeleteOpen, () => {
    if (!actionBusy) setConfirmDeleteOpen(false);
    return true;
  });
  useAndroidBackHandler(Boolean(voidTarget), () => {
    if (!actionBusy) {
      setVoidTarget(null);
      setVoidReason('');
    }
    return true;
  });

  const loadAllLedgers = useCallback(async () => {
    if (!uid || !debt) return;
    setLoadingPayments(true);
    setLoadingInstallments(true);
    setLoadingAdjustments(true);
    setHistoryError(null);
    try {
      const [payPage, instPage, adjPage] = await Promise.all([
        fetchDebtPaymentsPage(uid, debt.id, { pageSize: 15 }),
        fetchDebtInstallmentsPage(uid, debt.id, { pageSize: 50 }),
        fetchDebtAdjustmentsPage(uid, debt.id, { pageSize: 15 }),
      ]);
      setPayments(payPage.items);
      setNextCursor(payPage.nextCursor);
      setHasMore(payPage.hasMore);

      setInstallments(instPage.items);

      setAdjustments(adjPage.items);
      setAdjCursor(adjPage.nextCursor);
      setAdjHasMore(adjPage.hasMore);
    } catch (err) {
      setHistoryError(
        err instanceof Error
          ? err.message
          : isBm
            ? 'Gagal memuatkan sejarah rekod.'
            : 'Failed to load debt history.',
      );
    } finally {
      setLoadingPayments(false);
      setLoadingInstallments(false);
      setLoadingAdjustments(false);
    }
  }, [uid, debt?.id, isBm]);

  useEffect(() => {
    if (!debt) return;
    setConfirmCancelOpen(false);
    setConfirmDeleteOpen(false);
    setStatementOpen(false);
    setReminderCopied(false);
    setVoidTarget(null);
    setVoidReason('');
    setActionError(null);
    setInstallmentFormOpen(false);
    setAdjFormOpen(false);
    setInstStartDateKey(debt.dueDateKey || getMalaysiaDateParts().dateKey);
    setAdjDateKey(getMalaysiaDateParts().dateKey);
    void loadAllLedgers();
  }, [debt?.id, debt?.paymentCount, debt?.paidAmount, debt?.totalAmount, loadAllLedgers]);

  useEffect(() => {
    if (!debt) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !actionBusy && !savingAdj && !savingInstallments) {
        if (statementOpen) {
          setStatementOpen(false);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [debt, actionBusy, savingAdj, savingInstallments, statementOpen, onClose]);

  const allocatedInstallments = useMemo(
    () => (debt ? allocatePaidAmountToInstallments(installments, debt.paidAmount) : []),
    [installments, debt?.paidAmount],
  );

  if (!debt) return null;

  const progressPct = computeDebtProgressPct(debt);
  const dueStatus = computeDebtDueStatus(debt);
  const todayKey = getMalaysiaDateParts().dateKey;
  const isOpen = debt.status === 'active' || debt.status === 'partially_paid';
  const canCancel = debt.status === 'active' && debt.paymentCount === 0 && debt.paidAmount === 0;
  const canDeleteSettled = debt.status === 'settled';
  const netAdjustment = debt.adjustmentAmount ?? 0;

  const handleLoadMorePayments = async () => {
    if (!hasMore || loadingMore || !nextCursor) return;
    setLoadingMore(true);
    try {
      const page = await fetchDebtPaymentsPage(uid, debt.id, {
        pageSize: 15,
        cursor: nextCursor,
      });
      setPayments((prev) => {
        const seen = new Set(prev.map((p) => p.id));
        const added = page.items.filter((p) => !seen.has(p.id));
        return [...prev, ...added];
      });
      setNextCursor(page.nextCursor);
      setHasMore(page.hasMore);
    } catch (err) {
      setHistoryError(
        err instanceof Error
          ? err.message
          : isBm
            ? 'Gagal memuatkan halaman seterusnya.'
            : 'Failed to load more payments.',
      );
    } finally {
      setLoadingMore(false);
    }
  };

  const handleLoadMoreAdjustments = async () => {
    if (!adjHasMore || loadingMoreAdj || !adjCursor) return;
    setLoadingMoreAdj(true);
    try {
      const page = await fetchDebtAdjustmentsPage(uid, debt.id, {
        pageSize: 15,
        cursor: adjCursor,
      });
      setAdjustments((prev) => {
        const seen = new Set(prev.map((a) => a.id));
        const added = page.items.filter((a) => !seen.has(a.id));
        return [...prev, ...added];
      });
      setAdjCursor(page.nextCursor);
      setAdjHasMore(page.hasMore);
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : isBm
            ? 'Gagal memuatkan pelarasan seterusnya.'
            : 'Failed to load more adjustments.',
      );
    } finally {
      setLoadingMoreAdj(false);
    }
  };

  const handleConfirmVoid = async () => {
    if (!voidTarget || actionBusy) return;
    setActionBusy(true);
    setActionError(null);
    try {
      await onVoidPayment(debt.id, voidTarget.id, voidReason.trim());
      setVoidTarget(null);
      setVoidReason('');
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : isBm
            ? 'Gagal membatalkan bayaran.'
            : 'Failed to void payment.',
      );
    } finally {
      setActionBusy(false);
    }
  };

  const handleConfirmCancel = async () => {
    if (actionBusy) return;
    setActionBusy(true);
    setActionError(null);
    try {
      await onCancelDebt(debt);
      setConfirmCancelOpen(false);
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : isBm
            ? 'Gagal membatalkan rekod.'
            : 'Failed to cancel record.',
      );
    } finally {
      setActionBusy(false);
    }
  };

  const handleConfirmDeleteSettled = async () => {
    if (actionBusy || !canDeleteSettled) return;
    setActionBusy(true);
    setActionError(null);
    try {
      await onDeleteSettledDebt(debt);
      setConfirmDeleteOpen(false);
      onClose();
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : isBm
            ? 'Gagal memadam rekod selesai.'
            : 'Failed to delete settled record.',
      );
    } finally {
      setActionBusy(false);
    }
  };

  const handleArchive = async () => {
    if (actionBusy) return;
    setActionBusy(true);
    setActionError(null);
    try {
      await onArchiveToggle(debt, !debt.archived);
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : isBm
            ? 'Gagal mengemaskini arkib.'
            : 'Failed to update archive state.',
      );
    } finally {
      setActionBusy(false);
    }
  };

  const handleCopyReminder = async () => {
    const text = buildDebtReminderText(debt, lang);
    try {
      await navigator.clipboard.writeText(text);
      setReminderCopied(true);
      onShowToast(
        isBm ? 'Mesej peringatan disalin ke papan keratan' : 'Reminder template copied',
      );
      window.setTimeout(() => setReminderCopied(false), 2000);
    } catch {
      onShowToast(isBm ? 'Tidak dapat menyalin teks peringatan.' : 'Unable to copy reminder.');
    }
  };

  const handleSaveInstallmentPlan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingInstallments) return;
    setActionError(null);
    setSavingInstallments(true);
    try {
      const saved = await saveDebtInstallmentSchedule(uid, debt.id, {
        count: instCount,
        frequency: instFreq,
        startDateKey: instStartDateKey,
        note: instNote.trim(),
      });
      setInstallments(saved);
      setInstallmentFormOpen(false);
      setInstNote('');
      onShowToast(isBm ? 'Jadual ansuran disimpan!' : 'Installment schedule saved!');
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : isBm
            ? 'Gagal mencipta jadual ansuran.'
            : 'Failed to create installment schedule.',
      );
    } finally {
      setSavingInstallments(false);
    }
  };

  const handleClearInstallments = async () => {
    if (savingInstallments) return;
    setActionError(null);
    setSavingInstallments(true);
    try {
      await clearDebtInstallments(uid, debt.id);
      setInstallments([]);
      onShowToast(isBm ? 'Jadual ansuran dipadam' : 'Installment schedule cleared');
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : isBm
            ? 'Gagal memadam jadual ansuran.'
            : 'Failed to clear schedule.',
      );
    } finally {
      setSavingInstallments(false);
    }
  };

  const handleSaveAdjustment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingAdj) return;
    setActionError(null);
    const trimmed = adjAmountDraft.trim();
    if (!trimmed || !/^\d+(\.\d{1,2})?$/.test(trimmed)) {
      setActionError(
        isBm
          ? 'Masukkan jumlah pelarasan yang sah (maksimum 2 titik perpuluhan).'
          : 'Enter a valid RM adjustment amount with up to 2 decimal places.',
      );
      return;
    }
    const parsedAmount = Number.parseFloat(trimmed);
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setActionError(
        isBm
          ? 'Jumlah pelarasan mestilah lebih daripada RM 0.00.'
          : 'Adjustment amount must be greater than RM 0.00.',
      );
      return;
    }

    setSavingAdj(true);
    try {
      const input: RecordDebtAdjustmentInput = {
        kind: adjKind,
        amount: parsedAmount,
        effectiveDateKey: adjDateKey,
        note: adjNote.trim(),
      };
      const result = await recordDebtAdjustment(uid, debt.id, input);
      onDebtUpdated(result.debt);
      setAdjustments((prev) => [
        result.adjustment,
        ...prev.filter((a) => a.id !== result.adjustment.id),
      ]);
      setAdjFormOpen(false);
      setAdjAmountDraft('');
      setAdjNote('');
      onShowToast(
        isBm ? 'Pelarasan kewangan direkodkan!' : 'Financial adjustment recorded!',
      );
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : isBm
            ? 'Gagal merekodkan pelarasan.'
            : 'Failed to record adjustment.',
      );
    } finally {
      setSavingAdj(false);
    }
  };

  const formatAdjKind = (kind: DebtAdjustmentKind) => {
    switch (kind) {
      case 'fee':
        return isBm ? 'Caj Tambahan' : 'Added Fee';
      case 'interest':
        return isBm ? 'Faedah' : 'Interest';
      case 'discount':
        return isBm ? 'Diskaun' : 'Discount';
      case 'waiver':
        return isBm ? 'Pengecualian' : 'Waiver';
    }
  };

  const statusText =
    debt.status === 'settled'
      ? debt.archived
        ? isBm
          ? 'Selesai · Diarkibkan'
          : 'Settled · Archived'
        : isBm
          ? 'Selesai sepenuhnya'
          : 'Settled in full'
      : debt.status === 'cancelled'
        ? isBm
          ? 'Dibatalkan'
          : 'Cancelled'
        : dueStatus.isOverdue
          ? isBm
            ? `Lewat ${Math.abs(dueStatus.daysUntilDue ?? 0)} hari`
            : `Overdue by ${Math.abs(dueStatus.daysUntilDue ?? 0)}d`
          : debt.status === 'partially_paid'
            ? isBm
              ? 'Dibayar sebahagian'
              : 'Partially paid'
            : isBm
              ? 'Aktif'
              : 'Active';

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={() => {
        if (!actionBusy && !savingAdj && !savingInstallments) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="debt-detail-title"
    >
      <div
        className="sheet-enter w-full sm:max-w-xl rounded-t-3xl sm:rounded-2xl max-h-[90dvh] bg-surface-container-lowest border border-outline-variant/40 shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sm:hidden pt-2.5 flex justify-center shrink-0">
          <span className="w-10 h-1.5 rounded-full bg-outline-variant/60" />
        </div>

        {/* Sticky Sheet Header */}
        <div className="px-5 py-4 border-b border-outline-variant/25 flex items-start justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs font-semibold text-on-surface-variant flex-wrap">
              <span className={debt.direction === 'owed' ? 'text-danger' : 'text-success'}>
                {debt.direction === 'owed'
                  ? isBm
                    ? 'Saya Berhutang'
                    : 'I Owe'
                  : isBm
                    ? 'Orang Hutang Saya'
                    : 'Owed to Me'}
              </span>
              <span aria-hidden="true">·</span>
              <span>{debt.counterpartyName}</span>
              <span aria-hidden="true">·</span>
              <span className={dueStatus.isOverdue ? 'text-danger font-bold' : ''}>
                {statusText}
              </span>
            </div>
            <h2
              id="debt-detail-title"
              className="text-lg font-bold text-on-surface mt-1 break-words"
            >
              {debt.title}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={actionBusy}
            aria-label={isBm ? 'Tutup' : 'Close'}
            className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-xl bg-surface-container-low text-on-surface-variant hover:text-on-surface flex items-center justify-center shrink-0"
          >
            <X size={20} />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] space-y-5">
          {/* Balance Snapshot with Principal vs Fee/Adjustment Separation */}
          <div className="rounded-2xl p-4 bg-surface-container-low/80 border border-outline-variant/35 space-y-3">
            <div className="flex items-baseline justify-between gap-3 flex-wrap">
              <div>
                <span className="text-xs font-semibold text-on-surface-variant block">
                  {isBm ? 'Baki Tertunggak' : 'Outstanding Balance'}
                </span>
                <span
                  className={`text-2xl sm:text-3xl font-bold tabular-nums ${
                    debt.status === 'settled'
                      ? 'text-success'
                      : debt.direction === 'owed'
                        ? 'text-danger'
                        : 'text-primary'
                  }`}
                >
                  {formatRM(debt.remainingAmount)}
                </span>
              </div>
              <div className="text-left sm:text-right text-xs text-on-surface-variant tabular-nums space-y-0.5">
                <div>
                  {isBm ? 'Jumlah Penuh' : 'Total'}:{' '}
                  <strong className="text-on-surface">{formatRM(debt.totalAmount)}</strong>
                </div>
                <div>
                  {isBm ? 'Prinsipal' : 'Principal'}: {formatRM(debt.principalAmount)}
                  {debt.feeAmount > 0 &&
                    ` · ${isBm ? 'Caj Awal' : 'Fee'}: +${formatRM(debt.feeAmount)}`}
                  {netAdjustment !== 0 &&
                    ` · ${isBm ? 'Pelarasan' : 'Adj'}: ${
                      netAdjustment > 0 ? '+' : '-'
                    }${formatRM(Math.abs(netAdjustment))}`}
                </div>
                <div>
                  {debt.direction === 'lent'
                    ? isBm
                      ? 'Dikutip'
                      : 'Collected'
                    : isBm
                      ? 'Dibayar'
                      : 'Paid'}
                  : <strong className="text-on-surface">{formatRM(debt.paidAmount)}</strong> (
                  {progressPct}%)
                </div>
              </div>
            </div>

            <div className="w-full h-2.5 rounded-full bg-surface-container-high overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  debt.status === 'settled' ? 'bg-success' : 'bg-primary'
                }`}
                style={{ width: `${progressPct}%` }}
              />
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-on-surface-variant pt-0.5">
              <span>
                {isBm ? 'Tarikh Rekod' : 'Created'}: {formatShortDate(debt.createdDateKey, lang)}
              </span>
              {debt.dueDateKey && (
                <span>
                  {isBm ? 'Tarikh Akhir' : 'Due'}: {formatShortDate(debt.dueDateKey, lang)}
                </span>
              )}
              {debt.counterpartyPhone && (
                <span>
                  {isBm ? 'Tel' : 'Phone'}: {debt.counterpartyPhone}
                </span>
              )}
            </div>

            {debt.notes && (
              <p className="text-sm text-on-surface bg-surface-container-lowest/80 rounded-xl px-3 py-2 border border-outline-variant/25 break-words">
                {debt.notes}
              </p>
            )}
          </div>

          {/* Primary Actions */}
          <div className="flex flex-wrap items-center gap-2">
            {isOpen && (
              <button
                type="button"
                onClick={() => onOpenRecordPayment(debt)}
                className="min-h-[44px] px-4 rounded-xl bg-primary text-on-primary text-sm font-bold hover:bg-primary-container inline-flex items-center gap-1.5 shadow-sm"
              >
                <PlusCircle size={16} />
                <span>
                  {debt.direction === 'lent'
                    ? isBm
                      ? 'Rekod Kutipan'
                      : 'Record Collection'
                    : isBm
                      ? 'Rekod Bayaran'
                      : 'Record Payment'}
                </span>
              </button>
            )}

            {debt.status !== 'cancelled' && (
              <button
                type="button"
                onClick={() => onOpenEditDetails(debt)}
                className="min-h-[44px] px-3.5 rounded-xl bg-surface-container-low border border-outline-variant/45 text-sm font-semibold text-on-surface hover:bg-surface-container inline-flex items-center gap-1.5"
              >
                <Edit3 size={15} />
                <span>{isBm ? 'Edit' : 'Edit'}</span>
              </button>
            )}

            {isOpen && (
              <button
                type="button"
                onClick={() => void handleCopyReminder()}
                className="min-h-[44px] px-3.5 rounded-xl bg-surface-container-low border border-outline-variant/45 text-sm font-semibold text-on-surface hover:bg-surface-container inline-flex items-center gap-1.5"
              >
                {reminderCopied ? <CheckCircle2 size={15} className="text-success" /> : <Copy size={15} />}
                <span>
                  {reminderCopied
                    ? isBm
                      ? 'Disalin'
                      : 'Copied'
                    : isBm
                      ? 'Salin Peringatan'
                      : 'Copy Reminder'}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setStatementOpen(true)}
              className="min-h-[44px] px-3.5 rounded-xl bg-surface-container-low border border-outline-variant/45 text-sm font-semibold text-on-surface hover:bg-surface-container inline-flex items-center gap-1.5"
            >
              <FileText size={15} />
              <span>{isBm ? 'Penyata' : 'Statement'}</span>
            </button>

            {debt.status === 'settled' && (
              <button
                type="button"
                disabled={actionBusy}
                onClick={handleArchive}
                className="min-h-[44px] px-3.5 rounded-xl bg-surface-container-low border border-outline-variant/45 text-sm font-semibold text-on-surface hover:bg-surface-container inline-flex items-center gap-1.5 disabled:opacity-60"
              >
                {debt.archived ? <ArchiveRestore size={15} /> : <Archive size={15} />}
                <span>
                  {debt.archived
                    ? isBm
                      ? 'Pulihkan'
                      : 'Unarchive'
                    : isBm
                      ? 'Arkibkan'
                      : 'Archive'}
                </span>
              </button>
            )}

            {canDeleteSettled && !confirmDeleteOpen && (
              <button
                type="button"
                onClick={() => setConfirmDeleteOpen(true)}
                className="min-h-[44px] px-3.5 rounded-xl bg-error-container/50 border border-danger/30 text-sm font-semibold text-danger hover:bg-error-container inline-flex items-center gap-1.5"
              >
                <Trash2 size={15} />
                <span>{isBm ? 'Padam Rekod' : 'Delete Record'}</span>
              </button>
            )}

            {canCancel && !confirmCancelOpen && (
              <button
                type="button"
                onClick={() => setConfirmCancelOpen(true)}
                className="min-h-[44px] px-3.5 rounded-xl bg-error-container/50 border border-danger/30 text-sm font-semibold text-danger hover:bg-error-container inline-flex items-center gap-1.5"
              >
                <Ban size={15} />
                <span>{isBm ? 'Batalkan Rekod' : 'Cancel Record'}</span>
              </button>
            )}
          </div>

          {confirmDeleteOpen && canDeleteSettled && (
            <div className="rounded-xl p-3.5 bg-error-container/55 border border-danger/35 space-y-2.5">
              <p className="text-sm font-semibold text-on-surface">
                {isBm
                  ? 'Padam rekod selesai ini secara kekal bersama sejarah bayarannya?'
                  : 'Permanently delete this settled debt record and its payment history?'}
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={actionBusy}
                  onClick={() => void handleConfirmDeleteSettled()}
                  className="min-h-[44px] px-4 rounded-lg bg-danger text-white text-xs font-bold inline-flex items-center gap-1.5"
                >
                  {actionBusy && <Loader2 size={14} className="animate-spin" />}
                  <span>{isBm ? 'Ya, Padam Kekal' : 'Yes, Delete Permanently'}</span>
                </button>
                <button
                  type="button"
                  disabled={actionBusy}
                  onClick={() => setConfirmDeleteOpen(false)}
                  className="min-h-[44px] px-4 rounded-lg bg-surface-container-low text-xs font-semibold text-on-surface"
                >
                  {isBm ? 'Batal' : 'Keep Record'}
                </button>
              </div>
            </div>
          )}

          {confirmCancelOpen && (
            <div className="rounded-xl p-3.5 bg-error-container/55 border border-danger/35 space-y-2.5">
              <p className="text-sm font-semibold text-on-surface">
                {isBm
                  ? 'Batalkan rekod hutang ini? Rekod yang dibatalkan tidak dikira dalam baki.'
                  : 'Cancel this unpaid debt record? Cancelled records are excluded from balances.'}
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={actionBusy}
                  onClick={handleConfirmCancel}
                  className="min-h-[40px] px-3.5 rounded-lg bg-danger text-white text-xs font-bold"
                >
                  {isBm ? 'Ya, Batalkan' : 'Yes, Cancel Record'}
                </button>
                <button
                  type="button"
                  disabled={actionBusy}
                  onClick={() => setConfirmCancelOpen(false)}
                  className="min-h-[40px] px-3.5 rounded-lg bg-surface-container-low text-xs font-semibold text-on-surface"
                >
                  {isBm ? 'Tidak' : 'Keep Open'}
                </button>
              </div>
            </div>
          )}

          {actionError && (
            <div
              role="alert"
              className="rounded-xl px-3.5 py-2.5 bg-error-container/70 border border-danger/30 text-sm text-danger font-medium"
            >
              {actionError}
            </div>
          )}

          {/* Installment Schedule Section */}
          <div className="space-y-3 pt-1 border-t border-outline-variant/25">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2">
                <CalendarClock size={17} className="text-primary" />
                <h3 className="text-sm font-bold text-on-surface">
                  {isBm ? 'Jadual Ansuran' : 'Installment Schedule'}
                </h3>
              </div>

              {debt.status !== 'cancelled' && (
                <div className="flex items-center gap-2">
                  {installments.length > 0 && isOpen && (
                    <button
                      type="button"
                      disabled={savingInstallments}
                      onClick={() => void handleClearInstallments()}
                      className="min-h-[36px] px-2.5 rounded-lg bg-surface-container-low border border-outline-variant/40 text-xs font-semibold text-danger hover:bg-error-container/40"
                    >
                      {isBm ? 'Kosongkan' : 'Clear'}
                    </button>
                  )}
                  {isOpen && (
                    <button
                      type="button"
                      onClick={() => setInstallmentFormOpen((v) => !v)}
                      className="min-h-[36px] px-3 rounded-lg bg-primary-fixed/55 text-on-primary-fixed-variant text-xs font-bold inline-flex items-center gap-1"
                    >
                      <Plus size={13} />
                      <span>
                        {installments.length > 0
                          ? isBm
                            ? 'Jana Semula'
                            : 'Regenerate'
                          : isBm
                            ? 'Cipta Jadual'
                            : 'Create Plan'}
                      </span>
                    </button>
                  )}
                </div>
              )}
            </div>

            {installmentFormOpen && isOpen && (
              <form
                onSubmit={handleSaveInstallmentPlan}
                className="rounded-xl p-3.5 bg-surface-container-low border border-outline-variant/40 space-y-3"
              >
                <p className="text-xs text-on-surface-variant">
                  {isBm
                    ? `Bahagi jumlah penuh ${formatRM(debt.totalAmount)} kepada ansuran sekata (tepat hingga 1 sen).`
                    : `Split total obligation of ${formatRM(debt.totalAmount)} cleanly across equal terms (exact 1-sen sum).`}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <label className="flex flex-col gap-1">
                    <span className="text-xs font-semibold text-on-surface-variant">
                      {isBm ? 'Bilangan (2–36)' : 'Terms (2–36)'}
                    </span>
                    <input
                      type="number"
                      min={2}
                      max={36}
                      value={instCount}
                      onChange={(e) =>
                        setInstCount(
                          Math.max(2, Math.min(36, Number.parseInt(e.target.value, 10) || 2)),
                        )
                      }
                      className="min-h-[44px] px-3 rounded-lg bg-surface-container-lowest border border-outline-variant/50 text-base sm:text-sm text-on-surface"
                    />
                  </label>

                  <label className="flex flex-col gap-1">
                    <span className="text-xs font-semibold text-on-surface-variant">
                      {isBm ? 'Kekerapan' : 'Frequency'}
                    </span>
                    <select
                      value={instFreq}
                      onChange={(e) => setInstFreq(e.target.value as DebtInstallmentFrequency)}
                      className="min-h-[44px] px-2.5 rounded-lg bg-surface-container-lowest border border-outline-variant/50 text-base sm:text-sm text-on-surface"
                    >
                      <option value="weekly">{isBm ? 'Mingguan' : 'Weekly'}</option>
                      <option value="biweekly">{isBm ? '2 Minggu' : 'Biweekly'}</option>
                      <option value="monthly">{isBm ? 'Bulanan' : 'Monthly'}</option>
                    </select>
                  </label>

                  <label className="flex flex-col gap-1">
                    <span className="text-xs font-semibold text-on-surface-variant">
                      {isBm ? 'Tarikh Mula' : 'Start Date'}
                    </span>
                    <input
                      type="date"
                      value={instStartDateKey}
                      onChange={(e) => setInstStartDateKey(e.target.value)}
                      required
                      className="min-h-[44px] px-2.5 rounded-lg bg-surface-container-lowest border border-outline-variant/50 text-base sm:text-sm text-on-surface"
                    />
                  </label>
                </div>

                <input
                  type="text"
                  maxLength={DEBT_FIELD_LIMITS.installmentNoteMaxLen}
                  value={instNote}
                  onChange={(e) => setInstNote(e.target.value)}
                  placeholder={isBm ? 'Nota ansuran (pilihan)' : 'Installment note (optional)'}
                  className="w-full min-h-[44px] px-3 rounded-lg bg-surface-container-lowest border border-outline-variant/50 text-base sm:text-sm text-on-surface"
                />

                <div className="flex items-center gap-2">
                  <button
                    type="submit"
                    disabled={savingInstallments}
                    className="min-h-[44px] px-4 rounded-xl bg-primary text-on-primary text-xs font-bold inline-flex items-center gap-1.5"
                  >
                    {savingInstallments && <Loader2 size={14} className="animate-spin" />}
                    <span>{isBm ? 'Simpan Jadual' : 'Save Schedule'}</span>
                  </button>
                  <button
                    type="button"
                    disabled={savingInstallments}
                    onClick={() => setInstallmentFormOpen(false)}
                    className="min-h-[44px] px-3 rounded-xl bg-surface-container-lowest border border-outline-variant/40 text-xs font-semibold text-on-surface"
                  >
                    {isBm ? 'Batal' : 'Cancel'}
                  </button>
                </div>
              </form>
            )}

            {loadingInstallments ? (
              <div className="h-16 rounded-xl bg-surface-container-low animate-pulse" />
            ) : allocatedInstallments.length === 0 ? (
              <p className="text-xs text-on-surface-variant">
                {isBm
                  ? 'Tiada jadual ansuran ditetapkan. Cipta pelan ansuran untuk menjejak tarikh bayaran berkala.'
                  : 'No installment schedule set. Create a schedule to track periodic payment dates.'}
              </p>
            ) : (
              <div className="space-y-2">
                {allocatedInstallments.map((item) => {
                  const unpaidRm = fromSen(Math.max(0, toSen(item.amount) - toSen(item.paidAmount)));
                  const itemOverdue = item.status !== 'paid' && item.dueDateKey < todayKey;
                  return (
                    <div
                      key={item.id}
                      className="rounded-xl px-3.5 py-2.5 bg-surface-container-low/75 border border-outline-variant/30 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 text-xs font-semibold flex-wrap">
                          <span className="text-on-surface">
                            #{item.sequence} · {formatShortDate(item.dueDateKey, lang)}
                          </span>
                          <span
                            className={
                              item.status === 'paid'
                                ? 'text-success'
                                : itemOverdue
                                  ? 'text-danger font-bold'
                                  : item.status === 'partial'
                                    ? 'text-warning'
                                    : 'text-on-surface-variant'
                            }
                          >
                            {item.status === 'paid'
                              ? isBm
                                ? 'Selesai'
                                : 'Paid'
                              : itemOverdue
                                ? isBm
                                  ? 'Lewat'
                                  : 'Overdue'
                                : item.status === 'partial'
                                  ? isBm
                                    ? 'Sebahagian'
                                    : 'Partial'
                                  : isBm
                                    ? 'Menunggu'
                                    : 'Upcoming'}
                          </span>
                        </div>
                        <p className="text-xs text-on-surface-variant tabular-nums">
                          {formatRM(item.paidAmount)} / {formatRM(item.amount)}
                          {item.note ? ` · ${item.note}` : ''}
                        </p>
                      </div>

                      {item.status !== 'paid' && isOpen && unpaidRm > 0 && (
                        <button
                          type="button"
                          onClick={() =>
                            onOpenRecordPayment(
                              debt,
                              Math.min(debt.remainingAmount, unpaidRm),
                            )
                          }
                          className="min-h-[38px] px-3 rounded-lg bg-primary text-on-primary text-xs font-bold shrink-0 tabular-nums"
                        >
                          {isBm ? 'Bayar' : 'Pay'} {formatRM(Math.min(debt.remainingAmount, unpaidRm))}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Financial Adjustments Section */}
          <div className="space-y-3 pt-1 border-t border-outline-variant/25">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2">
                <SlidersHorizontal size={17} className="text-primary" />
                <h3 className="text-sm font-bold text-on-surface">
                  {isBm ? 'Pelarasan Kewangan' : 'Financial Adjustments'}
                </h3>
              </div>

              {debt.status !== 'cancelled' && (
                <button
                  type="button"
                  onClick={() => setAdjFormOpen((v) => !v)}
                  className="min-h-[36px] px-3 rounded-lg bg-surface-container-low border border-outline-variant/45 text-xs font-bold text-on-surface hover:bg-surface-container inline-flex items-center gap-1"
                >
                  <Plus size={13} />
                  <span>{isBm ? 'Tambah Pelarasan' : 'Add Adjustment'}</span>
                </button>
              )}
            </div>

            {adjFormOpen && debt.status !== 'cancelled' && (
              <form
                onSubmit={handleSaveAdjustment}
                className="rounded-xl p-3.5 bg-surface-container-low border border-outline-variant/40 space-y-3"
              >
                <p className="text-xs text-on-surface-variant">
                  {isBm
                    ? 'Caj, faedah, diskaun, atau pengecualian direkodkan berasingan tanpa mengubah prinsipal atau bayaran terdahulu.'
                    : 'Fees, interest, discounts, or waivers are tracked separately without altering principal or posted payments.'}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <label className="flex flex-col gap-1">
                    <span className="text-xs font-semibold text-on-surface-variant">
                      {isBm ? 'Jenis' : 'Type'}
                    </span>
                    <select
                      value={adjKind}
                      onChange={(e) => setAdjKind(e.target.value as DebtAdjustmentKind)}
                      className="min-h-[44px] px-2.5 rounded-lg bg-surface-container-lowest border border-outline-variant/50 text-base sm:text-sm text-on-surface"
                    >
                      <option value="fee">{isBm ? 'Caj Tambahan (+)' : 'Fee (+)'}</option>
                      <option value="interest">{isBm ? 'Faedah (+)' : 'Interest (+)'}</option>
                      <option value="discount">{isBm ? 'Diskaun (-)' : 'Discount (-)'}</option>
                      <option value="waiver">{isBm ? 'Pengecualian (-)' : 'Waiver (-)'}</option>
                    </select>
                  </label>

                  <label className="flex flex-col gap-1">
                    <span className="text-xs font-semibold text-on-surface-variant">
                      {isBm ? 'Jumlah (RM)' : 'Amount (RM)'}
                    </span>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={adjAmountDraft}
                      onChange={(e) => setAdjAmountDraft(sanitizeDecimalDraft(e.target.value))}
                      placeholder="10.00"
                      required
                      className="min-h-[44px] px-3 rounded-lg bg-surface-container-lowest border border-outline-variant/50 text-base sm:text-sm tabular-nums text-on-surface"
                    />
                  </label>

                  <label className="flex flex-col gap-1">
                    <span className="text-xs font-semibold text-on-surface-variant">
                      {isBm ? 'Tarikh' : 'Effective Date'}
                    </span>
                    <input
                      type="date"
                      value={adjDateKey}
                      onChange={(e) => setAdjDateKey(e.target.value)}
                      required
                      className="min-h-[44px] px-2.5 rounded-lg bg-surface-container-lowest border border-outline-variant/50 text-base sm:text-sm text-on-surface"
                    />
                  </label>
                </div>

                <input
                  type="text"
                  maxLength={DEBT_FIELD_LIMITS.adjustmentNoteMaxLen}
                  value={adjNote}
                  onChange={(e) => setAdjNote(e.target.value)}
                  placeholder={isBm ? 'Sebab pelarasan (pilihan)' : 'Reason / note (optional)'}
                  className="w-full min-h-[44px] px-3 rounded-lg bg-surface-container-lowest border border-outline-variant/50 text-base sm:text-sm text-on-surface"
                />

                <div className="flex items-center gap-2">
                  <button
                    type="submit"
                    disabled={savingAdj}
                    className="min-h-[44px] px-4 rounded-xl bg-primary text-on-primary text-xs font-bold inline-flex items-center gap-1.5"
                  >
                    {savingAdj && <Loader2 size={14} className="animate-spin" />}
                    <span>{isBm ? 'Rekod Pelarasan' : 'Apply Adjustment'}</span>
                  </button>
                  <button
                    type="button"
                    disabled={savingAdj}
                    onClick={() => setAdjFormOpen(false)}
                    className="min-h-[44px] px-3 rounded-xl bg-surface-container-lowest border border-outline-variant/40 text-xs font-semibold text-on-surface"
                  >
                    {isBm ? 'Batal' : 'Cancel'}
                  </button>
                </div>
              </form>
            )}

            {loadingAdjustments ? (
              <div className="h-14 rounded-xl bg-surface-container-low animate-pulse" />
            ) : adjustments.length === 0 ? (
              <p className="text-xs text-on-surface-variant">
                {isBm
                  ? 'Tiada pelarasan kewangan direkodkan.'
                  : 'No fees, interest, discounts, or waivers recorded.'}
              </p>
            ) : (
              <div className="space-y-2">
                {adjustments.map((adj) => (
                  <div
                    key={adj.id}
                    className="rounded-xl px-3.5 py-2.5 bg-surface-container-low/75 border border-outline-variant/30 flex items-start justify-between gap-3"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex items-center gap-2 text-xs font-semibold flex-wrap">
                        <span
                          className={adj.signedAmount >= 0 ? 'text-danger' : 'text-success'}
                        >
                          {formatAdjKind(adj.kind)} ({adj.signedAmount >= 0 ? '+' : '-'}
                          {formatRM(Math.abs(adj.signedAmount))})
                        </span>
                        <span className="text-on-surface-variant">·</span>
                        <span className="text-on-surface-variant">
                          {formatShortDate(adj.effectiveDateKey, lang)}
                        </span>
                      </div>
                      <p className="text-xs text-on-surface-variant tabular-nums">
                        {isBm ? 'Jumlah' : 'Total'}: {formatRM(adj.totalBefore)} →{' '}
                        {formatRM(adj.totalAfter)}
                        {adj.note ? ` · ${adj.note}` : ''}
                      </p>
                    </div>
                  </div>
                ))}

                {adjHasMore && (
                  <button
                    type="button"
                    disabled={loadingMoreAdj}
                    onClick={() => void handleLoadMoreAdjustments()}
                    className="w-full min-h-[40px] rounded-xl bg-surface-container-low border border-outline-variant/40 text-xs font-semibold text-primary inline-flex items-center justify-center gap-1.5"
                  >
                    {loadingMoreAdj && <Loader2 size={14} className="animate-spin" />}
                    <span>{isBm ? 'Muat Lagi Pelarasan' : 'Load More Adjustments'}</span>
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Paginated Payment History */}
          <div className="space-y-3 pt-1 border-t border-outline-variant/25">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <History size={17} className="text-primary" />
                <h3 className="text-sm font-bold text-on-surface">
                  {isBm ? 'Sejarah Bayaran' : 'Payment History'}
                </h3>
              </div>
              <span className="text-xs text-on-surface-variant tabular-nums">
                {debt.paymentCount}{' '}
                {isBm
                  ? 'rekod aktif'
                  : debt.paymentCount === 1
                    ? 'active entry'
                    : 'active entries'}
              </span>
            </div>

            {voidTarget && (
              <div className="rounded-xl p-3.5 bg-secondary-fixed/50 border border-warning/35 space-y-2.5">
                <p className="text-xs sm:text-sm font-semibold text-on-surface">
                  {isBm
                    ? `Batalkan bayaran ${formatRM(voidTarget.amount)} dan kembalikan baki tertunggak?`
                    : `Void payment of ${formatRM(voidTarget.amount)} and restore remaining balance?`}
                </p>
                <input
                  type="text"
                  maxLength={DEBT_FIELD_LIMITS.voidReasonMaxLen}
                  value={voidReason}
                  onChange={(e) => setVoidReason(e.target.value)}
                  placeholder={isBm ? 'Sebab pembatalan (pilihan)' : 'Void reason (optional)'}
                  className="w-full min-h-[44px] px-3 rounded-lg bg-surface-container-lowest border border-outline-variant/50 text-base sm:text-sm text-on-surface"
                />
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={actionBusy}
                    onClick={handleConfirmVoid}
                    className="min-h-[44px] px-3.5 rounded-lg bg-danger text-white text-xs font-bold inline-flex items-center gap-1"
                  >
                    {actionBusy && <Loader2 size={13} className="animate-spin" />}
                    <span>{isBm ? 'Sahkan Pembatalan' : 'Confirm Void'}</span>
                  </button>
                  <button
                    type="button"
                    disabled={actionBusy}
                    onClick={() => {
                      setVoidTarget(null);
                      setVoidReason('');
                    }}
                    className="min-h-[44px] px-3.5 rounded-lg bg-surface-container-low text-xs font-semibold text-on-surface"
                  >
                    {isBm ? 'Batal' : 'Keep'}
                  </button>
                </div>
              </div>
            )}

            {loadingPayments ? (
              <div className="space-y-2 animate-pulse">
                <div className="h-16 rounded-xl bg-surface-container-low" />
                <div className="h-16 rounded-xl bg-surface-container-low" />
              </div>
            ) : historyError ? (
              <div className="rounded-xl p-3 bg-error-container/50 text-xs text-danger">
                {historyError}
              </div>
            ) : payments.length === 0 ? (
              <div className="py-6 px-4 rounded-xl bg-surface-container-low/60 border border-dashed border-outline-variant/50 text-center text-xs sm:text-sm text-on-surface-variant">
                {isBm
                  ? 'Tiada bayaran direkodkan lagi untuk rekod ini.'
                  : 'No payments have been recorded for this debt yet.'}
              </div>
            ) : (
              <div className="space-y-2">
                {payments.map((p) => {
                  const isVoided = p.status === 'voided';
                  return (
                    <div
                      key={p.id}
                      className={`rounded-xl p-3.5 border flex items-start justify-between gap-3 ${
                        isVoided
                          ? 'bg-surface-container-low/40 border-outline-variant/25 opacity-75'
                          : 'bg-surface-container-low/80 border-outline-variant/35'
                      }`}
                    >
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span
                            className={`text-sm font-bold tabular-nums ${
                              isVoided ? 'line-through text-on-surface-variant' : 'text-on-surface'
                            }`}
                          >
                            {formatRM(p.amount)}
                          </span>
                          <span className="text-xs text-on-surface-variant">·</span>
                          <span className="text-xs font-medium text-on-surface-variant">
                            {p.paymentMethod}
                          </span>
                          <span className="text-xs text-on-surface-variant">·</span>
                          <span className="text-xs text-on-surface-variant">
                            {formatShortDate(p.paidDateKey, lang)}
                          </span>
                        </div>

                        <p className="text-xs text-on-surface-variant tabular-nums">
                          {isBm ? 'Baki' : 'Balance'}: {formatRM(p.balanceBefore)} →{' '}
                          {formatRM(p.balanceAfter)}
                          {p.referenceCode ? ` · ${p.referenceCode}` : ''}
                        </p>

                        {p.note && (
                          <p className="text-xs text-on-surface break-words pt-0.5">{p.note}</p>
                        )}

                        {isVoided && (
                          <p className="text-xs font-semibold text-danger pt-0.5">
                            {isBm ? 'Dibatalkan' : 'Voided'}
                            {p.voidReason ? ` · ${p.voidReason}` : ''}
                          </p>
                        )}
                      </div>

                      {!isVoided && debt.status !== 'cancelled' && (
                        <button
                          type="button"
                          onClick={() => {
                            setVoidTarget(p);
                            setVoidReason('');
                          }}
                          className="min-h-[38px] px-2.5 rounded-lg bg-surface-container-lowest border border-outline-variant/40 text-xs font-semibold text-on-surface-variant hover:text-danger inline-flex items-center gap-1 shrink-0"
                        >
                          <RotateCcw size={12} />
                          <span>{isBm ? 'Batal' : 'Void'}</span>
                        </button>
                      )}
                      {isVoided && (
                        <span className="text-xs text-on-surface-variant shrink-0 pt-1">
                          <CheckCircle2 size={14} className="inline opacity-40" />
                        </span>
                      )}
                    </div>
                  );
                })}

                {hasMore && (
                  <button
                    type="button"
                    disabled={loadingMore}
                    onClick={handleLoadMorePayments}
                    className="w-full min-h-[44px] rounded-xl bg-surface-container-low border border-outline-variant/45 text-xs sm:text-sm font-semibold text-primary hover:bg-surface-container inline-flex items-center justify-center gap-2"
                  >
                    {loadingMore && <Loader2 size={15} className="animate-spin" />}
                    <span>{isBm ? 'Muat Lagi Sejarah' : 'Load More History'}</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Printable Receipt & Statement Modal */}
      {statementOpen && (
        <div
          className="fixed inset-0 z-[60] bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setStatementOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="debt-statement-heading"
        >
          <div
            id="debt-printable-statement"
            className="w-full max-w-xl max-h-[88dvh] overflow-y-auto rounded-2xl bg-surface-container-lowest border border-outline-variant/40 shadow-2xl p-5 space-y-4 text-on-surface"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-outline-variant/25 pb-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wide text-primary">
                  SiswaBajet · {isBm ? 'Penyata Rasmi Hutang' : 'Official Debt Statement'}
                </p>
                <h3 id="debt-statement-heading" className="text-lg font-bold mt-0.5">
                  {debt.title}
                </h3>
                <p className="text-xs text-on-surface-variant mt-0.5">
                  {accountHolderName} · {debt.counterpartyName}
                  {debt.counterpartyPhone ? ` (${debt.counterpartyPhone})` : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setStatementOpen(false)}
                aria-label={isBm ? 'Tutup Penyata' : 'Close Statement'}
                className="no-print w-10 h-10 rounded-xl bg-surface-container-low text-on-surface-variant flex items-center justify-center shrink-0"
              >
                <X size={18} />
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 rounded-xl bg-surface-container-low/80 p-3 border border-outline-variant/30 text-xs tabular-nums">
              <div>
                <span className="text-on-surface-variant block">
                  {isBm ? 'Prinsipal' : 'Principal'}
                </span>
                <strong className="text-sm">{formatRM(debt.principalAmount)}</strong>
              </div>
              <div>
                <span className="text-on-surface-variant block">
                  {isBm ? 'Caj & Pelarasan' : 'Fees & Adj'}
                </span>
                <strong className="text-sm">
                  {debt.feeAmount + netAdjustment >= 0 ? '' : '-'}
                  {formatRM(Math.abs(debt.feeAmount + netAdjustment))}
                </strong>
              </div>
              <div>
                <span className="text-on-surface-variant block">
                  {isBm ? 'Sudah Dibayar' : 'Paid'}
                </span>
                <strong className="text-sm text-success">{formatRM(debt.paidAmount)}</strong>
              </div>
              <div>
                <span className="text-on-surface-variant block">
                  {isBm ? 'Baki' : 'Remaining'}
                </span>
                <strong className="text-sm text-primary">{formatRM(debt.remainingAmount)}</strong>
              </div>
            </div>

            <div className="space-y-1.5">
              <h4 className="text-xs font-bold uppercase tracking-wide text-on-surface-variant">
                {isBm ? 'Rekod Bayaran Aktif' : 'Posted Payments'}
              </h4>
              {payments.filter((p) => p.status === 'posted').length === 0 ? (
                <p className="text-xs text-on-surface-variant">
                  {isBm ? 'Tiada bayaran aktif.' : 'No active payments recorded.'}
                </p>
              ) : (
                <div className="divide-y divide-outline-variant/25 rounded-xl border border-outline-variant/30 overflow-hidden">
                  {payments
                    .filter((p) => p.status === 'posted')
                    .map((p) => (
                      <div
                        key={p.id}
                        className="px-3 py-2 flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0">
                          <span className="font-semibold">
                            {formatShortDate(p.paidDateKey, lang)}
                          </span>{' '}
                          · {p.paymentMethod}
                          {p.referenceCode ? ` · ${p.referenceCode}` : ''}
                        </div>
                        <span className="font-bold tabular-nums shrink-0">
                          {formatRM(p.amount)}
                        </span>
                      </div>
                    ))}
                </div>
              )}
            </div>

            <p className="text-[11px] text-on-surface-variant leading-relaxed">
              {isBm
                ? 'Nota Perakaunan: Rekod prinsipal dan bayaran hutang diasingkan sepenuhnya daripada perbelanjaan & pendapatan bulanan SiswaBajet untuk mengelakkan kiraan berganda.'
                : 'Accounting Note: Debt principal and repayments are tracked separately from ordinary monthly SiswaBajet expenses and income to prevent double counting.'}
            </p>

            <div className="no-print flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-outline-variant/25">
              <button
                type="button"
                onClick={() => {
                  downloadDebtStatementHtml(
                    debt,
                    payments,
                    adjustments,
                    accountHolderName,
                    lang,
                  );
                  onShowToast(
                    isBm ? 'Penyata HTML dimuat turun!' : 'Statement HTML downloaded!',
                  );
                }}
                className="min-h-[44px] px-4 rounded-xl bg-surface-container-low border border-outline-variant/45 text-xs sm:text-sm font-semibold text-on-surface inline-flex items-center gap-1.5"
              >
                <Download size={15} />
                <span>{isBm ? 'Muat Turun HTML' : 'Download HTML'}</span>
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="min-h-[44px] px-4 rounded-xl bg-primary text-on-primary text-xs sm:text-sm font-bold inline-flex items-center gap-1.5"
              >
                <Printer size={15} />
                <span>{isBm ? 'Cetak / Simpan PDF' : 'Print / Save PDF'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
