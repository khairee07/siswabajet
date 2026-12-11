import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Archive,
  ArchiveRestore,
  ArrowDownLeft,
  ArrowUpRight,
  BarChart3,
  ChevronRight,
  Download,
  Edit3,
  FileJson,
  HandCoins,
  History,
  Info,
  Loader2,
  Plus,
  PlusCircle,
  Search,
  Trash2,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import {
  computeDebtAnalytics,
  computeDebtDueStatus,
  computeDebtPortfolioSummary,
  computeDebtProgressPct,
  downloadDebtCsv,
  downloadDebtJson,
  filterAndSortDebts,
  groupDebtsByCounterparty,
  normalizeCounterpartyKey,
  type CreateDebtInput,
  type DebtDirection,
  type DebtListFilterStatus,
  type DebtListSortBy,
  type DebtRecord,
  type RecordDebtPaymentInput,
  type UpdateDebtDetailsInput,
} from '../debt';
import { t } from '../i18n';
import { formatRM, formatShortDate } from '../store';
import type { Language } from '../types';
import { DebtDetailSheet } from './DebtDetailSheet';
import { DebtFormSheet } from './DebtFormSheet';
import { DebtPaymentSheet } from './DebtPaymentSheet';
import { useAndroidBackHandler } from '../utils/androidBack';

interface DebtsViewProps {
  lang: Language;
  uid: string;
  accountHolderName: string;
  debts: DebtRecord[];
  isLoading: boolean;
  hasMore: boolean;
  loadingMore: boolean;
  onLoadMore: () => Promise<void>;
  onCreateDebt: (input: CreateDebtInput) => Promise<void>;
  onUpdateDebtDetails: (debtId: string, input: UpdateDebtDetailsInput) => Promise<void>;
  onRecordPayment: (debtId: string, input: RecordDebtPaymentInput) => Promise<void>;
  onVoidPayment: (debtId: string, paymentId: string, reason: string) => Promise<void>;
  onArchiveToggle: (debt: DebtRecord, archived: boolean) => Promise<void>;
  onCancelDebt: (debt: DebtRecord) => Promise<void>;
  onDebtUpdated: (updatedDebt: DebtRecord) => void;
  onDeleteSettledDebt: (debt: DebtRecord) => Promise<void>;
  onShowToast: (msg: string) => void;
}

type DebtViewMode = 'records' | 'people' | 'reports';

export const DebtsView: React.FC<DebtsViewProps> = ({
  lang,
  uid,
  accountHolderName,
  debts,
  isLoading,
  hasMore,
  loadingMore,
  onLoadMore,
  onCreateDebt,
  onUpdateDebtDetails,
  onRecordPayment,
  onVoidPayment,
  onArchiveToggle,
  onCancelDebt,
  onDebtUpdated,
  onDeleteSettledDebt,
  onShowToast,
}) => {
  const isBm = lang === 'bm';

  const [viewMode, setViewMode] = useState<DebtViewMode>('records');
  const [directionFilter, setDirectionFilter] = useState<'all' | DebtDirection>('all');
  const [statusFilter, setStatusFilter] = useState<DebtListFilterStatus>('open');
  const [sortBy, setSortBy] = useState<DebtListSortBy>('newest');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCounterpartyKey, setSelectedCounterpartyKey] = useState<string>('');
  const [selectedCounterpartyLabel, setSelectedCounterpartyLabel] = useState<string>('');
  const [archivingId, setArchivingId] = useState<string | null>(null);
  const [confirmDeleteCardId, setConfirmDeleteCardId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Sheet states
  const [formOpen, setFormOpen] = useState(false);
  const [editingDebt, setEditingDebt] = useState<DebtRecord | null>(null);
  const [prefillDirection, setPrefillDirection] = useState<DebtDirection>('owed');
  const [prefillName, setPrefillName] = useState('');
  const [prefillPhone, setPrefillPhone] = useState('');

  const [paymentTargetId, setPaymentTargetId] = useState<string | null>(null);
  const [paymentPrefillAmount, setPaymentPrefillAmount] = useState<number | undefined>(undefined);
  const [detailTargetId, setDetailTargetId] = useState<string | null>(null);

  useAndroidBackHandler(Boolean(confirmDeleteCardId), () => {
    if (!deletingId) setConfirmDeleteCardId(null);
    return true;
  });
  useAndroidBackHandler(formOpen, () => {
    setFormOpen(false);
    setEditingDebt(null);
    return true;
  });
  useAndroidBackHandler(Boolean(paymentTargetId), () => {
    setPaymentTargetId(null);
    setPaymentPrefillAmount(undefined);
    return true;
  });
  useAndroidBackHandler(Boolean(detailTargetId), () => {
    setDetailTargetId(null);
    return true;
  });

  const summary = useMemo(() => computeDebtPortfolioSummary(debts), [debts]);
  const analytics = useMemo(() => computeDebtAnalytics(debts, lang), [debts, lang]);

  const recentCounterparties = useMemo(() => {
    const seen = new Map<string, { name: string; phone: string }>();
    for (const d of debts) {
      const key = normalizeCounterpartyKey(d.counterpartyName);
      if (!key) continue;
      const existing = seen.get(key);
      if (!existing) {
        seen.set(key, { name: d.counterpartyName, phone: d.counterpartyPhone });
      } else if (!existing.phone && d.counterpartyPhone) {
        seen.set(key, { name: existing.name, phone: d.counterpartyPhone });
      }
    }
    return Array.from(seen.values());
  }, [debts]);

  const filteredDebts = useMemo(
    () =>
      filterAndSortDebts(debts, {
        search: searchQuery,
        direction: directionFilter,
        statusFilter,
        counterpartyKey: selectedCounterpartyKey,
        sortBy,
      }),
    [debts, searchQuery, directionFilter, statusFilter, selectedCounterpartyKey, sortBy],
  );

  const counterpartyGroups = useMemo(() => {
    const directionMatched =
      directionFilter === 'all'
        ? debts
        : debts.filter((d) => d.direction === directionFilter);
    const groups = groupDebtsByCounterparty(directionMatched);
    const q = searchQuery.trim().toLowerCase();
    if (!q) return groups;
    return groups.filter((g) => {
      if (g.name.toLowerCase().includes(q) || g.phone.toLowerCase().includes(q)) return true;
      return g.debts.some(
        (d) =>
          d.title.toLowerCase().includes(q) ||
          d.notes.toLowerCase().includes(q),
      );
    });
  }, [debts, directionFilter, searchQuery]);

  const paymentTarget = useMemo(
    () => debts.find((d) => d.id === paymentTargetId) ?? null,
    [debts, paymentTargetId],
  );

  const detailTarget = useMemo(
    () => debts.find((d) => d.id === detailTargetId) ?? null,
    [debts, detailTargetId],
  );

  const openCreateForm = (opts?: {
    direction?: DebtDirection;
    name?: string;
    phone?: string;
  }) => {
    setEditingDebt(null);
    setPrefillDirection(
      opts?.direction ?? (directionFilter === 'lent' ? 'lent' : 'owed'),
    );
    setPrefillName(opts?.name ?? '');
    setPrefillPhone(opts?.phone ?? '');
    setFormOpen(true);
  };

  const openEditForm = (debt: DebtRecord) => {
    setEditingDebt(debt);
    setFormOpen(true);
  };

  const handleQuickArchive = async (debt: DebtRecord) => {
    if (archivingId) return;
    setArchivingId(debt.id);
    try {
      await onArchiveToggle(debt, !debt.archived);
    } catch (err) {
      onShowToast(
        err instanceof Error
          ? err.message
          : isBm
            ? 'Gagal mengemaskini arkib.'
            : 'Failed to update archive.',
      );
    } finally {
      setArchivingId(null);
    }
  };

  const handleConfirmDeleteCard = async (debt: DebtRecord) => {
    if (deletingId || debt.status !== 'settled') return;
    setDeletingId(debt.id);
    try {
      await onDeleteSettledDebt(debt);
      setConfirmDeleteCardId(null);
    } catch (err) {
      onShowToast(
        err instanceof Error
          ? err.message
          : isBm
            ? 'Gagal memadam rekod selesai.'
            : 'Failed to delete settled record.',
      );
    } finally {
      setDeletingId(null);
    }
  };

  const statusChips: Array<{ id: DebtListFilterStatus; label: string }> = [
    { id: 'open', label: isBm ? 'Aktif' : 'Open' },
    { id: 'overdue', label: isBm ? 'Lewat' : 'Overdue' },
    { id: 'settled', label: isBm ? 'Selesai' : 'Settled' },
    { id: 'archived', label: isBm ? 'Arkib' : 'Archived' },
    { id: 'cancelled', label: isBm ? 'Batal' : 'Cancelled' },
    { id: 'all', label: isBm ? 'Semua' : 'All' },
  ];

  const hasActiveFilters =
    directionFilter !== 'all' ||
    statusFilter !== 'open' ||
    searchQuery.trim().length > 0 ||
    selectedCounterpartyKey.length > 0;

  const resetFilters = () => {
    setDirectionFilter('all');
    setStatusFilter('open');
    setSearchQuery('');
    setSelectedCounterpartyKey('');
    setSelectedCounterpartyLabel('');
  };

  const netPositive = summary.netPosition > 0;
  const netNegative = summary.netPosition < 0;

  return (
    <>
      {/* Top Header */}
      <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-[22px] sm:text-[26px] leading-tight font-bold text-on-surface break-words">
            {t(lang, 'debts_title')}
          </h1>
          <p className="text-xs sm:text-sm text-on-surface-variant mt-0.5 leading-relaxed">
            {t(lang, 'debts_subtitle')}
          </p>
        </div>

        <button
          type="button"
          onClick={() => openCreateForm()}
          className="min-h-[44px] px-4 rounded-xl bg-primary text-on-primary text-sm font-bold hover:bg-primary-container inline-flex items-center justify-center gap-2 shadow-sm whitespace-nowrap shrink-0"
        >
          <Plus size={18} />
          <span>{t(lang, 'add_debt_record')}</span>
        </button>
      </section>

      {/* Portfolio Overview Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <button
          type="button"
          onClick={() => {
            setViewMode('records');
            setDirectionFilter((prev) => (prev === 'owed' ? 'all' : 'owed'));
            setStatusFilter('open');
          }}
          className={`glass-card rounded-2xl p-4 text-left flex flex-col justify-between gap-2 border transition-all min-w-0 ${
            directionFilter === 'owed'
              ? 'border-danger/50 bg-error-container/25'
              : 'border-outline-variant/35 hover:border-outline-variant'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-on-surface-variant">
              {t(lang, 'i_owe')}
            </span>
            <span className="w-8 h-8 rounded-xl bg-danger/12 text-danger flex items-center justify-center shrink-0">
              <ArrowUpRight size={17} />
            </span>
          </div>
          <div>
            <p className="text-xl font-bold text-danger tabular-nums">
              {formatRM(summary.totalOwedRemaining)}
            </p>
            <p className="text-xs text-on-surface-variant mt-0.5 tabular-nums">
              {summary.activeOwedCount}{' '}
              {isBm
                ? 'rekod aktif'
                : summary.activeOwedCount === 1
                  ? 'open record'
                  : 'open records'}
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => {
            setViewMode('records');
            setDirectionFilter((prev) => (prev === 'lent' ? 'all' : 'lent'));
            setStatusFilter('open');
          }}
          className={`glass-card rounded-2xl p-4 text-left flex flex-col justify-between gap-2 border transition-all min-w-0 ${
            directionFilter === 'lent'
              ? 'border-success/50 bg-success/10'
              : 'border-outline-variant/35 hover:border-outline-variant'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-on-surface-variant">
              {t(lang, 'owed_to_me')}
            </span>
            <span className="w-8 h-8 rounded-xl bg-success/15 text-success flex items-center justify-center shrink-0">
              <ArrowDownLeft size={17} />
            </span>
          </div>
          <div>
            <p className="text-xl font-bold text-success tabular-nums">
              {formatRM(summary.totalLentRemaining)}
            </p>
            <p className="text-xs text-on-surface-variant mt-0.5 tabular-nums">
              {summary.activeLentCount}{' '}
              {isBm
                ? 'rekod aktif'
                : summary.activeLentCount === 1
                  ? 'open record'
                  : 'open records'}
            </p>
          </div>
        </button>

        <div className="glass-card rounded-2xl p-4 flex flex-col justify-between gap-2 border border-outline-variant/35 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-on-surface-variant">
              {t(lang, 'net_position')}
            </span>
            <span className="w-8 h-8 rounded-xl bg-primary/12 text-primary flex items-center justify-center shrink-0">
              <HandCoins size={17} />
            </span>
          </div>
          <div>
            <p
              className={`text-xl font-bold tabular-nums ${
                netPositive ? 'text-success' : netNegative ? 'text-danger' : 'text-on-surface'
              }`}
            >
              {netPositive ? '+' : netNegative ? '-' : ''}
              {formatRM(Math.abs(summary.netPosition))}
            </p>
            <p className="text-xs text-on-surface-variant mt-0.5 truncate">
              {netPositive
                ? isBm
                  ? 'Lebih banyak perlu dikutip'
                  : 'Net owed to you'
                : netNegative
                  ? isBm
                    ? 'Lebih banyak perlu dibayar'
                    : 'Net you owe'
                  : isBm
                    ? 'Seimbang atau selesai'
                    : 'Balanced or settled'}
            </p>
          </div>
        </div>
      </section>

      {/* Overdue / Due-soon Quick Strip */}
      {(summary.overdueCount > 0 || summary.dueSoonCount > 0) && (
        <button
          type="button"
          onClick={() => {
            setViewMode('records');
            setStatusFilter(summary.overdueCount > 0 ? 'overdue' : 'open');
            setSortBy('due_soon');
          }}
          className={`w-full rounded-2xl px-4 py-3 border text-left flex items-center justify-between gap-3 transition-colors ${
            summary.overdueCount > 0
              ? 'bg-error-container/45 border-danger/35 text-on-surface'
              : 'bg-secondary-fixed/50 border-warning/35 text-on-surface'
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <AlertTriangle
              size={18}
              className={summary.overdueCount > 0 ? 'text-danger shrink-0' : 'text-warning shrink-0'}
            />
            <span className="text-xs sm:text-sm font-semibold break-words">
              {summary.overdueCount > 0
                ? isBm
                  ? `${summary.overdueCount} rekod lewat tarikh akhir${
                      summary.dueSoonCount > 0 ? ` · ${summary.dueSoonCount} hampir tamat` : ''
                    }`
                  : `${summary.overdueCount} overdue ${
                      summary.overdueCount === 1 ? 'record' : 'records'
                    }${summary.dueSoonCount > 0 ? ` · ${summary.dueSoonCount} due soon` : ''}`
                : isBm
                  ? `${summary.dueSoonCount} rekod akan tamat dalam 3 hari`
                  : `${summary.dueSoonCount} ${
                      summary.dueSoonCount === 1 ? 'record due' : 'records due'
                    } within 3 days`}
            </span>
          </div>
          <span className="text-xs font-bold text-primary inline-flex items-center gap-1 shrink-0 whitespace-nowrap">
            <span>{isBm ? 'Semak' : 'Review'}</span>
            <ChevronRight size={14} />
          </span>
        </button>
      )}

      {/* Mode, Direction, Search, Status & Sort Controls */}
      <section className="glass-card rounded-2xl p-4 space-y-3 border border-outline-variant/35">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          {/* Records vs By Person vs Reports toggle */}
          <div
            role="tablist"
            aria-label={isBm ? 'Mod paparan hutang' : 'Debt view mode'}
            className="grid grid-cols-3 p-1 rounded-xl bg-surface-container-low border border-outline-variant/30 shrink-0"
          >
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'records'}
              onClick={() => setViewMode('records')}
              className={`min-h-[40px] px-2.5 sm:px-3 rounded-lg text-xs sm:text-sm font-semibold transition-all whitespace-nowrap ${
                viewMode === 'records'
                  ? 'bg-primary text-on-primary shadow-xs'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              {isBm ? 'Rekod' : 'Records'}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'people'}
              onClick={() => setViewMode('people')}
              className={`min-h-[40px] px-2.5 sm:px-3 rounded-lg text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-all whitespace-nowrap ${
                viewMode === 'people'
                  ? 'bg-primary text-on-primary shadow-xs'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              <Users size={14} />
              <span>{isBm ? 'Orang' : 'People'}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'reports'}
              onClick={() => setViewMode('reports')}
              className={`min-h-[40px] px-2.5 sm:px-3 rounded-lg text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-all whitespace-nowrap ${
                viewMode === 'reports'
                  ? 'bg-primary text-on-primary shadow-xs'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              <BarChart3 size={14} />
              <span>{isBm ? 'Laporan' : 'Reports'}</span>
            </button>
          </div>

          {/* Direction Filter (hidden on Reports tab) */}
          {viewMode !== 'reports' && (
            <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-surface-container-low border border-outline-variant/30">
              <button
                type="button"
                onClick={() => setDirectionFilter('all')}
                className={`min-h-[40px] px-1.5 sm:px-2.5 rounded-lg text-[11px] sm:text-xs leading-tight font-semibold transition-all text-center ${
                  directionFilter === 'all'
                    ? 'bg-surface-container-lowest text-on-surface shadow-xs'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                {isBm ? 'Semua' : 'All'}
              </button>
              <button
                type="button"
                onClick={() => setDirectionFilter('owed')}
                className={`min-h-[40px] px-1.5 sm:px-2.5 rounded-lg text-[11px] sm:text-xs leading-tight font-semibold transition-all text-center ${
                  directionFilter === 'owed'
                    ? 'bg-danger text-white shadow-xs'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                {t(lang, 'i_owe')}
              </button>
              <button
                type="button"
                onClick={() => setDirectionFilter('lent')}
                className={`min-h-[40px] px-1.5 sm:px-2.5 rounded-lg text-[11px] sm:text-xs leading-tight font-semibold transition-all text-center ${
                  directionFilter === 'lent'
                    ? 'bg-success text-white shadow-xs'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                {t(lang, 'owed_to_me')}
              </button>
            </div>
          )}
        </div>

        {/* Search + Sort (hidden on Reports tab) */}
        {viewMode !== 'reports' && (
          <div className="flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1 min-w-0">
              <Search
                size={16}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant pointer-events-none"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={
                  isBm
                    ? 'Cari nama, nombor telefon, tajuk atau nota...'
                    : 'Search person, phone, title, or notes...'
                }
                aria-label={isBm ? 'Cari rekod hutang' : 'Search debt records'}
                className="w-full min-h-[44px] pl-10 pr-9 rounded-xl bg-surface-container-low border border-outline-variant/45 text-base sm:text-sm text-on-surface placeholder:text-on-surface-variant/65 focus:outline-none focus:border-primary"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label={isBm ? 'Kosongkan carian' : 'Clear search'}
                  className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg flex items-center justify-center text-on-surface-variant hover:text-on-surface"
                >
                  <X size={15} />
                </button>
              )}
            </div>

            {viewMode === 'records' && (
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as DebtListSortBy)}
                aria-label={isBm ? 'Susun rekod mengikut' : 'Sort records by'}
                className="min-h-[44px] sm:w-48 px-3 rounded-xl bg-surface-container-low border border-outline-variant/45 text-base sm:text-sm font-semibold text-on-surface focus:outline-none focus:border-primary"
              >
                <option value="newest">{isBm ? 'Susun: Terbaru' : 'Sort: Newest'}</option>
                <option value="due_soon">{isBm ? 'Susun: Tarikh Akhir' : 'Sort: Due Soon'}</option>
                <option value="highest_balance">
                  {isBm ? 'Susun: Baki Tertinggi' : 'Sort: Highest Balance'}
                </option>
                <option value="counterparty_asc">
                  {isBm ? 'Susun: Nama A–Z' : 'Sort: Person A–Z'}
                </option>
              </select>
            )}
          </div>
        )}

        {/* Status Chips (Records Mode) */}
        {viewMode === 'records' && (
          <div className="flex items-center gap-2 overflow-x-auto scrollbar-hide pb-0.5">
            {statusChips.map((chip) => {
              const active = statusFilter === chip.id;
              return (
                <button
                  key={chip.id}
                  type="button"
                  onClick={() => setStatusFilter(chip.id)}
                  className={`min-h-[38px] px-3.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 border transition-colors ${
                    active
                      ? 'bg-primary text-on-primary border-primary shadow-xs'
                      : 'bg-surface-container-low text-on-surface-variant border-outline-variant/40 hover:text-on-surface'
                  }`}
                >
                  {chip.label}
                </button>
              );
            })}
          </div>
        )}

        {/* Active Counterparty Sub-filter Banner */}
        {viewMode === 'records' && selectedCounterpartyKey && (
          <div className="rounded-xl px-3.5 py-2.5 bg-primary-fixed/35 border border-primary/25 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <UserCheck size={16} className="text-primary shrink-0" />
              <span className="text-xs sm:text-sm font-semibold text-on-surface truncate">
                {isBm
                  ? `Menunjukkan rekod untuk ${selectedCounterpartyLabel}`
                  : `Showing records with ${selectedCounterpartyLabel}`}
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() =>
                  openCreateForm({
                    name: selectedCounterpartyLabel,
                  })
                }
                className="min-h-[36px] px-3 rounded-lg bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container"
              >
                {isBm ? '+ Tambah Rekod' : '+ Add for Person'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setSelectedCounterpartyKey('');
                  setSelectedCounterpartyLabel('');
                }}
                className="min-h-[36px] px-3 rounded-lg bg-surface-container-lowest border border-outline-variant/40 text-xs font-semibold text-on-surface"
              >
                {isBm ? 'Tunjuk Semua' : 'Show All'}
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Loading Skeleton */}
      {isLoading && debts.length === 0 ? (
        <section className="space-y-3 animate-pulse" aria-busy="true">
          <div className="h-32 rounded-2xl bg-surface-container-low" />
          <div className="h-32 rounded-2xl bg-surface-container-low" />
          <div className="h-32 rounded-2xl bg-surface-container-low" />
        </section>
      ) : viewMode === 'people' ? (
        /* BY PERSON VIEW */
        <section className="space-y-3">
          {counterpartyGroups.length === 0 ? (
            <div className="glass-card rounded-2xl p-8 text-center flex flex-col items-center gap-3 border border-outline-variant/35">
              <div className="w-12 h-12 rounded-2xl bg-primary-fixed/60 text-primary flex items-center justify-center">
                <Users size={22} />
              </div>
              <div className="space-y-1 max-w-sm">
                <h2 className="text-base font-bold text-on-surface">
                  {debts.length === 0
                    ? isBm
                      ? 'Tiada rekod hutang atau pinjaman lagi'
                      : 'No debt or lending records yet'
                    : isBm
                      ? 'Tiada orang sepadan dengan carian anda'
                      : 'No people match your filter'}
                </h2>
                <p className="text-xs sm:text-sm text-on-surface-variant">
                  {debts.length === 0
                    ? isBm
                      ? 'Rekodkan wang yang anda pinjam atau pinjamkan supaya tidak lupa.'
                      : 'Track money you borrowed or lent to friends cleanly.'
                    : isBm
                      ? 'Cuba kata kunci lain atau tetapkan semula penapis.'
                      : 'Try another search term or reset your active filters.'}
                </p>
              </div>
              {debts.length === 0 ? (
                <button
                  type="button"
                  onClick={() => openCreateForm()}
                  className="min-h-[44px] px-4 rounded-xl bg-primary text-on-primary text-sm font-bold inline-flex items-center gap-2"
                >
                  <Plus size={17} />
                  <span>{t(lang, 'add_debt_record')}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="min-h-[44px] px-4 rounded-xl bg-surface-container-low border border-outline-variant/45 text-sm font-semibold text-primary"
                >
                  {isBm ? 'Set Semula Penapis' : 'Reset Filters'}
                </button>
              )}
            </div>
          ) : (
            counterpartyGroups.map((group) => {
              const initials = group.name
                .split(' ')
                .filter(Boolean)
                .slice(0, 2)
                .map((p) => p[0].toUpperCase())
                .join('');
              const netPos = group.netBalance > 0;
              const netNeg = group.netBalance < 0;

              return (
                <article
                  key={group.key}
                  className="glass-card rounded-2xl p-4 sm:p-5 border border-outline-variant/35 space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-11 h-11 rounded-full bg-primary-fixed text-on-primary-fixed-variant font-bold text-sm flex items-center justify-center shrink-0">
                        {initials || 'SB'}
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-base font-bold text-on-surface truncate">
                          {group.name}
                        </h3>
                        <p className="text-xs text-on-surface-variant truncate">
                          {group.phone ? `${group.phone} · ` : ''}
                          {group.openCount}{' '}
                          {isBm
                            ? 'aktif'
                            : group.openCount === 1
                              ? 'open'
                              : 'open'}{' '}
                          · {group.totalCount}{' '}
                          {isBm
                            ? 'jumlah rekod'
                            : group.totalCount === 1
                              ? 'total record'
                              : 'total records'}
                        </p>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <span className="text-[11px] font-semibold text-on-surface-variant block">
                        {t(lang, 'net_position')}
                      </span>
                      <span
                        className={`text-base sm:text-lg font-bold tabular-nums ${
                          netPos
                            ? 'text-success'
                            : netNeg
                              ? 'text-danger'
                              : 'text-on-surface'
                        }`}
                      >
                        {netPos ? '+' : netNeg ? '-' : ''}
                        {formatRM(Math.abs(group.netBalance))}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 rounded-xl bg-surface-container-low/75 p-3 border border-outline-variant/25 text-xs">
                    <div>
                      <span className="text-on-surface-variant block">{t(lang, 'i_owe')}</span>
                      <span className="text-sm font-bold text-danger tabular-nums">
                        {formatRM(group.totalOwedRemaining)}
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="text-on-surface-variant block">
                        {t(lang, 'owed_to_me')}
                      </span>
                      <span className="text-sm font-bold text-success tabular-nums">
                        {formatRM(group.totalLentRemaining)}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedCounterpartyKey(group.key);
                        setSelectedCounterpartyLabel(group.name);
                        setStatusFilter('all');
                        setViewMode('records');
                      }}
                      className="min-h-[44px] px-3.5 rounded-xl bg-surface-container-low border border-outline-variant/45 text-xs sm:text-sm font-semibold text-on-surface hover:bg-surface-container inline-flex items-center gap-1.5"
                    >
                      <span>
                        {isBm
                          ? `Lihat ${group.totalCount} Rekod`
                          : `View ${group.totalCount} ${group.totalCount === 1 ? 'Record' : 'Records'}`}
                      </span>
                      <ChevronRight size={15} />
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        openCreateForm({
                          name: group.name,
                          phone: group.phone,
                        })
                      }
                      className="min-h-[44px] px-3.5 rounded-xl bg-primary-fixed/50 text-on-primary-fixed-variant text-xs sm:text-sm font-semibold hover:bg-primary-fixed inline-flex items-center gap-1.5"
                    >
                      <Plus size={15} />
                      <span>{isBm ? 'Tambah Rekod' : 'Add Record'}</span>
                    </button>
                  </div>
                </article>
              );
            })
          )}
        </section>
      ) : viewMode === 'reports' ? (
        /* REPORTS & ANALYTICS VIEW */
        <section className="space-y-4">
          {/* Export Toolbar */}
          <div className="glass-card rounded-2xl p-4 border border-outline-variant/35 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="min-w-0">
              <h2 className="text-base font-bold text-on-surface">
                {isBm ? 'Analitik & Eksport Hutang' : 'Debt Analytics & Export'}
              </h2>
              <p className="text-xs text-on-surface-variant mt-0.5">
                {isBm
                  ? 'Prinsipal, caj pelarasan, dan jumlah dibayar diasingkan secara tepat.'
                  : 'Principal, fees/adjustments, and paid amounts separated cleanly.'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                disabled={debts.length === 0}
                onClick={() => {
                  downloadDebtCsv(debts, lang);
                  onShowToast(isBm ? 'Fail CSV hutang dimuat turun!' : 'Debt CSV exported!');
                }}
                className="min-h-[44px] px-3.5 rounded-xl bg-primary text-on-primary text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 disabled:opacity-50"
              >
                <Download size={15} />
                <span>{isBm ? 'Eksport CSV' : 'Export CSV'}</span>
              </button>
              <button
                type="button"
                disabled={debts.length === 0}
                onClick={() => {
                  downloadDebtJson(debts, lang);
                  onShowToast(isBm ? 'Fail JSON hutang dimuat turun!' : 'Debt JSON exported!');
                }}
                className="min-h-[44px] px-3.5 rounded-xl bg-surface-container-low border border-outline-variant/45 text-xs sm:text-sm font-semibold text-on-surface inline-flex items-center gap-1.5 disabled:opacity-50"
              >
                <FileJson size={15} />
                <span>{isBm ? 'Eksport JSON' : 'Export JSON'}</span>
              </button>
            </div>
          </div>

          {/* Direction Breakdown Comparison */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {[
              {
                key: 'owed',
                title: t(lang, 'i_owe'),
                data: analytics.owedBreakdown,
                accent: 'text-danger',
                bar: 'bg-danger',
              },
              {
                key: 'lent',
                title: t(lang, 'owed_to_me'),
                data: analytics.lentBreakdown,
                accent: 'text-success',
                bar: 'bg-success',
              },
            ].map((side) => {
              const paidPct =
                side.data.total > 0
                  ? Math.min(100, Math.round((side.data.paid / side.data.total) * 100))
                  : 0;
              return (
                <div
                  key={side.key}
                  className="glass-card rounded-2xl p-4 border border-outline-variant/35 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className={`text-sm font-bold ${side.accent}`}>{side.title}</h3>
                    <span className="text-xs text-on-surface-variant tabular-nums">
                      {side.data.count} {isBm ? 'rekod' : side.data.count === 1 ? 'record' : 'records'} ({side.data.settledCount} {isBm ? 'selesai' : 'settled'})
                    </span>
                  </div>

                  <div className="space-y-1.5 text-xs tabular-nums">
                    <div className="flex justify-between">
                      <span className="text-on-surface-variant">
                        {isBm ? 'Prinsipal' : 'Principal'}
                      </span>
                      <span className="font-semibold text-on-surface">
                        {formatRM(side.data.principal)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-on-surface-variant">
                        {isBm ? 'Caj & Pelarasan' : 'Fees & Adjustments'}
                      </span>
                      <span className="font-semibold text-on-surface">
                        {side.data.feesAndAdjustments < 0 ? '-' : ''}
                        {formatRM(Math.abs(side.data.feesAndAdjustments))}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-on-surface-variant">
                        {isBm ? 'Sudah Dibayar / Dikutip' : 'Paid / Collected'}
                      </span>
                      <span className="font-semibold text-success">
                        {formatRM(side.data.paid)} ({paidPct}%)
                      </span>
                    </div>
                    <div className="flex justify-between pt-1 border-t border-outline-variant/25">
                      <span className="font-bold text-on-surface">
                        {isBm ? 'Baki Tertunggak' : 'Remaining'}
                      </span>
                      <span className={`font-bold ${side.accent}`}>
                        {formatRM(side.data.remaining)}
                      </span>
                    </div>
                  </div>

                  <div className="w-full h-2 rounded-full bg-surface-container-high overflow-hidden">
                    <div
                      className={`h-full rounded-full ${side.bar}`}
                      style={{ width: `${paidPct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {/* 6-Month Activity SVG Bar Chart */}
          <div className="glass-card rounded-2xl p-4 sm:p-5 border border-outline-variant/35 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-on-surface">
                  {isBm ? 'Aktiviti 6 Bulan Terkini' : '6-Month Debt & Settlement Activity'}
                </h3>
                <p className="text-xs text-on-surface-variant">
                  {isBm
                    ? 'Rekod baharu dicipta vs jumlah dibayar/dikutip setiap bulan.'
                    : 'New obligations created vs repayments & collections per month.'}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3 text-[11px] font-semibold">
                <span className="inline-flex items-center gap-1.5 text-on-surface-variant">
                  <span className="w-2.5 h-2.5 rounded-xs bg-danger inline-block" />
                  {t(lang, 'i_owe')}
                </span>
                <span className="inline-flex items-center gap-1.5 text-on-surface-variant">
                  <span className="w-2.5 h-2.5 rounded-xs bg-success inline-block" />
                  {t(lang, 'owed_to_me')}
                </span>
                <span className="inline-flex items-center gap-1.5 text-on-surface-variant">
                  <span className="w-2.5 h-2.5 rounded-xs bg-primary inline-block" />
                  {isBm ? 'Bayaran' : 'Payments'}
                </span>
              </div>
            </div>

            {(() => {
              const maxVal = Math.max(
                10,
                ...analytics.monthlySeries.flatMap((m) => [
                  m.owedCreated,
                  m.lentCreated,
                  m.settledVolume,
                ]),
              );
              return (
                <div className="w-full overflow-x-auto">
                  <svg
                    viewBox="0 0 600 180"
                    className="w-full min-w-[320px] h-44"
                    role="img"
                    aria-label={isBm ? 'Carta aktiviti hutang 6 bulan' : '6-month debt activity chart'}
                  >
                    {analytics.monthlySeries.map((pt, idx) => {
                      const groupX = idx * 100 + 18;
                      const barWidth = 18;
                      const maxH = 125;
                      const hOwed = (pt.owedCreated / maxVal) * maxH;
                      const hLent = (pt.lentCreated / maxVal) * maxH;
                      const hPaid = (pt.settledVolume / maxVal) * maxH;
                      const baseY = 148;
                      return (
                        <g key={pt.monthKey}>
                          <line
                            x1={groupX - 6}
                            x2={groupX + 68}
                            y1={baseY}
                            y2={baseY}
                            stroke="currentColor"
                            strokeOpacity={0.14}
                          />
                          <rect
                            x={groupX}
                            y={baseY - Math.max(2, hOwed)}
                            width={barWidth}
                            height={Math.max(2, hOwed)}
                            rx={4}
                            fill="var(--color-danger)"
                            opacity={pt.owedCreated > 0 ? 0.9 : 0.18}
                          />
                          <rect
                            x={groupX + 22}
                            y={baseY - Math.max(2, hLent)}
                            width={barWidth}
                            height={Math.max(2, hLent)}
                            rx={4}
                            fill="var(--color-success)"
                            opacity={pt.lentCreated > 0 ? 0.9 : 0.18}
                          />
                          <rect
                            x={groupX + 44}
                            y={baseY - Math.max(2, hPaid)}
                            width={barWidth}
                            height={Math.max(2, hPaid)}
                            rx={4}
                            fill="var(--color-primary)"
                            opacity={pt.settledVolume > 0 ? 0.9 : 0.18}
                          />
                          <text
                            x={groupX + 31}
                            y={168}
                            textAnchor="middle"
                            fontSize="11"
                            fill="currentColor"
                            opacity={0.72}
                          >
                            {pt.label}
                          </text>
                        </g>
                      );
                    })}
                  </svg>
                </div>
              );
            })()}
          </div>

          {/* Top Counterparties Exposure */}
          <div className="glass-card rounded-2xl p-4 sm:p-5 border border-outline-variant/35 space-y-3">
            <h3 className="text-sm font-bold text-on-surface">
              {isBm ? 'Pendedahan Tertinggi Ikut Individu' : 'Top Counterparty Exposures'}
            </h3>
            {analytics.topCounterparties.length === 0 ? (
              <p className="text-xs text-on-surface-variant">
                {isBm
                  ? 'Tiada baki hutang atau pinjaman aktif buat masa ini.'
                  : 'No active outstanding balances across counterparties right now.'}
              </p>
            ) : (
              <div className="space-y-2.5">
                {analytics.topCounterparties.map((cp) => (
                  <div
                    key={cp.name}
                    className="rounded-xl p-3 bg-surface-container-low/75 border border-outline-variant/30 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-on-surface truncate">{cp.name}</p>
                      <p className="text-xs text-on-surface-variant tabular-nums">
                        {cp.openCount} {isBm ? 'rekod aktif' : 'open'} ·{' '}
                        {t(lang, 'i_owe')}: {formatRM(cp.owedRemaining)} ·{' '}
                        {t(lang, 'owed_to_me')}: {formatRM(cp.lentRemaining)}
                      </p>
                    </div>
                    <span
                      className={`text-sm font-bold tabular-nums shrink-0 ${
                        cp.netBalance >= 0 ? 'text-success' : 'text-danger'
                      }`}
                    >
                      {cp.netBalance > 0 ? '+' : cp.netBalance < 0 ? '-' : ''}
                      {formatRM(Math.abs(cp.netBalance))}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Accounting Isolation Guarantee Notice */}
          <div className="rounded-2xl p-4 bg-primary-fixed/35 border border-primary/25 flex items-start gap-3">
            <Info size={18} className="text-primary shrink-0 mt-0.5" />
            <div className="space-y-1 text-xs leading-relaxed text-on-surface">
              <p className="font-bold">
                {isBm
                  ? 'Dasar Pengasingan Perakaunan SiswaBajet'
                  : 'SiswaBajet Accounting Isolation Guarantee'}
              </p>
              <p className="text-on-surface-variant">
                {isBm
                  ? 'Prinsipal pinjaman, bayaran balik, dan kutipan hutang tidak dikira sebagai Perbelanjaan atau Pendapatan biasa bulanan supaya tiada kiraan berganda dalam bajet harian anda.'
                  : 'Borrowed principal, lent principal, repayments, and collections never inflate your monthly Expenses, Income, or Daily Safe-to-Spend limits.'}
              </p>
            </div>
          </div>
        </section>
      ) : (
        /* RECORDS VIEW */
        <section className="space-y-3">
          {filteredDebts.length === 0 ? (
            <div className="glass-card rounded-2xl p-8 text-center flex flex-col items-center gap-3 border border-outline-variant/35">
              <div className="w-12 h-12 rounded-2xl bg-primary-fixed/60 text-primary flex items-center justify-center">
                <HandCoins size={22} />
              </div>
              <div className="space-y-1 max-w-sm">
                <h2 className="text-base font-bold text-on-surface">
                  {debts.length === 0
                    ? isBm
                      ? 'Tiada rekod hutang atau pinjaman lagi'
                      : 'No debt or lending records yet'
                    : isBm
                      ? 'Tiada rekod sepadan dengan penapis ini'
                      : 'No records match these filters'}
                </h2>
                <p className="text-xs sm:text-sm text-on-surface-variant">
                  {debts.length === 0
                    ? isBm
                      ? 'Tambah rekod Saya Berhutang atau Orang Hutang Saya untuk mula menjejak bayaran ansuran.'
                      : 'Add an I Owe or Owed to Me record to track partial payments and collections clearly.'
                    : isBm
                      ? 'Cuba tukar penapis status, arah, atau kata carian anda.'
                      : 'Try switching status tabs, direction, or clearing your search.'}
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2.5">
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="min-h-[44px] px-4 rounded-xl bg-surface-container-low border border-outline-variant/45 text-sm font-semibold text-primary"
                  >
                    {isBm ? 'Set Semula Penapis' : 'Reset Filters'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => openCreateForm()}
                  className="min-h-[44px] px-4 rounded-xl bg-primary text-on-primary text-sm font-bold inline-flex items-center gap-2"
                >
                  <Plus size={17} />
                  <span>{t(lang, 'add_debt_record')}</span>
                </button>
              </div>
            </div>
          ) : (
            filteredDebts.map((debt) => {
              const due = computeDebtDueStatus(debt);
              const progressPct = computeDebtProgressPct(debt);
              const isOpen = debt.status === 'active' || debt.status === 'partially_paid';

              const statusLabel =
                debt.status === 'settled'
                  ? debt.archived
                    ? isBm
                      ? 'Selesai · Diarkibkan'
                      : 'Settled · Archived'
                    : isBm
                      ? 'Selesai'
                      : 'Settled'
                  : debt.status === 'cancelled'
                    ? isBm
                      ? 'Dibatalkan'
                      : 'Cancelled'
                    : due.isOverdue
                      ? isBm
                        ? `Lewat ${Math.abs(due.daysUntilDue ?? 0)} hari`
                        : `Overdue ${Math.abs(due.daysUntilDue ?? 0)}d`
                      : due.isDueSoon
                        ? due.daysUntilDue === 0
                          ? isBm
                            ? 'Tamat hari ini'
                            : 'Due today'
                          : isBm
                            ? `Tamat ${due.daysUntilDue} hari lagi`
                            : `Due in ${due.daysUntilDue}d`
                        : debt.status === 'partially_paid'
                          ? isBm
                            ? 'Sebahagian'
                            : 'Partial'
                          : isBm
                            ? 'Aktif'
                            : 'Open';

              return (
                <article
                  key={debt.id}
                  className="glass-card rounded-2xl p-4 sm:p-5 border border-outline-variant/35 space-y-3"
                >
                  {/* Top metadata + remaining figure */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-on-surface-variant flex-wrap">
                        <span
                          className={
                            debt.direction === 'owed' ? 'text-danger' : 'text-success'
                          }
                        >
                          {debt.direction === 'owed'
                            ? t(lang, 'i_owe')
                            : t(lang, 'owed_to_me')}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="text-on-surface font-bold">
                          {debt.counterpartyName}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className={due.isOverdue ? 'text-danger font-bold' : ''}>
                          {statusLabel}
                        </span>
                      </div>

                      <h3 className="text-base font-bold text-on-surface break-words">
                        {debt.title}
                      </h3>

                      {debt.notes && (
                        <p className="text-xs text-on-surface-variant line-clamp-2 break-words">
                          {debt.notes}
                        </p>
                      )}
                    </div>

                    <div className="text-right shrink-0">
                      <span
                        className={`text-lg sm:text-xl font-bold tabular-nums block ${
                          debt.status === 'settled'
                            ? 'text-success'
                            : debt.status === 'cancelled'
                              ? 'text-on-surface-variant line-through'
                              : debt.direction === 'owed'
                                ? 'text-danger'
                                : 'text-primary'
                        }`}
                      >
                        {formatRM(debt.remainingAmount)}
                      </span>
                      <span className="text-xs text-on-surface-variant tabular-nums">
                        {isBm ? 'drpd' : 'of'} {formatRM(debt.totalAmount)}
                      </span>
                    </div>
                  </div>

                  {/* Progress Bar & Dates */}
                  <div className="space-y-1.5">
                    <div className="w-full h-2 rounded-full bg-surface-container-high overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          debt.status === 'settled' ? 'bg-success' : 'bg-primary'
                        }`}
                        style={{ width: `${progressPct}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between gap-2 text-xs text-on-surface-variant flex-wrap tabular-nums">
                      <span>
                        {debt.direction === 'lent'
                          ? isBm
                            ? 'Dikutip'
                            : 'Collected'
                          : isBm
                            ? 'Dibayar'
                            : 'Paid'}
                        : {formatRM(debt.paidAmount)} ({progressPct}%)
                      </span>
                      <span>
                        {debt.dueDateKey
                          ? `${isBm ? 'Akhir' : 'Due'}: ${formatShortDate(debt.dueDateKey, lang)}`
                          : `${isBm ? 'Rekod' : 'Created'}: ${formatShortDate(debt.createdDateKey, lang)}`}
                      </span>
                    </div>
                  </div>

                  {/* Action Row */}
                  <div className="pt-0.5 flex flex-wrap items-center gap-2">
                    {isOpen && (
                      <button
                        type="button"
                        onClick={() => setPaymentTargetId(debt.id)}
                        className="min-h-[44px] px-3.5 rounded-xl bg-primary text-on-primary text-xs sm:text-sm font-bold hover:bg-primary-container inline-flex items-center gap-1.5 shadow-xs"
                      >
                        <PlusCircle size={15} />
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

                    <button
                      type="button"
                      onClick={() => setDetailTargetId(debt.id)}
                      className="min-h-[44px] px-3.5 rounded-xl bg-surface-container-low border border-outline-variant/45 text-xs sm:text-sm font-semibold text-on-surface hover:bg-surface-container inline-flex items-center gap-1.5"
                    >
                      <History size={15} />
                      <span>
                        {isBm ? 'Sejarah' : 'History'} ({debt.paymentCount})
                      </span>
                    </button>

                    {debt.status !== 'cancelled' && (
                      <button
                        type="button"
                        onClick={() => openEditForm(debt)}
                        className="min-h-[44px] px-3 rounded-xl bg-surface-container-low border border-outline-variant/45 text-xs sm:text-sm font-semibold text-on-surface hover:bg-surface-container inline-flex items-center gap-1.5"
                      >
                        <Edit3 size={14} />
                        <span>{isBm ? 'Edit' : 'Edit'}</span>
                      </button>
                    )}

                    {debt.status === 'settled' && (
                      <>
                        <button
                          type="button"
                          disabled={archivingId === debt.id}
                          onClick={() => void handleQuickArchive(debt)}
                          className="min-h-[44px] px-3 rounded-xl bg-surface-container-low border border-outline-variant/45 text-xs sm:text-sm font-semibold text-on-surface hover:bg-surface-container inline-flex items-center gap-1.5 disabled:opacity-60"
                        >
                          {archivingId === debt.id ? (
                            <Loader2 size={14} className="animate-spin" />
                          ) : debt.archived ? (
                            <ArchiveRestore size={14} />
                          ) : (
                            <Archive size={14} />
                          )}
                          <span>
                            {debt.archived
                              ? isBm
                                ? 'Pulihkan'
                                : 'Unarchive'
                              : isBm
                                ? 'Arkib'
                                : 'Archive'}
                          </span>
                        </button>

                        {confirmDeleteCardId !== debt.id ? (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteCardId(debt.id)}
                            className="min-h-[44px] px-3 rounded-xl bg-error-container/50 border border-danger/30 text-xs sm:text-sm font-semibold text-danger hover:bg-error-container inline-flex items-center gap-1.5"
                          >
                            <Trash2 size={14} />
                            <span>{isBm ? 'Padam' : 'Delete'}</span>
                          </button>
                        ) : (
                          <div className="flex items-center gap-1.5 w-full sm:w-auto pt-1 sm:pt-0">
                            <button
                              type="button"
                              disabled={deletingId === debt.id}
                              onClick={() => void handleConfirmDeleteCard(debt)}
                              className="min-h-[44px] px-3 rounded-xl bg-danger text-white text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-60"
                            >
                              {deletingId === debt.id && (
                                <Loader2 size={13} className="animate-spin" />
                              )}
                              <span>{isBm ? 'Sahkan Padam' : 'Confirm Delete'}</span>
                            </button>
                            <button
                              type="button"
                              disabled={deletingId === debt.id}
                              onClick={() => setConfirmDeleteCardId(null)}
                              className="min-h-[44px] px-3 rounded-xl bg-surface-container-low border border-outline-variant/40 text-xs font-semibold text-on-surface"
                            >
                              {isBm ? 'Batal' : 'Keep'}
                            </button>
                          </div>
                        )}
                      </>
                    )}
                  </div>
                </article>
              );
            })
          )}
        </section>
      )}

      {/* Paginated Load More */}
      {viewMode !== 'reports' && hasMore && (
        <div className="pt-1">
          <button
            type="button"
            disabled={loadingMore}
            onClick={() => void onLoadMore()}
            className="w-full min-h-[44px] rounded-xl bg-surface-container-low border border-outline-variant/45 text-sm font-semibold text-primary hover:bg-surface-container inline-flex items-center justify-center gap-2 disabled:opacity-60"
          >
            {loadingMore && <Loader2 size={16} className="animate-spin" />}
            <span>{isBm ? 'Muat Lagi Rekod' : 'Load More Records'}</span>
          </button>
        </div>
      )}

      {/* Modals / Bottom Sheets */}
      <DebtFormSheet
        lang={lang}
        isOpen={formOpen}
        editingDebt={editingDebt}
        prefillDirection={prefillDirection}
        prefillCounterpartyName={prefillName}
        prefillCounterpartyPhone={prefillPhone}
        recentCounterparties={recentCounterparties}
        onClose={() => {
          setFormOpen(false);
          setEditingDebt(null);
        }}
        onCreate={onCreateDebt}
        onUpdateDetails={onUpdateDebtDetails}
      />

      <DebtPaymentSheet
        lang={lang}
        debt={paymentTarget}
        initialAmount={paymentPrefillAmount}
        onClose={() => {
          setPaymentTargetId(null);
          setPaymentPrefillAmount(undefined);
        }}
        onSubmitPayment={onRecordPayment}
      />

      <DebtDetailSheet
        lang={lang}
        uid={uid}
        accountHolderName={accountHolderName}
        debt={detailTarget}
        onClose={() => setDetailTargetId(null)}
        onOpenRecordPayment={(d, initialAmount) => {
          setDetailTargetId(null);
          setPaymentPrefillAmount(initialAmount);
          setPaymentTargetId(d.id);
        }}
        onOpenEditDetails={(d) => {
          setDetailTargetId(null);
          openEditForm(d);
        }}
        onArchiveToggle={onArchiveToggle}
        onCancelDebt={onCancelDebt}
        onVoidPayment={onVoidPayment}
        onDebtUpdated={onDebtUpdated}
        onDeleteSettledDebt={onDeleteSettledDebt}
        onShowToast={onShowToast}
      />
    </>
  );
};
