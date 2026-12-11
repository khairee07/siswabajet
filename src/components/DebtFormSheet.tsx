import React, { useEffect, useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, Loader2, X } from 'lucide-react';
import {
  DEBT_FIELD_LIMITS,
  DebtValidationError,
  fromSen,
  toSen,
  type CreateDebtInput,
  type DebtDirection,
  type DebtRecord,
  type UpdateDebtDetailsInput,
} from '../debt';
import { formatRM, getMalaysiaDateParts, sanitizeDecimalDraft } from '../store';
import type { Language } from '../types';

interface DebtFormSheetProps {
  lang: Language;
  isOpen: boolean;
  editingDebt?: DebtRecord | null;
  prefillDirection?: DebtDirection;
  prefillCounterpartyName?: string;
  prefillCounterpartyPhone?: string;
  recentCounterparties?: Array<{ name: string; phone: string }>;
  onClose: () => void;
  onCreate: (input: CreateDebtInput) => Promise<void>;
  onUpdateDetails: (debtId: string, input: UpdateDebtDetailsInput) => Promise<void>;
}

export const DebtFormSheet: React.FC<DebtFormSheetProps> = ({
  lang,
  isOpen,
  editingDebt,
  prefillDirection = 'owed',
  prefillCounterpartyName = '',
  prefillCounterpartyPhone = '',
  recentCounterparties = [],
  onClose,
  onCreate,
  onUpdateDetails,
}) => {
  const isBm = lang === 'bm';
  const isEditMode = Boolean(editingDebt);

  const [direction, setDirection] = useState<DebtDirection>('owed');
  const [counterpartyName, setCounterpartyName] = useState('');
  const [counterpartyPhone, setCounterpartyPhone] = useState('');
  const [title, setTitle] = useState('');
  const [principalDraft, setPrincipalDraft] = useState('');
  const [feeDraft, setFeeDraft] = useState('');
  const [showFeeInput, setShowFeeInput] = useState(false);
  const [createdDateKey, setCreatedDateKey] = useState(() => getMalaysiaDateParts().dateKey);
  const [dueDateKey, setDueDateKey] = useState('');
  const [notes, setNotes] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    if (editingDebt) {
      setDirection(editingDebt.direction);
      setCounterpartyName(editingDebt.counterpartyName);
      setCounterpartyPhone(editingDebt.counterpartyPhone);
      setTitle(editingDebt.title);
      setPrincipalDraft(editingDebt.principalAmount.toFixed(2));
      setFeeDraft(editingDebt.feeAmount > 0 ? editingDebt.feeAmount.toFixed(2) : '');
      setShowFeeInput(editingDebt.feeAmount > 0);
      setCreatedDateKey(editingDebt.createdDateKey);
      setDueDateKey(editingDebt.dueDateKey);
      setNotes(editingDebt.notes);
    } else {
      setDirection(prefillDirection);
      setCounterpartyName(prefillCounterpartyName);
      setCounterpartyPhone(prefillCounterpartyPhone);
      setTitle('');
      setPrincipalDraft('');
      setFeeDraft('');
      setShowFeeInput(false);
      setCreatedDateKey(getMalaysiaDateParts().dateKey);
      setDueDateKey('');
      setNotes('');
    }
    setErrorMsg(null);
    setIsSaving(false);
  }, [
    isOpen,
    editingDebt,
    prefillDirection,
    prefillCounterpartyName,
    prefillCounterpartyPhone,
  ]);

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSaving) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [isOpen, isSaving, onClose]);

  if (!isOpen) return null;

  const parsedPrincipal = principalDraft.trim() ? Number.parseFloat(principalDraft) : 0;
  const parsedFee = feeDraft.trim() ? Number.parseFloat(feeDraft) : 0;
  const previewTotal =
    Number.isFinite(parsedPrincipal) && parsedPrincipal > 0 && Number.isFinite(parsedFee) && parsedFee >= 0
      ? fromSen(toSen(parsedPrincipal) + toSen(parsedFee))
      : 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSaving) return;
    setErrorMsg(null);

    if (!counterpartyName.trim()) {
      setErrorMsg(isBm ? 'Sila masukkan nama orang.' : 'Please enter the person’s name.');
      return;
    }
    if (!title.trim()) {
      setErrorMsg(isBm ? 'Sila masukkan tajuk atau sebab rekod.' : 'Please enter a title or reason.');
      return;
    }

    if (isEditMode && editingDebt) {
      setIsSaving(true);
      try {
        await onUpdateDetails(editingDebt.id, {
          counterpartyName: counterpartyName.trim(),
          counterpartyPhone: counterpartyPhone.trim(),
          title: title.trim(),
          notes: notes.trim(),
          dueDateKey: dueDateKey.trim(),
        });
        onClose();
      } catch (err) {
        setErrorMsg(
          err instanceof Error
            ? err.message
            : isBm
              ? 'Gagal mengemaskini rekod.'
              : 'Failed to update record.',
        );
      } finally {
        setIsSaving(false);
      }
      return;
    }

    if (!principalDraft.trim() || !/^\d+(\.\d{1,2})?$/.test(principalDraft.trim())) {
      setErrorMsg(
        isBm
          ? 'Masukkan jumlah utama yang sah (maksimum 2 titik perpuluhan).'
          : 'Enter a valid principal amount (up to 2 decimal places).',
      );
      return;
    }
    const principalNum = Number.parseFloat(principalDraft.trim());
    if (!Number.isFinite(principalNum) || principalNum <= 0) {
      setErrorMsg(
        isBm
          ? 'Jumlah utama mestilah lebih daripada RM 0.00.'
          : 'Principal amount must be greater than RM 0.00.',
      );
      return;
    }
    if (principalNum > DEBT_FIELD_LIMITS.maxPrincipalRm) {
      setErrorMsg(
        isBm
          ? `Jumlah maksimum ialah ${formatRM(DEBT_FIELD_LIMITS.maxPrincipalRm)}.`
          : `Maximum principal is ${formatRM(DEBT_FIELD_LIMITS.maxPrincipalRm)}.`,
      );
      return;
    }

    let feeNum = 0;
    if (feeDraft.trim()) {
      if (!/^\d+(\.\d{1,2})?$/.test(feeDraft.trim())) {
        setErrorMsg(
          isBm
            ? 'Masukkan caj tambahan yang sah (maksimum 2 titik perpuluhan).'
            : 'Enter a valid fee amount (up to 2 decimal places).',
        );
        return;
      }
      feeNum = Number.parseFloat(feeDraft.trim());
      if (!Number.isFinite(feeNum) || feeNum < 0 || feeNum > DEBT_FIELD_LIMITS.maxFeeRm) {
        setErrorMsg(
          isBm ? 'Caj tambahan di luar had yang dibenarkan.' : 'Fee amount is out of range.',
        );
        return;
      }
    }

    setIsSaving(true);
    try {
      await onCreate({
        direction,
        counterpartyName: counterpartyName.trim(),
        counterpartyPhone: counterpartyPhone.trim(),
        title: title.trim(),
        notes: notes.trim(),
        principalAmount: principalNum,
        feeAmount: feeNum,
        createdDateKey,
        dueDateKey: dueDateKey.trim(),
      });
      onClose();
    } catch (err) {
      if (err instanceof DebtValidationError) {
        setErrorMsg(err.message);
      } else {
        setErrorMsg(
          err instanceof Error
            ? err.message
            : isBm
              ? 'Gagal menyimpan rekod hutang.'
              : 'Failed to save debt record.',
        );
      }
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={() => {
        if (!isSaving) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="debt-form-title"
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
            <h2 id="debt-form-title" className="text-lg font-bold text-on-surface truncate">
              {isEditMode
                ? isBm
                  ? 'Edit Butiran Rekod'
                  : 'Edit Record Details'
                : isBm
                  ? 'Rekod Hutang / Pinjaman Baru'
                  : 'New Debt / Lending Record'}
            </h2>
            <p className="text-xs text-on-surface-variant mt-0.5 truncate">
              {isEditMode
                ? isBm
                  ? 'Jumlah asal dikekalkan untuk integriti sejarah bayaran.'
                  : 'Principal & paid totals stay locked to preserve payment history.'
                : isBm
                  ? 'Asingkan rekod Saya Berhutang dan Orang Hutang Saya.'
                  : 'Separate what you owe from what others owe you.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSaving}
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
          {/* Direction Selector */}
          {!isEditMode && (
            <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-surface-container-low border border-outline-variant/30">
              <button
                type="button"
                onClick={() => setDirection('owed')}
                className={`min-h-[44px] px-3 rounded-lg text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-all whitespace-nowrap ${
                  direction === 'owed'
                    ? 'bg-danger text-white shadow-sm'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                <ArrowUpRight size={16} />
                <span>{isBm ? 'Saya Berhutang' : 'I Owe'}</span>
              </button>
              <button
                type="button"
                onClick={() => setDirection('lent')}
                className={`min-h-[44px] px-3 rounded-lg text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-all whitespace-nowrap ${
                  direction === 'lent'
                    ? 'bg-success text-white shadow-sm'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                <ArrowDownLeft size={16} />
                <span>{isBm ? 'Orang Hutang Saya' : 'Owed to Me'}</span>
              </button>
            </div>
          )}

          {/* Counterparty Quick Select (helpful when adding multiple debts for one person) */}
          {!isEditMode && recentCounterparties.length > 0 && (
            <div className="flex flex-col gap-1.5">
              <span className="text-xs font-semibold text-on-surface-variant">
                {isBm ? 'Pilih cepat nama sedia ada' : 'Quick-select existing person'}
              </span>
              <div className="flex items-center gap-2 overflow-x-auto scrollbar-hide pb-0.5">
                {recentCounterparties.slice(0, 8).map((person) => {
                  const selected =
                    counterpartyName.trim().toLowerCase() === person.name.trim().toLowerCase();
                  return (
                    <button
                      key={person.name}
                      type="button"
                      onClick={() => {
                        setCounterpartyName(person.name);
                        if (person.phone) setCounterpartyPhone(person.phone);
                      }}
                      className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 border transition-colors ${
                        selected
                          ? 'bg-primary text-on-primary border-primary'
                          : 'bg-surface-container-low text-on-surface border-outline-variant/40 hover:bg-surface-container'
                      }`}
                    >
                      {person.name}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Person Name & Phone */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="flex flex-col gap-1.5 min-w-0">
              <span className="text-xs font-semibold text-on-surface-variant">
                {direction === 'owed'
                  ? isBm
                    ? 'Nama Pemberi Pinjam *'
                    : 'Person You Owe *'
                  : isBm
                    ? 'Nama Peminjam *'
                    : 'Person Who Owes You *'}
              </span>
              <input
                type="text"
                maxLength={DEBT_FIELD_LIMITS.counterpartyNameMaxLen}
                value={counterpartyName}
                onChange={(e) => setCounterpartyName(e.target.value)}
                placeholder={isBm ? 'cth. Aiman Hakim' : 'e.g. Aiman Hakim'}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-surface-container-low border border-outline-variant/50 text-base text-on-surface placeholder:text-on-surface-variant/60 focus:outline-none focus:border-primary"
                required
              />
            </label>

            <label className="flex flex-col gap-1.5 min-w-0">
              <span className="text-xs font-semibold text-on-surface-variant">
                {isBm ? 'No. Telefon / DuitNow (Pilihan)' : 'Phone / DuitNow (Optional)'}
              </span>
              <input
                type="tel"
                maxLength={DEBT_FIELD_LIMITS.counterpartyPhoneMaxLen}
                value={counterpartyPhone}
                onChange={(e) => setCounterpartyPhone(e.target.value)}
                placeholder="012-3456789"
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-surface-container-low border border-outline-variant/50 text-base text-on-surface placeholder:text-on-surface-variant/60 focus:outline-none focus:border-primary"
              />
            </label>
          </div>

          {/* Title */}
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-on-surface-variant">
              {isBm ? 'Tajuk / Tujuan *' : 'Title / Reason *'}
            </span>
            <input
              type="text"
              maxLength={DEBT_FIELD_LIMITS.titleMaxLen}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={isBm ? 'cth. Kongsi buku kolej & makan' : 'e.g. Printing books & dinner share'}
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-surface-container-low border border-outline-variant/50 text-base text-on-surface placeholder:text-on-surface-variant/60 focus:outline-none focus:border-primary"
              required
            />
          </label>

          {/* Amount (Create Mode Only) */}
          {!isEditMode && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="debt-principal-input" className="text-xs font-semibold text-on-surface-variant">
                  {isBm ? 'Jumlah (RM) *' : 'Amount (RM) *'}
                </label>
                {!showFeeInput && (
                  <button
                    type="button"
                    onClick={() => setShowFeeInput(true)}
                    className="text-xs font-semibold text-primary hover:underline"
                  >
                    {isBm ? '+ Tambah caj/faedah pilihan' : '+ Optional fee/charge'}
                  </button>
                )}
              </div>

              <div className="relative flex items-center">
                <span className="absolute left-3.5 text-base font-bold text-on-surface-variant">RM</span>
                <input
                  id="debt-principal-input"
                  type="text"
                  inputMode="decimal"
                  value={principalDraft}
                  onChange={(e) => setPrincipalDraft(sanitizeDecimalDraft(e.target.value))}
                  placeholder="0.00"
                  className="w-full min-h-[52px] pl-12 pr-4 rounded-xl bg-surface-container-low border border-outline-variant/50 text-2xl font-bold tabular-nums text-on-surface placeholder:text-on-surface-variant/50 focus:outline-none focus:border-primary"
                  required
                />
              </div>

              {showFeeInput && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <label className="flex flex-col gap-1">
                    <span className="text-xs font-semibold text-on-surface-variant">
                      {isBm ? 'Caj / Faedah (RM)' : 'Fee / Charge (RM)'}
                    </span>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={feeDraft}
                      onChange={(e) => setFeeDraft(sanitizeDecimalDraft(e.target.value))}
                      placeholder="0.00"
                      className="w-full min-h-[44px] px-3.5 rounded-xl bg-surface-container-low border border-outline-variant/50 text-base font-semibold tabular-nums text-on-surface focus:outline-none focus:border-primary"
                    />
                  </label>
                  <div className="flex flex-col justify-end pb-1">
                    <span className="text-xs text-on-surface-variant">
                      {isBm ? 'Jumlah keseluruhan' : 'Total obligation'}
                    </span>
                    <span className="text-base font-bold text-on-surface tabular-nums">
                      {formatRM(previewTotal)}
                    </span>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Dates */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {!isEditMode && (
              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-semibold text-on-surface-variant">
                  {isBm ? 'Tarikh Rekod' : 'Record Date'}
                </span>
                <input
                  type="date"
                  value={createdDateKey}
                  onChange={(e) => setCreatedDateKey(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-surface-container-low border border-outline-variant/50 text-base text-on-surface focus:outline-none focus:border-primary"
                  required
                />
              </label>
            )}

            <label className={`flex flex-col gap-1.5 ${isEditMode ? 'sm:col-span-2' : ''}`}>
              <span className="text-xs font-semibold text-on-surface-variant">
                {isBm ? 'Tarikh Akhir (Pilihan)' : 'Due Date (Optional)'}
              </span>
              <input
                type="date"
                value={dueDateKey}
                onChange={(e) => setDueDateKey(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-surface-container-low border border-outline-variant/50 text-base text-on-surface focus:outline-none focus:border-primary"
              />
            </label>
          </div>

          {/* Notes */}
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-on-surface-variant">
              {isBm ? 'Nota Tambahan (Pilihan)' : 'Notes (Optional)'}
            </span>
            <textarea
              rows={2}
              maxLength={DEBT_FIELD_LIMITS.notesMaxLen}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={isBm ? 'cth. Bayar separuh selepas PTPTN masuk' : 'e.g. Pay half once PTPTN arrives'}
              className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container-low border border-outline-variant/50 text-base text-on-surface placeholder:text-on-surface-variant/60 focus:outline-none focus:border-primary resize-none"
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
              disabled={isSaving}
              onClick={onClose}
              className="min-h-[48px] px-4 rounded-xl bg-surface-container-low border border-outline-variant/50 text-sm font-semibold text-on-surface hover:bg-surface-container transition-colors"
            >
              {isBm ? 'Batal' : 'Cancel'}
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="flex-1 min-h-[48px] px-5 rounded-xl bg-primary text-on-primary text-sm font-bold hover:bg-primary-container disabled:opacity-60 inline-flex items-center justify-center gap-2 shadow-sm transition-all"
            >
              {isSaving && <Loader2 size={17} className="animate-spin" />}
              <span>
                {isEditMode
                  ? isBm
                    ? 'Simpan Perubahan'
                    : 'Save Changes'
                  : isBm
                    ? 'Simpan Rekod'
                    : 'Save Record'}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
