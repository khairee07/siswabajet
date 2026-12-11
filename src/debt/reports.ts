import {
  formatCycleLabel,
  formatRM,
  getMalaysiaDateParts,
  sanitizeShareText,
  shiftMonthKey,
} from '../store';
import type { Language } from '../types';
import { computeDebtDueStatus, fromSen, toSen } from './calculations';
import type {
  DebtAdjustment,
  DebtAdjustmentKind,
  DebtPayment,
  DebtRecord,
} from './types';

export interface DebtDirectionBreakdown {
  principal: number;
  feesAndAdjustments: number;
  total: number;
  paid: number;
  remaining: number;
  count: number;
  settledCount: number;
}

export interface DebtMonthlyActivityPoint {
  monthKey: string;
  label: string;
  owedCreated: number;
  lentCreated: number;
  settledVolume: number;
}

export interface DebtCounterpartyExposure {
  name: string;
  phone: string;
  owedRemaining: number;
  lentRemaining: number;
  totalExposure: number;
  netBalance: number;
  openCount: number;
}

export interface DebtAnalyticsReport {
  owedBreakdown: DebtDirectionBreakdown;
  lentBreakdown: DebtDirectionBreakdown;
  monthlySeries: DebtMonthlyActivityPoint[];
  topCounterparties: DebtCounterpartyExposure[];
  statusCounts: {
    active: number;
    partially_paid: number;
    settled: number;
    overdue: number;
    cancelled: number;
    archived: number;
  };
}

function emptyBreakdownSen() {
  return {
    principalSen: 0,
    feesAndAdjSen: 0,
    totalSen: 0,
    paidSen: 0,
    remainingSen: 0,
    count: 0,
    settledCount: 0,
  };
}

/**
 * Aggregate Debt & Lending analytics using exact integer-sen precision.
 * Strictly isolated from SiswaBajet ordinary monthly Expenses/Income/Budgets (Part 8).
 */
export function computeDebtAnalytics(
  debts: ReadonlyArray<DebtRecord>,
  lang: Language = 'en',
  todayDateKey: string = getMalaysiaDateParts().dateKey,
): DebtAnalyticsReport {
  const owed = emptyBreakdownSen();
  const lent = emptyBreakdownSen();

  const statusCounts = {
    active: 0,
    partially_paid: 0,
    settled: 0,
    overdue: 0,
    cancelled: 0,
    archived: 0,
  };

  const currentMonthKey = todayDateKey.slice(0, 7);
  const monthKeys: string[] = [];
  for (let offset = 5; offset >= 0; offset -= 1) {
    monthKeys.push(shiftMonthKey(currentMonthKey, -offset));
  }
  const monthBuckets = new Map<
    string,
    { owedCreatedSen: number; lentCreatedSen: number; settledVolumeSen: number }
  >(
    monthKeys.map((mk) => [
      mk,
      { owedCreatedSen: 0, lentCreatedSen: 0, settledVolumeSen: 0 },
    ]),
  );

  const counterpartyMap = new Map<
    string,
    {
      name: string;
      phone: string;
      owedRemainingSen: number;
      lentRemainingSen: number;
      openCount: number;
    }
  >();

  for (const debt of debts) {
    if (debt.archived) statusCounts.archived += 1;

    if (debt.status === 'cancelled') {
      statusCounts.cancelled += 1;
      continue;
    }

    const principalSen = Math.max(0, toSen(debt.principalAmount));
    const totalSen = Math.max(0, toSen(debt.totalAmount));
    const feesAndAdjSen = totalSen - principalSen;
    const paidSen = Math.min(totalSen, Math.max(0, toSen(debt.paidAmount)));
    const remainingSen = Math.max(0, totalSen - paidSen);

    const bucket = debt.direction === 'owed' ? owed : lent;
    bucket.principalSen += principalSen;
    bucket.feesAndAdjSen += feesAndAdjSen;
    bucket.totalSen += totalSen;
    bucket.paidSen += paidSen;
    bucket.remainingSen += remainingSen;
    bucket.count += 1;

    if (debt.status === 'settled' || remainingSen === 0) {
      statusCounts.settled += 1;
      bucket.settledCount += 1;
    } else {
      if (debt.status === 'partially_paid') statusCounts.partially_paid += 1;
      else statusCounts.active += 1;

      const due = computeDebtDueStatus(debt, todayDateKey);
      if (due.isOverdue) statusCounts.overdue += 1;
    }

    const createdMk = (debt.createdDateKey || debt.monthKey || '').slice(0, 7);
    const createdBucket = monthBuckets.get(createdMk);
    if (createdBucket) {
      if (debt.direction === 'owed') createdBucket.owedCreatedSen += totalSen;
      else createdBucket.lentCreatedSen += totalSen;
    }

    if (paidSen > 0) {
      const settledMk = (debt.lastPaymentDateKey || debt.createdDateKey || '').slice(0, 7);
      const settledBucket = monthBuckets.get(settledMk);
      if (settledBucket) {
        settledBucket.settledVolumeSen += paidSen;
      }
    }

    if (remainingSen > 0 && debt.status !== 'settled') {
      const key = debt.counterpartyName.trim().toLowerCase() || debt.counterpartyName;
      const existing = counterpartyMap.get(key) ?? {
        name: debt.counterpartyName.trim(),
        phone: debt.counterpartyPhone.trim(),
        owedRemainingSen: 0,
        lentRemainingSen: 0,
        openCount: 0,
      };
      if (!existing.phone && debt.counterpartyPhone.trim()) {
        existing.phone = debt.counterpartyPhone.trim();
      }
      if (debt.direction === 'owed') existing.owedRemainingSen += remainingSen;
      else existing.lentRemainingSen += remainingSen;
      existing.openCount += 1;
      counterpartyMap.set(key, existing);
    }
  }

  const toBreakdown = (raw: typeof owed): DebtDirectionBreakdown => ({
    principal: fromSen(raw.principalSen),
    feesAndAdjustments: fromSen(raw.feesAndAdjSen),
    total: fromSen(raw.totalSen),
    paid: fromSen(raw.paidSen),
    remaining: fromSen(raw.remainingSen),
    count: raw.count,
    settledCount: raw.settledCount,
  });

  const monthlySeries: DebtMonthlyActivityPoint[] = monthKeys.map((mk) => {
    const b = monthBuckets.get(mk)!;
    return {
      monthKey: mk,
      label: formatCycleLabel(mk, 'calendar', 1, lang).split(' ')[0] || mk,
      owedCreated: fromSen(b.owedCreatedSen),
      lentCreated: fromSen(b.lentCreatedSen),
      settledVolume: fromSen(b.settledVolumeSen),
    };
  });

  const topCounterparties: DebtCounterpartyExposure[] = Array.from(counterpartyMap.values())
    .map((entry) => ({
      name: entry.name,
      phone: entry.phone,
      owedRemaining: fromSen(entry.owedRemainingSen),
      lentRemaining: fromSen(entry.lentRemainingSen),
      totalExposure: fromSen(entry.owedRemainingSen + entry.lentRemainingSen),
      netBalance: fromSen(entry.lentRemainingSen - entry.owedRemainingSen),
      openCount: entry.openCount,
    }))
    .sort((a, b) => b.totalExposure - a.totalExposure)
    .slice(0, 5);

  return {
    owedBreakdown: toBreakdown(owed),
    lentBreakdown: toBreakdown(lent),
    monthlySeries,
    topCounterparties,
    statusCounts,
  };
}

function escapeDebtCsvCell(val: string | number, isText = false): string {
  let s = String(val ?? '').replace(/[\r\n\t]+/g, ' ').trim();
  if (isText && /^\s*[=+\-@]/.test(s)) {
    s = `'${s}`;
  }
  if (/[",]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

function formatDebtStatusLabel(status: DebtRecord['status'], lang: Language): string {
  const isBm = lang === 'bm';
  switch (status) {
    case 'settled':
      return isBm ? 'Selesai' : 'Settled';
    case 'partially_paid':
      return isBm ? 'Sebahagian' : 'Partially Paid';
    case 'cancelled':
      return isBm ? 'Dibatalkan' : 'Cancelled';
    case 'active':
    default:
      return isBm ? 'Aktif' : 'Active';
  }
}

/**
 * Build a formula-injection-safe CSV separating Principal, Fees & Adjustments, Total, Paid, and Remaining.
 */
export function buildDebtCsvExport(
  debts: ReadonlyArray<DebtRecord>,
  lang: Language = 'en',
): string {
  const isBm = lang === 'bm';
  const headers = isBm
    ? [
        'Tarikh Rekod',
        'Arah',
        'Nama',
        'Telefon',
        'Tajuk',
        'Prinsipal (RM)',
        'Caj & Pelarasan (RM)',
        'Jumlah (RM)',
        'Dibayar (RM)',
        'Baki (RM)',
        'Status',
        'Tarikh Akhir',
        'Bayaran Terakhir',
        'Nota',
      ]
    : [
        'Created Date',
        'Direction',
        'Person',
        'Phone',
        'Title',
        'Principal (RM)',
        'Fees & Adjustments (RM)',
        'Total (RM)',
        'Paid (RM)',
        'Remaining (RM)',
        'Status',
        'Due Date',
        'Last Payment Date',
        'Notes',
      ];

  const sorted = debts
    .slice()
    .sort((a, b) => b.createdDateKey.localeCompare(a.createdDateKey) || b.updatedAtMs - a.updatedAtMs);

  const numericCols = new Set([5, 6, 7, 8, 9]);
  const rows: string[][] = sorted.map((d) => {
    const feesAndAdj = fromSen(toSen(d.totalAmount) - toSen(d.principalAmount));
    const directionLabel =
      d.direction === 'owed'
        ? isBm
          ? 'Saya Berhutang'
          : 'I Owe'
        : isBm
          ? 'Orang Hutang Saya'
          : 'Owed to Me';

    return [
      d.createdDateKey,
      directionLabel,
      d.counterpartyName,
      d.counterpartyPhone,
      d.title,
      d.principalAmount.toFixed(2),
      feesAndAdj.toFixed(2),
      d.totalAmount.toFixed(2),
      d.paidAmount.toFixed(2),
      d.remainingAmount.toFixed(2),
      formatDebtStatusLabel(d.status, lang),
      d.dueDateKey || '',
      d.lastPaymentDateKey || '',
      d.notes || '',
    ];
  });

  return (
    [headers, ...rows]
      .map((row) =>
        row.map((cell, idx) => escapeDebtCsvCell(cell, !numericCols.has(idx))).join(','),
      )
      .join('\r\n') + '\r\n'
  );
}

/**
 * Build structured JSON backup for Debt & Lending records (excludes any secrets/tokens).
 */
export function buildDebtJsonExport(
  debts: ReadonlyArray<DebtRecord>,
  lang: Language = 'en',
  exportedAt: string = new Date().toISOString(),
) {
  const analytics = computeDebtAnalytics(debts, lang);
  return {
    app: 'SiswaBajet',
    module: 'debt_and_lending',
    accountingPolicy:
      'Debt principal and repayments are isolated from ordinary monthly Expense, Income, and Budget calculations.',
    exportVersion: 1,
    exportedAt,
    lang,
    summary: {
      owed: analytics.owedBreakdown,
      lent: analytics.lentBreakdown,
      statusCounts: analytics.statusCounts,
    },
    records: debts.map((d) => ({
      id: d.id,
      direction: d.direction,
      counterpartyName: d.counterpartyName,
      counterpartyPhone: d.counterpartyPhone,
      title: d.title,
      notes: d.notes,
      currency: d.currency,
      principalAmount: d.principalAmount,
      feeAmount: d.feeAmount,
      adjustmentAmount: d.adjustmentAmount ?? 0,
      totalAmount: d.totalAmount,
      paidAmount: d.paidAmount,
      remainingAmount: d.remainingAmount,
      paymentCount: d.paymentCount,
      createdDateKey: d.createdDateKey,
      dueDateKey: d.dueDateKey,
      lastPaymentDateKey: d.lastPaymentDateKey,
      status: d.status,
      archived: d.archived,
    })),
  };
}

function triggerDebtFileDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 1000);
}

export function downloadDebtCsv(debts: ReadonlyArray<DebtRecord>, lang: Language = 'en'): void {
  const today = getMalaysiaDateParts().dateKey;
  const csv = buildDebtCsvExport(debts, lang);
  const blob = new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8;' });
  triggerDebtFileDownload(blob, `siswabajet-debts-${today}.csv`);
}

export function downloadDebtJson(debts: ReadonlyArray<DebtRecord>, lang: Language = 'en'): void {
  const today = getMalaysiaDateParts().dateKey;
  const payload = buildDebtJsonExport(debts, lang);
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json;charset=utf-8;',
  });
  triggerDebtFileDownload(blob, `siswabajet-debts-${today}.json`);
}

function escapeHtml(raw: string): string {
  return String(raw ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatAdjustmentKindLabel(kind: DebtAdjustmentKind, lang: Language): string {
  const isBm = lang === 'bm';
  switch (kind) {
    case 'fee':
      return isBm ? 'Caj Tambahan' : 'Fee';
    case 'interest':
      return isBm ? 'Faedah' : 'Interest';
    case 'discount':
      return isBm ? 'Diskaun' : 'Discount';
    case 'waiver':
      return isBm ? 'Pengecualian' : 'Waiver';
  }
}

/**
 * Build an XSS-safe standalone HTML receipt / statement for a single debt record.
 */
export function buildDebtStatementHtml(
  debt: DebtRecord,
  payments: ReadonlyArray<DebtPayment>,
  adjustments: ReadonlyArray<DebtAdjustment>,
  accountHolderName: string,
  lang: Language = 'en',
): string {
  const isBm = lang === 'bm';
  const generatedKey = getMalaysiaDateParts().dateKey;
  const netAdj = fromSen(toSen(debt.totalAmount) - toSen(debt.principalAmount));

  const activePayments = payments.filter((p) => p.status === 'posted');

  const paymentRowsHtml =
    activePayments.length === 0
      ? `<tr><td colspan="5" style="padding:10px;color:#64748b;text-align:center;">${escapeHtml(
          isBm ? 'Tiada bayaran aktif direkodkan.' : 'No active payments recorded.',
        )}</td></tr>`
      : activePayments
          .map(
            (p) => `<tr>
              <td style="padding:8px;border-bottom:1px solid #e2e8f0;">${escapeHtml(p.paidDateKey)}</td>
              <td style="padding:8px;border-bottom:1px solid #e2e8f0;">${escapeHtml(p.paymentMethod)}</td>
              <td style="padding:8px;border-bottom:1px solid #e2e8f0;">${escapeHtml(p.referenceCode || '-')}</td>
              <td style="padding:8px;border-bottom:1px solid #e2e8f0;">${escapeHtml(p.note || '-')}</td>
              <td style="padding:8px;border-bottom:1px solid #e2e8f0;text-align:right;font-variant-numeric:tabular-nums;">${escapeHtml(formatRM(p.amount))}</td>
            </tr>`,
          )
          .join('');

  const adjRowsHtml =
    adjustments.length === 0
      ? ''
      : `<h3 style="margin:24px 0 8px;font-size:14px;">${escapeHtml(
          isBm ? 'Pelarasan Kewangan' : 'Financial Adjustments',
        )}</h3>
        <table style="width:100%;border-collapse:collapse;font-size:13px;">
          <thead>
            <tr style="background:#f1f5f9;text-align:left;">
              <th style="padding:8px;">${escapeHtml(isBm ? 'Tarikh' : 'Date')}</th>
              <th style="padding:8px;">${escapeHtml(isBm ? 'Jenis' : 'Type')}</th>
              <th style="padding:8px;">${escapeHtml(isBm ? 'Nota' : 'Note')}</th>
              <th style="padding:8px;text-align:right;">${escapeHtml(isBm ? 'Jumlah' : 'Amount')}</th>
            </tr>
          </thead>
          <tbody>
            ${adjustments
              .map(
                (a) => `<tr>
                  <td style="padding:8px;border-bottom:1px solid #e2e8f0;">${escapeHtml(a.effectiveDateKey)}</td>
                  <td style="padding:8px;border-bottom:1px solid #e2e8f0;">${escapeHtml(formatAdjustmentKindLabel(a.kind, lang))}</td>
                  <td style="padding:8px;border-bottom:1px solid #e2e8f0;">${escapeHtml(a.note || '-')}</td>
                  <td style="padding:8px;border-bottom:1px solid #e2e8f0;text-align:right;font-variant-numeric:tabular-nums;">${
                    a.signedAmount >= 0 ? '+' : '-'
                  }${escapeHtml(formatRM(Math.abs(a.signedAmount)))}</td>
                </tr>`,
              )
              .join('')}
          </tbody>
        </table>`;

  return `<!doctype html>
<html lang="${isBm ? 'ms' : 'en'}">
<head>
  <meta charset="utf-8" />
  <title>SiswaBajet · ${escapeHtml(debt.title)}</title>
</head>
<body style="font-family:system-ui,-apple-system,sans-serif;color:#0f172a;max-width:720px;margin:24px auto;padding:0 16px;line-height:1.5;">
  <div style="border:1px solid #cbd5e1;border-radius:16px;padding:24px;">
    <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;border-bottom:1px solid #e2e8f0;padding-bottom:16px;">
      <div>
        <div style="font-size:12px;font-weight:700;color:#00685f;text-transform:uppercase;">SiswaBajet · ${escapeHtml(
          isBm ? 'Penyata Hutang & Pinjaman' : 'Debt & Lending Statement',
        )}</div>
        <h1 style="margin:4px 0 0;font-size:20px;">${escapeHtml(debt.title)}</h1>
      </div>
      <div style="text-align:right;font-size:12px;color:#475569;">
        <div>${escapeHtml(isBm ? 'Dijana pada' : 'Generated')}: ${escapeHtml(generatedKey)}</div>
        <div>${escapeHtml(isBm ? 'Status' : 'Status')}: <strong>${escapeHtml(
          formatDebtStatusLabel(debt.status, lang),
        )}</strong></div>
      </div>
    </div>

    <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:16px 0;font-size:13px;">
      <div><strong>${escapeHtml(isBm ? 'Pemegang Akaun' : 'Account Holder')}:</strong> ${escapeHtml(
        accountHolderName || 'Siswa User',
      )}</div>
      <div><strong>${escapeHtml(isBm ? 'Pihak Berkaitan' : 'Counterparty')}:</strong> ${escapeHtml(
        debt.counterpartyName,
      )}${debt.counterpartyPhone ? ` (${escapeHtml(debt.counterpartyPhone)})` : ''}</div>
      <div><strong>${escapeHtml(isBm ? 'Kategori' : 'Direction')}:</strong> ${escapeHtml(
        debt.direction === 'owed'
          ? isBm
            ? 'Saya Berhutang'
            : 'I Owe'
          : isBm
            ? 'Orang Hutang Saya'
            : 'Owed to Me',
      )}</div>
      <div><strong>${escapeHtml(isBm ? 'Tarikh Rekod' : 'Created')}:</strong> ${escapeHtml(
        debt.createdDateKey,
      )}${debt.dueDateKey ? ` · ${escapeHtml(isBm ? 'Akhir' : 'Due')}: ${escapeHtml(debt.dueDateKey)}` : ''}</div>
    </div>

    <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;padding:14px;display:grid;grid-template-columns:repeat(4,1fr);gap:8px;font-size:13px;">
      <div><div style="color:#64748b;font-size:11px;">${escapeHtml(isBm ? 'Prinsipal' : 'Principal')}</div><strong>${escapeHtml(formatRM(debt.principalAmount))}</strong></div>
      <div><div style="color:#64748b;font-size:11px;">${escapeHtml(isBm ? 'Caj / Pelarasan' : 'Fees / Adj')}</div><strong>${escapeHtml(
        (netAdj >= 0 ? '' : '-') + formatRM(Math.abs(netAdj)),
      )}</strong></div>
      <div><div style="color:#64748b;font-size:11px;">${escapeHtml(isBm ? 'Sudah Dibayar' : 'Paid')}</div><strong>${escapeHtml(formatRM(debt.paidAmount))}</strong></div>
      <div><div style="color:#64748b;font-size:11px;">${escapeHtml(isBm ? 'Baki' : 'Remaining')}</div><strong>${escapeHtml(formatRM(debt.remainingAmount))}</strong></div>
    </div>

    <h3 style="margin:24px 0 8px;font-size:14px;">${escapeHtml(
      isBm ? 'Sejarah Bayaran Aktif' : 'Posted Payment History',
    )}</h3>
    <table style="width:100%;border-collapse:collapse;font-size:13px;">
      <thead>
        <tr style="background:#f1f5f9;text-align:left;">
          <th style="padding:8px;">${escapeHtml(isBm ? 'Tarikh' : 'Date')}</th>
          <th style="padding:8px;">${escapeHtml(isBm ? 'Kaedah' : 'Method')}</th>
          <th style="padding:8px;">${escapeHtml(isBm ? 'Rujukan' : 'Reference')}</th>
          <th style="padding:8px;">${escapeHtml(isBm ? 'Nota' : 'Note')}</th>
          <th style="padding:8px;text-align:right;">${escapeHtml(isBm ? 'Jumlah' : 'Amount')}</th>
        </tr>
      </thead>
      <tbody>${paymentRowsHtml}</tbody>
    </table>

    ${adjRowsHtml}

    <p style="margin-top:24px;font-size:11px;color:#64748b;border-top:1px solid #e2e8f0;padding-top:12px;">
      ${escapeHtml(
        isBm
          ? 'Nota Perakaunan: Rekod prinsipal hutang dan bayaran balik diasingkan daripada perbelanjaan & pendapatan bulanan SiswaBajet untuk mengelakkan kiraan berganda.'
          : 'Accounting Note: Debt principal and repayments are tracked separately from ordinary monthly SiswaBajet Expenses and Income to prevent double counting.',
      )}
    </p>
  </div>
</body>
</html>`;
}

export function downloadDebtStatementHtml(
  debt: DebtRecord,
  payments: ReadonlyArray<DebtPayment>,
  adjustments: ReadonlyArray<DebtAdjustment>,
  accountHolderName: string,
  lang: Language = 'en',
): void {
  const html = buildDebtStatementHtml(debt, payments, adjustments, accountHolderName, lang);
  const blob = new Blob([html], { type: 'text/html;charset=utf-8;' });
  const slug =
    debt.counterpartyName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 30) || 'debt';
  triggerDebtFileDownload(blob, `siswabajet-statement-${slug}.html`);
}

/**
 * Build a sanitized polite bilingual payment/collection reminder template for copying or messaging.
 */
export function buildDebtReminderText(debt: DebtRecord, lang: Language = 'en'): string {
  const person = sanitizeShareText(debt.counterpartyName, 60) || 'Friend';
  const title = sanitizeShareText(debt.title, 80) || 'Shared record';
  const remaining = formatRM(debt.remainingAmount);
  const dueSuffixEn = debt.dueDateKey ? ` (Due: ${debt.dueDateKey})` : '';
  const dueSuffixBm = debt.dueDateKey ? ` (Tarikh akhir: ${debt.dueDateKey})` : '';

  if (debt.direction === 'lent') {
    return lang === 'bm'
      ? `Hai ${person}, peringatan mesra untuk "${title}". Baki belum selesai ialah ${remaining}${dueSuffixBm}. Terima kasih!`
      : `Hi ${person}, friendly reminder regarding "${title}". The remaining balance is ${remaining}${dueSuffixEn}. Thank you!`;
  }

  return lang === 'bm'
    ? `Hai ${person}, saya ingin maklumkan baki untuk "${title}" ialah ${remaining}${dueSuffixBm}. Saya akan selesaikannya secepat mungkin!`
    : `Hi ${person}, just checking in on "${title}" — the remaining balance is ${remaining}${dueSuffixEn}. I'll settle this soon!`;
}
