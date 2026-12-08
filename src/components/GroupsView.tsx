import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CalendarDays,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  History,
  Hourglass,
  MessageSquare,
  Plus,
  QrCode,
  Receipt,
  Share2,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { t } from '../i18n';
import {
  buildGroupBalancesSummaryText,
  buildPaymentDetailsText,
  buildWhatsAppReminderMessage,
  buildWhatsAppUrl,
  formatCycleLabel,
  formatRM,
  formatShortDate,
  isDateInCycle,
  normalizeMalaysianPhone,
  sanitizeDecimalDraft,
  type BudgetCycleRange,
} from '../store';
import type {
  GroupBill,
  GroupSettlement,
  Housemate,
  Language,
  SplitGroup,
} from '../types';
import { SplitBillWizard, type SplitBillDraft } from './SplitBillWizard';

interface GroupsViewProps {
  lang: Language;
  selectedMonthKey: string;
  cycleRange: BudgetCycleRange;
  groups: SplitGroup[];
  activeGroupId: string;
  groupBills: GroupBill[];
  settlements: GroupSettlement[];
  wizardOpen: boolean;
  wizardDraft?: SplitBillDraft | null;
  onSelectGroup: (groupId: string) => void;
  onCreateGroup: (group: SplitGroup) => void;
  onDeleteGroup: (groupId: string) => Promise<void>;
  onAddMember: (groupId: string, member: Housemate) => void;
  onOpenWizard: () => void;
  onCloseWizard: () => void;
  onRecordPayment: (settlementId: string) => void;
  onConfirmSettlement: (settlementId: string) => void;
  onSaveSplitBill: (payload: {
    bill: GroupBill;
    payer: Housemate;
    settlementsToCreate: Array<Omit<GroupSettlement, 'id'>>;
  }) => void;
  onShowToast: (msg: string) => void;
}

const AVATAR_CLASSES = [
  'bg-primary text-on-primary',
  'bg-primary-fixed text-on-primary-fixed-variant',
  'bg-tertiary-fixed text-on-tertiary-fixed-variant',
  'bg-surface-container-high text-on-surface',
];

function computeInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'M';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export const GroupsView: React.FC<GroupsViewProps> = ({
  lang,
  selectedMonthKey,
  cycleRange,
  groups,
  activeGroupId,
  groupBills,
  settlements,
  wizardOpen,
  wizardDraft,
  onSelectGroup,
  onCreateGroup,
  onDeleteGroup,
  onAddMember,
  onOpenWizard,
  onCloseWizard,
  onRecordPayment,
  onConfirmSettlement,
  onSaveSplitBill,
  onShowToast,
}) => {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copiedDetailsId, setCopiedDetailsId] = useState<string | null>(null);
  const [summaryCopied, setSummaryCopied] = useState(false);
  const [historyModalOpen, setHistoryModalOpen] = useState(false);
  const [shareSummaryOpen, setShareSummaryOpen] = useState(false);

  const [newGroupOpen, setNewGroupOpen] = useState(false);
  const [groupName, setGroupName] = useState('');
  const [groupLocation, setGroupLocation] = useState('');
  const [groupPool, setGroupPool] = useState('');
  const [draftMembers, setDraftMembers] = useState<Array<{ name: string; phone: string }>>([
    { name: '', phone: '' },
  ]);

  const [addMemberOpen, setAddMemberOpen] = useState(false);
  const [memberName, setMemberName] = useState('');
  const [memberPhone, setMemberPhone] = useState('');

  // Bug #1 fix: Confirmation dialog state + deleting state
  const [confirmDeleteTarget, setConfirmDeleteTarget] = useState<SplitGroup | null>(null);
  const [deletingGroupId, setDeletingGroupId] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const activeGroup = groups.find((g) => g.id === activeGroupId) ?? groups[0];

  const handleCreateGroupSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!groupName.trim()) return;
    const now = Date.now();
    const validMembers = draftMembers
      .filter((m) => m.name.trim())
      .map((m, idx) => ({
        id: `m-${now}-${idx}`,
        name: m.name.trim().slice(0, 60),
        initials: computeInitials(m.name),
        phone: m.phone.trim().slice(0, 30),
        avatarClass: AVATAR_CLASSES[idx % AVATAR_CLASSES.length],
      }));

    if (validMembers.length === 0) {
      validMembers.push({
        id: `m-${now}-0`,
        name: lang === 'bm' ? 'Anda' : 'You',
        initials: 'YOU',
        phone: '',
        avatarClass: AVATAR_CLASSES[0],
      });
    }

    const poolNum = groupPool.trim() ? Math.max(0, Number.parseFloat(groupPool) || 0) : 0;

    const newGroup: SplitGroup = {
      id: `grp-${now}`,
      name: groupName.trim().slice(0, 80),
      location: (groupLocation.trim() || `${validMembers.length} ${lang === 'bm' ? 'ahli' : 'members'}`).slice(0, 80),
      monthlyPool: poolNum,
      members: validMembers,
    };

    onCreateGroup(newGroup);
    setGroupName('');
    setGroupLocation('');
    setGroupPool('');
    setDraftMembers([{ name: '', phone: '' }]);
    setNewGroupOpen(false);
  };

  const handleAddMemberSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeGroup || !memberName.trim()) return;
    const now = Date.now();
    const nextIdx = activeGroup.members.length;
    onAddMember(activeGroup.id, {
      id: `m-${now}`,
      name: memberName.trim().slice(0, 60),
      initials: computeInitials(memberName),
      phone: memberPhone.trim().slice(0, 30),
      avatarClass: AVATAR_CLASSES[nextIdx % AVATAR_CLASSES.length],
    });
    setMemberName('');
    setMemberPhone('');
    setAddMemberOpen(false);
  };

  const handleConfirmDeleteGroup = async () => {
    if (!confirmDeleteTarget) return;
    const target = confirmDeleteTarget;
    setDeletingGroupId(target.id);
    setDeleteError(null);
    try {
      await onDeleteGroup(target.id);
      setConfirmDeleteTarget(null);
    } catch (err) {
      setDeleteError(
        err instanceof Error
          ? err.message
          : lang === 'bm'
            ? 'Gagal memadam kumpulan. Sila cuba lagi.'
            : 'Failed to delete group. Please try again.',
      );
    } finally {
      setDeletingGroupId(null);
    }
  };

  if (wizardOpen && activeGroup) {
    return (
      <SplitBillWizard
        lang={lang}
        group={activeGroup}
        initialDraft={wizardDraft}
        onCancel={onCloseWizard}
        onSaveBill={onSaveSplitBill}
      />
    );
  }

  const groupSettlements = activeGroup
    ? settlements.filter((s) => s.groupId === activeGroup.id)
    : [];
  const pendingSettlements = groupSettlements.filter((s) => s.status !== 'settled');
  const settledHistory = groupSettlements.filter((s) => s.status === 'settled');
  const totalOwedInGroup = pendingSettlements.reduce((acc, s) => acc + s.amount, 0);

  const billsInActiveGroup = activeGroup
    ? groupBills.filter((b) => b.groupId === activeGroup.id)
    : [];
  const billsInSelectedMonth = billsInActiveGroup.filter((b) =>
    b.dateKey ? isDateInCycle(b.dateKey, cycleRange) : b.monthKey === selectedMonthKey,
  );
  const periodLabel = formatCycleLabel(
    selectedMonthKey,
    cycleRange.mode,
    cycleRange.paydayDay,
    lang,
  );

  // Aggregate who owes whom net balances inside active group
  const netBalancesMap = new Map<
    string,
    { fromName: string; toName: string; amount: number; duitNowPhone?: string }
  >();
  for (const s of pendingSettlements) {
    const key = `${s.fromName}→${s.toName}`;
    const payerMember = activeGroup?.members.find(
      (m) => m.id === s.toMemberId || m.name === s.toName,
    );
    const normalizedPhone =
      normalizeMalaysianPhone(s.duitNowPhone || payerMember?.phone)?.e164 ?? '';
    const existing = netBalancesMap.get(key);
    if (existing) {
      existing.amount = Math.round((existing.amount + s.amount) * 100) / 100;
      if (!existing.duitNowPhone && normalizedPhone) {
        existing.duitNowPhone = normalizedPhone;
      }
    } else {
      netBalancesMap.set(key, {
        fromName: s.fromName,
        toName: s.toName,
        amount: s.amount,
        duitNowPhone: normalizedPhone || undefined,
      });
    }
  }
  const netSummaryRows = Array.from(netBalancesMap.values());
  const groupSummaryText = activeGroup
    ? buildGroupBalancesSummaryText({
        lang,
        groupName: activeGroup.name,
        totalOwed: totalOwedInGroup,
        rows: netSummaryRows,
        periodLabel,
      })
    : '';

  const copyTextSafe = async (text: string): Promise<boolean> => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch {
      // Fallback below when clipboard API is unavailable or denied
    }
    try {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(textarea);
      return ok;
    } catch {
      return false;
    }
  };

  const handleCopyPhone = async (settlementId: string, phoneText: string) => {
    if (!phoneText) return;
    const ok = await copyTextSafe(phoneText);
    if (!ok) return;
    setCopiedId(settlementId);
    onShowToast(
      lang === 'en' ? `Copied ${phoneText} to clipboard!` : `Disalin ${phoneText}!`,
    );
    window.setTimeout(() => setCopiedId((prev) => (prev === settlementId ? null : prev)), 2000);
  };

  const handleCopyPaymentDetails = async (settlementId: string, detailsText: string) => {
    const ok = await copyTextSafe(detailsText);
    if (!ok) return;
    setCopiedDetailsId(settlementId);
    onShowToast(
      lang === 'bm'
        ? 'Butiran bayaran disalin ke papan keratan!'
        : 'Payment details copied to clipboard!',
    );
    window.setTimeout(
      () => setCopiedDetailsId((prev) => (prev === settlementId ? null : prev)),
      2000,
    );
  };

  const handleCopyGroupSummary = async () => {
    if (!groupSummaryText) return;
    const ok = await copyTextSafe(groupSummaryText);
    if (!ok) return;
    setSummaryCopied(true);
    onShowToast(
      lang === 'bm'
        ? 'Ringkasan baki kumpulan disalin!'
        : 'Group balances summary copied!',
    );
    window.setTimeout(() => setSummaryCopied(false), 2000);
  };

  return (
    <>
      {!activeGroup ? (
        <section className="glass-card rounded-2xl p-10 text-center flex flex-col items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-primary-fixed text-on-primary-fixed-variant flex items-center justify-center">
            <Users size={28} />
          </div>
          <div className="max-w-md">
            <h1 className="text-[24px] leading-8 font-bold text-on-surface">
              {lang === 'en' ? 'Create Your First Split Group' : 'Cipta Kumpulan Kongsi Bil Pertama'}
            </h1>
            <p className="text-sm text-on-surface-variant mt-1.5 leading-relaxed">
              {lang === 'en'
                ? 'Add your rumah sewa housemates or study squad (only names required) to split bills cleanly.'
                : 'Tambah rakan rumah sewa atau kumpulan belajar (hanya nama diperlukan) untuk bahagi bil dengan mudah.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setNewGroupOpen(true)}
            className="min-h-[44px] px-5 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container transition-all inline-flex items-center gap-2 shadow-sm"
          >
            <Plus size={18} />
            <span>{lang === 'en' ? 'New Split Group' : 'Kumpulan Baharu'}</span>
          </button>
        </section>
      ) : (
        <>
          {/* Group Cards Grid (each group card has a visible Trash2 Delete Group button) */}
          <section className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-bold uppercase tracking-wider text-on-surface-variant">
                {lang === 'bm' ? 'Senarai Kumpulan Anda' : 'Your Split Groups'} ({groups.length})
              </h2>
              <button
                type="button"
                onClick={() => setNewGroupOpen(true)}
                className="min-h-[36px] px-3.5 rounded-full bg-surface-container-lowest border border-dashed border-primary/50 text-primary text-xs font-semibold hover:bg-primary-fixed/30 transition-all inline-flex items-center gap-1"
              >
                <Plus size={14} />
                <span>{lang === 'en' ? 'New Group' : 'Kumpulan Baharu'}</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {groups.map((grp) => {
                const isActive = grp.id === activeGroup.id;
                const grpPending = settlements
                  .filter((s) => s.groupId === grp.id && s.status !== 'settled')
                  .reduce((acc, s) => acc + s.amount, 0);
                return (
                  <div
                    key={grp.id}
                    className={`glass-card rounded-2xl p-4 flex items-start justify-between gap-3 transition-all border ${
                      isActive
                        ? 'border-primary ring-2 ring-primary/20'
                        : 'border-outline-variant/40 hover:border-primary/40'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onSelectGroup(grp.id)}
                      className="flex-1 min-w-0 text-left"
                    >
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-on-surface truncate">
                          {grp.name}
                        </span>
                        {isActive && (
                          <span className="px-2 py-0.5 rounded-full bg-primary-fixed text-on-primary-fixed-variant text-[10px] font-bold">
                            {lang === 'bm' ? 'Aktif' : 'Active'}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-on-surface-variant mt-0.5 truncate">
                        {grp.members.length} {lang === 'bm' ? 'ahli' : 'members'} · {grp.location}
                      </p>
                      <p
                        className={`text-xs font-semibold mt-1.5 tabular-nums ${
                          grpPending > 0 ? 'text-warning' : 'text-success'
                        }`}
                      >
                        {grpPending > 0
                          ? `${formatRM(grpPending)} ${lang === 'bm' ? 'belum selesai' : 'pending'}`
                          : lang === 'bm'
                            ? 'Semua selesai'
                            : 'All settled'}
                      </p>
                    </button>

                    <button
                      type="button"
                      aria-label={`${t(lang, 'delete_group')} ${grp.name}`}
                      title={t(lang, 'delete_group')}
                      onClick={(e) => {
                        e.stopPropagation();
                        setDeleteError(null);
                        setConfirmDeleteTarget(grp);
                      }}
                      className="w-9 h-9 rounded-xl bg-error-container/50 text-danger hover:bg-error-container flex items-center justify-center shrink-0 transition-colors"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Active Group Detail Header (with visible Delete Group button inside detail page too) */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-[28px] leading-9 font-bold text-on-surface tracking-[-0.015em]">
                {activeGroup.name}
              </h1>
              <p className="text-sm text-on-surface-variant mt-1">
                {activeGroup.members.map((m) => m.name).join(', ')}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setAddMemberOpen(true)}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl glass-card text-on-surface text-xs font-semibold hover:bg-surface-container-lowest transition-all min-h-[42px] whitespace-nowrap"
              >
                <UserPlus size={16} className="text-primary" />
                <span>{lang === 'en' ? 'Add Member' : 'Tambah Ahli'}</span>
              </button>
              <button
                type="button"
                onClick={() => setHistoryModalOpen(true)}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl glass-card text-primary text-xs font-semibold hover:bg-surface-container-lowest transition-all min-h-[42px] whitespace-nowrap"
              >
                <History size={16} />
                <span>{t(lang, 'settlement_history')}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setDeleteError(null);
                  setConfirmDeleteTarget(activeGroup);
                }}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl border border-danger/30 bg-error-container/40 text-danger text-xs font-semibold hover:bg-error-container transition-all min-h-[42px] whitespace-nowrap"
              >
                <Trash2 size={15} />
                <span>{t(lang, 'delete_group')}</span>
              </button>
              <button
                type="button"
                onClick={onOpenWizard}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container transition-all min-h-[42px] shadow-sm whitespace-nowrap"
              >
                <Plus size={16} />
                <span>{t(lang, 'add_split_bill')}</span>
              </button>
            </div>
          </div>

          {/* Net Balance Hero Card & Who Owes Whom Summary */}
          <section className="glass-card rounded-2xl p-6 relative overflow-hidden">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 relative z-10">
              <div className="flex flex-col gap-2">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-semibold text-on-surface-variant uppercase tracking-wider">
                    {t(lang, 'net_balance')}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${
                      totalOwedInGroup > 0
                        ? 'bg-error-container text-danger'
                        : 'bg-success/15 text-success'
                    }`}
                  >
                    <CheckCircle2 size={14} />
                    <span>
                      {totalOwedInGroup > 0 ? t(lang, 'action_needed') : t(lang, 'all_settled')}
                    </span>
                  </span>
                </div>

                <div
                  className={`text-[32px] lg:text-[38px] leading-[44px] font-bold tabular-nums ${
                    totalOwedInGroup > 0 ? 'text-danger' : 'text-success'
                  }`}
                >
                  {totalOwedInGroup > 0
                    ? formatRM(totalOwedInGroup)
                    : lang === 'en'
                      ? 'RM 0.00 · All Settled'
                      : 'RM 0.00 · Selesai'}
                </div>

                <p className="text-xs text-on-surface-variant">{t(lang, 'next_due_date')}</p>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={handleCopyGroupSummary}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-surface-container-lowest border border-outline-variant/60 text-on-surface text-xs font-semibold hover:border-primary hover:text-primary transition-all min-h-[36px]"
                  >
                    {summaryCopied ? <Check size={14} className="text-success" /> : <Copy size={14} />}
                    <span>
                      {summaryCopied
                        ? t(lang, 'copied')
                        : lang === 'bm'
                          ? 'Salin Ringkasan Baki'
                          : 'Copy Group Summary'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShareSummaryOpen(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-primary-fixed/60 border border-primary/30 text-on-primary-fixed-variant text-xs font-semibold hover:bg-primary-fixed transition-all min-h-[36px]"
                  >
                    <Share2 size={14} />
                    <span>{lang === 'bm' ? 'Kongsi Ringkasan' : 'Share Summary'}</span>
                  </button>
                </div>
              </div>

              {netSummaryRows.length > 0 && (
                <div className="bg-surface-container-low/80 rounded-xl p-4 min-w-[240px] border border-outline-variant/30 flex flex-col gap-2">
                  <span className="text-xs font-bold text-on-surface-variant uppercase tracking-wider">
                    {lang === 'bm' ? 'Ringkasan Siapa Berhutang' : 'Who Owes Whom Summary'}
                  </span>
                  {netSummaryRows.map((row) => (
                    <div
                      key={`${row.fromName}-${row.toName}`}
                      className="flex items-center justify-between gap-3 text-xs"
                    >
                      <span className="font-semibold text-on-surface truncate">
                        {row.fromName} → {row.toName}
                      </span>
                      <span className="font-bold text-primary tabular-nums shrink-0">
                        {formatRM(row.amount)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>

          {/* Bills List for Selected Period */}
          <section className="glass-card rounded-2xl p-6 flex flex-col gap-4">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-2">
                <Receipt size={18} className="text-primary" />
                <h2 className="text-[18px] leading-6 font-semibold text-on-surface">
                  {cycleRange.mode === 'payday'
                    ? lang === 'bm'
                      ? 'Bil Kitaran Ini'
                      : 'Bills This Cycle'
                    : lang === 'bm'
                      ? 'Bil Bulan Ini'
                      : 'Bills This Month'}{' '}
                  ({periodLabel})
                </h2>
              </div>
              <span className="text-xs text-on-surface-variant tabular-nums">
                {billsInSelectedMonth.length} {lang === 'bm' ? 'bil' : 'bills'} ·{' '}
                {billsInActiveGroup.length} {lang === 'bm' ? 'jumlah' : 'total'}
              </span>
            </div>

            {billsInSelectedMonth.length === 0 ? (
              <div className="py-6 px-4 rounded-xl bg-surface-container-low/60 border border-dashed border-outline-variant/50 text-center flex flex-col items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-primary-fixed/60 text-primary flex items-center justify-center">
                  <Receipt size={18} />
                </div>
                <p className="text-sm font-semibold text-on-surface">
                  {lang === 'bm'
                    ? `Tiada bil direkodkan untuk ${periodLabel}`
                    : `No bills recorded for ${periodLabel}`}
                </p>
                <p className="text-xs text-on-surface-variant max-w-md">
                  {lang === 'bm'
                    ? 'Tambah bil makan, Unifi, atau rumah sewa untuk kira bahagian setiap ahli termasuk caj perkhidmatan & SST.'
                    : 'Add a mamak, Unifi, or rent bill to split shares fairly—including optional 10% service charge & 6% SST.'}
                </p>
                <button
                  type="button"
                  onClick={onOpenWizard}
                  className="mt-0.5 min-h-[38px] px-4 rounded-xl bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container inline-flex items-center gap-1.5"
                >
                  <Plus size={14} />
                  <span>{t(lang, 'add_split_bill')}</span>
                </button>
              </div>
            ) : (
              <div className="divide-y divide-outline-variant/25">
                {billsInSelectedMonth.map((b) => (
                  <div key={b.id} className="py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-on-surface truncate">{b.title}</p>
                      <p className="text-xs text-on-surface-variant flex items-center gap-1.5 mt-0.5">
                        <CalendarDays size={13} />
                        <span>
                          {formatShortDate(b.dateKey, lang)} ·{' '}
                          {lang === 'bm' ? 'Dibayar oleh' : 'Paid by'} {b.payerName} · {b.splitMethod}
                        </span>
                      </p>
                    </div>
                    <span className="text-sm font-bold text-on-surface tabular-nums shrink-0">
                      {formatRM(b.total)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Who Pays Whom Pending Settlements */}
          <section className="flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h2 className="text-[20px] leading-7 font-semibold text-on-surface">
                {t(lang, 'who_pays_whom')}
              </h2>
              <span className="text-xs text-on-surface-variant tabular-nums">
                {pendingSettlements.length} {t(lang, 'pending_settlements')}
              </span>
            </div>

            {pendingSettlements.length === 0 ? (
              <div className="glass-card rounded-2xl p-8 text-center flex flex-col items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-success/15 text-success flex items-center justify-center">
                  <CheckCircle2 size={26} />
                </div>
                <h3 className="text-lg font-semibold text-on-surface">
                  {lang === 'en' ? 'Everyone is squared up!' : 'Semua rakan serumah sudah selesai!'}
                </h3>
                <button
                  type="button"
                  onClick={onOpenWizard}
                  className="min-h-[44px] px-5 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container"
                >
                  {t(lang, 'add_split_bill')}
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {pendingSettlements.map((item) => {
                  const debtorMember = activeGroup.members.find(
                    (m) => m.id === item.fromMemberId || m.name === item.fromName,
                  );
                  const payerMember = activeGroup.members.find(
                    (m) => m.id === item.toMemberId || m.name === item.toName,
                  );
                  const rawDuitNowPhone = item.duitNowPhone || payerMember?.phone || '';
                  const normalizedDuitNow = normalizeMalaysianPhone(rawDuitNowPhone);
                  const displayDuitNow = normalizedDuitNow?.e164 ?? '';
                  const reminderMessage = buildWhatsAppReminderMessage({
                    lang,
                    groupName: activeGroup.name,
                    fromName: item.fromName,
                    toName: item.toName,
                    description: item.description,
                    amount: item.amount,
                    duitNowPhone: rawDuitNowPhone,
                  });
                  const whatsappUrl = buildWhatsAppUrl({
                    recipientPhone: debtorMember?.phone,
                    message: reminderMessage,
                  });
                  const paymentDetailsText = buildPaymentDetailsText({
                    lang,
                    groupName: activeGroup.name,
                    fromName: item.fromName,
                    toName: item.toName,
                    description: item.description,
                    amount: item.amount,
                    duitNowPhone: rawDuitNowPhone,
                  });

                  return (
                    <article
                      key={item.id}
                      className="glass-card rounded-2xl p-6 flex flex-col justify-between gap-5"
                    >
                      <div className="flex flex-col gap-4">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div
                              className={`w-10 h-10 rounded-full flex items-center justify-center text-xs font-semibold shrink-0 ${
                                item.status === 'action_needed'
                                  ? 'bg-primary-fixed text-on-primary-fixed'
                                  : 'bg-secondary-fixed text-on-secondary-fixed'
                              }`}
                            >
                              {item.fromInitials}
                            </div>
                            <ArrowRight size={16} className="text-outline shrink-0" />
                            <div className="w-10 h-10 rounded-full bg-surface-container-high text-on-surface flex items-center justify-center text-xs font-semibold shrink-0">
                              {item.toInitials}
                            </div>
                            <div className="ml-1 min-w-0">
                              <h3 className="text-base font-semibold text-on-surface truncate">
                                {item.fromName} → {item.toName}
                              </h3>
                              <p className="text-xs text-on-surface-variant truncate">
                                {item.description}
                                {item.dateKey ? ` · ${formatShortDate(item.dateKey, lang)}` : ''}
                              </p>
                            </div>
                          </div>

                          <span className="text-lg font-bold text-on-surface tabular-nums shrink-0">
                            {formatRM(item.amount)}
                          </span>
                        </div>

                        {item.status === 'action_needed' ? (
                          displayDuitNow ? (
                            <div className="bg-surface-container-low/90 rounded-xl p-3.5 border border-outline-variant/40 flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2.5 min-w-0">
                                <div className="w-9 h-9 rounded-lg bg-surface-container-lowest flex items-center justify-center text-primary shadow-sm shrink-0">
                                  <QrCode size={18} />
                                </div>
                                <div className="min-w-0">
                                  <p className="text-[11px] font-semibold text-on-surface-variant">
                                    DuitNow / TNG eWallet (+60)
                                  </p>
                                  <p className="text-sm font-semibold text-on-surface tabular-nums truncate">
                                    {displayDuitNow}
                                  </p>
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() => handleCopyPhone(item.id, displayDuitNow)}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-surface-container-lowest border border-outline-variant/60 text-on-surface text-xs font-semibold hover:border-primary hover:text-primary transition-all min-h-[38px] shrink-0"
                              >
                                {copiedId === item.id ? (
                                  <Check size={14} className="text-success" />
                                ) : (
                                  <Copy size={14} />
                                )}
                                <span>{copiedId === item.id ? t(lang, 'copied') : t(lang, 'copy')}</span>
                              </button>
                            </div>
                          ) : rawDuitNowPhone.trim() ? (
                            <div className="bg-surface-container-low/70 rounded-xl p-3 border border-outline-variant/30 text-xs text-on-surface-variant">
                              {lang === 'bm'
                                ? 'Nombor DuitNow tidak sah (nombor Malaysia +60 sahaja disokong).'
                                : 'DuitNow number omitted (only Malaysian +60 numbers supported).'}
                            </div>
                          ) : null
                        ) : (
                          <div className="bg-surface-container-low/90 rounded-xl p-3.5 border border-outline-variant/40 flex items-center gap-2.5">
                            <Hourglass size={16} className="text-warning shrink-0" />
                            <span className="text-xs text-on-surface-variant">
                              {lang === 'en'
                                ? `Awaiting ${item.toName}'s confirmation`
                                : `Menunggu pengesahan ${item.toName}`}
                            </span>
                          </div>
                        )}
                      </div>

                      {item.status === 'action_needed' ? (
                        <div className="flex flex-col gap-2 pt-1">
                          <div className="flex flex-col sm:flex-row gap-2.5">
                            <button
                              type="button"
                              onClick={() => onRecordPayment(item.id)}
                              className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container transition-all min-h-[42px] shadow-sm whitespace-nowrap"
                            >
                              <CheckCircle2 size={16} />
                              <span>{t(lang, 'record_payment')}</span>
                            </button>
                            <a
                              href={whatsappUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-surface-container-lowest border border-primary text-primary text-xs font-semibold hover:bg-primary-fixed/40 transition-all min-h-[42px] whitespace-nowrap"
                            >
                              <MessageSquare size={16} />
                              <span>{t(lang, 'whatsapp_reminder')}</span>
                              <ExternalLink size={13} className="opacity-75" />
                            </a>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleCopyPaymentDetails(item.id, paymentDetailsText)}
                            className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-surface-container-low border border-outline-variant/60 text-on-surface text-xs font-semibold hover:border-primary hover:text-primary transition-all min-h-[40px]"
                          >
                            {copiedDetailsId === item.id ? (
                              <Check size={15} className="text-success" />
                            ) : (
                              <Copy size={15} />
                            )}
                            <span>
                              {copiedDetailsId === item.id
                                ? t(lang, 'copied')
                                : lang === 'bm'
                                  ? 'Salin butiran bayaran'
                                  : 'Copy payment details'}
                            </span>
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center justify-between gap-2 pt-1 flex-wrap">
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-secondary-fixed text-on-secondary-fixed text-xs font-semibold">
                            {t(lang, 'pending_confirmation')}
                          </span>
                          <button
                            type="button"
                            onClick={() => onConfirmSettlement(item.id)}
                            className="px-3 py-1.5 rounded-lg bg-success/15 text-success text-xs font-semibold hover:bg-success/25 transition-colors"
                          >
                            {t(lang, 'mark_confirmed')}
                          </button>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </>
      )}

      {/* Confirm Delete Group Dialog */}
      {confirmDeleteTarget && (
        <div
          className="fixed inset-0 z-50 bg-on-background/45 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget && !deletingGroupId) setConfirmDeleteTarget(null);
          }}
        >
          <div
            role="alertdialog"
            aria-modal="true"
            className="w-full max-w-sm glass-card bg-surface-container-lowest/95 rounded-2xl p-6 flex flex-col gap-4 shadow-2xl"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-error-container text-danger flex items-center justify-center shrink-0">
                <AlertTriangle size={20} />
              </div>
              <div>
                <h3 className="text-base font-bold text-on-surface">
                  {t(lang, 'delete_group')} · {confirmDeleteTarget.name}
                </h3>
              </div>
            </div>

            <p className="text-xs text-on-surface-variant leading-relaxed">
              {t(lang, 'delete_group_confirm')}
            </p>

            {deleteError && (
              <p className="text-xs font-semibold text-danger bg-error-container/50 rounded-lg px-3 py-2">
                {deleteError}
              </p>
            )}

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                disabled={Boolean(deletingGroupId)}
                onClick={() => setConfirmDeleteTarget(null)}
                className="min-h-[40px] px-4 rounded-xl bg-surface-container-low text-on-surface text-xs font-semibold hover:bg-surface-container"
              >
                {lang === 'bm' ? 'Batal' : 'Cancel'}
              </button>
              <button
                type="button"
                disabled={Boolean(deletingGroupId)}
                onClick={handleConfirmDeleteGroup}
                className="min-h-[40px] px-4 rounded-xl bg-danger text-white text-xs font-semibold hover:opacity-90 disabled:opacity-60 inline-flex items-center gap-1.5"
              >
                <Trash2 size={14} />
                <span>
                  {deletingGroupId
                    ? lang === 'bm'
                      ? 'Memadam...'
                      : 'Deleting...'
                    : t(lang, 'delete_group')}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create New Group Modal */}
      {newGroupOpen && (
        <div
          className="fixed inset-0 z-50 bg-on-background/40 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setNewGroupOpen(false);
          }}
        >
          <form
            onSubmit={handleCreateGroupSubmit}
            className="w-full max-w-lg glass-card bg-surface-container-lowest/95 rounded-2xl p-6 flex flex-col gap-4 shadow-2xl max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-on-surface">
                {lang === 'en' ? 'Create Split Group' : 'Cipta Kumpulan Kongsi'}
              </h3>
              <button
                type="button"
                onClick={() => setNewGroupOpen(false)}
                className="w-9 h-9 rounded-full bg-surface-container-low flex items-center justify-center"
              >
                <X size={18} />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                  {lang === 'en' ? 'Group Name' : 'Nama Kumpulan'}
                </label>
                <input
                  type="text"
                  required
                  value={groupName}
                  onChange={(e) => setGroupName(e.target.value)}
                  placeholder="e.g. Seksyen 7 House"
                  className="w-full min-h-[42px] px-3 rounded-xl bg-surface-container-low border border-outline-variant text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                  {lang === 'en' ? 'Campus / Location' : 'Lokasi / Kampus'}
                </label>
                <input
                  type="text"
                  value={groupLocation}
                  onChange={(e) => setGroupLocation(e.target.value)}
                  placeholder="e.g. Shah Alam"
                  className="w-full min-h-[42px] px-3 rounded-xl bg-surface-container-low border border-outline-variant text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                {lang === 'en' ? 'Monthly Pool Target (RM, optional)' : 'Sasaran Dana Bulanan (RM, pilihan)'}
              </label>
              <div className="relative flex items-center">
                <span className="absolute left-3 text-xs font-bold text-on-surface-variant">RM</span>
                <input
                  type="text"
                  inputMode="decimal"
                  placeholder="0.00"
                  value={groupPool}
                  onChange={(e) => setGroupPool(sanitizeDecimalDraft(e.target.value))}
                  className="w-full min-h-[42px] pl-10 pr-3 rounded-xl bg-surface-container-low border border-outline-variant text-sm tabular-nums"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-on-surface-variant">
                  {lang === 'en' ? 'Members (phone optional)' : 'Ahli Kumpulan (telefon pilihan)'}
                </span>
                <button
                  type="button"
                  onClick={() => setDraftMembers((prev) => [...prev, { name: '', phone: '' }])}
                  className="text-xs font-semibold text-primary hover:underline"
                >
                  + {lang === 'en' ? 'Add Person' : 'Tambah Orang'}
                </button>
              </div>
              <div className="space-y-2">
                {draftMembers.map((m, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <input
                      type="text"
                      value={m.name}
                      onChange={(e) =>
                        setDraftMembers((prev) =>
                          prev.map((item, i) => (i === idx ? { ...item, name: e.target.value } : item)),
                        )
                      }
                      placeholder={lang === 'en' ? 'Name (e.g. Aiman)' : 'Nama (cth. Aiman)'}
                      className="flex-1 min-h-[40px] px-3 rounded-lg bg-surface-container-low border border-outline-variant text-xs"
                    />
                    <input
                      type="text"
                      value={m.phone}
                      onChange={(e) =>
                        setDraftMembers((prev) =>
                          prev.map((item, i) => (i === idx ? { ...item, phone: e.target.value } : item)),
                        )
                      }
                      placeholder={lang === 'bm' ? 'Telefon (pilihan)' : 'Phone (optional)'}
                      className="w-36 min-h-[40px] px-3 rounded-lg bg-surface-container-low border border-outline-variant text-xs tabular-nums"
                    />
                  </div>
                ))}
              </div>
            </div>

            <button
              type="submit"
              className="min-h-[44px] rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container"
            >
              {lang === 'en' ? 'Create Group' : 'Cipta Kumpulan'}
            </button>
          </form>
        </div>
      )}

      {/* Add Member Modal (only name required) */}
      {addMemberOpen && activeGroup && (
        <div
          className="fixed inset-0 z-50 bg-on-background/40 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setAddMemberOpen(false);
          }}
        >
          <form
            onSubmit={handleAddMemberSubmit}
            className="w-full max-w-sm glass-card bg-surface-container-lowest/95 rounded-2xl p-6 flex flex-col gap-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-on-surface">
                {lang === 'en' ? `Add Member · ${activeGroup.name}` : `Tambah Ahli · ${activeGroup.name}`}
              </h3>
              <button
                type="button"
                onClick={() => setAddMemberOpen(false)}
                className="w-9 h-9 rounded-full bg-surface-container-low flex items-center justify-center"
              >
                <X size={18} />
              </button>
            </div>
            <input
              type="text"
              required
              autoFocus
              value={memberName}
              onChange={(e) => setMemberName(e.target.value)}
              placeholder={lang === 'en' ? 'Member name' : 'Nama ahli'}
              className="w-full min-h-[42px] px-3 rounded-xl bg-surface-container-low border border-outline-variant text-sm"
            />
            <input
              type="text"
              value={memberPhone}
              onChange={(e) => setMemberPhone(e.target.value)}
              placeholder={
                lang === 'en' ? 'DuitNow phone (optional)' : 'No. telefon DuitNow (pilihan)'
              }
              className="w-full min-h-[42px] px-3 rounded-xl bg-surface-container-low border border-outline-variant text-sm tabular-nums"
            />
            <button
              type="submit"
              className="min-h-[44px] rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container"
            >
              {lang === 'en' ? 'Add Member' : 'Tambah Ahli'}
            </button>
          </form>
        </div>
      )}

      {/* Settlement History Modal */}
      {historyModalOpen && activeGroup && (
        <div
          className="fixed inset-0 z-50 bg-on-background/40 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setHistoryModalOpen(false);
          }}
        >
          <div className="w-full max-w-lg glass-card bg-surface-container-lowest/95 rounded-2xl p-6 flex flex-col gap-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-[20px] font-bold text-on-surface">
                {t(lang, 'settlement_history')}
              </h3>
              <button
                type="button"
                onClick={() => setHistoryModalOpen(false)}
                className="w-10 h-10 rounded-full bg-surface-container-low flex items-center justify-center"
              >
                <X size={18} />
              </button>
            </div>
            {settledHistory.length === 0 ? (
              <p className="text-sm text-on-surface-variant py-6 text-center">
                {lang === 'en'
                  ? 'No completed settlements yet. Mark a payment received to see it here.'
                  : 'Tiada bayaran selesai lagi. Sahkan bayaran diterima untuk melihatnya di sini.'}
              </p>
            ) : (
              <div className="divide-y divide-outline-variant/30 max-h-80 overflow-y-auto">
                {settledHistory.map((item) => (
                  <div key={item.id} className="py-3 flex items-center justify-between">
                    <div>
                      <p className="text-sm font-semibold text-on-surface">
                        {item.fromName} → {item.toName}
                      </p>
                      <p className="text-xs text-on-surface-variant">
                        {item.description} · {item.updatedLabel ?? 'Settled'}
                      </p>
                    </div>
                    <span className="text-sm font-bold text-success tabular-nums">
                      {formatRM(item.amount)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Share Group Balances Summary Modal */}
      {shareSummaryOpen && activeGroup && (
        <div
          className="fixed inset-0 z-50 bg-on-background/40 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShareSummaryOpen(false);
          }}
        >
          <div className="w-full max-w-md glass-card bg-surface-container-lowest/95 rounded-2xl p-6 flex flex-col gap-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-on-surface">
                {lang === 'bm' ? 'Ringkasan Baki Kumpulan' : 'Group Balances Summary'}
              </h3>
              <button
                type="button"
                onClick={() => setShareSummaryOpen(false)}
                className="w-9 h-9 rounded-full bg-surface-container-low flex items-center justify-center"
              >
                <X size={18} />
              </button>
            </div>
            <pre className="p-4 rounded-xl bg-surface-container-low border border-outline-variant/40 text-xs sm:text-sm text-on-surface leading-relaxed whitespace-pre-wrap font-sans max-h-72 overflow-y-auto">
              {groupSummaryText}
            </pre>
            <div className="flex flex-col sm:flex-row gap-2.5">
              <button
                type="button"
                onClick={handleCopyGroupSummary}
                className="flex-1 min-h-[44px] px-4 rounded-xl bg-surface-container-low border border-outline-variant text-on-surface text-sm font-semibold hover:border-primary hover:text-primary flex items-center justify-center gap-2"
              >
                {summaryCopied ? <Check size={16} className="text-success" /> : <Copy size={16} />}
                <span>
                  {summaryCopied
                    ? t(lang, 'copied')
                    : lang === 'bm'
                      ? 'Salin Ringkasan'
                      : 'Copy Summary'}
                </span>
              </button>
              <a
                href={buildWhatsAppUrl({ message: groupSummaryText })}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 min-h-[44px] px-4 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container flex items-center justify-center gap-2"
              >
                <MessageSquare size={16} />
                <span>{lang === 'bm' ? 'Kongsi di WhatsApp' : 'Share on WhatsApp'}</span>
                <ExternalLink size={14} className="opacity-80" />
              </a>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
