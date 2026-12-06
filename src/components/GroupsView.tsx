import React, { useState } from 'react';
import { t } from '../i18n';
import { formatRM } from '../store';
import type { GroupSettlement, Housemate, Language, SplitGroup } from '../types';
import { SplitBillWizard, type SplitBillDraft } from './SplitBillWizard';

interface GroupsViewProps {
  lang: Language;
  groups: SplitGroup[];
  activeGroupId: string;
  settlements: GroupSettlement[];
  wizardOpen: boolean;
  wizardDraft?: SplitBillDraft | null;
  onSelectGroup: (groupId: string) => void;
  onCreateGroup: (group: SplitGroup) => void;
  onAddMember: (groupId: string, member: Housemate) => void;
  onOpenWizard: () => void;
  onCloseWizard: () => void;
  onRecordPayment: (settlementId: string) => void;
  onConfirmSettlement: (settlementId: string) => void;
  onSaveSplitBill: (payload: {
    title: string;
    total: number;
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
  groups,
  activeGroupId,
  settlements,
  wizardOpen,
  wizardDraft,
  onSelectGroup,
  onCreateGroup,
  onAddMember,
  onOpenWizard,
  onCloseWizard,
  onRecordPayment,
  onConfirmSettlement,
  onSaveSplitBill,
  onShowToast,
}) => {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [historyModalOpen, setHistoryModalOpen] = useState(false);
  const [whatsappPreview, setWhatsappPreview] = useState<GroupSettlement | null>(null);

  const [newGroupOpen, setNewGroupOpen] = useState(false);
  const [groupName, setGroupName] = useState('');
  const [groupLocation, setGroupLocation] = useState('');
  const [groupPool, setGroupPool] = useState('400');
  const [draftMembers, setDraftMembers] = useState<Array<{ name: string; phone: string }>>([
    { name: '', phone: '' },
  ]);

  const [addMemberOpen, setAddMemberOpen] = useState(false);
  const [memberName, setMemberName] = useState('');
  const [memberPhone, setMemberPhone] = useState('');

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
        phone: (m.phone.trim() || '012-000 0000').slice(0, 30),
        avatarClass: AVATAR_CLASSES[idx % AVATAR_CLASSES.length],
      }));

    if (validMembers.length === 0) {
      validMembers.push({
        id: `m-${now}-0`,
        name: 'You',
        initials: 'YOU',
        phone: '012-000 0000',
        avatarClass: AVATAR_CLASSES[0],
      });
    }

    const newGroup: SplitGroup = {
      id: `grp-${now}`,
      name: groupName.trim().slice(0, 80),
      location: (groupLocation.trim() || `${validMembers.length} members`).slice(0, 80),
      monthlyPool: Math.max(0, Number.parseFloat(groupPool) || 0),
      members: validMembers,
    };

    onCreateGroup(newGroup);
    setGroupName('');
    setGroupLocation('');
    setGroupPool('400');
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
      phone: (memberPhone.trim() || '012-000 0000').slice(0, 30),
      avatarClass: AVATAR_CLASSES[nextIdx % AVATAR_CLASSES.length],
    });
    setMemberName('');
    setMemberPhone('');
    setAddMemberOpen(false);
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
  const firstPending = pendingSettlements[0];

  const handleCopy = (settlement: GroupSettlement) => {
    navigator.clipboard?.writeText(settlement.duitNowPhone);
    setCopiedId(settlement.id);
    onShowToast(
      lang === 'en'
        ? `Copied ${settlement.duitNowPhone} to clipboard!`
        : `Disalin ${settlement.duitNowPhone}!`,
    );
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <>
      {!activeGroup ? (
        <section className="glass-card rounded-2xl p-10 text-center flex flex-col items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-primary-fixed text-on-primary-fixed-variant flex items-center justify-center">
            <span className="material-symbols-outlined text-[30px]">group_add</span>
          </div>
          <div className="max-w-md">
            <h1 className="text-[24px] leading-8 font-bold text-on-surface">
              {lang === 'en' ? 'Create Your First Split Group' : 'Cipta Kumpulan Kongsi Bil Pertama'}
            </h1>
            <p className="text-sm text-on-surface-variant mt-1.5 leading-relaxed">
              {lang === 'en'
                ? 'Add your rumah sewa housemates or study squad to track shared bills, SST & service charges, and DuitNow settlements.'
                : 'Tambah rakan rumah sewa atau kumpulan belajar untuk menjejak bil kongsi, SST & caj perkhidmatan, serta bayaran DuitNow.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setNewGroupOpen(true)}
            className="min-h-[44px] px-5 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container transition-all inline-flex items-center gap-2 shadow-sm"
          >
            <span className="material-symbols-outlined text-[20px]">add</span>
            <span>{lang === 'en' ? 'New Split Group' : 'Kumpulan Baharu'}</span>
          </button>
        </section>
      ) : (
        <>
          {/* Group Selector & Page Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-2">
                {groups.map((grp) => (
                  <button
                    key={grp.id}
                    type="button"
                    onClick={() => onSelectGroup(grp.id)}
                    className={`min-h-[36px] px-3.5 rounded-full text-xs font-semibold transition-all whitespace-nowrap ${
                      grp.id === activeGroup.id
                        ? 'bg-primary text-on-primary shadow-sm'
                        : 'bg-surface-container-low text-on-surface-variant hover:bg-surface-container'
                    }`}
                  >
                    {grp.name}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setNewGroupOpen(true)}
                  className="min-h-[36px] px-3 rounded-full bg-surface-container-lowest/80 border border-dashed border-primary/50 text-primary text-xs font-semibold hover:bg-primary-fixed/30 transition-all inline-flex items-center gap-1 whitespace-nowrap"
                >
                  <span className="material-symbols-outlined text-[16px]">add</span>
                  <span>{lang === 'en' ? 'New Group' : 'Kumpulan'}</span>
                </button>
              </div>
              <h1 className="text-[28px] leading-9 font-bold text-on-surface tracking-[-0.015em]">
                {lang === 'en' ? 'Balances' : 'Baki'} · {activeGroup.name}
              </h1>
              <p className="text-sm text-on-surface-variant mt-1">{t(lang, 'balances_subtitle')}</p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => setAddMemberOpen(true)}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl glass-card text-on-surface text-sm font-semibold hover:bg-surface-container-lowest transition-all min-h-[44px] whitespace-nowrap"
              >
                <span className="material-symbols-outlined text-[20px] text-primary">person_add</span>
                <span>{lang === 'en' ? 'Add Member' : 'Tambah Ahli'}</span>
              </button>
              <button
                type="button"
                onClick={() => setHistoryModalOpen(true)}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl glass-card text-primary text-sm font-semibold hover:bg-surface-container-lowest transition-all min-h-[44px] whitespace-nowrap"
              >
                <span className="material-symbols-outlined text-[20px]">history</span>
                <span>{t(lang, 'settlement_history')}</span>
              </button>
              <button
                type="button"
                onClick={onOpenWizard}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container transition-all min-h-[44px] shadow-sm whitespace-nowrap"
              >
                <span className="material-symbols-outlined text-[20px]">add</span>
                <span>{t(lang, 'add_split_bill')}</span>
              </button>
            </div>
          </div>

          {/* Full-Width Net Balance Hero Card */}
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
                    <span className="material-symbols-outlined text-[16px]">
                      {totalOwedInGroup > 0 ? 'error' : 'check_circle'}
                    </span>
                    <span>
                      {totalOwedInGroup > 0 ? t(lang, 'action_needed') : t(lang, 'all_settled')}
                    </span>
                  </span>
                </div>

                <div
                  className={`text-[36px] lg:text-[40px] leading-[48px] font-bold tabular-nums ${
                    totalOwedInGroup > 0 ? 'text-danger' : 'text-success'
                  }`}
                >
                  {totalOwedInGroup > 0
                    ? `${t(lang, 'you_owe')} ${formatRM(totalOwedInGroup)}`
                    : lang === 'en'
                      ? 'RM 0.00 · All Settled'
                      : 'RM 0.00 · Selesai'}
                </div>

                <div className="flex items-center gap-1.5 text-on-surface-variant text-sm">
                  <span className="material-symbols-outlined text-[18px] text-primary">
                    event_available
                  </span>
                  <span>{t(lang, 'next_due_date')}</span>
                </div>
              </div>

              {/* Encouraging Friendly Note */}
              <div className="bg-surface-container-low/80 rounded-xl p-4 max-w-xs border border-outline-variant/30">
                <div className="flex items-start gap-2.5">
                  <span className="material-symbols-outlined text-[20px] text-primary mt-0.5">
                    lightbulb
                  </span>
                  <p className="text-xs text-on-surface-variant leading-relaxed">
                    {firstPending
                      ? lang === 'en'
                        ? `Settle your ${formatRM(firstPending.amount)} share with ${firstPending.toName} first—everything else is already in motion!`
                        : `Selesaikan bahagian ${formatRM(firstPending.amount)} kepada ${firstPending.toName} dahulu—yang lain sedang diproses!`
                      : lang === 'en'
                        ? 'Great job keeping the house ledger clean! Add a new split bill whenever you dine or shop together.'
                        : 'Syabas menjaga rekod rumah sewa dengan kemas! Tambah bil kongsi baharu bila makan atau membeli bersama.'}
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* Who Pays Whom Section */}
          <section className="flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h2 className="text-[22px] leading-7 font-semibold text-on-surface">
                {t(lang, 'who_pays_whom')}
              </h2>
              <span className="text-xs text-on-surface-variant tabular-nums">
                {pendingSettlements.length} {t(lang, 'pending_settlements')}
              </span>
            </div>

            {pendingSettlements.length === 0 ? (
              <div className="glass-card rounded-2xl p-8 text-center flex flex-col items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-success/15 text-success flex items-center justify-center">
                  <span className="material-symbols-outlined text-[28px]">task_alt</span>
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
                {pendingSettlements.map((item) => (
                  <article
                    key={item.id}
                    className="glass-card rounded-2xl p-6 flex flex-col justify-between gap-6"
                  >
                    <div className="flex flex-col gap-4">
                      {/* Header Row */}
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div
                            className={`w-11 h-11 rounded-full flex items-center justify-center text-sm font-semibold shrink-0 ${
                              item.status === 'action_needed'
                                ? 'bg-primary-fixed text-on-primary-fixed'
                                : 'bg-secondary-fixed text-on-secondary-fixed'
                            }`}
                          >
                            {item.fromInitials}
                          </div>
                          <span className="material-symbols-outlined text-[20px] text-outline shrink-0">
                            arrow_forward
                          </span>
                          <div className="w-11 h-11 rounded-full bg-surface-container-high text-on-surface flex items-center justify-center text-sm font-semibold shrink-0">
                            {item.toInitials}
                          </div>
                          <div className="ml-1 min-w-0">
                            <h3 className="text-[18px] leading-6 font-semibold text-on-surface truncate">
                              {item.fromName} → {item.toName}
                            </h3>
                            <p className="text-xs text-on-surface-variant truncate">
                              {item.description}
                            </p>
                          </div>
                        </div>

                        <div className="text-right shrink-0">
                          <span className="text-[22px] leading-7 font-semibold text-on-surface tabular-nums">
                            {formatRM(item.amount)}
                          </span>
                        </div>
                      </div>

                      {item.status === 'action_needed' ? (
                        <div className="bg-surface-container-low/90 rounded-xl p-4 border border-outline-variant/40 flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="w-10 h-10 rounded-lg bg-surface-container-lowest flex items-center justify-center text-primary shadow-sm shrink-0">
                              <span className="material-symbols-outlined text-[22px]">qr_code_2</span>
                            </div>
                            <div className="min-w-0">
                              <p className="text-xs font-semibold text-on-surface-variant">
                                DuitNow QR / TNG eWallet
                              </p>
                              <p className="text-sm font-semibold text-on-surface tabular-nums truncate">
                                {item.duitNowPhone}
                              </p>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleCopy(item)}
                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-surface-container-lowest border border-outline-variant/60 text-on-surface text-xs font-semibold hover:border-primary hover:text-primary transition-all min-h-[42px] active:scale-95 shrink-0"
                          >
                            <span className="material-symbols-outlined text-[18px]">content_copy</span>
                            <span>
                              {copiedId === item.id ? t(lang, 'copied') : t(lang, 'copy')}
                            </span>
                          </button>
                        </div>
                      ) : (
                        <div className="bg-surface-container-low/90 rounded-xl p-4 border border-outline-variant/40 flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5">
                            <span className="material-symbols-outlined text-[20px] text-warning">
                              hourglass_top
                            </span>
                            <span className="text-sm text-on-surface-variant">
                              {lang === 'en'
                                ? `Awaiting ${item.toName}'s confirmation`
                                : `Menunggu pengesahan ${item.toName}`}
                            </span>
                          </div>
                        </div>
                      )}
                    </div>

                    {item.status === 'action_needed' ? (
                      <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                        <button
                          type="button"
                          onClick={() => onRecordPayment(item.id)}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container transition-all min-h-[44px] shadow-sm active:scale-95 whitespace-nowrap"
                        >
                          <span className="material-symbols-outlined text-[20px]">check_circle</span>
                          <span>{t(lang, 'record_payment')}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setWhatsappPreview(item)}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-surface-container-lowest/70 border border-primary text-primary text-sm font-semibold hover:bg-primary-fixed/40 transition-all min-h-[44px] active:scale-95 whitespace-nowrap"
                        >
                          <span className="material-symbols-outlined text-[20px]">chat</span>
                          <span>{t(lang, 'whatsapp_reminder')}</span>
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between gap-2 pt-1 flex-wrap">
                        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-secondary-fixed text-on-secondary-fixed text-xs font-semibold">
                          <span className="material-symbols-outlined text-[14px] text-warning">
                            schedule
                          </span>
                          <span>{t(lang, 'pending_confirmation')}</span>
                        </span>
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-on-surface-variant">
                            {item.paidVia ?? 'Paid via DuitNow · Today'}
                          </span>
                          <button
                            type="button"
                            onClick={() => onConfirmSettlement(item.id)}
                            className="px-3 py-1.5 rounded-lg bg-success/15 text-success text-xs font-semibold hover:bg-success/25 transition-colors"
                          >
                            {t(lang, 'mark_confirmed')}
                          </button>
                        </div>
                      </div>
                    )}
                  </article>
                ))}
              </div>
            )}
          </section>
        </>
      )}

      {/* Create New Group Modal */}
      {newGroupOpen && (
        <div
          className="fixed inset-0 z-50 bg-on-background/35 backdrop-blur-sm flex items-center justify-center p-4"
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
                <span className="material-symbols-outlined">close</span>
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
                {lang === 'en' ? 'Monthly Pool Target (RM)' : 'Sasaran Dana Bulanan (RM)'}
              </label>
              <input
                type="number"
                min="0"
                step="1"
                value={groupPool}
                onChange={(e) => setGroupPool(e.target.value)}
                className="w-full min-h-[42px] px-3 rounded-xl bg-surface-container-low border border-outline-variant text-sm tabular-nums"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-on-surface-variant">
                  {lang === 'en' ? 'Housemates / Members' : 'Ahli Kumpulan'}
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
                      placeholder="DuitNow / Phone"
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

      {/* Add Member Modal */}
      {addMemberOpen && activeGroup && (
        <div
          className="fixed inset-0 z-50 bg-on-background/35 backdrop-blur-sm flex items-center justify-center p-4"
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
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <input
              type="text"
              required
              value={memberName}
              onChange={(e) => setMemberName(e.target.value)}
              placeholder={lang === 'en' ? 'Housemate name' : 'Nama ahli'}
              className="w-full min-h-[42px] px-3 rounded-xl bg-surface-container-low border border-outline-variant text-sm"
            />
            <input
              type="text"
              value={memberPhone}
              onChange={(e) => setMemberPhone(e.target.value)}
              placeholder={lang === 'en' ? 'DuitNow phone (e.g. 012-345 6789)' : 'No. telefon DuitNow'}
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
          className="fixed inset-0 z-50 bg-on-background/35 backdrop-blur-sm flex items-center justify-center p-4"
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
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            {settledHistory.length === 0 ? (
              <p className="text-sm text-on-surface-variant py-6 text-center">
                {lang === 'en'
                  ? 'No completed settlements yet this month. Record a payment to see it here.'
                  : 'Tiada bayaran selesai bulan ini lagi. Rekod bayaran untuk melihatnya di sini.'}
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

      {/* WhatsApp Reminder Preview Modal */}
      {whatsappPreview && activeGroup && (
        <div
          className="fixed inset-0 z-50 bg-on-background/35 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setWhatsappPreview(null);
          }}
        >
          <div className="w-full max-w-md glass-card bg-surface-container-lowest/95 rounded-2xl p-6 flex flex-col gap-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-on-surface">{t(lang, 'whatsapp_reminder')}</h3>
              <button
                type="button"
                onClick={() => setWhatsappPreview(null)}
                className="w-9 h-9 rounded-full bg-surface-container-low flex items-center justify-center"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <div className="p-4 rounded-xl bg-surface-container-low border border-outline-variant/40 text-sm text-on-surface leading-relaxed">
              {lang === 'en'
                ? `Hey ${whatsappPreview.toName}! Just paid / checking in on our ${whatsappPreview.description} split (${formatRM(whatsappPreview.amount)}) for ${activeGroup.name}. DuitNow/TNG: ${whatsappPreview.duitNowPhone}.`
                : `Hai ${whatsappPreview.toName}! Kemaskini bayaran kongsi ${whatsappPreview.description} (${formatRM(whatsappPreview.amount)}) untuk ${activeGroup.name}. DuitNow/TNG: ${whatsappPreview.duitNowPhone}.`}
            </div>
            <button
              type="button"
              onClick={() => {
                const msg =
                  lang === 'en'
                    ? `Hey ${whatsappPreview.toName}! Checking in on our ${whatsappPreview.description} split (${formatRM(whatsappPreview.amount)}) for ${activeGroup.name}.`
                    : `Hai ${whatsappPreview.toName}! Kemaskini bayaran kongsi ${whatsappPreview.description} (${formatRM(whatsappPreview.amount)}) untuk ${activeGroup.name}.`;
                navigator.clipboard?.writeText(msg);
                onShowToast(
                  lang === 'en'
                    ? 'WhatsApp message copied! Ready to paste.'
                    : 'Mesej WhatsApp disalin! Sedia ditampal.',
                );
                setWhatsappPreview(null);
              }}
              className="min-h-[44px] rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container flex items-center justify-center gap-2"
            >
              <span className="material-symbols-outlined text-[18px]">content_copy</span>
              <span>
                {lang === 'en' ? 'Copy WhatsApp Message' : 'Salin Mesej WhatsApp'}
              </span>
            </button>
          </div>
        </div>
      )}
    </>
  );
};
