import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Database,
  FileText,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { SUPPORT_EMAIL } from '../store';
import type { Language } from '../types';

export type LegalTab = 'privacy' | 'terms';

interface LegalDocsViewProps {
  lang: Language;
  initialTab?: LegalTab;
  variant?: 'page' | 'modal';
  onToggleLang?: () => void;
  onClose: () => void;
}

export const LegalDocsView: React.FC<LegalDocsViewProps> = ({
  lang,
  initialTab = 'privacy',
  variant = 'page',
  onToggleLang,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<LegalTab>(initialTab);
  const modalBodyRef = useRef<HTMLDivElement | null>(null);

  const isBm = lang === 'bm';
  const lastUpdated = '7 Disember 2026';
  const lastUpdatedEn = 'December 7, 2026';

  useEffect(() => {
    if (variant !== 'modal') return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [variant, onClose]);

  useEffect(() => {
    if (modalBodyRef.current) {
      modalBodyRef.current.scrollTop = 0;
    } else if (variant === 'page') {
      window.scrollTo({ top: 0 });
    }
  }, [activeTab, variant]);

  const headerAndTabs = (
    <div className="flex flex-col gap-4 shrink-0">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3.5 border-b border-outline-variant/30">
        <div className="flex items-center gap-3 min-w-0">
          {variant === 'page' && (
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-3.5 rounded-xl bg-surface-container-low hover:bg-surface-container text-on-surface text-xs font-semibold inline-flex items-center gap-1.5 transition-colors shrink-0"
            >
              <ArrowLeft size={15} />
              <span>{isBm ? 'Kembali ke Log Masuk' : 'Back to Sign In'}</span>
            </button>
          )}
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-primary-fixed text-on-primary-fixed-variant flex items-center justify-center shrink-0">
              <ShieldCheck size={18} />
            </div>
            <div className="min-w-0">
              <h1 className="text-base sm:text-xl font-bold text-on-surface leading-tight break-words">
                {activeTab === 'privacy'
                  ? isBm
                    ? 'Dasar Privasi SiswaBajet'
                    : 'SiswaBajet Privacy Policy'
                  : isBm
                    ? 'Terma Penggunaan SiswaBajet'
                    : 'SiswaBajet Terms of Use'}
              </h1>
              <p className="text-[11px] text-on-surface-variant">
                {isBm
                  ? `Dikemaskini: ${lastUpdated}`
                  : `Last updated: ${lastUpdatedEn}`}
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {onToggleLang && (
            <button
              type="button"
              aria-label="Switch language"
              onClick={onToggleLang}
              className="min-h-[40px] px-3 rounded-full bg-surface-container-low border border-outline-variant/50 flex items-center gap-1 text-xs font-semibold text-on-surface hover:bg-surface-container transition-colors"
            >
              <span className={lang === 'bm' ? 'text-primary font-bold' : 'text-on-surface-variant'}>
                BM
              </span>
              <span className="text-outline-variant">|</span>
              <span className={lang === 'en' ? 'text-primary font-bold' : 'text-on-surface-variant'}>
                EN
              </span>
            </button>
          )}
          {variant === 'modal' && (
            <button
              type="button"
              aria-label={isBm ? 'Tutup' : 'Close'}
              onClick={onClose}
              className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-full bg-surface-container-low hover:bg-surface-container flex items-center justify-center text-on-surface"
            >
              <X size={17} />
            </button>
          )}
        </div>
      </div>

      {/* Tab Switcher: Privacy Policy vs Terms */}
      <div
        role="tablist"
        aria-label={isBm ? 'Dokumen undang-undang' : 'Legal documents'}
        className="p-1 rounded-xl bg-surface-container-low border border-outline-variant/40 grid grid-cols-2 gap-1"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'privacy'}
          onClick={() => setActiveTab('privacy')}
          className={`min-h-[44px] px-3 rounded-lg text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-all ${
            activeTab === 'privacy'
              ? 'bg-surface-container-lowest text-primary shadow-sm'
              : 'text-on-surface-variant hover:text-on-surface'
          }`}
        >
          <Lock size={14} className="shrink-0" />
          <span>{isBm ? 'Dasar Privasi' : 'Privacy Policy'}</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'terms'}
          onClick={() => setActiveTab('terms')}
          className={`min-h-[44px] px-3 rounded-lg text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-all ${
            activeTab === 'terms'
              ? 'bg-surface-container-lowest text-primary shadow-sm'
              : 'text-on-surface-variant hover:text-on-surface'
          }`}
        >
          <FileText size={14} className="shrink-0" />
          <span>{isBm ? 'Terma Penggunaan' : 'Terms of Use'}</span>
        </button>
      </div>
    </div>
  );

  const documentSections =
    activeTab === 'privacy' ? (
      <div className="space-y-4 text-sm text-on-surface leading-relaxed">
        <p className="text-xs sm:text-sm text-on-surface-variant">
          {isBm
            ? 'SiswaBajet direka untuk membantu pelajar universiti Malaysia mengurus elaun dan bil rumah sewa secara peribadi. Kami tidak menjual data anda, tidak memaparkan iklan, dan tidak menggunakan sebarang penjejak atau analitik pihak ketiga.'
            : 'SiswaBajet is built to help Malaysian university students manage allowances and housemate bills privately. We never sell your data, show ads, or run third-party analytics or tracking SDKs.'}
        </p>

        {/* Firebase Storage Section */}
        <section className="rounded-xl bg-surface-container-low/80 border border-outline-variant/40 p-4 space-y-2.5">
          <div className="flex items-center gap-2 text-primary font-bold text-sm">
            <Database size={16} className="shrink-0" />
            <h2>
              {isBm
                ? '1. Apa yang disimpan dalam Firebase (Auth & Cloud Firestore)'
                : '1. What is stored in Firebase (Auth & Cloud Firestore)'}
            </h2>
          </div>
          <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm text-on-surface-variant">
            <li>
              <strong className="text-on-surface">
                {isBm ? 'Pengesahan Akaun (Firebase Auth):' : 'Account Sign-In (Firebase Auth):'}
              </strong>{' '}
              {isBm
                ? 'Nama paparan, alamat emel, dan pengecam pengguna (UID) untuk log masuk emel atau Google anda.'
                : 'Your display name, email address, and unique user ID (UID) for email/password or Google Sign-In.'}
            </li>
            <li>
              <strong className="text-on-surface">
                {isBm ? 'Rekod Bajet & Profil (Cloud Firestore):' : 'Budget & Profile Records (Cloud Firestore):'}
              </strong>{' '}
              {isBm
                ? 'Nama kampus, tetapan bahasa/tema, hari gaji & mod kitaran bajet, sumber pendapatan (PTPTN/JPA/MARA/elaun), perbelanjaan (nota, jumlah RM, kategori, kaedah bayaran, tarikh), komitmen tetap, jadual berulang, had kategori, sasaran simpanan, dan tip AI yang disimpan.'
                : 'Your campus name, language/theme preferences, payday & budget cycle settings, income sources (PTPTN/JPA/MARA/allowance), expenses (note, RM amount, category, payment method, date), fixed commitments, recurring schedules, category limits, savings goals, and saved AI tips.'}
            </li>
            <li>
              <strong className="text-on-surface">
                {isBm ? 'Kumpulan Kongsi Bil:' : 'Split-Bill Groups:'}
              </strong>{' '}
              {isBm
                ? 'Nama kumpulan, lokasi, nama ahli rumah sewa, nombor telefon DuitNow pilihan (+60), bil kongsi, dan status bayaran.'
                : 'Group names, locations, housemate names, optional DuitNow phone numbers (+60), split bills, and settlement statuses.'}
            </li>
            <li>
              <strong className="text-on-surface">
                {isBm ? 'Kawalan Akses:' : 'Access Protection:'}
              </strong>{' '}
              {isBm
                ? 'Semua dokumen dilindungi peraturan keselamatan Firestore supaya hanya akaun anda yang log masuk boleh membaca atau mengubah data anda.'
                : 'Every document is protected by strict Firebase Security Rules so only your authenticated account can read or write your data.'}
            </li>
          </ul>
        </section>

        {/* Gemini AI Section */}
        <section className="rounded-xl bg-surface-container-low/80 border border-outline-variant/40 p-4 space-y-2.5">
          <div className="flex items-center gap-2 text-primary font-bold text-sm">
            <Sparkles size={16} className="shrink-0" />
            <h2>
              {isBm
                ? '2. Apa yang dihantar kepada Google Gemini AI'
                : '2. What is sent to Google Gemini AI'}
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-on-surface-variant">
            {isBm
              ? 'Ciri AI adalah pilihan sepenuhnya. Tiada data dihantar ke Gemini kecuali apabila anda menekan butang "Jana Tip AI", "Tanya Pembantu AI", atau "Imbas Resit":'
              : 'AI features are strictly optional. Nothing is sent to Gemini unless you actively tap "Generate AI Tips", "Ask AI Assistant", or "Scan Receipt":'}
          </p>
          <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm text-on-surface-variant">
            <li>
              <strong className="text-on-surface">
                {isBm ? 'Pembantu AI & Tip Pintar:' : 'AI Assistant & Smart Tips:'}
              </strong>{' '}
              {isBm
                ? 'Hanya ringkasan angka bajet anda (pendapatan bulanan, komitmen, sasaran simpanan, jumlah belanja, baki selamat harian, jumlah kategori, ringkasan belanja terkini, dan soalan chat anda) dihantar melalui sambungan HTTPS yang disahkan token Firebase.'
                : 'Only your aggregated budget numbers (monthly income, commitments, savings goal, total spent, daily safe-to-spend, category totals, recent expense summaries, and your chat prompt) are sent over HTTPS with your verified Firebase token.'}
            </li>
            <li>
              <strong className="text-on-surface">
                {isBm ? 'Imbas Resit:' : 'Receipt Scanner:'}
              </strong>{' '}
              {isBm
                ? 'Hanya gambar resit yang anda pilih untuk diimbas dihantar bagi mengekstrak nama kedai, item, caj perkhidmatan, SST, dan jumlah.'
                : 'Only the receipt image you choose to scan is sent to extract merchant name, line items, service charge, SST, and total.'}
            </li>
            <li>
              <strong className="text-on-surface">
                {isBm ? 'Tidak pernah dihantar ke Gemini:' : 'Never sent to Gemini:'}
              </strong>{' '}
              {isBm
                ? 'Alamat emel akaun, kata laluan, ID pengguna mentah, atau nombor telefon rakan serumah anda tidak dihantar dalam permintaan AI.'
                : 'Your account email, password, or housemate phone numbers are never included in AI requests.'}
            </li>
          </ul>
        </section>

        {/* Local Storage & Zero Tracking */}
        <section className="rounded-xl bg-surface-container-low/80 border border-outline-variant/40 p-4 space-y-2">
          <h2 className="font-bold text-sm text-on-surface">
            {isBm
              ? '3. Storan Pelayar Tempatan & Tiada Penjejakan'
              : '3. Local Browser Storage & Zero Tracking'}
          </h2>
          <p className="text-xs sm:text-sm text-on-surface-variant">
            {isBm
              ? 'Aplikasi menyimpan pilihan bahasa/tema, kegemaran Tambah Pantas, status panduan ringkas, dan cache luar talian Firestore dalam pelayar anda supaya aplikasi berfungsi walaupun tanpa Wi-Fi kampus. Tiada kuki pengiklanan atau penjejakan tingkah laku digunakan.'
              : 'The app stores your language/theme preferences, quick-add favorite pins, guided tour completion flag, and Firestore offline cache locally in your browser so PWA offline mode works cleanly. Zero advertising cookies or behavioral tracking are used.'}
          </p>
        </section>

        {/* User Rights */}
        <section className="rounded-xl bg-surface-container-low/80 border border-outline-variant/40 p-4 space-y-2">
          <h2 className="font-bold text-sm text-on-surface">
            {isBm ? '4. Kawalan & Hak Data Anda' : '4. Your Data Controls & Rights'}
          </h2>
          <p className="text-xs sm:text-sm text-on-surface-variant">
            {isBm
              ? 'Anda boleh memuat turun salinan penuh semua data anda pada bila-bila masa melalui butang "Muat turun semua data saya (JSON)" atau "Eksport CSV" di Tetapan, dan memadam akaun serta semua rekod Firestore anda secara kekal pada bila-bila masa.'
              : 'You can download a complete copy of all your records anytime via "Download all my data (JSON)" or "Export CSV" in Settings, and permanently delete your account and all Firestore records at any time.'}
          </p>
        </section>
      </div>
    ) : (
      <div className="space-y-4 text-sm text-on-surface leading-relaxed">
        <p className="text-xs sm:text-sm text-on-surface-variant">
          {isBm
            ? 'Dengan mencipta akaun atau menggunakan SiswaBajet, anda bersetuju dengan terma mudah dan telus di bawah.'
            : 'By creating an account or using SiswaBajet, you agree to the straightforward terms below.'}
        </p>

        <section className="rounded-xl bg-surface-container-low/80 border border-outline-variant/40 p-4 space-y-2">
          <h2 className="font-bold text-sm text-on-surface">
            {isBm ? '1. Kegunaan Peribadi & Pendidikan' : '1. Personal Student Budgeting Tool'}
          </h2>
          <p className="text-xs sm:text-sm text-on-surface-variant">
            {isBm
              ? 'SiswaBajet disediakan untuk membantu pengurusan bajet harian pelajar. Pengiraan baki selamat dibelanja, bawa hadapan, SST/caj perkhidmatan, serta cadangan AI bukan nasihat kewangan, cukai, atau undang-undang berlesen.'
              : 'SiswaBajet is provided as a personal student budgeting helper. Daily safe-to-spend estimates, carry-over balances, SST/service charge splits, and AI suggestions are informational tools—not licensed financial, tax, or legal advice.'}
          </p>
        </section>

        <section className="rounded-xl bg-surface-container-low/80 border border-outline-variant/40 p-4 space-y-2">
          <h2 className="font-bold text-sm text-on-surface">
            {isBm ? '2. Tanggungjawab Akaun & Bayaran' : '2. Account & Payment Responsibility'}
          </h2>
          <p className="text-xs sm:text-sm text-on-surface-variant">
            {isBm
              ? 'Anda bertanggungjawab menjaga keselamatan kata laluan dan emel anda. Sila semak jumlah RM dan nombor DuitNow penerima dengan teliti sebelum membuat sebarang pemindahan bank atau e-dompet sebenar.'
              : 'You are responsible for keeping your login credentials secure. Always verify RM amounts and recipient DuitNow phone numbers before sending real bank or eWallet transfers.'}
          </p>
        </section>

        <section className="rounded-xl bg-surface-container-low/80 border border-outline-variant/40 p-4 space-y-2">
          <h2 className="font-bold text-sm text-on-surface">
            {isBm ? '3. Pautan WhatsApp & Ketepatan AI' : '3. WhatsApp Links & AI Accuracy'}
          </h2>
          <p className="text-xs sm:text-sm text-on-surface-variant">
            {isBm
              ? 'Butang "Peringat di WhatsApp" membuka pautan wa.me terus pada peranti anda; kami tidak menghantar atau menyimpan mesej WhatsApp anda. Pengimbas resit dan tip Gemini AI mungkin tersilap membaca tulisan resit yang kabur—sila semak angka sebelum menyimpan.'
              : 'The "Remind on WhatsApp" action opens wa.me directly on your device; SiswaBajet never sends or stores your WhatsApp chats. Gemini receipt OCR and tips may occasionally misread blurry photos—always verify figures before saving.'}
          </p>
        </section>

        <section className="rounded-xl bg-surface-container-low/80 border border-outline-variant/40 p-4 space-y-2">
          <h2 className="font-bold text-sm text-on-surface">
            {isBm ? '4. Sokongan & Hubungi Kami' : '4. Support & Contact'}
          </h2>
          <p className="text-xs sm:text-sm text-on-surface-variant">
            {isBm
              ? 'Jika anda mempunyai soalan tentang privasi, pemadaman data, atau masalah teknikal, hubungi kami melalui emel di bawah:'
              : 'If you have questions about privacy, data deletion, or technical issues, reach us at the support email below:'}
          </p>
          <a
            href={`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent('SiswaBajet Inquiry')}`}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline break-all"
          >
            <Mail size={14} className="shrink-0" />
            <span>{SUPPORT_EMAIL}</span>
          </a>
        </section>
      </div>
    );

  if (variant === 'modal') {
    return (
      <div
        className="fixed inset-0 z-[70] bg-on-background/45 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        <div
          role="dialog"
          aria-modal="true"
          className="w-full max-w-2xl glass-card bg-surface-container-lowest/98 rounded-t-3xl sm:rounded-2xl shadow-2xl max-h-[88dvh] flex flex-col overflow-hidden sheet-enter"
        >
          <div className="shrink-0 px-5 sm:px-6 pt-3 sm:pt-5 pb-3.5 border-b border-outline-variant/25">
            <div className="w-10 h-1 rounded-full bg-outline-variant/50 mx-auto mb-3 sm:hidden" />
            {headerAndTabs}
          </div>
          <div
            ref={modalBodyRef}
            style={{ WebkitOverflowScrolling: 'touch' }}
            className="flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y px-5 sm:px-6 pt-4 pb-[max(2.5rem,env(safe-area-inset-bottom))] sm:pb-6"
          >
            {documentSections}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-dvh w-full ambient-canvas text-on-surface px-4 sm:px-6 pt-[max(1.5rem,env(safe-area-inset-top))] pb-[max(3rem,env(safe-area-inset-bottom))] flex justify-center">
      <div className="w-full max-w-3xl glass-card bg-surface-container-lowest/95 rounded-2xl p-5 sm:p-8 shadow-xl h-fit flex flex-col gap-5">
        {headerAndTabs}
        {documentSections}
      </div>
    </div>
  );
};

