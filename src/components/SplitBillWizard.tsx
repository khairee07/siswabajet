import React, { useMemo, useState } from 'react';
import { t } from '../i18n';
import { formatRM } from '../store';
import type { GroupSettlement, Housemate, Language, SplitGroup } from '../types';

export interface SplitBillDraft {
  title?: string;
  subtotal?: number;
  serviceCharge?: boolean;
  sst?: boolean;
  items?: Array<{ id: string; name: string; amount: number; assignedTo: string[] }>;
}

interface SplitBillWizardProps {
  lang: Language;
  group: SplitGroup;
  initialDraft?: SplitBillDraft | null;
  onCancel: () => void;
  onSaveBill: (payload: {
    title: string;
    total: number;
    payer: Housemate;
    settlementsToCreate: Array<Omit<GroupSettlement, 'id'>>;
  }) => void;
}

type SplitMethod = 'Equal' | 'Exact' | '%' | 'Shares' | 'By Item';

export const SplitBillWizard: React.FC<SplitBillWizardProps> = ({
  lang,
  group,
  initialDraft,
  onCancel,
  onSaveBill,
}) => {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(initialDraft ? 3 : 1);
  const [title, setTitle] = useState(initialDraft?.title || '');
  const [subtotalInput, setSubtotalInput] = useState(
    initialDraft?.subtotal ? initialDraft.subtotal.toFixed(2) : '',
  );
  const [payerId, setPayerId] = useState(group.members[0]?.id || '');

  const [useServiceCharge, setUseServiceCharge] = useState(initialDraft?.serviceCharge ?? false);
  const [useSst, setUseSst] = useState(initialDraft?.sst ?? false);
  const [useRounding, setUseRounding] = useState(true);

  const [splitMethod, setSplitMethod] = useState<SplitMethod>('Equal');

  // Per-member states for custom modes
  const [exactAmounts, setExactAmounts] = useState<Record<string, string>>(() => {
    const map: Record<string, string> = {};
    group.members.forEach((m) => {
      map[m.id] = '0.00';
    });
    return map;
  });

  const [percentages, setPercentages] = useState<Record<string, number>>(() => {
    const map: Record<string, number> = {};
    const count = Math.max(1, group.members.length);
    const even = Math.floor(100 / count);
    group.members.forEach((m, idx) => {
      map[m.id] = idx === 0 ? 100 - even * (count - 1) : even;
    });
    return map;
  });

  const [shares, setShares] = useState<Record<string, number>>(() => {
    const map: Record<string, number> = {};
    group.members.forEach((m) => {
      map[m.id] = 1;
    });
    return map;
  });

  const [billItems, setBillItems] = useState<
    Array<{ id: string; name: string; amount: number; assignedTo: string[] }>
  >(initialDraft?.items && initialDraft.items.length > 0 ? initialDraft.items : []);
  const [newItemName, setNewItemName] = useState('');
  const [newItemAmount, setNewItemAmount] = useState('');

  const subtotal = Math.max(0, Number.parseFloat(subtotalInput) || 0);
  const serviceChargeAmt = useServiceCharge ? Math.round(subtotal * 0.1 * 100) / 100 : 0;
  const sstAmt = useSst ? Math.round((subtotal + serviceChargeAmt) * 0.06 * 100) / 100 : 0;
  const preRoundingTotal = Math.round((subtotal + serviceChargeAmt + sstAmt) * 100) / 100;
  const roundedTotal = useRounding
    ? Math.round(preRoundingTotal * 20) / 20
    : preRoundingTotal;
  const roundingDiff = Math.round((roundedTotal - preRoundingTotal) * 100) / 100;
  const total = Math.max(0, roundedTotal);

  const payer = group.members.find((m) => m.id === payerId) ?? group.members[0];

  const memberShares = useMemo(() => {
    const result: Record<string, { amount: number; subtitle: string }> = {};
    const count = group.members.length || 1;

    if (splitMethod === 'Equal') {
      const base = Math.floor((total / count) * 100) / 100;
      const remainder = Math.round((total - base * count) * 100) / 100;
      const pct = Math.round(100 / count);
      group.members.forEach((m, idx) => {
        result[m.id] = {
          amount: idx === 0 ? Math.round((base + remainder) * 100) / 100 : base,
          subtitle: lang === 'en' ? `${pct}% · Equal share` : `${pct}% · Bahagi sama`,
        };
      });
    } else if (splitMethod === 'Exact') {
      group.members.forEach((m) => {
        const val = Math.max(0, Number.parseFloat(exactAmounts[m.id] || '0') || 0);
        const pct = total > 0 ? Math.round((val / total) * 100) : 0;
        result[m.id] = {
          amount: val,
          subtitle: lang === 'en' ? `${pct}% · Exact RM` : `${pct}% · Jumlah tepat`,
        };
      });
    } else if (splitMethod === '%') {
      group.members.forEach((m) => {
        const pct = percentages[m.id] ?? 0;
        const val = Math.round(((total * pct) / 100) * 100) / 100;
        result[m.id] = {
          amount: val,
          subtitle: `${pct}%`,
        };
      });
    } else if (splitMethod === 'Shares') {
      const totalShares = group.members.reduce((acc, m) => acc + (shares[m.id] ?? 1), 0) || 1;
      group.members.forEach((m) => {
        const s = shares[m.id] ?? 1;
        const val = Math.round(((total * s) / totalShares) * 100) / 100;
        const pct = Math.round((s / totalShares) * 100);
        result[m.id] = {
          amount: val,
          subtitle: `${s}x ${lang === 'en' ? 'share' : 'bahagian'} · ${pct}%`,
        };
      });
    } else {
      // By Item: distribute items then scale proportionally for service charge/SST/rounding
      const memberItemTotals: Record<string, number> = {};
      group.members.forEach((m) => (memberItemTotals[m.id] = 0));
      let itemsSum = 0;
      for (const item of billItems) {
        const assignees = item.assignedTo.length > 0 ? item.assignedTo : group.members.map((m) => m.id);
        const perPerson = item.amount / assignees.length;
        itemsSum += item.amount;
        for (const id of assignees) {
          memberItemTotals[id] = (memberItemTotals[id] ?? 0) + perPerson;
        }
      }
      const scale = itemsSum > 0 ? total / itemsSum : 1;
      group.members.forEach((m) => {
        const raw = (memberItemTotals[m.id] ?? 0) * scale;
        const amt = Math.round(raw * 100) / 100;
        const pct = total > 0 ? Math.round((amt / total) * 100) : 0;
        result[m.id] = {
          amount: amt,
          subtitle: `${pct}% · ${lang === 'en' ? 'Itemized' : 'Ikut item'}`,
        };
      });
    }

    return result;
  }, [splitMethod, group.members, total, exactAmounts, percentages, shares, billItems, lang]);

  const splitSum = useMemo(
    () =>
      Math.round(
        group.members.reduce((acc, m) => acc + (memberShares[m.id]?.amount ?? 0), 0) * 100,
      ) / 100,
    [group.members, memberShares],
  );

  const isBalanced =
    splitMethod === '%'
      ? group.members.reduce((acc, m) => acc + (percentages[m.id] ?? 0), 0) === 100
      : Math.abs(splitSum - total) <= 0.05;

  const handleConfirmSave = () => {
    const newSettlements: Array<Omit<GroupSettlement, 'id'>> = group.members
      .filter((m) => m.id !== payer.id && (memberShares[m.id]?.amount ?? 0) > 0)
      .map((m) => ({
        groupId: group.id,
        fromMemberId: m.id,
        fromName: m.name,
        fromInitials: m.initials,
        toMemberId: payer.id,
        toName: payer.name,
        toInitials: payer.initials,
        description: title.trim() || 'Shared Bill',
        amount: memberShares[m.id].amount,
        duitNowPhone: payer.phone,
        status: 'action_needed',
      }));

    onSaveBill({
      title: title.trim() || 'Shared Bill',
      total,
      payer,
      settlementsToCreate: newSettlements,
    });
  };

  const stepsMeta: Array<{ num: 1 | 2 | 3 | 4; label: string }> = [
    { num: 1, label: t(lang, 'step_details') },
    { num: 2, label: t(lang, 'step_paid_by') },
    { num: 3, label: t(lang, 'step_split') },
    { num: 4, label: t(lang, 'step_review') },
  ];

  return (
    <>
      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-surface-container-lowest/70 border border-outline-variant/40 text-sm font-semibold text-on-surface hover:bg-surface-container/60 transition-all min-h-[42px]"
          >
            <span className="material-symbols-outlined text-[18px] text-primary">arrow_back</span>
            <span>
              {t(lang, 'back_to_group')} {group.name}
            </span>
          </button>
          <h1 className="text-[28px] leading-9 font-bold text-on-surface tracking-[-0.015em]">
            {group.name} · {t(lang, 'split_bill_title')}
          </h1>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-fixed px-3.5 py-1 text-xs font-semibold text-on-primary-fixed-variant">
            <span className="material-symbols-outlined text-primary text-[16px]">group</span>
            {group.members.length} {lang === 'en' ? 'Housemates' : 'Rakan Serumah'}
          </span>
        </div>
      </div>

      {/* Horizontal 4-Step Progress Bar */}
      <div className="rounded-xl bg-surface-container-lowest/75 backdrop-blur-md p-4 border border-surface-container-lowest/60 shadow-sm">
        <div className="grid grid-cols-4 gap-2">
          {stepsMeta.map((item, idx) => {
            const isDone = step > item.num;
            const isActive = step === item.num;
            return (
              <button
                key={item.num}
                type="button"
                onClick={() => setStep(item.num)}
                className="flex items-center gap-2.5 text-left group"
              >
                <div
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold transition-all ${
                    isDone
                      ? 'bg-success text-on-primary'
                      : isActive
                        ? 'bg-primary text-on-primary shadow-sm ring-4 ring-primary-fixed/50'
                        : 'bg-surface-container text-on-surface-variant group-hover:bg-surface-container-high'
                  }`}
                >
                  {isDone ? (
                    <span className="material-symbols-outlined text-[18px]">check</span>
                  ) : (
                    item.num
                  )}
                </div>
                <div className="hidden sm:flex flex-col">
                  <span
                    className={`text-[11px] font-medium ${
                      isDone
                        ? 'text-success'
                        : isActive
                          ? 'text-primary'
                          : 'text-on-surface-variant'
                    }`}
                  >
                    Step {item.num}
                  </span>
                  <span
                    className={`text-xs font-semibold ${
                      isActive ? 'text-primary' : 'text-on-surface'
                    }`}
                  >
                    {item.label}
                  </span>
                </div>
                {idx < 3 && (
                  <div
                    className={`hidden md:block flex-1 h-0.5 rounded-full ml-1 ${
                      isDone
                        ? 'bg-success/40'
                        : isActive
                          ? 'bg-primary/40'
                          : 'bg-outline-variant/40'
                    }`}
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Step 1: Details */}
      {step === 1 && (
        <section className="glass-card rounded-2xl p-6 max-w-2xl w-full mx-auto flex flex-col gap-5">
          <h2 className="text-[20px] font-semibold text-on-surface">
            {lang === 'en' ? '1. Bill Details' : '1. Butiran Bil'}
          </h2>
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-on-surface-variant" htmlFor="bill-title">
              {t(lang, 'description')}
            </label>
            <input
              id="bill-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Tomyam Dinner"
              className="w-full min-h-[44px] px-4 rounded-xl bg-surface-container-lowest/85 border border-outline-variant text-sm text-on-surface focus:outline-none focus:border-primary"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-on-surface-variant" htmlFor="bill-subtotal">
              Subtotal (RM)
            </label>
            <input
              id="bill-subtotal"
              type="number"
              step="0.01"
              min="0"
              value={subtotalInput}
              onChange={(e) => setSubtotalInput(e.target.value)}
              className="w-full min-h-[44px] px-4 rounded-xl bg-surface-container-lowest/85 border border-outline-variant text-base font-semibold tabular-nums text-on-surface focus:outline-none focus:border-primary"
            />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onCancel}
              className="min-h-[44px] px-5 rounded-xl border border-outline-variant text-sm font-semibold text-on-surface-variant hover:bg-surface-container"
            >
              {lang === 'en' ? 'Cancel' : 'Batal'}
            </button>
            <button
              type="button"
              onClick={() => setStep(2)}
              className="min-h-[44px] px-6 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container"
            >
              {lang === 'en' ? 'Next: Paid By' : 'Seterusnya: Dibayar Oleh'}
            </button>
          </div>
        </section>
      )}

      {/* Step 2: Paid By */}
      {step === 2 && (
        <section className="glass-card rounded-2xl p-6 max-w-2xl w-full mx-auto flex flex-col gap-5">
          <h2 className="text-[20px] font-semibold text-on-surface">
            {lang === 'en' ? '2. Who paid for this bill?' : '2. Siapa yang membayar bil ini?'}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {group.members.map((m) => {
              const selected = payerId === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setPayerId(m.id)}
                  className={`p-4 rounded-xl border flex items-center gap-3 text-left transition-all ${
                    selected
                      ? 'bg-primary-fixed/40 border-primary shadow-sm'
                      : 'bg-surface-container-lowest/75 border-outline-variant/40 hover:bg-surface-container-low'
                  }`}
                >
                  <div
                    className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-semibold shrink-0 ${m.avatarClass}`}
                  >
                    {m.initials}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-on-surface">{m.name}</p>
                    <p className="text-xs text-on-surface-variant tabular-nums">{m.phone}</p>
                  </div>
                  {selected && (
                    <span className="material-symbols-outlined text-primary">check_circle</span>
                  )}
                </button>
              );
            })}
          </div>
          <div className="flex justify-between pt-2">
            <button
              type="button"
              onClick={() => setStep(1)}
              className="min-h-[44px] px-5 rounded-xl border border-primary text-primary text-sm font-semibold hover:bg-surface-container/60"
            >
              {t(lang, 'back')}
            </button>
            <button
              type="button"
              onClick={() => setStep(3)}
              className="min-h-[44px] px-6 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container"
            >
              {lang === 'en' ? 'Next: Split & Charges' : 'Seterusnya: Bahagi & Caj'}
            </button>
          </div>
        </section>
      )}

      {/* Step 3: Split & Malaysian Charges Editor (Main faithful Screen 3 layout) */}
      {step === 3 && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column (5 cols) */}
          <div className="lg:col-span-5 flex flex-col gap-6">
            {/* Bill Summary Card */}
            <section className="rounded-xl bg-surface-container-lowest/75 backdrop-blur-md p-6 border border-surface-container-lowest/60 shadow-sm">
              <div className="flex items-start justify-between gap-4 mb-4">
                <div className="flex items-center gap-3.5">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary-fixed text-on-primary-fixed-variant shrink-0">
                    <span className="material-symbols-outlined">restaurant</span>
                  </div>
                  <div>
                    <h2 className="text-[18px] leading-6 font-semibold text-on-surface">{title}</h2>
                    <p className="text-xs text-on-surface-variant">
                      {lang === 'en' ? 'Paid by' : 'Dibayar oleh'} {payer.name} ·{' '}
                      {group.members.length}{' '}
                      {lang === 'en' ? 'housemates' : 'rakan serumah'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="text-xs font-semibold text-primary hover:underline whitespace-nowrap"
                >
                  {lang === 'en' ? 'Edit' : 'Ubah'}
                </button>
              </div>
              <div className="flex items-center justify-between pt-4 border-t border-outline-variant/30">
                <span className="text-sm text-on-surface-variant">Subtotal</span>
                <span className="text-[18px] font-semibold text-on-surface tabular-nums">
                  {formatRM(subtotal)}
                </span>
              </div>
            </section>

            {/* Malaysian Charges Editor Card */}
            <section className="rounded-xl bg-surface-container-lowest/75 backdrop-blur-md p-6 border border-surface-container-lowest/60 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-[18px] leading-6 font-semibold text-on-surface">
                  {t(lang, 'malaysian_charges')}
                </h2>
                <span className="material-symbols-outlined text-primary">tune</span>
              </div>

              <div className="flex flex-col gap-3">
                <label className="flex items-center justify-between min-h-[44px] cursor-pointer">
                  <div className="flex items-center gap-2.5">
                    <input
                      type="checkbox"
                      checked={useServiceCharge}
                      onChange={(e) => setUseServiceCharge(e.target.checked)}
                      className="h-5 w-5 rounded border-outline text-primary focus:ring-primary cursor-pointer"
                    />
                    <span className="text-sm text-on-surface">{t(lang, 'service_charge')}</span>
                  </div>
                  <span className="text-sm font-semibold text-on-surface tabular-nums">
                    {formatRM(serviceChargeAmt)}
                  </span>
                </label>

                <label className="flex items-center justify-between min-h-[44px] cursor-pointer">
                  <div className="flex items-center gap-2.5">
                    <input
                      type="checkbox"
                      checked={useSst}
                      onChange={(e) => setUseSst(e.target.checked)}
                      className="h-5 w-5 rounded border-outline text-primary focus:ring-primary cursor-pointer"
                    />
                    <span className="text-sm text-on-surface">{t(lang, 'sst_charge')}</span>
                  </div>
                  <span className="text-sm font-semibold text-on-surface tabular-nums">
                    {formatRM(sstAmt)}
                  </span>
                </label>

                <label className="flex items-center justify-between min-h-[44px] cursor-pointer">
                  <div className="flex items-center gap-2.5">
                    <input
                      type="checkbox"
                      checked={useRounding}
                      onChange={(e) => setUseRounding(e.target.checked)}
                      className="h-5 w-5 rounded border-outline text-primary focus:ring-primary cursor-pointer"
                    />
                    <span className="text-sm text-on-surface">{t(lang, 'cash_rounding')}</span>
                  </div>
                  <span className="text-sm font-semibold text-success tabular-nums">
                    {roundingDiff < 0
                      ? `-${formatRM(Math.abs(roundingDiff))}`
                      : formatRM(roundingDiff)}
                  </span>
                </label>

                <div className="flex items-center justify-between pt-4 border-t border-outline-variant/30">
                  <span className="text-[18px] font-semibold text-on-surface">Total</span>
                  <span className="text-[22px] font-semibold text-primary tabular-nums">
                    {formatRM(total)}
                  </span>
                </div>
              </div>
            </section>
          </div>

          {/* Right Column (7 cols) */}
          <div className="lg:col-span-7">
            <section className="rounded-xl bg-surface-container-lowest/75 backdrop-blur-md p-6 border border-surface-container-lowest/60 shadow-sm flex flex-col gap-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-[18px] leading-6 font-semibold text-on-surface">
                  {t(lang, 'split_method')}
                </h2>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-semibold ${
                    isBalanced
                      ? 'bg-success/15 text-success'
                      : 'bg-error-container text-danger'
                  }`}
                >
                  <span className="material-symbols-outlined text-[16px]">
                    {isBalanced ? 'check_circle' : 'error'}
                  </span>
                  {isBalanced ? t(lang, 'balanced') : t(lang, 'unbalanced')}
                </span>
              </div>

              {/* Split Method Tabs */}
              <div role="tablist" aria-label="Split Method" className="flex flex-wrap gap-2">
                {(['Equal', 'Exact', '%', 'Shares', 'By Item'] as SplitMethod[]).map((method) => {
                  const active = splitMethod === method;
                  return (
                    <button
                      key={method}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setSplitMethod(method)}
                      className={`rounded-full px-4 py-1.5 text-xs font-semibold min-h-[42px] transition-all duration-150 whitespace-nowrap ${
                        active
                          ? 'bg-primary text-on-primary shadow-sm'
                          : 'bg-surface-container-low text-on-surface-variant hover:bg-surface-container'
                      }`}
                    >
                      {method}
                    </button>
                  );
                })}
              </div>

              {/* Itemized Bill Editor when 'By Item' is selected */}
              {splitMethod === 'By Item' && (
                <div className="rounded-xl bg-surface-container-low/60 p-4 border border-outline-variant/40 flex flex-col gap-3">
                  <div className="flex flex-wrap gap-2">
                    <input
                      type="text"
                      value={newItemName}
                      onChange={(e) => setNewItemName(e.target.value)}
                      placeholder={lang === 'en' ? 'Item name (e.g. Teh Tarik)' : 'Nama item'}
                      className="flex-1 min-w-[140px] min-h-[38px] px-3 rounded-lg bg-surface-container-lowest border border-outline-variant text-xs"
                    />
                    <input
                      type="number"
                      step="0.01"
                      value={newItemAmount}
                      onChange={(e) => setNewItemAmount(e.target.value)}
                      placeholder="RM"
                      className="w-24 min-h-[38px] px-3 rounded-lg bg-surface-container-lowest border border-outline-variant text-xs tabular-nums"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const amt = Number.parseFloat(newItemAmount);
                        if (!newItemName.trim() || !Number.isFinite(amt) || amt <= 0) return;
                        setBillItems((prev) => [
                          ...prev,
                          {
                            id: `item-${Date.now()}`,
                            name: newItemName.trim(),
                            amount: amt,
                            assignedTo: group.members.map((m) => m.id),
                          },
                        ]);
                        setNewItemName('');
                        setNewItemAmount('');
                      }}
                      className="min-h-[38px] px-3 rounded-lg bg-primary text-on-primary text-xs font-semibold"
                    >
                      + {t(lang, 'add')}
                    </button>
                  </div>
                  <div className="space-y-2">
                    {billItems.map((item) => (
                      <div
                        key={item.id}
                        className="p-2.5 rounded-lg bg-surface-container-lowest/80 flex flex-col gap-2"
                      >
                        <div className="flex items-center justify-between text-xs font-semibold">
                          <span>{item.name}</span>
                          <span className="tabular-nums">{formatRM(item.amount)}</span>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {group.members.map((m) => {
                            const checked = item.assignedTo.includes(m.id);
                            return (
                              <button
                                key={m.id}
                                type="button"
                                onClick={() => {
                                  setBillItems((prev) =>
                                    prev.map((bi) => {
                                      if (bi.id !== item.id) return bi;
                                      const next = checked
                                        ? bi.assignedTo.filter((id) => id !== m.id)
                                        : [...bi.assignedTo, m.id];
                                      return { ...bi, assignedTo: next.length ? next : [m.id] };
                                    }),
                                  );
                                }}
                                className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition-colors ${
                                  checked
                                    ? 'bg-primary text-on-primary'
                                    : 'bg-surface-container text-on-surface-variant'
                                }`}
                              >
                                {m.name}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Housemates List */}
              <div className="flex flex-col gap-2.5">
                {group.members.map((m) => {
                  const share = memberShares[m.id] ?? { amount: 0, subtitle: '' };
                  const isPayer = m.id === payer.id;
                  return (
                    <div
                      key={m.id}
                      className="flex items-center justify-between gap-4 rounded-xl bg-surface-container-low/70 p-4 min-h-[64px]"
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div
                          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-semibold ${m.avatarClass}`}
                        >
                          {m.initials}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-sm font-semibold text-on-surface truncate">
                              {m.name}
                            </span>
                            {isPayer && (
                              <span className="rounded-full bg-secondary-fixed px-2 py-0.5 text-[11px] font-medium text-on-secondary-fixed-variant">
                                {lang === 'en' ? 'Payer' : 'Pembayar'}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-on-surface-variant">{share.subtitle}</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {splitMethod === 'Exact' && (
                          <input
                            type="number"
                            step="0.01"
                            min="0"
                            value={exactAmounts[m.id] ?? '0'}
                            onChange={(e) =>
                              setExactAmounts((prev) => ({ ...prev, [m.id]: e.target.value }))
                            }
                            className="w-24 min-h-[38px] px-2.5 rounded-lg bg-surface-container-lowest border border-outline-variant text-right text-sm font-semibold tabular-nums"
                          />
                        )}
                        {splitMethod === '%' && (
                          <input
                            type="number"
                            min="0"
                            max="100"
                            value={percentages[m.id] ?? 0}
                            onChange={(e) =>
                              setPercentages((prev) => ({
                                ...prev,
                                [m.id]: Math.max(0, Math.min(100, Number(e.target.value) || 0)),
                              }))
                            }
                            className="w-20 min-h-[38px] px-2.5 rounded-lg bg-surface-container-lowest border border-outline-variant text-right text-sm font-semibold tabular-nums"
                          />
                        )}
                        {splitMethod === 'Shares' && (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() =>
                                setShares((prev) => ({
                                  ...prev,
                                  [m.id]: Math.max(0, (prev[m.id] ?? 1) - 1),
                                }))
                              }
                              className="w-8 h-8 rounded-lg bg-surface-container-lowest border border-outline-variant text-sm font-bold"
                            >
                              -
                            </button>
                            <span className="w-7 text-center text-sm font-semibold tabular-nums">
                              {shares[m.id] ?? 1}x
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                setShares((prev) => ({
                                  ...prev,
                                  [m.id]: (prev[m.id] ?? 1) + 1,
                                }))
                              }
                              className="w-8 h-8 rounded-lg bg-surface-container-lowest border border-outline-variant text-sm font-bold"
                            >
                              +
                            </button>
                          </div>
                        )}
                        <span className="text-[18px] font-semibold text-on-surface tabular-nums whitespace-nowrap">
                          {formatRM(share.amount)}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-between gap-4 pt-2">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-surface-container-lowest/80 border border-primary text-primary px-6 py-2 text-sm font-semibold min-h-[44px] hover:bg-surface-container/60 active:scale-95 transition-all duration-200"
                >
                  {t(lang, 'back')}
                </button>
                <button
                  type="button"
                  disabled={!isBalanced}
                  onClick={() => setStep(4)}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-primary text-on-primary px-8 py-2 text-sm font-semibold min-h-[44px] shadow-sm hover:bg-primary-container disabled:opacity-50 active:scale-95 transition-all duration-200 whitespace-nowrap"
                >
                  <span>{t(lang, 'review_and_save')}</span>
                  <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
                </button>
              </div>
            </section>
          </div>
        </div>
      )}

      {/* Step 4: Review & Confirm */}
      {step === 4 && (
        <section className="glass-card rounded-2xl p-6 max-w-2xl w-full mx-auto flex flex-col gap-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-[22px] font-bold text-on-surface">{title}</h2>
              <p className="text-sm text-on-surface-variant">
                {lang === 'en' ? 'Paid by' : 'Dibayar oleh'} {payer.name} ·{' '}
                {lang === 'en' ? 'Grand Total' : 'Jumlah Besar'}:{' '}
                <strong className="text-primary tabular-nums">{formatRM(total)}</strong>
              </p>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-success/15 px-3 py-1 text-xs font-semibold text-success">
              <span className="material-symbols-outlined text-[16px]">check_circle</span>
              {t(lang, 'balanced')}
            </span>
          </div>

          <div className="divide-y divide-outline-variant/30 rounded-xl bg-surface-container-low/60 p-4">
            {group.members.map((m) => (
              <div key={m.id} className="py-2.5 flex items-center justify-between text-sm">
                <span className="font-semibold text-on-surface">
                  {m.name}{' '}
                  {m.id === payer.id
                    ? lang === 'en'
                      ? '(Payer)'
                      : '(Pembayar)'
                    : `→ ${payer.name}`}
                </span>
                <span className="font-bold tabular-nums text-on-surface">
                  {formatRM(memberShares[m.id]?.amount ?? 0)}
                </span>
              </div>
            ))}
          </div>

          <div className="flex justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={() => setStep(3)}
              className="min-h-[44px] px-5 rounded-xl border border-primary text-primary text-sm font-semibold hover:bg-surface-container/60"
            >
              {t(lang, 'back')}
            </button>
            <button
              type="button"
              onClick={handleConfirmSave}
              className="min-h-[44px] px-6 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container shadow-sm flex items-center gap-2"
            >
              <span className="material-symbols-outlined text-[18px]">check_circle</span>
              <span>{lang === 'en' ? 'Save Split Bill' : 'Simpan Bil Kongsi'}</span>
            </button>
          </div>
        </section>
      )}
    </>
  );
};
