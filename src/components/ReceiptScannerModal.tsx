import React, { useState } from 'react';
import { Loader2, ScanLine, Upload, X } from 'lucide-react';
import { aiPost } from '../aiClient';
import { fileToResizedDataUrl } from '../imageUtils';
import { t, translateCategory } from '../i18n';
import {
  dateKeyToMs,
  formatRM,
  formatShortDate,
  getMalaysiaDateParts,
  normalizeCategoryName,
  normalizePaymentMethod,
} from '../store';
import type { ExpenseCategory, Language, PaymentMethod } from '../types';
import type { SplitBillDraft } from './SplitBillWizard';

interface ScannedReceipt {
  merchant: string;
  category: ExpenseCategory;
  paymentMethod: PaymentMethod;
  subtotal: number;
  serviceCharge: number;
  sst: number;
  total: number;
  items: Array<{ name: string; amount: number }>;
  notes?: string;
}

interface ReceiptScannerModalProps {
  lang: Language;
  isOpen: boolean;
  onClose: () => void;
  onSavePersonalExpense: (payload: {
    amount: number;
    category: ExpenseCategory;
    paymentMethod: PaymentMethod;
    description: string;
    dateKey: string;
    dateMs: number;
    monthKey: string;
    dateLabel: string;
    isOneOff: boolean;
  }) => void;
  onSendToSplitWizard: (draft: SplitBillDraft) => void;
}

export const ReceiptScannerModal: React.FC<ReceiptScannerModalProps> = ({
  lang,
  isOpen,
  onClose,
  onSavePersonalExpense,
  onSendToSplitWizard,
}) => {
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [scanned, setScanned] = useState<ScannedReceipt | null>(null);

  if (!isOpen) return null;

  const analyzeImageDataUrl = async (dataUrl: string, mimeType: string) => {
    setScanning(true);
    setError(null);
    setScanned(null);
    try {
      const data = await aiPost<{ receipt?: ScannedReceipt }>('scan-receipt', {
        imageBase64: dataUrl,
        mimeType,
        lang,
      });
      if (!data.receipt) {
        throw new Error('Failed to scan receipt.');
      }
      setScanned(data.receipt);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to scan receipt.');
    } finally {
      setScanning(false);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError(lang === 'bm' ? 'Sila pilih fail gambar.' : 'Please choose an image file.');
      return;
    }
    try {
      const { dataUrl, mimeType } = await fileToResizedDataUrl(file);
      setPreviewUrl(dataUrl);
      await analyzeImageDataUrl(dataUrl, mimeType);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not read this image.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-on-background/40 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        className="w-full max-w-xl glass-card bg-surface-container-lowest/95 rounded-t-3xl sm:rounded-2xl shadow-2xl p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:pb-6 flex flex-col gap-4 max-h-[85dvh] overflow-y-auto sheet-enter"
      >
        <div className="w-10 h-1 rounded-full bg-outline-variant/50 mx-auto -mt-2 mb-0.5 sm:hidden shrink-0" />
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-primary-fixed text-on-primary-fixed-variant flex items-center justify-center shrink-0">
              <ScanLine size={20} aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2 className="text-lg font-bold text-on-surface truncate">{t(lang, 'scan_receipt')}</h2>
              <p className="text-xs text-on-surface-variant">
                {lang === 'en'
                  ? 'Upload a receipt photo to extract items, SST & service charge'
                  : 'Muat naik gambar resit untuk ekstrak item, SST & caj perkhidmatan'}
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label={lang === 'en' ? 'Close' : 'Tutup'}
            onClick={onClose}
            className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-full bg-surface-container-low flex items-center justify-center text-on-surface-variant hover:bg-surface-container shrink-0"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <label className="w-full min-h-[52px] px-4 rounded-xl border-2 border-dashed border-primary/40 bg-primary-fixed/15 hover:bg-primary-fixed/25 flex items-center justify-center gap-2 cursor-pointer text-sm font-semibold text-primary transition-colors">
          <Upload size={18} aria-hidden="true" />
          <span>{lang === 'en' ? 'Upload Receipt Image' : 'Muat Naik Gambar Resit'}</span>
          <input type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
        </label>

        {previewUrl && (
          <div className="max-h-44 overflow-hidden rounded-xl border border-outline-variant/40 bg-surface-container-low flex justify-center p-2">
            <img
              src={previewUrl}
              alt="Uploaded receipt preview"
              className="max-h-40 object-contain rounded-lg"
            />
          </div>
        )}

        {scanning && (
          <div className="py-6 flex items-center justify-center gap-2 text-sm font-semibold text-primary">
            <Loader2 size={18} className="animate-spin" aria-hidden="true" />
            <span>
              {lang === 'en'
                ? 'Reading receipt with Gemini AI...'
                : 'Membaca resit dengan Gemini AI...'}
            </span>
          </div>
        )}

        {error && (
          <div className="p-3.5 rounded-xl bg-error-container text-on-error-container text-xs font-medium">
            {error}
          </div>
        )}

        {scanned && (
          <div className="rounded-xl bg-surface-container-low/80 border border-outline-variant/40 p-4 flex flex-col gap-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-base font-bold text-on-surface">{scanned.merchant}</h3>
                <p className="text-xs text-on-surface-variant">
                  {translateCategory(lang, normalizeCategoryName(scanned.category))} ·{' '}
                  {normalizePaymentMethod(scanned.paymentMethod)}
                </p>
              </div>
              <span className="text-xl font-bold text-primary tabular-nums">
                {formatRM(scanned.total)}
              </span>
            </div>

            {scanned.items?.length > 0 && (
              <div className="border-t border-outline-variant/30 pt-2 space-y-1 text-xs">
                {scanned.items.map((item, i) => (
                  <div key={i} className="flex justify-between text-on-surface-variant">
                    <span>{item.name}</span>
                    <span className="tabular-nums">{formatRM(item.amount)}</span>
                  </div>
                ))}
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => {
                  const today = getMalaysiaDateParts();
                  onSavePersonalExpense({
                    amount: scanned.total,
                    category: normalizeCategoryName(scanned.category || 'Makan'),
                    paymentMethod: normalizePaymentMethod(scanned.paymentMethod || 'DuitNow'),
                    description: scanned.merchant,
                    dateKey: today.dateKey,
                    dateMs: dateKeyToMs(today.dateKey),
                    monthKey: today.monthKey,
                    dateLabel: formatShortDate(today.dateKey, lang),
                    isOneOff: false,
                  });
                  onClose();
                }}
                className="flex-1 min-h-[48px] px-4 rounded-xl bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container"
              >
                {lang === 'en' ? 'Save as Personal Expense' : 'Simpan Sebagai Belanja Peribadi'}
              </button>
              <button
                type="button"
                onClick={() => {
                  onSendToSplitWizard({
                    title: scanned.merchant,
                    subtotal: scanned.subtotal || scanned.total,
                    serviceCharge: scanned.serviceCharge > 0,
                    sst: scanned.sst > 0,
                    items: (scanned.items ?? []).map((it, idx) => ({
                      id: `scan-${idx}`,
                      name: it.name,
                      amount: it.amount,
                      assignedTo: [],
                    })),
                  });
                  onClose();
                }}
                className="flex-1 min-h-[48px] px-4 rounded-xl bg-surface-container-lowest border border-primary text-primary text-xs font-semibold hover:bg-primary-fixed/30"
              >
                {lang === 'en' ? 'Split with Housemates' : 'Bahagi Bersama Rakan Serumah'}
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
