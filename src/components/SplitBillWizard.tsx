import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Check, CheckCircle2, SlidersHorizontal, Users, X } from 'lucide-react';
import { t } from '../i18n';
import {
  dateKeyToMs,
  formatRM,
  getMalaysiaDateParts,
  sanitizeDecimalDraft,
  validateAmountInput,
} from '../store';
import type { GroupBill, GroupSettlement, Housemate, Language, SplitGroup } from '../types';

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
    bill: GroupBill;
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
  const todayKey = getMalaysiaDateParts().dateKey;
  const [step, setStep] = useState<1 | 2 | 3 | 4>(initialDraft ? 3 : 1);
  const [title, setTitle] = useState(initialDraft?.title || '');
  const [subtotalInput, setSubtotalInput] = useState(
    initialDraft?.subtotal ? initialDraft.subtotal.toFixed(2) : '',
  );
  const [billDateKey, setBillDateKey] = useState(todayKey);
  const [step1Error, setStep1Error] = useState<string | null>(null);
  const [payerId, setPayerId] = useState(group.members[0]?.id || '');

  const [useServiceCharge, setUseServiceCharge] = useState(initialDraft?.serviceCharge ?? false);
  const [useSst, setUseSst] = useState(initialDraft?.sst ?? false);
  const [useRounding, setUseRounding] = useState(true);

  const [splitMethod, setSplitMethod] = useState<SplitMethod>('Equal');
  const [exactAmounts, setExactAmounts] = useState<Record<string, string>>({});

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
  const [itemError, setItemError] = useState<string | null>(null);

  const subtotalInputRef = useRef<HTMLInputElement | null>(null);
  useEffect(() => {
    if (step === 1 && !initialDraft) {
      const timer = window.setTimeout(() => subtotalInputRef.current?.focus(), 60);
      return () => window.clearTimeout(timer);
    }
  }, [step, initialDraft]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onCancel]);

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
          subtitle: lang === 'en' ? `${pct}% · Custom RM` : `${pct}% · Jumlah tersuai`,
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
    total > 0 &&
    (splitMethod === '%'
      ? group.members.reduce((acc, m) => acc + (percentages[m.id] ?? 0), 0) === 100
      : Math.abs(splitSum - total) <= 0.05);

  const handleStep1Next = () => {
    const check = validateAmountInput(subtotalInput, lang);
    if (!check.valid) {
      setStep1Error(check.error || null);
      subtotalInputRef.current?.focus();
      return;
    }
    setStep1Error(null);
    setStep(2);
  };

  const handleConfirmSave = () => {
    if (!payer || total <= 0) return;
    const cleanDateKey = /^\d{4}-\d{2}-\d{2}$/.test(billDateKey) ? billDateKey : todayKey;
    const dateMs = dateKeyToMs(cleanDateKey);
    const monthKey = cleanDateKey.slice(0, 7);
    const billId = `bill-${Date.now()}`;
    const cleanTitle = title.trim() || (lang === 'bm' ? 'Bil Kongsi' : 'Shared Bill');

    const bill: GroupBill = {
      id: billId,
      groupId: group.id,
      title: cleanTitle,
      subtotal,
      serviceCharge: serviceChargeAmt,
      sst: sstAmt,
      total,
      payerMemberId: payer.id,
      payerName: payer.name,
      splitMethod,
      dateMs,
      dateKey: cleanDateKey,
      monthKey,
    };

    const newSettlements: Array<Omit<GroupSettlement, 'id'>> = group.members
      .filter((m) => m.id !== payer.id && (memberShares[m.id]?.amount ?? 0) > 0)
      .map((m) => ({
        groupId: group.id,
        billId,
        fromMemberId: m.id,
        fromName: m.name,
        fromInitials: m.initials,
        toMemberId: payer.id,
        toName: payer.name,
        toInitials: payer.initials,
        description: cleanTitle,
        amount: memberShares[m.id].amount,
        duitNowPhone: payer.phone || '',
        status: 'action_needed',
        dateMs,
        dateKey: cleanDateKey,
        monthKey,
      }));

    onSaveBill({
      bill,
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

  const splitMethodLabels: Record<SplitMethod, { en: string; bm: string }> = {
    Equal: { en: 'Equal', bm: 'Sama Rata' },
    Exact: { en: 'Custom RM', bm: 'Jumlah Tersuai' },
    '%': { en: '%', bm: '%' },
    Shares: { en: 'Shares', bm: 'Bahagian' },
    'By Item': { en: 'By Item', bm: 'Ikut Item' },
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-on-background/45 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`${group.name} · ${t(lang, 'split_bill_title')}`}
        className="w-full max-w-2xl glass-card bg-surface-container-lowest/98 rounded-t-3xl sm:rounded-2xl shadow-2xl p-5 sm:p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:pb-6 flex flex-col gap-4 max-h-[85dvh] overflow-y-auto sheet-enter min-w-0"
      >
        <div className="w-10 h-1 rounded-full bg-outline-variant/50 mx-auto -mt-1.5 sm:hidden" />

        {/* Header */}
        <div className="flex items-center justify-between gap-2 min-w-0">
          <div className="min-w-0">
            <h1 className="text-lg sm:text-xl font-bold text-on-surface truncate">
              {group.name} · {t(lang, 'split_bill_title')}
            </h1>
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-primary mt-0.5">
              <Users size={13} />
              <span>
                {group.members.length} {lang === 'en' ? 'members' : 'ahli'}
              </span>
            </span>
          </div>
          <button
            type="button"
            aria-label={lang === 'bm' ? 'Tutup' : 'Close'}
            onClick={onCancel}
            className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-full bg-surface-container-low hover:bg-surface-container flex items-center justify-center text-on-surface-variant shrink-0"
          >
            <X size={18} />
          </button>
        </div>

        {/* 4-Step Progress Bar */}
        <div className="rounded-2xl bg-surface-container-low/80 p-3 border border-outline-variant/30">
          <div className="grid grid-cols-4 gap-1.5">
            {stepsMeta.map((item) => {
              const isDone = step > item.num;
              const isActive = step === item.num;
              return (
                <button
                  key={item.num}
                  type="button"
                  onClick={() => {
                    if (item.num > 1 && subtotal <= 0) {
                      handleStep1Next();
                      return;
                    }
                    setStep(item.num);
                  }}
                  className="flex flex-col sm:flex-row items-center gap-1.5 min-h-[44px] text-center sm:text-left group min-w-0"
                >
                  <div
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold transition-all ${
                      isDone
                        ? 'bg-success text-on-primary'
                        : isActive
                          ? 'bg-primary text-on-primary shadow-sm ring-2 ring-primary-fixed/60'
                          : 'bg-surface-container text-on-surface-variant'
                    }`}
                  >
                    {isDone ? <Check size={14} /> : item.num}
                  </div>
                  <span
                    className={`text-[11px] sm:text-xs font-semibold truncate max-w-full ${
                      isActive ? 'text-primary' : 'text-on-surface-variant'
                    }`}
                  >
                    {item.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Step 1: Details */}
        {step === 1 && (
          <div className="flex flex-col gap-4">
            <h2 className="text-base font-bold text-on-surface">
              {lang === 'en' ? '1. Bill Details' : '1. Butiran Bil'}
            </h2>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-on-surface-variant" htmlFor="bill-subtotal">
                {lang === 'bm' ? 'Jumlah Subjumlah (RM)' : 'Subtotal (RM)'}
              </label>
              <div className="relative flex items-center">
                <span className="absolute left-4 text-sm font-bold text-on-surface-variant select-none">
                  RM
                </span>
                <input
                  ref={subtotalInputRef}
                  id="bill-subtotal"
                  type="text"
                  inputMode="decimal"
                  autoFocus
                  value={subtotalInput}
                  onChange={(e) => {
                    setStep1Error(null);
                    setSubtotalInput(sanitizeDecimalDraft(e.target.value));
                  }}
                  placeholder="0.00"
                  className="w-full min-h-[48px] pl-12 pr-4 rounded-xl bg-surface-container-low border border-outline-variant text-xl font-bold tabular-nums text-on-surface placeholder:text-outline/50 focus:outline-none focus:border-primary"
                />
              </div>
              {step1Error && (
                <p role="alert" className="text-xs font-semibold text-danger mt-0.5">
                  {step1Error}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-on-surface-variant" htmlFor="bill-title">
                  {t(lang, 'description')}
                </label>
                <input
                  id="bill-title"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={lang === 'bm' ? 'cth. Makan Malam Tomyam' : 'e.g. Tomyam Dinner'}
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-surface-container-low border border-outline-variant text-base sm:text-sm text-on-surface focus:outline-none focus:border-primary"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-on-surface-variant" htmlFor="bill-date">
                  {t(lang, 'date')}
                </label>
                <input
                  id="bill-date"
                  type="date"
                  value={billDateKey}
                  onChange={(e) => setBillDateKey(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-surface-container-low border border-outline-variant text-base sm:text-sm text-on-surface focus:outline-none focus:border-primary"
                />
              </div>
            </div>

            <div className="flex items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={onCancel}
                className="min-h-[48px] px-5 rounded-xl border border-outline-variant text-sm font-semibold text-on-surface-variant hover:bg-surface-container"
              >
                {lang === 'en' ? 'Cancel' : 'Batal'}
              </button>
              <button
                type="button"
                onClick={handleStep1Next}
                className="flex-1 min-h-[48px] px-5 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container inline-flex items-center justify-center gap-1.5"
              >
                <span>{lang === 'en' ? 'Next: Paid By' : 'Seterusnya: Dibayar Oleh'}</span>
                <ArrowRight size={16} />
              </button>
            </div>
          </div>
        )}

        {/* Step 2: Paid By */}
        {step === 2 && (
          <div className="flex flex-col gap-4">
            <h2 className="text-base font-bold text-on-surface">
              {lang === 'en' ? '2. Who paid for this bill?' : '2. Siapa yang membayar bil ini?'}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {group.members.map((m) => {
                const selected = payerId === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setPayerId(m.id)}
                    className={`min-h-[60px] p-3.5 rounded-2xl border flex items-center gap-3 text-left transition-all min-w-0 ${
                      selected
                        ? 'bg-primary-fixed/40 border-primary shadow-sm'
                        : 'bg-surface-container-low/70 border-outline-variant/40 hover:bg-surface-container'
                    }`}
                  >
                    <div
                      className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-semibold shrink-0 ${m.avatarClass}`}
                    >
                      {m.initials}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-on-surface truncate">{m.name}</p>
                      <p className="text-xs text-on-surface-variant tabular-nums truncate">
                        {m.phone || (lang === 'bm' ? 'Tiada no. telefon' : 'No phone added')}
                      </p>
                    </div>
                    {selected && <CheckCircle2 size={18} className="text-primary shrink-0" />}
                  </button>
                );
              })}
            </div>
            <div className="flex items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="min-h-[48px] px-5 rounded-xl border border-primary text-primary text-sm font-semibold hover:bg-surface-container/60"
              >
                {t(lang, 'back')}
              </button>
              <button
                type="button"
                onClick={() => setStep(3)}
                className="flex-1 min-h-[48px] px-5 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container inline-flex items-center justify-center gap-1.5"
              >
                <span>{lang === 'en' ? 'Next: Split & Charges' : 'Seterusnya: Bahagi & Caj'}</span>
                <ArrowRight size={16} />
              </button>
            </div>
          </div>
        )}

        {/* Step 3: Split & Malaysian Charges Editor */}
        {step === 3 && (
          <div className="flex flex-col gap-4">
            {/* Charges Summary Box */}
            <div className="rounded-2xl bg-surface-container-low/75 p-4 border border-outline-variant/30 flex flex-col gap-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-bold text-on-surface flex items-center gap-1.5">
                  <SlidersHorizontal size={15} className="text-primary" />
                  {t(lang, 'malaysian_charges')}
                </span>
                <span className="text-base font-bold text-primary tabular-nums">
                  {formatRM(total)}
                </span>
              </div>

              <label className="flex items-center justify-between min-h-[40px] cursor-pointer text-sm">
                <span className="flex items-center gap-2.5 text-on-surface">
                  <input
                    type="checkbox"
                    checked={useServiceCharge}
                    onChange={(e) => setUseServiceCharge(e.target.checked)}
                    className="h-5 w-5 rounded border-outline text-primary cursor-pointer"
                  />
                  <span>{t(lang, 'service_charge')}</span>
                </span>
                <span className="font-semibold tabular-nums">{formatRM(serviceChargeAmt)}</span>
              </label>

              <label className="flex items-center justify-between min-h-[40px] cursor-pointer text-sm">
                <span className="flex items-center gap-2.5 text-on-surface">
                  <input
                    type="checkbox"
                    checked={useSst}
                    onChange={(e) => setUseSst(e.target.checked)}
                    className="h-5 w-5 rounded border-outline text-primary cursor-pointer"
                  />
                  <span>{t(lang, 'sst_charge')}</span>
                </span>
                <span className="font-semibold tabular-nums">{formatRM(sstAmt)}</span>
              </label>

              <label className="flex items-center justify-between min-h-[40px] cursor-pointer text-sm">
                <span className="flex items-center gap-2.5 text-on-surface">
                  <input
                    type="checkbox"
                    checked={useRounding}
                    onChange={(e) => setUseRounding(e.target.checked)}
                    className="h-5 w-5 rounded border-outline text-primary cursor-pointer"
                  />
                  <span>{t(lang, 'cash_rounding')}</span>
                </span>
                <span className="font-semibold text-success tabular-nums">
                  {roundingDiff < 0 ? `-${formatRM(Math.abs(roundingDiff))}` : formatRM(roundingDiff)}
                </span>
              </label>
            </div>

            {/* Split Method Selector */}
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-bold text-on-surface">{t(lang, 'split_method')}</h2>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold ${
                    isBalanced ? 'bg-success/15 text-success' : 'bg-error-container text-danger'
                  }`}
                >
                  {isBalanced ? t(lang, 'balanced') : t(lang, 'unbalanced')}
                </span>
              </div>

              <div role="tablist" aria-label={t(lang, 'split_method')} className="flex items-center gap-1.5 overflow-x-auto scrollbar-hide pb-0.5">
                {(['Equal', 'Exact', '%', 'Shares', 'By Item'] as SplitMethod[]).map((method) => {
                  const active = splitMethod === method;
                  return (
                    <button
                      key={method}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setSplitMethod(method)}
                      className={`rounded-full px-3.5 py-2 text-xs font-semibold min-h-[44px] transition-all whitespace-nowrap shrink-0 ${
                        active
                          ? 'bg-primary text-on-primary shadow-sm'
                          : 'bg-surface-container-low text-on-surface-variant hover:bg-surface-container'
                      }`}
                    >
                      {lang === 'bm' ? splitMethodLabels[method].bm : splitMethodLabels[method].en}
                    </button>
                  );
                })}
              </div>

              {splitMethod === 'By Item' && (
                <div className="rounded-xl bg-surface-container-low/60 p-3.5 border border-outline-variant/40 flex flex-col gap-3">
                  <div className="flex flex-wrap gap-2">
                    <input
                      type="text"
                      value={newItemName}
                      onChange={(e) => {
                        setItemError(null);
                        setNewItemName(e.target.value);
                      }}
                      placeholder={lang === 'en' ? 'Item name (e.g. Teh Tarik)' : 'Nama item'}
                      className="flex-1 min-w-[140px] min-h-[44px] px-3 rounded-xl bg-surface-container-lowest border border-outline-variant text-base sm:text-sm"
                    />
                    <div className="relative flex items-center">
                      <span className="absolute left-3 text-xs font-bold text-on-surface-variant">
                        RM
                      </span>
                      <input
                        type="text"
                        inputMode="decimal"
                        value={newItemAmount}
                        onChange={(e) => {
                          setItemError(null);
                          setNewItemAmount(sanitizeDecimalDraft(e.target.value));
                        }}
                        placeholder="0.00"
                        className="w-28 min-h-[44px] pl-9 pr-2.5 rounded-xl bg-surface-container-lowest border border-outline-variant text-base sm:text-sm tabular-nums"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const check = validateAmountInput(newItemAmount, lang);
                        if (!newItemName.trim() || !check.valid) {
                          setItemError(
                            check.error ||
                              (lang === 'bm' ? 'Masukkan nama & jumlah.' : 'Enter item name and amount.'),
                          );
                          return;
                        }
                        setBillItems((prev) => [
                          ...prev,
                          {
                            id: `item-${Date.now()}`,
                            name: newItemName.trim(),
                            amount: check.value,
                            assignedTo: group.members.map((m) => m.id),
                          },
                        ]);
                        setNewItemName('');
                        setNewItemAmount('');
                      }}
                      className="min-h-[44px] px-3.5 rounded-xl bg-primary text-on-primary text-xs font-semibold"
                    >
                      + {t(lang, 'add')}
                    </button>
                  </div>
                  {itemError && <p className="text-xs text-danger font-semibold">{itemError}</p>}
                  <div className="space-y-2">
                    {billItems.map((item) => (
                      <div
                        key={item.id}
                        className="p-3 rounded-xl bg-surface-container-lowest/80 flex flex-col gap-2"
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
                                className={`min-h-[36px] px-3 py-1 rounded-full text-xs font-semibold transition-colors ${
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

              <div className="flex flex-col gap-2">
                {group.members.map((m) => {
                  const share = memberShares[m.id] ?? { amount: 0, subtitle: '' };
                  const isPayer = m.id === payer?.id;
                  return (
                    <div
                      key={m.id}
                      className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-2.5 rounded-2xl bg-surface-container-low/75 p-3.5 min-w-0"
                    >
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <div
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${m.avatarClass}`}
                        >
                          {m.initials}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span className="text-sm font-semibold text-on-surface truncate">
                              {m.name}
                            </span>
                            {isPayer && (
                              <span className="rounded-full bg-secondary-fixed px-2 py-0.5 text-[10px] font-semibold text-on-secondary-fixed-variant shrink-0">
                                {lang === 'en' ? 'Payer' : 'Pembayar'}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-on-surface-variant truncate">{share.subtitle}</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0 ml-auto">
                        {splitMethod === 'Exact' && (
                          <div className="relative flex items-center">
                            <span className="absolute left-2.5 text-xs font-bold text-on-surface-variant">
                              RM
                            </span>
                            <input
                              type="text"
                              inputMode="decimal"
                              placeholder="0.00"
                              value={exactAmounts[m.id] ?? ''}
                              onChange={(e) =>
                                setExactAmounts((prev) => ({
                                  ...prev,
                                  [m.id]: sanitizeDecimalDraft(e.target.value),
                                }))
                              }
                              className="w-28 min-h-[44px] pl-9 pr-2.5 rounded-xl bg-surface-container-lowest border border-outline-variant text-right text-base sm:text-sm font-semibold tabular-nums"
                            />
                          </div>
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
                            className="w-20 min-h-[44px] px-2.5 rounded-xl bg-surface-container-lowest border border-outline-variant text-right text-base sm:text-sm font-semibold tabular-nums"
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
                              className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-xl bg-surface-container-lowest border border-outline-variant text-base font-bold"
                            >
                              -
                            </button>
                            <span className="w-8 text-center text-sm font-semibold tabular-nums">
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
                              className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-xl bg-surface-container-lowest border border-outline-variant text-base font-bold"
                            >
                              +
                            </button>
                          </div>
                        )}
                        <span className="text-base font-bold text-on-surface tabular-nums whitespace-nowrap">
                          {formatRM(share.amount)}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="min-h-[48px] px-5 rounded-xl border border-primary text-primary text-sm font-semibold hover:bg-surface-container/60"
              >
                {t(lang, 'back')}
              </button>
              <button
                type="button"
                disabled={!isBalanced}
                onClick={() => setStep(4)}
                className="flex-1 min-h-[48px] px-5 rounded-xl bg-primary text-on-primary text-sm font-semibold shadow-sm hover:bg-primary-container disabled:opacity-50 inline-flex items-center justify-center gap-1.5"
              >
                <span>{t(lang, 'review_and_save')}</span>
                <ArrowRight size={16} />
              </button>
            </div>
          </div>
        )}

        {/* Step 4: Review & Confirm */}
        {step === 4 && payer && (
          <div className="flex flex-col gap-4">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <h2 className="text-lg font-bold text-on-surface truncate">
                  {title || (lang === 'bm' ? 'Bil Kongsi' : 'Shared Bill')}
                </h2>
                <p className="text-sm text-on-surface-variant">
                  {lang === 'en' ? 'Paid by' : 'Dibayar oleh'} {payer.name} · {billDateKey} ·{' '}
                  <strong className="text-primary tabular-nums">{formatRM(total)}</strong>
                </p>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-success/15 px-3 py-1 text-xs font-semibold text-success shrink-0">
                <CheckCircle2 size={14} />
                {t(lang, 'balanced')}
              </span>
            </div>

            <div className="divide-y divide-outline-variant/30 rounded-2xl bg-surface-container-low/65 p-4">
              {group.members.map((m) => (
                <div key={m.id} className="py-2.5 flex items-center justify-between gap-2 text-sm">
                  <span className="font-semibold text-on-surface truncate">
                    {m.name}{' '}
                    {m.id === payer.id
                      ? lang === 'en'
                        ? '(Payer)'
                        : '(Pembayar)'
                      : `→ ${payer.name}`}
                  </span>
                  <span className="font-bold tabular-nums text-on-surface shrink-0">
                    {formatRM(memberShares[m.id]?.amount ?? 0)}
                  </span>
                </div>
              ))}
            </div>

            <div className="flex items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setStep(3)}
                className="min-h-[48px] px-5 rounded-xl border border-primary text-primary text-sm font-semibold hover:bg-surface-container/60"
              >
                {t(lang, 'back')}
              </button>
              <button
                type="button"
                onClick={handleConfirmSave}
                className="flex-1 min-h-[48px] px-5 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container shadow-sm inline-flex items-center justify-center gap-2"
              >
                <CheckCircle2 size={17} />
                <span>{lang === 'en' ? 'Save Split Bill' : 'Simpan Bil Kongsi'}</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
