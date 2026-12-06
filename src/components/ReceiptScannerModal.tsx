import React, { useState } from 'react';
import { t, translateCategory } from '../i18n';
import { formatRM } from '../store';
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
      const res = await fetch('/api/ai/scan-receipt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: dataUrl,
          mimeType,
          lang,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to scan receipt.');
      }
      setScanned(data.receipt as ScannedReceipt);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to scan receipt.');
    } finally {
      setScanning(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      if (result) {
        setPreviewUrl(result);
        analyzeImageDataUrl(result, file.type || 'image/jpeg');
      }
    };
    reader.readAsDataURL(file);
  };

  // Generates a crisp realistic Malaysian restaurant receipt image on an offscreen canvas so the user can test OCR with one click!
  const handleTrySampleReceipt = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 480;
    canvas.height = 560;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#111827';
    ctx.font = 'bold 22px monospace';
    ctx.fillText('RESTORAN TOMYAM SEKSYEN 7', 55, 60);
    ctx.font = '15px monospace';
    ctx.fillText('Shah Alam, Selangor', 150, 88);
    ctx.fillText('----------------------------------------', 35, 118);
    ctx.fillText('1x Tomyam Campur           RM 28.00', 45, 160);
    ctx.fillText('1x Siakap Stim Limau       RM 36.00', 45, 195);
    ctx.fillText('2x Telur Dadar             RM 10.00', 45, 230);
    ctx.fillText('4x Teh O Ais               RM  8.00', 45, 265);
    ctx.fillText('----------------------------------------', 35, 300);
    ctx.fillText('Subtotal                   RM 82.00', 45, 338);
    ctx.fillText('Service Charge (10%)       RM  8.20', 45, 372);
    ctx.fillText('SST (6%)                   RM  5.41', 45, 406);
    ctx.fillText('Rounding                   -RM 0.01', 45, 440);
    ctx.font = 'bold 20px monospace';
    ctx.fillText('TOTAL (DuitNow QR)         RM 95.60', 45, 488);

    const dataUrl = canvas.toDataURL('image/png');
    setPreviewUrl(dataUrl);
    analyzeImageDataUrl(dataUrl, 'image/png');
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
        className="w-full max-w-xl glass-card bg-surface-container-lowest/95 rounded-2xl shadow-2xl p-6 flex flex-col gap-4 my-auto"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-primary-fixed text-on-primary-fixed-variant flex items-center justify-center">
              <span className="material-symbols-outlined">document_scanner</span>
            </div>
            <div>
              <h2 className="text-lg font-bold text-on-surface">{t(lang, 'scan_receipt')}</h2>
              <p className="text-xs text-on-surface-variant">
                {lang === 'en'
                  ? 'Upload a receipt photo to extract items, SST & service charge'
                  : 'Muat naik gambar resit untuk ekstrak item, SST & caj perkhidmatan'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-10 h-10 rounded-full bg-surface-container-low flex items-center justify-center text-on-surface-variant hover:bg-surface-container"
          >
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        {/* Upload / Sample Controls */}
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex-1 min-w-[200px] min-h-[48px] px-4 rounded-xl border-2 border-dashed border-primary/40 bg-primary-fixed/15 hover:bg-primary-fixed/25 flex items-center justify-center gap-2 cursor-pointer text-sm font-semibold text-primary transition-colors">
            <span className="material-symbols-outlined text-[20px]">upload_file</span>
            <span>{lang === 'en' ? 'Upload Receipt Image' : 'Muat Naik Gambar Resit'}</span>
            <input type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
          </label>
          <button
            type="button"
            onClick={handleTrySampleReceipt}
            className="min-h-[48px] px-4 rounded-xl bg-surface-container-low hover:bg-surface-container text-xs font-semibold text-on-surface whitespace-nowrap"
          >
            {lang === 'en' ? 'Try Sample Mamak Receipt' : 'Cuba Contoh Resit Mamak'}
          </button>
        </div>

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
            <span className="material-symbols-outlined animate-spin">progress_activity</span>
            <span>
              {lang === 'en' ? 'Reading receipt with Gemini AI...' : 'Membaca resit dengan Gemini AI...'}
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
                  {translateCategory(lang, scanned.category)} · {scanned.paymentMethod}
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

            <div className="border-t border-outline-variant/30 pt-2 flex flex-wrap gap-4 text-xs text-on-surface-variant tabular-nums">
              <span>Subtotal: {formatRM(scanned.subtotal)}</span>
              <span>Service: {formatRM(scanned.serviceCharge)}</span>
              <span>SST: {formatRM(scanned.sst)}</span>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => {
                  onSavePersonalExpense({
                    amount: scanned.total,
                    category: scanned.category || 'Food & Drink',
                    paymentMethod: scanned.paymentMethod || 'DuitNow QR',
                    description: scanned.merchant,
                    isOneOff: false,
                  });
                  onClose();
                }}
                className="flex-1 min-h-[42px] px-4 rounded-xl bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container"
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
                className="flex-1 min-h-[42px] px-4 rounded-xl bg-surface-container-lowest border border-primary text-primary text-xs font-semibold hover:bg-primary-fixed/30"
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
