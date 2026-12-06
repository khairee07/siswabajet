import React, { useState } from 'react';
import { t } from '../i18n';
import { formatRM } from '../store';
import type { FixedCommitment, IncomeSource, Language, UserProfile } from '../types';

interface BudgetPlanViewProps {
  lang: Language;
  user: UserProfile;
  incomeSources: IncomeSource[];
  commitments: FixedCommitment[];
  savingsGoal: number;
  savedThisMonth: number;
  totalIncome: number;
  totalCommitments: number;
  netFreeToSpend: number;
  hasAnyData: boolean;
  onAddIncome: (source: Omit<IncomeSource, 'id'>) => void;
  onDeleteIncome: (id: string) => void;
  onUpdateCommitments: (next: FixedCommitment[]) => void;
  onUpdateSavings: (goal: number, saved: number) => void;
  onUpdateProfile: (patch: {
    name: string;
    firstName: string;
    campus: string;
    paydayDay: number;
  }) => void;
  onLoadSampleData: () => Promise<void>;
  onClearAllData: () => Promise<void>;
  onSignOut: () => void;
}

export const BudgetPlanView: React.FC<BudgetPlanViewProps> = ({
  lang,
  user,
  incomeSources,
  commitments,
  savingsGoal,
  savedThisMonth,
  totalIncome,
  totalCommitments,
  netFreeToSpend,
  hasAnyData,
  onAddIncome,
  onDeleteIncome,
  onUpdateCommitments,
  onUpdateSavings,
  onUpdateProfile,
  onLoadSampleData,
  onClearAllData,
  onSignOut,
}) => {
  const [addIncomeOpen, setAddIncomeOpen] = useState(false);
  const [incName, setIncName] = useState('');
  const [incAmount, setIncAmount] = useState('');
  const [incSmoothed, setIncSmoothed] = useState(false);
  const [incSemMonths, setIncSemMonths] = useState('4');

  const [editCommitmentsOpen, setEditCommitmentsOpen] = useState(false);
  const [draftCommitments, setDraftCommitments] = useState<FixedCommitment[]>(commitments);
  const [newComName, setNewComName] = useState('');
  const [newComAmount, setNewComAmount] = useState('');

  const [editSavingsOpen, setEditSavingsOpen] = useState(false);
  const [draftGoal, setDraftGoal] = useState(String(savingsGoal));
  const [draftSaved, setDraftSaved] = useState(String(savedThisMonth));

  const [editProfileOpen, setEditProfileOpen] = useState(false);
  const [draftName, setDraftName] = useState(user.name);
  const [draftCampus, setDraftCampus] = useState(user.campus);
  const [draftPayday, setDraftPayday] = useState(String(user.paydayDay || 1));

  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [dataBusy, setDataBusy] = useState(false);

  const savingsPct = savingsGoal > 0 ? Math.min(100, Math.round((savedThisMonth / savingsGoal) * 100)) : 0;

  const handleSaveIncome = (e: React.FormEvent) => {
    e.preventDefault();
    const raw = Number.parseFloat(incAmount);
    if (!incName.trim() || !Number.isFinite(raw) || raw <= 0) return;
    const months = Math.max(1, Math.min(12, Number.parseInt(incSemMonths, 10) || 4));
    const monthlyAmount = incSmoothed ? Math.round((raw / months) * 100) / 100 : raw;
    onAddIncome({
      name: incName.trim(),
      monthlyAmount,
      icon: incSmoothed ? 'school' : 'payments',
      isSemesterSmoothed: incSmoothed,
      semesterTotal: incSmoothed ? raw : undefined,
      semesterMonths: incSmoothed ? months : undefined,
    });
    setIncName('');
    setIncAmount('');
    setIncSmoothed(false);
    setAddIncomeOpen(false);
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = draftName.trim().slice(0, 80) || user.name;
    const firstName = cleanName.split(/\s+/)[0]?.slice(0, 40) || 'Siswa';
    const cleanCampus = draftCampus.trim().slice(0, 80) || 'UiTM Shah Alam';
    const paydayDay = Math.max(1, Math.min(28, Number.parseInt(draftPayday, 10) || 1));
    onUpdateProfile({
      name: cleanName,
      firstName,
      campus: cleanCampus,
      paydayDay,
    });
    setEditProfileOpen(false);
  };

  return (
    <>
      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4 flex-wrap">
          <h1 className="text-[28px] leading-9 tracking-[-0.015em] font-bold text-on-surface">
            {t(lang, 'income_budget')}
          </h1>
          <span className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-surface-container-lowest/80 border border-outline-variant/40 text-xs font-semibold text-on-surface-variant shadow-sm">
            <span className="material-symbols-outlined text-[16px] text-primary">
              calendar_today
            </span>
            {lang === 'en'
              ? `Payday Cycle · Day ${user.paydayDay || 1}`
              : `Kitaran Gaji · Hari ke-${user.paydayDay || 1}`}
          </span>
        </div>
      </div>

      {/* Full-Width Monthly Net Free-to-Spend Banner */}
      <section className="glass-card rounded-2xl p-6 relative overflow-hidden">
        <div className="absolute -right-12 -top-12 w-48 h-48 rounded-full bg-primary-fixed/30 blur-2xl pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-on-surface-variant">
                {t(lang, 'monthly_net_free')}
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-success/15 text-success text-xs font-semibold">
                <span className="material-symbols-outlined material-symbols-filled text-[15px]">
                  check_circle
                </span>
                {t(lang, 'on_track')}
              </span>
            </div>
            <div className="text-[40px] leading-[48px] font-bold text-primary tabular-nums">
              {formatRM(netFreeToSpend)}
            </div>
          </div>

          {/* Formula Breakdown */}
          <div className="flex flex-wrap items-center gap-2.5 bg-surface-container-low/70 px-4 py-2.5 rounded-xl border border-outline-variant/30">
            <div className="flex flex-col">
              <span className="text-[11px] font-medium text-on-surface-variant">
                {t(lang, 'income')}
              </span>
              <span className="text-sm font-semibold text-on-surface tabular-nums">
                {formatRM(totalIncome)}
              </span>
            </div>
            <span className="text-[18px] font-semibold text-on-surface-variant px-1">−</span>
            <div className="flex flex-col">
              <span className="text-[11px] font-medium text-on-surface-variant">
                {t(lang, 'commitments')}
              </span>
              <span className="text-sm font-semibold text-on-surface tabular-nums">
                {formatRM(totalCommitments)}
              </span>
            </div>
            <span className="text-[18px] font-semibold text-on-surface-variant px-1">−</span>
            <div className="flex flex-col">
              <span className="text-[11px] font-medium text-on-surface-variant">
                {lang === 'en' ? 'Savings' : 'Simpanan'}
              </span>
              <span className="text-sm font-semibold text-on-surface tabular-nums">
                {formatRM(savingsGoal)}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Two-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* Left Column: Income Sources Card */}
        <section className="glass-card rounded-2xl p-6 flex flex-col gap-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-[18px] leading-6 font-semibold text-on-surface">
                {t(lang, 'income_sources')}
              </h2>
              <p className="text-sm text-on-surface-variant tabular-nums">
                Total {formatRM(totalIncome)}/{lang === 'en' ? 'month' : 'bulan'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setAddIncomeOpen(true)}
              className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container active:scale-95 transition-all duration-200 min-h-[44px] shadow-sm whitespace-nowrap"
            >
              <span className="material-symbols-outlined text-[18px]">add</span>
              <span>{t(lang, 'add')}</span>
            </button>
          </div>

          {incomeSources.length === 0 ? (
            <div className="py-6 px-4 rounded-xl bg-surface-container-low/60 border border-dashed border-outline-variant text-center">
              <p className="text-xs text-on-surface-variant">
                {lang === 'en'
                  ? 'No income sources added yet. Tap Add to enter PTPTN, scholarship, or family allowance.'
                  : 'Tiada sumber pendapatan lagi. Tekan Tambah untuk masukkan PTPTN, biasiswa, atau elaun.'}
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-2.5">
              {incomeSources.map((src) => (
                <div
                  key={src.id}
                  className="p-4 rounded-xl bg-surface-container-lowest/75 border border-outline-variant/30 flex flex-col gap-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                          src.isSemesterSmoothed
                            ? 'bg-primary-fixed/60 text-on-primary-fixed-variant'
                            : 'bg-secondary-fixed/70 text-on-secondary-fixed-variant'
                        }`}
                      >
                        <span className="material-symbols-outlined text-[20px]">{src.icon}</span>
                      </div>
                      <span className="text-sm font-semibold text-on-surface truncate">
                        {src.name}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-sm font-semibold text-on-surface tabular-nums">
                        {formatRM(src.monthlyAmount)}
                      </span>
                      <button
                        type="button"
                        aria-label={`Remove ${src.name}`}
                        onClick={() => onDeleteIncome(src.id)}
                        className="w-8 h-8 rounded-lg text-outline hover:text-danger hover:bg-error-container/50 flex items-center justify-center"
                      >
                        <span className="material-symbols-outlined text-[16px]">delete</span>
                      </button>
                    </div>
                  </div>

                  {src.isSemesterSmoothed && src.semesterTotal && src.semesterMonths ? (
                    <div className="pl-12">
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-surface-container-low text-on-primary-fixed-variant text-[11px] font-medium tabular-nums">
                        <span className="material-symbols-outlined text-[14px]">autorenew</span>
                        {formatRM(src.semesterTotal)} / semester · Smoothed {src.semesterMonths} mo ={' '}
                        {formatRM(src.monthlyAmount)}/mo
                      </span>
                    </div>
                  ) : null}
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Right Column: Fixed Commitments + Savings Goal */}
        <div className="flex flex-col gap-6">
          {/* Fixed Commitments Card */}
          <section className="glass-card rounded-2xl p-6 flex flex-col gap-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-[18px] leading-6 font-semibold text-on-surface">
                  {t(lang, 'fixed_commitments')}
                </h2>
                <p className="text-sm text-on-surface-variant tabular-nums">
                  Total {formatRM(totalCommitments)}/{lang === 'en' ? 'month' : 'bulan'}
                </p>
              </div>
              <button
                type="button"
                aria-label="Edit Fixed Commitments"
                onClick={() => {
                  setDraftCommitments(commitments);
                  setEditCommitmentsOpen(true);
                }}
                className="inline-flex items-center justify-center w-11 h-11 rounded-xl bg-surface-container-lowest/80 border border-outline-variant/40 text-primary hover:bg-surface-container/60 active:scale-95 transition-all duration-200"
              >
                <span className="material-symbols-outlined text-[20px]">edit</span>
              </button>
            </div>

            {commitments.length === 0 ? (
              <div className="py-5 px-4 rounded-xl bg-surface-container-low/60 border border-dashed border-outline-variant text-center">
                <p className="text-xs text-on-surface-variant">
                  {lang === 'en'
                    ? 'No fixed commitments yet. Tap edit to add rent, WiFi, or phone bills.'
                    : 'Tiada komitmen tetap lagi. Tekan sunting untuk tambah sewa, WiFi, atau bil telefon.'}
                </p>
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                {commitments.map((c) => (
                  <div
                    key={c.id}
                    className="py-2.5 px-4 rounded-xl bg-surface-container-lowest/75 border border-outline-variant/30 flex items-center justify-between gap-2 min-h-[52px]"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className={`material-symbols-outlined text-[20px] ${c.iconColorClass}`}>
                        {c.icon}
                      </span>
                      <span className="text-sm text-on-surface font-medium truncate">{c.name}</span>
                    </div>
                    <span className="text-sm font-semibold text-on-surface tabular-nums shrink-0">
                      {formatRM(c.amount)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Savings Goal Card */}
          <section className="glass-card rounded-2xl p-6 flex flex-col gap-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-success/15 text-success flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-[20px]">savings</span>
                </div>
                <div>
                  <h2 className="text-[18px] leading-6 font-semibold text-on-surface">
                    {t(lang, 'savings_goal')}
                  </h2>
                  <p className="text-sm text-on-surface-variant tabular-nums">
                    {formatRM(savingsGoal)}/{lang === 'en' ? 'month' : 'bulan'}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-1 rounded-full bg-success/15 text-success text-xs font-semibold tabular-nums">
                  {savingsPct}%
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setDraftGoal(String(savingsGoal));
                    setDraftSaved(String(savedThisMonth));
                    setEditSavingsOpen(true);
                  }}
                  className="w-9 h-9 rounded-xl bg-surface-container-lowest/80 border border-outline-variant/40 text-primary flex items-center justify-center hover:bg-surface-container"
                  aria-label="Edit Savings Goal"
                >
                  <span className="material-symbols-outlined text-[18px]">edit</span>
                </button>
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <div className="w-full h-3 rounded-full bg-surface-container-high overflow-hidden">
                <div
                  className="h-full rounded-full bg-primary transition-all duration-500"
                  style={{ width: `${savingsPct}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-xs font-semibold text-on-surface-variant tabular-nums">
                <span>{t(lang, 'saved_this_month')}</span>
                <span className="text-on-surface">
                  {formatRM(savedThisMonth)} / {formatRM(savingsGoal)}
                </span>
              </div>
            </div>
          </section>
        </div>
      </div>

      {/* Student Profile & Account Actions Row */}
      <section className="glass-card rounded-2xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-primary-fixed text-on-primary-fixed-variant flex items-center justify-center text-base font-bold shrink-0">
            {user.name
              .split(' ')
              .filter(Boolean)
              .slice(0, 2)
              .map((p) => p[0].toUpperCase())
              .join('') || 'SB'}
          </div>
          <div>
            <h3 className="text-base font-bold text-on-surface">{user.name}</h3>
            <p className="text-xs text-on-surface-variant">
              {user.email} · {user.campus}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              setDraftName(user.name);
              setDraftCampus(user.campus);
              setDraftPayday(String(user.paydayDay || 1));
              setEditProfileOpen(true);
            }}
            className="min-h-[42px] px-4 rounded-xl bg-surface-container-low text-on-surface text-xs font-semibold hover:bg-surface-container inline-flex items-center gap-1.5"
          >
            <span className="material-symbols-outlined text-[16px]">edit</span>
            <span>{lang === 'en' ? 'Edit Profile' : 'Sunting Profil'}</span>
          </button>

          {!hasAnyData ? (
            <button
              type="button"
              disabled={dataBusy}
              onClick={async () => {
                setDataBusy(true);
                try {
                  await onLoadSampleData();
                } finally {
                  setDataBusy(false);
                }
              }}
              className="min-h-[42px] px-4 rounded-xl bg-primary-fixed/60 text-on-primary-fixed-variant text-xs font-semibold hover:bg-primary-fixed disabled:opacity-60 inline-flex items-center gap-1.5"
            >
              <span className="material-symbols-outlined text-[16px]">auto_fix_high</span>
              <span>{lang === 'en' ? 'Load Sample Data' : 'Muatkan Data Contoh'}</span>
            </button>
          ) : (
            <button
              type="button"
              disabled={dataBusy}
              onClick={() => setConfirmClearOpen(true)}
              className="min-h-[42px] px-4 rounded-xl bg-surface-container-low text-on-surface-variant text-xs font-semibold hover:bg-surface-container disabled:opacity-60 inline-flex items-center gap-1.5"
            >
              <span className="material-symbols-outlined text-[16px]">restart_alt</span>
              <span>{lang === 'en' ? 'Reset / Clear Data' : 'Kosongkan Data'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={onSignOut}
            className="min-h-[42px] px-4 rounded-xl border border-danger/30 text-danger text-xs font-semibold hover:bg-error-container/50 inline-flex items-center gap-1.5"
          >
            <span className="material-symbols-outlined text-[18px]">logout</span>
            <span>{t(lang, 'sign_out')}</span>
          </button>
        </div>
      </section>

      {/* Edit Profile Modal */}
      {editProfileOpen && (
        <div
          className="fixed inset-0 z-50 bg-on-background/35 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setEditProfileOpen(false);
          }}
        >
          <form
            onSubmit={handleSaveProfile}
            className="w-full max-w-md glass-card bg-surface-container-lowest/95 rounded-2xl p-6 flex flex-col gap-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-on-surface">
                {lang === 'en' ? 'Edit Student Profile' : 'Sunting Profil Pelajar'}
              </h3>
              <button
                type="button"
                onClick={() => setEditProfileOpen(false)}
                className="w-9 h-9 rounded-full bg-surface-container-low flex items-center justify-center"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <div>
              <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                {lang === 'en' ? 'Display Name' : 'Nama Paparan'}
              </label>
              <input
                type="text"
                required
                value={draftName}
                onChange={(e) => setDraftName(e.target.value)}
                className="w-full min-h-[42px] px-3 rounded-xl bg-surface-container-low border border-outline-variant text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                {lang === 'en' ? 'University / Campus' : 'Universiti / Kampus'}
              </label>
              <input
                type="text"
                required
                value={draftCampus}
                onChange={(e) => setDraftCampus(e.target.value)}
                placeholder="e.g. UiTM Shah Alam, UM, UTM, UKM"
                className="w-full min-h-[42px] px-3 rounded-xl bg-surface-container-low border border-outline-variant text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                {lang === 'en' ? 'Monthly Payday / Allowance Day (1–28)' : 'Hari Masuk Elaun (1–28)'}
              </label>
              <input
                type="number"
                min="1"
                max="28"
                required
                value={draftPayday}
                onChange={(e) => setDraftPayday(e.target.value)}
                className="w-full min-h-[42px] px-3 rounded-xl bg-surface-container-low border border-outline-variant text-sm tabular-nums"
              />
            </div>
            <button
              type="submit"
              className="min-h-[44px] rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container"
            >
              {lang === 'en' ? 'Save Profile' : 'Simpan Profil'}
            </button>
          </form>
        </div>
      )}

      {/* Confirm Clear Data Modal */}
      {confirmClearOpen && (
        <div
          className="fixed inset-0 z-50 bg-on-background/35 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setConfirmClearOpen(false);
          }}
        >
          <div className="w-full max-w-sm glass-card bg-surface-container-lowest/95 rounded-2xl p-6 flex flex-col gap-4 shadow-2xl">
            <h3 className="text-lg font-bold text-on-surface">
              {lang === 'en' ? 'Start Fresh?' : 'Mula Semula?'}
            </h3>
            <p className="text-xs text-on-surface-variant leading-relaxed">
              {lang === 'en'
                ? 'This will remove all expenses, income sources, commitments, groups, and settlements from your account so you can enter your own real data from scratch.'
                : 'Ini akan memadam semua perbelanjaan, pendapatan, komitmen, kumpulan, dan bayaran dari akaun anda supaya anda boleh mula dengan data baharu.'}
            </p>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmClearOpen(false)}
                className="min-h-[40px] px-4 rounded-xl bg-surface-container-low text-on-surface text-xs font-semibold"
              >
                {lang === 'en' ? 'Cancel' : 'Batal'}
              </button>
              <button
                type="button"
                disabled={dataBusy}
                onClick={async () => {
                  setDataBusy(true);
                  try {
                    await onClearAllData();
                    setConfirmClearOpen(false);
                  } finally {
                    setDataBusy(false);
                  }
                }}
                className="min-h-[40px] px-4 rounded-xl bg-danger text-white text-xs font-semibold hover:opacity-90 disabled:opacity-60"
              >
                {dataBusy
                  ? lang === 'en'
                    ? 'Clearing...'
                    : 'Mengosongkan...'
                  : lang === 'en'
                    ? 'Clear All Data'
                    : 'Padam Semua Data'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Income Modal */}
      {addIncomeOpen && (
        <div
          className="fixed inset-0 z-50 bg-on-background/35 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setAddIncomeOpen(false);
          }}
        >
          <form
            onSubmit={handleSaveIncome}
            className="w-full max-w-md glass-card bg-surface-container-lowest/95 rounded-2xl p-6 flex flex-col gap-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-on-surface">
                {lang === 'en' ? 'Add Income Source' : 'Tambah Sumber Pendapatan'}
              </h3>
              <button
                type="button"
                onClick={() => setAddIncomeOpen(false)}
                className="w-9 h-9 rounded-full bg-surface-container-low flex items-center justify-center"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <input
              type="text"
              required
              value={incName}
              onChange={(e) => setIncName(e.target.value)}
              placeholder={
                lang === 'en' ? 'e.g. JPA Scholarship / Part-time' : 'cth. Biasiswa / Kerja Sambilan'
              }
              className="w-full min-h-[44px] px-4 rounded-xl bg-surface-container-low/70 border border-outline-variant text-sm"
            />
            <input
              type="number"
              step="0.01"
              min="1"
              required
              value={incAmount}
              onChange={(e) => setIncAmount(e.target.value)}
              placeholder={incSmoothed ? 'Semester Total (RM)' : 'Monthly Amount (RM)'}
              className="w-full min-h-[44px] px-4 rounded-xl bg-surface-container-low/70 border border-outline-variant text-sm tabular-nums"
            />
            <label className="flex items-center gap-2 text-xs font-medium text-on-surface cursor-pointer">
              <input
                type="checkbox"
                checked={incSmoothed}
                onChange={(e) => setIncSmoothed(e.target.checked)}
                className="rounded border-outline text-primary"
              />
              <span>
                {lang === 'en'
                  ? 'Lump-sum semester allowance (smooth over months)'
                  : 'Elaun semester sekali gus (bahagi ikut bulan)'}
              </span>
            </label>
            {incSmoothed && (
              <div className="flex items-center gap-2">
                <span className="text-xs text-on-surface-variant">
                  {lang === 'en' ? 'Months in semester:' : 'Bilangan bulan:'}
                </span>
                <input
                  type="number"
                  min="1"
                  max="12"
                  value={incSemMonths}
                  onChange={(e) => setIncSemMonths(e.target.value)}
                  className="w-20 min-h-[38px] px-3 rounded-lg bg-surface-container-low border border-outline-variant text-sm tabular-nums"
                />
              </div>
            )}
            <button
              type="submit"
              className="min-h-[44px] rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container"
            >
              {lang === 'en' ? 'Save Income' : 'Simpan Pendapatan'}
            </button>
          </form>
        </div>
      )}

      {/* Edit Fixed Commitments Modal */}
      {editCommitmentsOpen && (
        <div
          className="fixed inset-0 z-50 bg-on-background/35 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setEditCommitmentsOpen(false);
          }}
        >
          <div className="w-full max-w-md glass-card bg-surface-container-lowest/95 rounded-2xl p-6 flex flex-col gap-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-on-surface">
                {t(lang, 'fixed_commitments')}
              </h3>
              <button
                type="button"
                onClick={() => setEditCommitmentsOpen(false)}
                className="w-9 h-9 rounded-full bg-surface-container-low flex items-center justify-center"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <div className="space-y-2 max-h-60 overflow-y-auto">
              {draftCommitments.map((c) => (
                <div key={c.id} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={c.name}
                    onChange={(e) =>
                      setDraftCommitments((prev) =>
                        prev.map((item) =>
                          item.id === c.id ? { ...item, name: e.target.value } : item,
                        ),
                      )
                    }
                    className="flex-1 min-h-[40px] px-3 rounded-lg bg-surface-container-low border border-outline-variant text-xs"
                  />
                  <input
                    type="number"
                    step="0.01"
                    value={c.amount}
                    onChange={(e) =>
                      setDraftCommitments((prev) =>
                        prev.map((item) =>
                          item.id === c.id
                            ? { ...item, amount: Number.parseFloat(e.target.value) || 0 }
                            : item,
                        ),
                      )
                    }
                    className="w-24 min-h-[40px] px-3 rounded-lg bg-surface-container-low border border-outline-variant text-xs tabular-nums"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setDraftCommitments((prev) => prev.filter((item) => item.id !== c.id))
                    }
                    className="w-9 h-9 rounded-lg text-outline hover:text-danger flex items-center justify-center"
                  >
                    <span className="material-symbols-outlined text-[18px]">delete</span>
                  </button>
                </div>
              ))}
            </div>

            <div className="flex items-center gap-2 pt-2 border-t border-outline-variant/30">
              <input
                type="text"
                value={newComName}
                onChange={(e) => setNewComName(e.target.value)}
                placeholder={lang === 'en' ? 'New commitment' : 'Komitmen baharu'}
                className="flex-1 min-h-[40px] px-3 rounded-lg bg-surface-container-low border border-outline-variant text-xs"
              />
              <input
                type="number"
                step="0.01"
                value={newComAmount}
                onChange={(e) => setNewComAmount(e.target.value)}
                placeholder="RM"
                className="w-24 min-h-[40px] px-3 rounded-lg bg-surface-container-low border border-outline-variant text-xs tabular-nums"
              />
              <button
                type="button"
                onClick={() => {
                  const amt = Number.parseFloat(newComAmount);
                  if (!newComName.trim() || !Number.isFinite(amt) || amt <= 0) return;
                  setDraftCommitments((prev) => [
                    ...prev,
                    {
                      id: `com-${Date.now()}`,
                      name: newComName.trim(),
                      amount: amt,
                      icon: 'event_repeat',
                      iconColorClass: 'text-primary',
                    },
                  ]);
                  setNewComName('');
                  setNewComAmount('');
                }}
                className="min-h-[40px] px-3 rounded-lg bg-surface-container text-primary text-xs font-semibold"
              >
                + {t(lang, 'add')}
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                onUpdateCommitments(draftCommitments);
                setEditCommitmentsOpen(false);
              }}
              className="min-h-[44px] rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container"
            >
              {lang === 'en' ? 'Save Commitments' : 'Simpan Komitmen'}
            </button>
          </div>
        </div>
      )}

      {/* Edit Savings Modal */}
      {editSavingsOpen && (
        <div
          className="fixed inset-0 z-50 bg-on-background/35 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setEditSavingsOpen(false);
          }}
        >
          <div className="w-full max-w-sm glass-card bg-surface-container-lowest/95 rounded-2xl p-6 flex flex-col gap-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-on-surface">{t(lang, 'savings_goal')}</h3>
              <button
                type="button"
                onClick={() => setEditSavingsOpen(false)}
                className="w-9 h-9 rounded-full bg-surface-container-low flex items-center justify-center"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <div>
              <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                {lang === 'en' ? 'Monthly Goal (RM)' : 'Sasaran Bulanan (RM)'}
              </label>
              <input
                type="number"
                step="1"
                min="0"
                value={draftGoal}
                onChange={(e) => setDraftGoal(e.target.value)}
                className="w-full min-h-[42px] px-3 rounded-xl bg-surface-container-low border border-outline-variant text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                {t(lang, 'saved_this_month')} (RM)
              </label>
              <input
                type="number"
                step="1"
                min="0"
                value={draftSaved}
                onChange={(e) => setDraftSaved(e.target.value)}
                className="w-full min-h-[42px] px-3 rounded-xl bg-surface-container-low border border-outline-variant text-sm tabular-nums"
              />
            </div>
            <button
              type="button"
              onClick={() => {
                onUpdateSavings(
                  Math.max(0, Number.parseFloat(draftGoal) || 0),
                  Math.max(0, Number.parseFloat(draftSaved) || 0),
                );
                setEditSavingsOpen(false);
              }}
              className="min-h-[44px] rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container"
            >
              {lang === 'en' ? 'Update Savings' : 'Kemaskini Simpanan'}
            </button>
          </div>
        </div>
      )}
    </>
  );
};
