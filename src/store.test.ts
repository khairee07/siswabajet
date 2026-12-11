import { describe, expect, it } from 'vitest';
import {
  addDaysToDateKey,
  buildExpensesCsv,
  buildExpensesXlsxBytes,
  buildFullUserDataExport,
  buildGroupBalancesSummaryText,
  buildPaymentDetailsText,
  buildProblemReportMailto,
  buildWhatsAppReminderMessage,
  buildWhatsAppUrl,
  computeAppAlerts,
  computeCarryOver,
  computeMetrics,
  computeNextMonthlyDateKey,
  computeQuickExpenseSuggestions,
  computeSemesterMetrics,
  computeUpcomingPayments,
  computeWeeklySummary,
  computeYearlyReportMetrics,
  DEFAULT_CATEGORIES,
  DEFAULT_REMINDER_PREFS,
  EMPTY_STATE,
  evaluateSimpleCalculatorInput,
  formatCampusName,
  formatCycleLabel,
  formatExpenseDisplayDate,
  formatWeeklyDateRange,
  getBudgetCycleRange,
  getCycleKeyForDate,
  getDailyMoneyTipIndex,
  getDaysInMonth,
  getMalaysiaDateParts,
  getQuickExpenseChipKey,
  hasCompletedGuidedTour,
  markGuidedTourCompleted,
  MONEY_TIPS,
  msUntilNextMalaysiaMidnight,
  normalizeMalaysianPhone,
  pickSmartMoneyTip,
  sanitizeShareText,
  shiftMonthKey,
  STUDENT_CATEGORY_PRESETS,
  suggestCategoryFromHistory,
  SUPPORT_EMAIL,
  validateAmountInput,
} from './store';
import type {
  AcademicReminder,
  AppState,
  BudgetCycleMode,
  Expense,
  SemesterPlan,
} from './types';
import type { DebtRecord } from './debt';

function expense(monthKey: string, amount: number, day = 10): Expense {
  const dateKey = `${monthKey}-${String(day).padStart(2, '0')}`;
  return {
    id: `${dateKey}-${amount}`,
    description: 'test',
    amount,
    category: 'Makan',
    paymentMethod: 'Cash',
    dateLabel: dateKey,
    dateMs: Date.parse(`${dateKey}T12:00:00+08:00`),
    dateKey,
    monthKey,
    isToday: false,
    isOneOff: false,
    createdAt: 0,
  };
}

function stateWith(
  partial: Partial<AppState>,
  allowance = 500,
  carryOver = true,
  budgetCycleMode: BudgetCycleMode = 'calendar',
  paydayDay = 1,
): AppState {
  return {
    ...EMPTY_STATE,
    user: {
      ...EMPTY_STATE.user,
      monthlyAllowance: allowance,
      carryOverEnabled: carryOver,
      budgetCycleMode,
      paydayDay,
      reminderPrefs: { ...DEFAULT_REMINDER_PREFS },
    },
    ...partial,
  };
}

describe('date helpers (Asia/Kuala_Lumpur)', () => {
  it('knows leap years and month lengths', () => {
    expect(getDaysInMonth(2028, 2)).toBe(29);
    expect(getDaysInMonth(2027, 2)).toBe(28);
    expect(getDaysInMonth(2026, 12)).toBe(31);
    expect(getDaysInMonth(2026, 4)).toBe(30);
  });

  it('rolls December into January', () => {
    expect(shiftMonthKey('2026-12', 1)).toBe('2027-01');
    expect(shiftMonthKey('2027-01', -1)).toBe('2026-12');
    expect(addDaysToDateKey('2026-12-31', 1)).toBe('2027-01-01');
  });

  it('uses Malaysia time, not UTC', () => {
    // 16:00 UTC on Dec 31 is already Jan 1 00:00 in Malaysia (UTC+8)
    const p = getMalaysiaDateParts(new Date('2026-12-31T16:00:00Z'));
    expect(p.dateKey).toBe('2027-01-01');
    expect(p.monthKey).toBe('2027-01');
    expect(p.hour).toBe(0);
  });

  it('clamps monthly recurring dates to the end of short months', () => {
    expect(computeNextMonthlyDateKey('2027-01-31', 31)).toBe('2027-02-28');
    expect(computeNextMonthlyDateKey('2027-02-28', 31)).toBe('2027-03-31');
    expect(computeNextMonthlyDateKey('2028-01-31', 31)).toBe('2028-02-29');
  });

  it('schedules the refresh just after Malaysia midnight', () => {
    // 23:59:00 MYT -> 60s to midnight + 2s buffer
    expect(msUntilNextMalaysiaMidnight(new Date('2026-12-07T15:59:00Z'))).toBe(62_000);
  });
});

describe('validateAmountInput', () => {
  it('rejects empty, zero, and bad formats', () => {
    expect(validateAmountInput('', 'en').valid).toBe(false);
    expect(validateAmountInput('0', 'en').valid).toBe(false);
    expect(validateAmountInput('12.555', 'en').valid).toBe(false);
    expect(validateAmountInput('abc', 'en').valid).toBe(false);
    expect(validateAmountInput('100001', 'en').valid).toBe(false);
  });
  it('accepts normal amounts', () => {
    expect(validateAmountInput('12.5', 'en')).toMatchObject({ valid: true, value: 12.5 });
    expect(validateAmountInput('0.01', 'en').valid).toBe(true);
  });
});

describe('computeCarryOver (cumulative)', () => {
  const base = { expenses: [expense('2026-10', 200)] };

  it('keeps balance from quiet months', () => {
    // Oct: 500 - 200 = 300 ; Nov (no spending): 300 + 500 = 800 -> carried into Dec
    expect(computeCarryOver(stateWith(base), '2026-12', '2026-12')).toBe(800);
  });

  it('is zero when disabled or when there is no earlier activity', () => {
    expect(computeCarryOver(stateWith(base, 500, false), '2026-12', '2026-12')).toBe(0);
    expect(computeCarryOver(stateWith(base), '2026-10', '2026-12')).toBe(0);
    expect(computeCarryOver(stateWith({}), '2026-12', '2026-12')).toBe(0);
  });

  it('never carries a negative balance', () => {
    const s = stateWith({ expenses: [expense('2026-10', 900)] });
    expect(computeCarryOver(s, '2026-11', '2026-12')).toBe(0);
  });

  it('does not keep piling up allowance into future months', () => {
    const s = stateWith({ expenses: [expense('2026-10', 200), expense('2026-12', 100)] });
    // Oct 300, Nov 800, Dec 800+500-100 = 1200. Feb 2027 inherits Dec only (not Jan).
    expect(computeCarryOver(s, '2027-02', '2026-12')).toBe(1200);
  });
});

describe('computeMetrics', () => {
  it('splits the remaining budget over the days left (inclusive of today)', () => {
    const s = stateWith({}, 600, false);
    const m = computeMetrics(s, '2026-12', new Date('2026-12-07T04:00:00Z'));
    expect(m.daysInMonth).toBe(31);
    expect(m.daysLeft).toBe(25);
    expect(m.dailySafeToSpend).toBeCloseTo(24, 5);
  });

  it('handles a leap-year February', () => {
    const s = stateWith({}, 580, false);
    const m = computeMetrics(s, '2028-02', new Date('2028-02-01T04:00:00Z'));
    expect(m.daysInMonth).toBe(29);
    expect(m.dailySafeToSpend).toBeCloseTo(20, 5);
  });

  it('includes cumulative carry-over in the total income', () => {
    const s = stateWith({ expenses: [expense('2026-10', 200)] });
    const m = computeMetrics(s, '2026-12', new Date('2026-12-07T04:00:00Z'));
    expect(m.carryOverAmount).toBe(800);
    expect(m.totalIncome).toBe(1300);
  });
});

describe('payday budget cycle mode', () => {
  it('computes cycle ranges crossing month and year ends', () => {
    const novCycle = getBudgetCycleRange('2026-11', 'payday', 15);
    expect(novCycle.startDateKey).toBe('2026-11-15');
    expect(novCycle.endDateKey).toBe('2026-12-14');
    expect(novCycle.nextPaydayKey).toBe('2026-12-15');
    expect(novCycle.daysInCycle).toBe(30);

    const decCycle = getBudgetCycleRange('2026-12', 'payday', 15);
    expect(decCycle.startDateKey).toBe('2026-12-15');
    expect(decCycle.endDateKey).toBe('2027-01-14');
    expect(decCycle.nextPaydayKey).toBe('2027-01-15');
    expect(decCycle.daysInCycle).toBe(31);

    expect(getCycleKeyForDate('2026-12-07', 'payday', 15)).toBe('2026-11');
    expect(getCycleKeyForDate('2026-12-15', 'payday', 15)).toBe('2026-12');
    expect(getCycleKeyForDate('2027-01-05', 'payday', 15)).toBe('2026-12');
  });

  it('clamps 31st payday across non-leap and leap February', () => {
    const nonLeapJan = getBudgetCycleRange('2027-01', 'payday', 31);
    expect(nonLeapJan.startDateKey).toBe('2027-01-31');
    expect(nonLeapJan.endDateKey).toBe('2027-02-27');
    expect(nonLeapJan.nextPaydayKey).toBe('2027-02-28');
    expect(nonLeapJan.daysInCycle).toBe(28);

    const leapJan = getBudgetCycleRange('2028-01', 'payday', 31);
    expect(leapJan.startDateKey).toBe('2028-01-31');
    expect(leapJan.endDateKey).toBe('2028-02-28');
    expect(leapJan.nextPaydayKey).toBe('2028-02-29');
    expect(leapJan.daysInCycle).toBe(29);
  });

  it('formats cycle labels cleanly with year when crossing year end', () => {
    expect(formatCycleLabel('2026-11', 'payday', 15, 'en')).toContain('15 Nov');
    expect(formatCycleLabel('2026-12', 'payday', 15, 'en')).toMatch(/15 Dec 2026.*14 Jan 2027/);
  });

  it('divides daily safe-to-spend by days left until next payday', () => {
    const s = stateWith({}, 800, false, 'payday', 15);
    // 2026-12-07 MYT is in the 2026-11-15..2026-12-14 cycle; next payday is 2026-12-15 (8 days left).
    const m = computeMetrics(s, undefined, new Date('2026-12-07T04:00:00Z'));
    expect(m.selectedMonthKey).toBe('2026-11');
    expect(m.daysLeft).toBe(8);
    expect(m.dailySafeToSpend).toBeCloseTo(100, 5);
  });

  it('scopes expenses and daysLeft accurately across a Dec-to-Jan year-end cycle', () => {
    const s = stateWith(
      {
        expenses: [
          expense('2026-12', 120, 10), // belongs to 2026-11 cycle
          expense('2026-12', 50, 20), // belongs to 2026-12 cycle (Dec 15 - Jan 14)
          expense('2027-01', 40, 5), // belongs to 2026-12 cycle (Dec 15 - Jan 14)
        ],
      },
      1000,
      false,
      'payday',
      15,
    );
    // 2026-12-20 MYT -> active cycle is 2026-12, next payday is 2027-01-15 (26 days left)
    const m = computeMetrics(s, undefined, new Date('2026-12-20T04:00:00Z'));
    expect(m.selectedMonthKey).toBe('2026-12');
    expect(m.daysLeft).toBe(26);
    expect(m.totalSpent).toBe(90);
    expect(m.spentToday).toBe(50);
    expect(m.remaining).toBe(910);
    // Start-of-day safe-to-spend adds today's regular spend back before dividing by daysLeft: (910 + 50) / 26
    expect(m.dailySafeToSpend).toBeCloseTo(960 / 26, 5);
    expect(m.leftToday).toBeCloseTo(960 / 26 - 50, 5);
  });

  it('carries over cumulative balance across payday cycles crossing year end', () => {
    const s = stateWith(
      {
        expenses: [
          expense('2026-11', 200, 20), // 2026-11 cycle: 500 - 200 = 300
          expense('2027-01', 100, 5), // 2026-12 cycle (Dec 15 - Jan 14): 300 + 500 - 100 = 700
        ],
      },
      500,
      true,
      'payday',
      15,
    );
    // Viewing 2027-01 cycle (Jan 15 - Feb 14) when today is 2027-01-20
    const m = computeMetrics(s, '2027-01', new Date('2027-01-20T04:00:00Z'));
    expect(m.carryOverAmount).toBe(700);
    expect(m.totalIncome).toBe(1200);
  });

  it('shows payday reminder within 3 days of next payday', () => {
    const s = stateWith({}, 600, false, 'payday', 15);
    // 2026-12-13 MYT -> 2 days until 2026-12-15 payday
    const now = new Date('2026-12-13T04:00:00Z');
    const m = computeMetrics(s, undefined, now);
    expect(m.daysLeft).toBe(2);
    const alertsEn = computeAppAlerts(s, m, 'en', now);
    expect(alertsEn.some((a) => a.id === 'alert-month-end' && a.title === 'Payday in 2 days')).toBe(
      true,
    );
    const alertsBm = computeAppAlerts(s, m, 'bm', now);
    expect(
      alertsBm.some((a) => a.id === 'alert-month-end' && a.title === 'Hari gaji dalam 2 hari'),
    ).toBe(true);
  });
});

function richExpense(overrides: Partial<Expense> & { description: string; amount: number }): Expense {
  const dateKey = overrides.dateKey ?? '2026-12-07';
  return {
    id: overrides.id ?? `${dateKey}-${overrides.description}-${Math.random()}`,
    description: overrides.description,
    amount: overrides.amount,
    category: overrides.category ?? 'Makan',
    paymentMethod: overrides.paymentMethod ?? 'DuitNow',
    dateLabel: dateKey,
    dateMs: overrides.dateMs ?? Date.parse(`${dateKey}T12:00:00+08:00`),
    dateKey,
    monthKey: dateKey.slice(0, 7),
    isToday: false,
    isOneOff: overrides.isOneOff ?? false,
    createdAt: overrides.createdAt ?? 0,
  };
}

describe('quick-add suggestions (recent & favorites + auto category)', () => {
  it('ranks pinned favorites, then frequent items, then most recent items', () => {
    const history: Expense[] = [
      richExpense({ description: 'Nasi lemak', amount: 5, category: 'Makan', dateKey: '2026-12-01' }),
      richExpense({
        description: 'nasi lemak',
        amount: 5,
        category: 'Makan',
        paymentMethod: 'Cash',
        dateKey: '2026-12-03',
      }),
      richExpense({ description: 'Nasi lemak', amount: 5, category: 'Makan', dateKey: '2026-12-05' }),
      richExpense({ description: 'Grab kampus', amount: 8, category: 'Transport', dateKey: '2026-12-06' }),
      richExpense({ description: 'Print nota', amount: 3.5, category: 'Belajar', dateKey: '2026-12-02' }),
    ];

    const pinKey = getQuickExpenseChipKey('Print nota', 3.5, 'Belajar');
    const chips = computeQuickExpenseSuggestions(history, [pinKey], 4);

    expect(chips).toHaveLength(3);
    // Pinned item comes first
    expect(chips[0]).toMatchObject({
      description: 'Print nota',
      amount: 3.5,
      category: 'Belajar',
      isPinned: true,
      isFavorite: true,
    });
    // Frequent item (count = 3) comes second and preserves latest casing
    expect(chips[1]).toMatchObject({
      description: 'Nasi lemak',
      amount: 5,
      category: 'Makan',
      count: 3,
      isFavorite: true,
    });
    // Single recent item comes last
    expect(chips[2]).toMatchObject({
      description: 'Grab kampus',
      amount: 8,
      category: 'Transport',
      count: 1,
      isFavorite: false,
    });
  });

  it('auto-suggests category from exact, prefix, and token history matches', () => {
    const history: Expense[] = [
      richExpense({ description: 'Nasi lemak kafe', amount: 5, category: 'Makan', dateKey: '2026-12-01' }),
      richExpense({ description: 'Grab ke KL Sentral', amount: 14, category: 'Transport', dateKey: '2026-12-02' }),
      richExpense({ description: 'Photocopy notes', amount: 4, category: 'Belajar', dateKey: '2026-12-03' }),
    ];

    expect(suggestCategoryFromHistory('nasi lemak kafe', history)).toMatchObject({
      category: 'Makan',
      reason: 'exact',
    });
    expect(suggestCategoryFromHistory('Nasi lem', history)).toMatchObject({
      category: 'Makan',
      reason: 'prefix',
    });
    expect(suggestCategoryFromHistory('Grab to Mid Valley', history)).toMatchObject({
      category: 'Transport',
      reason: 'token',
    });
  });

  it('breaks category ties by frequency and then most recent entry', () => {
    const history: Expense[] = [
      richExpense({ description: 'Kopi ais', amount: 4, category: 'Makan', dateKey: '2026-12-01' }),
      richExpense({ description: 'Kopi ais', amount: 4, category: 'Hiburan', dateKey: '2026-12-05' }),
    ];
    // 1 vs 1 tie -> picks more recent ('Hiburan')
    expect(suggestCategoryFromHistory('Kopi ais', history)?.category).toBe('Hiburan');

    // Adding a second 'Makan' entry gives 'Makan' higher frequency (2 vs 1)
    history.push(
      richExpense({ description: 'Kopi ais', amount: 4, category: 'Makan', dateKey: '2026-12-02' }),
    );
    expect(suggestCategoryFromHistory('Kopi ais', history)?.category).toBe('Makan');
  });

  it('returns null for short queries, stop-word-only queries, or deleted categories', () => {
    const history: Expense[] = [
      richExpense({ description: 'Ubat klinik', amount: 25, category: 'Kesihatan' }),
      richExpense({ description: 'CustomOld', amount: 10, category: 'OldCustom' }),
    ];
    expect(suggestCategoryFromHistory('a', history)).toBeNull();
    expect(suggestCategoryFromHistory('ke di', history)).toBeNull();
    expect(suggestCategoryFromHistory('Unknown item xyz', history)).toBeNull();
    expect(suggestCategoryFromHistory('CustomOld', history, ['Makan', 'Kesihatan'])).toBeNull();
  });
});

describe('Malaysian (+60) phone normalization and safe split-bill sharing', () => {
  it('normalizes valid Malaysian mobile and landline formats to +60 and rejects non-MY or invalid numbers', () => {
    expect(normalizeMalaysianPhone('012-345 6789')).toEqual({
      e164: '+60123456789',
      waDigits: '60123456789',
    });
    expect(normalizeMalaysianPhone('+60 11-1234 5678')).toEqual({
      e164: '+601112345678',
      waDigits: '601112345678',
    });
    expect(normalizeMalaysianPhone('60198765432')).toEqual({
      e164: '+60198765432',
      waDigits: '60198765432',
    });
    expect(normalizeMalaysianPhone('(03) 7956-1234')).toEqual({
      e164: '+60379561234',
      waDigits: '60379561234',
    });

    // Reject foreign, international 00, short, or injected strings
    expect(normalizeMalaysianPhone('+6591234567')).toBeNull();
    expect(normalizeMalaysianPhone('+14155551234')).toBeNull();
    expect(normalizeMalaysianPhone('006591234567')).toBeNull();
    expect(normalizeMalaysianPhone('012345')).toBeNull();
    expect(normalizeMalaysianPhone('0123456789?evil=1')).toBeNull();
    expect(normalizeMalaysianPhone('')).toBeNull();
    expect(normalizeMalaysianPhone(null)).toBeNull();
  });

  it('sanitizes control characters and Unicode bidi overrides from user text', () => {
    expect(sanitizeShareText('Rumah\u202ESeksyen 7\n\t& Co\u0000')).toBe('Rumah Seksyen 7 & Co');
  });

  it('builds polite BM and EN WhatsApp reminders with group name, RM amount, and +60 DuitNow phone', () => {
    const enMsg = buildWhatsAppReminderMessage({
      lang: 'en',
      groupName: 'Seksyen 7 House',
      fromName: 'Aiman',
      toName: 'Hana',
      description: 'TNB & Unifi',
      amount: 42.5,
      duitNowPhone: '012-345 6789',
    });
    expect(enMsg).toContain('Seksyen 7 House');
    expect(enMsg).toContain('RM 42.50');
    expect(enMsg).toContain('Hana');
    expect(enMsg).toContain('+60123456789');

    const bmMsg = buildWhatsAppReminderMessage({
      lang: 'bm',
      groupName: 'Seksyen 7 House',
      fromName: 'Aiman',
      toName: 'Hana',
      description: 'Bil Air',
      amount: 15,
      duitNowPhone: '+6591234567', // non-MY number must be omitted
    });
    expect(bmMsg).toContain('Seksyen 7 House');
    expect(bmMsg).toContain('RM 15.00');
    expect(bmMsg).not.toContain('91234567');
  });

  it('URL-encodes all special characters in wa.me links and only embeds normalized MY recipient digits', () => {
    const msg = 'Pay RM 10.00 for Tom & Jerry? #1 <script>';
    const withMyRecipient = buildWhatsAppUrl({
      recipientPhone: '012-345 6789',
      message: msg,
    });
    expect(withMyRecipient.startsWith('https://wa.me/60123456789?text=')).toBe(true);
    const parsed = new URL(withMyRecipient);
    expect(parsed.searchParams.get('text')).toBe(msg);
    expect(withMyRecipient).not.toContain('&Jerry');

    const withForeignRecipient = buildWhatsAppUrl({
      recipientPhone: '+6591234567',
      message: msg,
    });
    expect(withForeignRecipient.startsWith('https://wa.me/?text=')).toBe(true);
  });

  it('formats payment details and whole-group balance summaries cleanly in EN and BM', () => {
    const details = buildPaymentDetailsText({
      lang: 'en',
      groupName: 'Kolej Kediaman\nBlok B',
      fromName: 'Faiz',
      toName: 'Nadia',
      description: 'Makan malam',
      amount: 24,
      duitNowPhone: '017-888 9900',
    });
    expect(details).toContain('Group: Kolej Kediaman Blok B');
    expect(details).toContain('Pay: Faiz -> Nadia');
    expect(details).toContain('Amount: RM 24.00');
    expect(details).toContain('DuitNow: +60178889900');

    const summaryBm = buildGroupBalancesSummaryText({
      lang: 'bm',
      groupName: 'Rumah Sewa',
      totalOwed: 55,
      periodLabel: 'Disember 2026',
      rows: [
        { fromName: 'Aiman', toName: 'Hana', amount: 30, duitNowPhone: '0123456789' },
        { fromName: 'Faiz', toName: 'Hana', amount: 25, duitNowPhone: '+6511112222' },
      ],
    });
    expect(summaryBm).toContain('SiswaBajet · Rumah Sewa (Disember 2026)');
    expect(summaryBm).toContain('- Aiman -> Hana: RM 30.00 (DuitNow: +60123456789)');
    expect(summaryBm).toContain('- Faiz -> Hana: RM 25.00');
    expect(summaryBm).not.toContain('+6511112222');
    expect(summaryBm).toContain('Jumlah belum selesai: RM 55.00');

    const settledEn = buildGroupBalancesSummaryText({
      lang: 'en',
      groupName: 'Rumah Sewa',
      totalOwed: 0,
      rows: [],
    });
    expect(settledEn).toContain('All group bills are settled (RM 0.00)!');
  });
});

describe('public launch helpers (JSON export, problem report mailto, guided tour state)', () => {
  it('builds a complete JSON export without internal UI session flags', () => {
    const sampleState = stateWith(
      {
        lang: 'bm',
        expenses: [expense('2026-12', 18, 7)],
        savingsGoal: 300,
        savedThisMonth: 120,
        activeGroupId: 'grp-1',
        incomeSources: [
          {
            id: 'inc-1',
            name: 'PTPTN',
            monthlyAmount: 500,
            sourceType: 'ptptn',
            icon: '🎓',
            isRecurring: true,
            dateMs: Date.parse('2026-12-01T12:00:00+08:00'),
            dateKey: '2026-12-01',
            monthKey: 'recurring',
          },
        ],
        commitments: [
          {
            id: 'com-1',
            name: 'Sewa Bilik',
            amount: 350,
            icon: '🏠',
            iconColorClass: 'bg-blue-50 text-blue-600',
          },
        ],
        recurringItems: [],
        savingsGoals: [],
        groups: [
          {
            id: 'grp-1',
            name: 'Rumah Seksyen 7',
            location: 'Shah Alam',
            monthlyPool: 400,
            members: [
              {
                id: 'mem-1',
                name: 'Aiman',
                initials: 'AI',
                phone: '0123456789',
                avatarClass: 'bg-blue-100 text-blue-700',
              },
              {
                id: 'mem-2',
                name: 'Hana',
                initials: 'HA',
                phone: '0198765432',
                avatarClass: 'bg-emerald-100 text-emerald-700',
              },
            ],
          },
        ],
        groupBills: [],
        settlements: [],
        aiTips: [
          {
            icon: '💡',
            badge: 'Tip',
            badgeTone: 'primary',
            title: 'Jimat makan',
            description: 'Masak 2x seminggu',
          },
        ],
      },
      900,
      true,
      'payday',
      15,
    );
    sampleState.user.name = 'Aiman Hakim';
    sampleState.user.firstName = 'Aiman';
    sampleState.user.email = 'aiman@example.edu.my';
    sampleState.user.campus = 'UiTM Shah Alam';
    sampleState.isAuthenticated = true;
    sampleState.profileLoaded = true;

    const exported = buildFullUserDataExport(sampleState, '2026-12-07T08:00:00.000Z');
    expect(exported.app).toBe('SiswaBajet');
    expect(exported.exportVersion).toBe(1);
    expect(exported.exportedAt).toBe('2026-12-07T08:00:00.000Z');
    expect(exported.profile).toMatchObject({
      name: 'Aiman Hakim',
      firstName: 'Aiman',
      email: 'aiman@example.edu.my',
      campus: 'UiTM Shah Alam',
      paydayDay: 15,
      budgetCycleMode: 'payday',
      monthlyAllowance: 900,
      carryOverEnabled: true,
      lang: 'bm',
    });
    expect(exported.budgetSummary).toEqual({
      savingsGoal: 300,
      savedThisMonth: 120,
      activeGroupId: 'grp-1',
    });
    expect(exported.expenses).toHaveLength(1);
    expect(exported.incomeSources).toHaveLength(1);
    expect(exported.commitments).toHaveLength(1);
    expect(exported.groups).toHaveLength(1);
    expect(exported.aiTips).toHaveLength(1);
    expect('isAuthenticated' in exported).toBe(false);
    expect('profileLoaded' in exported).toBe(false);
  });

  it('builds sanitized, URL-encoded mailto problem reports in EN and BM', () => {
    const longErr = `${'X'.repeat(300)}\n\u202E&subject=evil`;
    const mailtoEn = buildProblemReportMailto({
      errorMessage: longErr,
      lang: 'en',
      appOrigin: 'https://siswabajet.example.app\n?hack=1',
      timestamp: '2026-12-07T09:00:00Z',
    });

    expect(mailtoEn.startsWith(`mailto:${SUPPORT_EMAIL}?subject=`)).toBe(true);
    expect(mailtoEn).not.toContain('&subject=evil');
    expect(mailtoEn).not.toContain('?hack=1');

    const queryEn = new URLSearchParams(mailtoEn.split('?')[1]);
    expect(queryEn.get('subject')).toBe('SiswaBajet Problem Report');
    const bodyEn = queryEn.get('body') || '';
    expect(bodyEn).toContain('App URL: https://siswabajet.example.app ?hack=1');
    expect(bodyEn).toContain('Time: 2026-12-07T09:00:00Z');
    expect(bodyEn).not.toContain('\u202E');
    // Clean error summary should be truncated to <= 240 chars
    const summaryLine = bodyEn.split('\n').find((line) => line.startsWith('Error summary: ')) || '';
    expect(summaryLine.replace('Error summary: ', '').length).toBeLessThanOrEqual(240);

    const mailtoBm = buildProblemReportMailto({
      errorMessage: 'Gagal memuatkan data',
      lang: 'bm',
      timestamp: '2026-12-07T09:00:00Z',
    });
    const queryBm = new URLSearchParams(mailtoBm.split('?')[1]);
    expect(queryBm.get('subject')).toBe('Laporan Masalah SiswaBajet');
    expect(queryBm.get('body')).toContain('Butiran ralat: Gagal memuatkan data');
  });

  it('persists first-run guided tour completion per sanitized Firebase UID', () => {
    const storageMap = new Map<string, string>();
    const originalStorage = (globalThis as { localStorage?: Storage }).localStorage;
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      value: {
        getItem: (key: string) => storageMap.get(key) ?? null,
        setItem: (key: string, val: string) => {
          storageMap.set(key, String(val));
        },
        removeItem: (key: string) => {
          storageMap.delete(key);
        },
        clear: () => {
          storageMap.clear();
        },
      },
    });

    try {
      expect(hasCompletedGuidedTour('user-1')).toBe(false);
      expect(hasCompletedGuidedTour('user-2')).toBe(false);

      markGuidedTourCompleted('user-1/../../evil');
      expect(hasCompletedGuidedTour('user-1')).toBe(false);

      markGuidedTourCompleted('user-1');
      expect(hasCompletedGuidedTour('user-1')).toBe(true);
      expect(hasCompletedGuidedTour('user-2')).toBe(false);
    } finally {
      if (originalStorage === undefined) {
        delete (globalThis as { localStorage?: Storage }).localStorage;
      } else {
        Object.defineProperty(globalThis, 'localStorage', {
          configurable: true,
          value: originalStorage,
        });
      }
    }
  });
});

describe('weekly summary and no-spend streak (Asia/Kuala_Lumpur)', () => {
  it('uses Monday as week start and respects Asia/Kuala_Lumpur midnight boundaries', () => {
    // 2026-12-06 16:30 UTC is already Monday 2026-12-07 00:30 in Malaysia (UTC+8)
    const mondayEarlyMyt = new Date('2026-12-06T16:30:00Z');
    const history: Expense[] = [
      richExpense({ description: 'Dinner', amount: 18, category: 'Makan', dateKey: '2026-12-06' }), // Sunday -> last week
      richExpense({ description: 'Breakfast', amount: 6, category: 'Makan', dateKey: '2026-12-07' }), // Monday -> this week
      richExpense({ description: 'Old bus', amount: 5, category: 'Transport', dateKey: '2026-11-30' }), // Mon of last week
      richExpense({ description: 'Too old', amount: 50, category: 'Lain-lain', dateKey: '2026-11-29' }), // Sun 2 weeks ago
    ];

    const summary = computeWeeklySummary(history, mondayEarlyMyt);
    expect(summary.todayKey).toBe('2026-12-07');
    expect(summary.thisWeekStartKey).toBe('2026-12-07');
    expect(summary.thisWeekEndKey).toBe('2026-12-13');
    expect(summary.lastWeekStartKey).toBe('2026-11-30');
    expect(summary.lastWeekEndKey).toBe('2026-12-06');
    expect(summary.thisWeekSpent).toBe(6);
    expect(summary.lastWeekSpent).toBe(23);
    expect(summary.deltaAmount).toBe(-17);
    expect(summary.elapsedDaysThisWeek).toBe(1);
    expect(summary.noSpendStreak).toBe(0); // spent today (2026-12-07)

    // On Sunday 2026-12-13 MYT, week start must still be Monday 2026-12-07
    const sundayNightMyt = new Date('2026-12-13T15:30:00Z'); // 23:30 MYT
    const sundaySummary = computeWeeklySummary(history, sundayNightMyt);
    expect(sundaySummary.todayKey).toBe('2026-12-13');
    expect(sundaySummary.thisWeekStartKey).toBe('2026-12-07');
    expect(sundaySummary.thisWeekEndKey).toBe('2026-12-13');
    expect(sundaySummary.elapsedDaysThisWeek).toBe(7);
  });

  it('handles month rollover inside a Monday-Sunday week and across no-spend streaks', () => {
    // Wednesday 2026-12-02 MYT -> week is Mon 2026-11-30 .. Sun 2026-12-06
    const wedDec2 = new Date('2026-12-02T04:00:00Z');
    const history: Expense[] = [
      richExpense({ description: 'Nov 29', amount: 30, category: 'Makan', dateKey: '2026-11-29' }), // last week Sunday
      richExpense({ description: 'Nov 30', amount: 12, category: 'Transport', dateKey: '2026-11-30' }), // this week Monday (Nov!)
      richExpense({ description: 'Dec 01', amount: 8, category: 'Makan', dateKey: '2026-12-01' }), // this week Tuesday (Dec!)
    ];

    const summary = computeWeeklySummary(history, wedDec2);
    expect(summary.thisWeekStartKey).toBe('2026-11-30');
    expect(summary.thisWeekEndKey).toBe('2026-12-06');
    expect(summary.lastWeekStartKey).toBe('2026-11-23');
    expect(summary.lastWeekEndKey).toBe('2026-11-29');
    expect(summary.thisWeekSpent).toBe(20);
    expect(summary.lastWeekSpent).toBe(30);
    expect(summary.deltaAmount).toBe(-10);
    expect(summary.topCategory).toEqual({ name: 'Transport', amount: 12, count: 1 });
    // Elapsed days: Nov 30 (12), Dec 1 (8), Dec 2 (0) -> best day is Dec 2 (RM 0)
    expect(summary.bestDay).toEqual({ dateKey: '2026-12-02', amount: 0 });
    expect(summary.noSpendStreak).toBe(1); // Dec 2 had 0 spend, Dec 1 had spend
    expect(summary.noSpendDaysThisWeek).toBe(1);

    // If no spend on Dec 1 or Dec 2 either, streak crosses the Nov -> Dec month rollover cleanly
    const streakCrossMonth = computeWeeklySummary(
      [richExpense({ description: 'Nov 29', amount: 15, category: 'Makan', dateKey: '2026-11-29' })],
      wedDec2,
    );
    expect(streakCrossMonth.noSpendStreak).toBe(3); // Dec 2, Dec 1, Nov 30
  });

  it('handles year rollover (2026 -> 2027) for both weekly ranges and no-spend streaks', () => {
    // Saturday 2027-01-02 MYT -> Monday is 2026-12-28, Sunday is 2027-01-03
    const satJan2 = new Date('2027-01-02T04:00:00Z');
    const history: Expense[] = [
      richExpense({ description: 'Dec 25', amount: 40, category: 'Hiburan', dateKey: '2026-12-25' }), // last week
      richExpense({ description: 'Dec 29', amount: 15, category: 'Food & Drink', dateKey: '2026-12-29' }), // this week Tue (2026)
      richExpense({ description: 'Dec 30', amount: 9, category: 'Makan', dateKey: '2026-12-30' }), // this week Wed (2026)
    ];

    const summary = computeWeeklySummary(history, satJan2);
    expect(summary.thisWeekStartKey).toBe('2026-12-28');
    expect(summary.thisWeekEndKey).toBe('2027-01-03');
    expect(summary.lastWeekStartKey).toBe('2026-12-21');
    expect(summary.lastWeekEndKey).toBe('2026-12-27');
    expect(summary.thisWeekSpent).toBe(24);
    expect(summary.lastWeekSpent).toBe(40);
    // 'Food & Drink' normalizes to 'Makan' -> 15 + 9 = 24
    expect(summary.topCategory).toEqual({ name: 'Makan', amount: 24, count: 2 });
    // Streak crosses year boundary: Jan 2 (0), Jan 1 (0), Dec 31 (0) -> 3 days before hitting Dec 30
    expect(summary.noSpendStreak).toBe(3);
    expect(summary.bestDay).toEqual({ dateKey: '2027-01-02', amount: 0 });
    expect(summary.noSpendDaysThisWeek).toBe(4); // Mon Dec 28, Thu Dec 31, Fri Jan 1, Sat Jan 2

    const rangeLabel = formatWeeklyDateRange(
      summary.thisWeekStartKey,
      summary.thisWeekEndKey,
      'en',
    );
    expect(rangeLabel).toMatch(/28 Dec 2026.*3 Jan 2027/);
  });

  it('returns zero streak and null topCategory/bestDay when user has no expense history yet', () => {
    const summary = computeWeeklySummary([], new Date('2026-12-09T04:00:00Z'));
    expect(summary.hasTrackingHistory).toBe(false);
    expect(summary.noSpendStreak).toBe(0);
    expect(summary.thisWeekSpent).toBe(0);
    expect(summary.lastWeekSpent).toBe(0);
    expect(summary.topCategory).toBeNull();
    expect(summary.bestDay).toBeNull();
  });
});

describe('past month empty-records detection', () => {
  it('zeros out recurring allowance, commitments, carry-over, and daily safe-to-spend on an empty past month', () => {
    const s = stateWith(
      {
        expenses: [expense('2026-10', 120)],
        incomeSources: [
          {
            id: 'inc-rec',
            name: 'PTPTN',
            monthlyAmount: 800,
            sourceType: 'ptptn',
            icon: 'payments',
            isRecurring: true,
            dateMs: Date.parse('2026-12-01T12:00:00+08:00'),
            dateKey: '2026-12-01',
            monthKey: 'recurring',
          },
        ],
        commitments: [
          {
            id: 'com-1',
            name: 'Sewa',
            amount: 300,
            icon: 'home',
            iconColorClass: '',
          },
        ],
        savingsGoal: 100,
        settlements: [
          {
            id: 'set-legacy',
            groupId: 'grp-1',
            fromMemberId: 'm1',
            fromName: 'Aiman',
            fromInitials: 'AI',
            toMemberId: 'm2',
            toName: 'Hana',
            toInitials: 'HA',
            description: 'Legacy undated bill',
            amount: 25,
            duitNowPhone: '0123456789',
            status: 'action_needed',
          },
        ],
      },
      800,
      true,
    );

    // Viewing Nov 2026 (no records in Nov, even though Oct has an expense and Dec is current month)
    const novMetrics = computeMetrics(s, '2026-11', new Date('2026-12-10T04:00:00Z'));
    expect(novMetrics.isPastMonth).toBe(true);
    expect(novMetrics.hasPeriodRecords).toBe(false);
    expect(novMetrics.totalIncome).toBe(0);
    expect(novMetrics.totalCommitments).toBe(0);
    expect(novMetrics.carryOverAmount).toBe(0);
    expect(novMetrics.dailySafeToSpend).toBe(0);
    expect(novMetrics.remaining).toBe(0);
    expect(novMetrics.totalOwed).toBe(0);
  });

  it('retains metrics on a past month that has saved expenses or one-off income', () => {
    const s = stateWith(
      {
        expenses: [expense('2026-10', 120)],
        incomeSources: [
          {
            id: 'inc-oneoff',
            name: 'Side gig',
            monthlyAmount: 150,
            sourceType: 'part_time',
            icon: 'payments',
            isRecurring: false,
            dateMs: Date.parse('2026-11-12T12:00:00+08:00'),
            dateKey: '2026-11-12',
            monthKey: '2026-11',
          },
        ],
      },
      500,
      false,
    );

    const octMetrics = computeMetrics(s, '2026-10', new Date('2026-12-10T04:00:00Z'));
    expect(octMetrics.isPastMonth).toBe(true);
    expect(octMetrics.hasPeriodRecords).toBe(true);
    expect(octMetrics.totalIncome).toBe(500);
    expect(octMetrics.totalSpent).toBe(120);
    expect(octMetrics.remaining).toBe(380);

    const novMetrics = computeMetrics(s, '2026-11', new Date('2026-12-10T04:00:00Z'));
    expect(novMetrics.isPastMonth).toBe(true);
    expect(novMetrics.hasPeriodRecords).toBe(true);
    expect(novMetrics.totalIncome).toBe(650);
  });
});

describe('formatExpenseDisplayDate (Recent Expenses dynamic day label)', () => {
  it('shows Today/Yesterday/saved date dynamically even if stored dateLabel was stale "Today"', () => {
    const nowMyt = new Date('2026-12-08T04:00:00Z'); // 2026-12-08 12:00 MYT

    const todayExp = {
      ...expense('2026-12', 12, 8),
      dateLabel: '8 Dec 2026',
    };
    expect(formatExpenseDisplayDate(todayExp, nowMyt, 'en')).toBe('Today');
    expect(formatExpenseDisplayDate(todayExp, nowMyt, 'bm')).toBe('Hari Ini');

    const yesterdayExp = {
      ...expense('2026-12', 9, 7),
      dateLabel: 'Today', // stale string saved on Dec 7
    };
    expect(formatExpenseDisplayDate(yesterdayExp, nowMyt, 'en')).toBe('Yesterday');
    expect(formatExpenseDisplayDate(yesterdayExp, nowMyt, 'bm')).toBe('Semalam');

    const olderExp = {
      ...expense('2026-12', 15, 5),
      dateLabel: 'Today', // stale string saved on Dec 5
    };
    expect(formatExpenseDisplayDate(olderExp, nowMyt, 'en')).toBe('5 Dec 2026');
    expect(formatExpenseDisplayDate(olderExp, nowMyt, 'bm')).toBe('5 Dis 2026');
  });

  it('transitions from Today to Yesterday immediately after Asia/Kuala_Lumpur midnight', () => {
    const savedDec7 = expense('2026-12', 10, 7);
    const beforeMidnight = new Date('2026-12-07T15:55:00Z'); // 23:55 MYT Dec 7
    const afterMidnight = new Date('2026-12-07T16:05:00Z'); // 00:05 MYT Dec 8

    expect(formatExpenseDisplayDate(savedDec7, beforeMidnight, 'en')).toBe('Today');
    expect(formatExpenseDisplayDate(savedDec7, afterMidnight, 'en')).toBe('Yesterday');
  });
});

describe('optional budget limits & daily safe-to-spend settings', () => {
  it('suppresses 80% budget alert and over-daily alert when their respective options are disabled', () => {
    const nowMyt = new Date('2026-12-08T04:00:00Z'); // 2026-12-08 MYT
    // Monthly income RM 500, spent RM 450 today -> >80% used AND spentToday > dailySafeToSpend
    const baseState = stateWith(
      {
        expenses: [expense('2026-12', 450, 8)],
      },
      500,
      false,
    );
    const metrics = computeMetrics(baseState, '2026-12', nowMyt);

    const enabledAlerts = computeAppAlerts(baseState, metrics, 'en', nowMyt);
    expect(enabledAlerts.some((a) => a.id === 'alert-budget-80')).toBe(true);
    expect(enabledAlerts.some((a) => a.id === 'alert-over-daily')).toBe(true);

    const noLimitsState: AppState = {
      ...baseState,
      user: {
        ...baseState.user,
        budgetLimitsEnabled: false,
      },
    };
    const noLimitsAlerts = computeAppAlerts(noLimitsState, metrics, 'en', nowMyt);
    expect(noLimitsAlerts.some((a) => a.id === 'alert-budget-80')).toBe(false);
    expect(noLimitsAlerts.some((a) => a.id === 'alert-over-daily')).toBe(true);

    const noDailyState: AppState = {
      ...baseState,
      user: {
        ...baseState.user,
        budgetLimitsEnabled: false,
        dailySafeToSpendEnabled: false,
      },
    };
    const noDailyAlerts = computeAppAlerts(noDailyState, metrics, 'en', nowMyt);
    expect(noDailyAlerts.some((a) => a.id === 'alert-budget-80')).toBe(false);
    expect(noDailyAlerts.some((a) => a.id === 'alert-over-daily')).toBe(false);
  });

  it('includes budgetLimitsEnabled and dailySafeToSpendEnabled in full JSON export', () => {
    const s = stateWith({}, 500, false);
    s.user.budgetLimitsEnabled = false;
    s.user.dailySafeToSpendEnabled = false;

    const exported = buildFullUserDataExport(s, '2026-12-08T04:00:00.000Z');
    expect(exported.profile).toMatchObject({
      budgetLimitsEnabled: false,
      dailySafeToSpendEnabled: false,
    });
  });
});

describe('month progress accuracy and varied daily tips', () => {
  it('computes elapsed + remaining days summing exactly to daysInMonth (Dec 8 -> Day 8/31, 23 days left)', () => {
    const s = stateWith({}, 600, false);
    const dec8 = new Date('2026-12-08T10:00:00Z'); // 18:00 MYT Dec 8
    const mDec8 = computeMetrics(s, '2026-12', dec8);
    expect(mDec8.daysInMonth).toBe(31);
    expect(mDec8.daysElapsed).toBe(8);
    expect(mDec8.daysRemainingAfterToday).toBe(23);
    expect(mDec8.daysElapsed + mDec8.daysRemainingAfterToday).toBe(31);
    expect(mDec8.monthProgressPct).toBe(26);
    expect(mDec8.daysLeft).toBe(24); // inclusive of today for dailySafeToSpend budget math

    const dec31 = new Date('2026-12-31T10:00:00Z'); // 18:00 MYT Dec 31
    const mDec31 = computeMetrics(s, '2026-12', dec31);
    expect(mDec31.daysElapsed).toBe(31);
    expect(mDec31.daysRemainingAfterToday).toBe(0);
    expect(mDec31.monthProgressPct).toBe(100);
  });

  it('provides a varied bilingual library of everyday tips beyond campus-only content', () => {
    expect(MONEY_TIPS.length).toBeGreaterThanOrEqual(12);
    const topics = new Set(MONEY_TIPS.map((tip) => tip.topicEn));
    expect(topics.size).toBeGreaterThanOrEqual(10);
    for (const tip of MONEY_TIPS) {
      expect(tip.topicEn.trim().length).toBeGreaterThan(0);
      expect(tip.topicBm.trim().length).toBeGreaterThan(0);
      expect(tip.textEn.trim().length).toBeGreaterThan(15);
      expect(tip.textBm.trim().length).toBeGreaterThan(15);
    }

    const idx1 = getDailyMoneyTipIndex(new Date('2026-12-08T04:00:00Z'));
    const idx2 = getDailyMoneyTipIndex(new Date('2026-12-09T04:00:00Z'));
    expect(idx1).toBeGreaterThanOrEqual(0);
    expect(idx1).toBeLessThan(MONEY_TIPS.length);
    expect(idx2).not.toBe(idx1);
  });

  it('automatically adapts Smart Tip to unsettled split bills, weekend timing, top category, or missing savings goal', () => {
    const tuesdayMyt = new Date('2026-12-08T04:00:00Z'); // Tuesday 12:00 MYT

    const splitTip = pickSmartMoneyTip({
      now: tuesdayMyt,
      totalOwed: 35,
      topCategoryName: 'Makan',
    });
    expect(splitTip.topicEn).toBe('Shared Bills');
    expect(splitTip.textEn).toContain('RM 35.00');
    expect(splitTip.actionTab).toBe('groups');

    const transportTip = pickSmartMoneyTip({
      now: tuesdayMyt,
      totalOwed: 0,
      topCategoryName: 'Transport',
    });
    expect(transportTip.topicEn).toBe('Transport');

    const saturdayMyt = new Date('2026-12-12T04:00:00Z'); // Saturday MYT
    const weekendTip = pickSmartMoneyTip({
      now: saturdayMyt,
      totalOwed: 0,
      topCategoryName: 'Makan',
    });
    expect(weekendTip.topicEn).toBe('Weekend Plan');

    const savingsPromptTip = pickSmartMoneyTip({
      now: tuesdayMyt,
      totalOwed: 0,
      topCategoryName: null,
      hasSavingsGoals: false,
      remaining: 250,
    });
    expect(savingsPromptTip.actionTab).toBe('profile');

    const rotatedTopics = new Set<string>();
    for (let step = 0; step < 6; step += 1) {
      const tip = pickSmartMoneyTip({
        now: tuesdayMyt,
        activeTab: 'expenses',
        totalOwed: 35,
        topCategoryName: 'Makan',
        hasSavingsGoals: false,
        remaining: 250,
        rotationStep: step,
      });
      rotatedTopics.add(tip.topicEn);
    }
    expect(rotatedTopics.size).toBeGreaterThanOrEqual(5);

    const expenseFirstStep = pickSmartMoneyTip({
      now: tuesdayMyt,
      activeTab: 'expenses',
      totalOwed: 0,
      topCategoryName: null,
      hasSavingsGoals: true,
      remaining: 250,
      rotationStep: 0,
    });
    expect(expenseFirstStep.topicEn).toBe('Cashflow');
  });
});

describe('CSV & Excel expense export formatting', () => {
  it('formats EN CSV with pure Date column, real MYT time, escaped text, numeric amounts, and total row beside Amount', () => {
    const expOld: Expense = {
      ...expense('2026-12', 12.5, 5),
      category: 'Makan',
      description: 'Nasi Lemak, "Special"\nBungkus',
      paymentMethod: 'DuitNow',
      dateMs: Date.parse('2026-12-05T04:30:00Z'), // 12:30 MYT
    };
    const expFormula: Expense = {
      ...expense('2026-12', 20, 8),
      category: 'Transport',
      description: '=SUM(A1:A2)',
      paymentMethod: 'Card',
      isOneOff: true,
      dateMs: Date.parse('2026-12-08T04:00:00Z'), // 12:00 MYT placeholder
      createdAt: Date.parse('2026-12-08T11:05:00Z'), // real 19:05 MYT log time
    };

    const csv = buildExpensesCsv([expOld, expFormula], {
      lang: 'en',
      categories: DEFAULT_CATEGORIES,
    });
    expect(csv.endsWith('\r\n')).toBe(true);
    const lines = csv.trimEnd().split('\r\n');
    expect(lines).toHaveLength(4); // header + 2 rows + Total row
    expect(lines[0]).toBe('Date,Time (MYT),Description,Category,Payment Method,Type,Amount (RM)');
    // Newest first (Dec 8 before Dec 5) + CSV injection neutralized + real MYT time from createdAt
    expect(lines[1]).toBe("2026-12-08,19:05,'=SUM(A1:A2),Transport,Card,One-Off,20.00");
    // Quotes and embedded newlines escaped properly
    expect(lines[2]).toBe('2026-12-05,12:30,"Nasi Lemak, ""Special"" Bungkus",Makan (Food),DuitNow,Regular,12.50');
    // Total summary row keeps Date column (col 0) strictly dates
    expect(lines[3]).toBe(',,,,,Total (2 items),32.50');
  });

  it('recovers date cleanly when dateKey is empty or malformed and dateMs falls back to createdAt', () => {
    const expRecovered: Expense = {
      ...expense('2026-12', 9.9, 6),
      dateKey: '',
      dateMs: 0,
      createdAt: Date.parse('2026-12-06T08:15:00Z'), // 16:15 MYT
      description: 'Teh Ais',
    };
    const csv = buildExpensesCsv([expRecovered], { lang: 'en', categories: DEFAULT_CATEGORIES });
    const lines = csv.trimEnd().split('\r\n');
    expect(lines[1]).toBe('2026-12-06,16:15,Teh Ais,Makan (Food),Cash,Regular,9.90');
  });

  it('localizes headers, categories, type, and summary in BM and includes Group column only when populated', () => {
    const expGroup: Expense = {
      ...expense('2026-12', 45, 8),
      category: 'Utiliti',
      description: 'Bil Unifi',
      paymentMethod: 'DuitNow',
      groupTag: 'Rumah Seksyen 7',
      dateMs: Date.parse('2026-12-08T02:00:00Z'), // 10:00 MYT
    };

    const csvBm = buildExpensesCsv([expGroup], {
      lang: 'bm',
      categories: DEFAULT_CATEGORIES,
    });
    const lines = csvBm.trimEnd().split('\r\n');
    expect(lines[0]).toBe('Tarikh,Masa (MYT),Penerangan,Kategori,Kaedah Bayaran,Jenis,Jumlah (RM),Kumpulan');
    expect(lines[1]).toBe('2026-12-08,10:00,Bil Unifi,Utiliti,DuitNow,Biasa,45.00,Rumah Seksyen 7');
    expect(lines[2]).toBe(',,,,,Jumlah (1 rekod),45.00,');
  });

  it('builds a valid .xlsx workbook with wide Date column and SUM formula so dates never render as ###', () => {
    const exp1: Expense = {
      ...expense('2026-12', 14.5, 8),
      description: 'Ayam Penyet',
      createdAt: Date.parse('2026-12-08T05:20:00Z'), // 13:20 MYT
    };
    const exp2: Expense = {
      ...expense('2026-12', 6.5, 7),
      description: 'Grab Campus',
      category: 'Transport',
      dateMs: Date.parse('2026-12-07T03:00:00Z'), // 11:00 MYT
    };

    const bytes = buildExpensesXlsxBytes([exp1, exp2], {
      lang: 'en',
      categories: DEFAULT_CATEGORIES,
    });
    // PKZIP signature PK\x03\x04
    expect(bytes[0]).toBe(0x50);
    expect(bytes[1]).toBe(0x4b);
    expect(bytes[2]).toBe(0x03);
    expect(bytes[3]).toBe(0x04);

    const decoded = new TextDecoder().decode(bytes);
    expect(decoded).toContain('xl/worksheets/sheet1.xml');
    expect(decoded).toContain('<col min="1" max="1" width="14" customWidth="1"/>');
    expect(decoded).toContain('2026-12-08');
    expect(decoded).toContain('2026-12-07');
    expect(decoded).toContain('<f>SUM(G2:G3)</f><v>21.00</v>');
  });
});

describe('mobile polish defaults, campus capitalization, and Nov/Dec/Jan month switching', () => {
  it('defaults carryOverEnabled to false and formats UiTM Kota Kinabalu capitalization', () => {
    expect(EMPTY_STATE.user.carryOverEnabled).toBe(false);
    expect(formatCampusName('uitm kota kinabalu')).toBe('UiTM Kota Kinabalu');
    expect(formatCampusName('UITM   KOTA   KINABALU')).toBe('UiTM Kota Kinabalu');
    expect(formatCampusName('ums kota kinabalu')).toBe('UMS Kota Kinabalu');
  });

  it('keeps one-off income strictly inside its dated month and isolates Nov 2026 / Dec 2026 / Jan 2027', () => {
    const dec9Now = new Date('2026-12-09T04:00:00Z'); // 12:00 MYT Dec 9 2026
    const s = stateWith(
      {
        expenses: [
          richExpense({ description: 'Nov dinner', amount: 30, dateKey: '2026-11-26' }),
          richExpense({ description: 'Dec lunch', amount: 18, dateKey: '2026-12-09' }),
        ],
        incomeSources: [
          {
            id: 'inc-ptptn',
            name: 'PTPTN',
            monthlyAmount: 500,
            sourceType: 'ptptn',
            icon: 'payments',
            isRecurring: true,
            dateMs: Date.parse('2026-12-01T12:00:00+08:00'),
            dateKey: '2026-12-01',
            monthKey: 'recurring',
          },
          {
            id: 'inc-bonus',
            name: 'Freelance Design',
            monthlyAmount: 250,
            sourceType: 'part_time',
            icon: 'payments',
            isRecurring: false,
            dateMs: Date.parse('2026-12-05T12:00:00+08:00'),
            dateKey: '2026-12-05',
            monthKey: '2026-12',
          },
        ],
      },
      0,
      false,
    );

    const nov = computeMetrics(s, '2026-11', dec9Now);
    expect(nov.isPastMonth).toBe(true);
    expect(nov.daysElapsed).toBe(30);
    expect(nov.daysInMonth).toBe(30);
    expect(nov.totalIncome).toBe(500);
    expect(nov.totalSpent).toBe(30);
    expect(nov.remaining).toBe(470);

    const dec = computeMetrics(s, '2026-12', dec9Now);
    expect(dec.isCurrentMonth).toBe(true);
    expect(dec.daysElapsed).toBe(9);
    expect(dec.daysInMonth).toBe(31);
    expect(dec.totalIncome).toBe(750);
    expect(dec.totalSpent).toBe(18);
    expect(dec.remaining).toBe(732);

    const jan = computeMetrics(s, '2027-01', dec9Now);
    expect(jan.isCurrentMonth).toBe(false);
    expect(jan.isPastMonth).toBe(false);
    expect(jan.daysElapsed).toBe(0);
    expect(jan.daysInMonth).toBe(31);
    expect(jan.totalIncome).toBe(0);
    expect(jan.totalCommitments).toBe(0);
    expect(jan.carryOverAmount).toBe(0);
    expect(jan.dailySafeToSpend).toBe(0);
    expect(jan.totalSpent).toBe(0);
    expect(jan.remaining).toBe(0);

    const wkNov = computeWeeklySummary(s.expenses, dec9Now, '2026-11');
    expect(wkNov.thisWeekStartKey).toBe('2026-11-23');
    expect(wkNov.thisWeekEndKey).toBe('2026-11-29');
    expect(wkNov.thisWeekSpent).toBe(30);
    expect(wkNov.dailyBars).toHaveLength(7);

    const wkDec = computeWeeklySummary(s.expenses, dec9Now, '2026-12');
    expect(wkDec.thisWeekStartKey).toBe('2026-12-07');
    expect(wkDec.thisWeekEndKey).toBe('2026-12-13');
    expect(wkDec.thisWeekSpent).toBe(18);

    const wkJan = computeWeeklySummary(s.expenses, dec9Now, '2027-01');
    expect(wkJan.thisWeekStartKey).toBe('2027-01-04');
    expect(wkJan.thisWeekEndKey).toBe('2027-01-10');
    expect(wkJan.thisWeekSpent).toBe(0);
    expect(wkJan.isSelectedFuturePeriod).toBe(true);
  });

  it('shows zero balance on next month when nothing is saved there even if carryOverEnabled or allowance is set', () => {
    const dec9Now = new Date('2026-12-09T04:00:00Z');
    const s = stateWith(
      {
        expenses: [richExpense({ description: 'Dec lunch', amount: 50, dateKey: '2026-12-09' })],
        commitments: [
          {
            id: 'com-rent',
            name: 'Hostel',
            amount: 150,
            icon: 'home',
            iconColorClass: '',
          },
        ],
        savingsGoal: 100,
      },
      800,
      true,
    );

    const dec = computeMetrics(s, '2026-12', dec9Now);
    expect(dec.remaining).toBe(500);

    // Navigating forward to Jan 2027 while still in Dec 2026 must start clean at RM 0.00
    const jan = computeMetrics(s, '2027-01', dec9Now);
    expect(jan.totalIncome).toBe(0);
    expect(jan.totalCommitments).toBe(0);
    expect(jan.carryOverAmount).toBe(0);
    expect(jan.monthlySavingsAllocated).toBe(0);
    expect(jan.dailySafeToSpend).toBe(0);
    expect(jan.remaining).toBe(0);

    // Explicit future one-off income is counted without inventing recurring allowance
    const withFutureIncome = stateWith(
      {
        ...s,
        incomeSources: [
          {
            id: 'inc-future-oneoff',
            name: 'Jan Freelance',
            monthlyAmount: 300,
            sourceType: 'part_time',
            icon: 'payments',
            isRecurring: false,
            dateMs: Date.parse('2027-01-05T12:00:00+08:00'),
            dateKey: '2027-01-05',
            monthKey: '2027-01',
          },
        ],
      },
      800,
      true,
    );
    const janWithSavedIncome = computeMetrics(withFutureIncome, '2027-01', dec9Now);
    expect(janWithSavedIncome.totalIncome).toBe(300);
    expect(janWithSavedIncome.remaining).toBe(300);
  });
});

describe('student-first upgrades: calculator, semesters, upcoming payments, alerts, presets, and exports', () => {
  it('evaluates safe arithmetic expressions with operator precedence and rejects invalid/injection inputs', () => {
    expect(evaluateSimpleCalculatorInput('12.50 + 3.50')).toEqual({ value: 16 });
    expect(evaluateSimpleCalculatorInput('2 + 3 * 4')).toEqual({ value: 14 });
    expect(evaluateSimpleCalculatorInput('18.90÷3 + 2×1.50')).toEqual({ value: 9.3 });
    expect(evaluateSimpleCalculatorInput('25 - 10 / 2')).toEqual({ value: 20 });

    expect(evaluateSimpleCalculatorInput('10 / 0')).toEqual({
      value: null,
      error: 'division_by_zero',
    });
    expect(evaluateSimpleCalculatorInput('alert(1)')).toEqual({
      value: null,
      error: 'invalid_characters',
    });
    expect(evaluateSimpleCalculatorInput('10 - 25')).toEqual({
      value: null,
      error: 'out_of_range',
    });
    expect(evaluateSimpleCalculatorInput('200000 + 1')).toEqual({
      value: null,
      error: 'out_of_range',
    });
  });

  it('computes semester metrics across date ranges while separating budget cap from net cash flow and debts', () => {
    const now = new Date('2026-10-15T04:00:00Z'); // MYT 2026-10-15
    const sem: SemesterPlan = {
      id: 'sem-1',
      name: 'Sem 1 2026/2027',
      startDateKey: '2026-09-01',
      endDateKey: '2026-12-31',
      budgetAmount: 2400,
      notes: 'UiTM Semester 1',
      isActive: true,
      createdAtMs: 1,
    };

    const sampleDebts: DebtRecord[] = [
      {
        id: 'd1',
        ownerId: 'u1',
        direction: 'owed',
        counterpartyName: 'Ali',
        counterpartyPhone: '',
        title: 'Lab coat',
        notes: '',
        currency: 'MYR',
        principalAmount: 100,
        feeAmount: 0,
        adjustmentAmount: 0,
        totalAmount: 100,
        paidAmount: 20,
        remainingAmount: 80,
        paymentCount: 1,
        lastPaymentAmount: 20,
        lastPaymentDateKey: '2026-10-05',
        lastPaymentAtMs: 1,
        status: 'partially_paid',
        dueDateKey: '2026-10-20',
        createdDateKey: '2026-10-01',
        monthKey: '2026-10',
        linkedGroupId: '',
        linkedSettlementId: '',
        settledAtMs: 0,
        updatedAtMs: 1,
        archived: false,
      },
      {
        id: 'd2',
        ownerId: 'u1',
        direction: 'lent',
        counterpartyName: 'Siti',
        counterpartyPhone: '',
        title: 'Grab share',
        notes: '',
        currency: 'MYR',
        principalAmount: 45,
        feeAmount: 0,
        adjustmentAmount: 0,
        totalAmount: 45,
        paidAmount: 0,
        remainingAmount: 45,
        paymentCount: 0,
        lastPaymentAmount: 0,
        lastPaymentDateKey: '',
        lastPaymentAtMs: 0,
        status: 'active',
        dueDateKey: '2026-10-18',
        createdDateKey: '2026-10-02',
        monthKey: '2026-10',
        linkedGroupId: '',
        linkedSettlementId: '',
        settledAtMs: 0,
        updatedAtMs: 1,
        archived: false,
      },
    ];

    const reminders: AcademicReminder[] = [
      {
        id: 'rem-overdue',
        title: 'Library fine',
        category: 'other',
        amount: 15,
        dueDateKey: '2026-10-10',
        notes: '',
        status: 'pending',
        createdAtMs: 1,
      },
      {
        id: 'rem-upcoming',
        title: 'Hostel fee',
        category: 'hostel',
        amount: 350,
        dueDateKey: '2026-10-25',
        notes: '',
        status: 'pending',
        createdAtMs: 1,
      },
      {
        id: 'rem-done',
        title: 'Registration',
        category: 'registration',
        amount: 200,
        dueDateKey: '2026-09-05',
        notes: '',
        status: 'completed',
        createdAtMs: 1,
      },
    ];

    const s = stateWith({
      incomeSources: [
        {
          id: 'inc-rec',
          name: 'Allowance',
          monthlyAmount: 500,
          sourceType: 'allowance',
          icon: 'payments',
          isRecurring: true,
          dateMs: Date.parse('2026-09-01T12:00:00+08:00'),
          dateKey: '2026-09-01',
          monthKey: 'recurring',
        },
        {
          id: 'inc-oneoff-in',
          name: 'PTPTN grant',
          monthlyAmount: 800,
          sourceType: 'ptptn',
          icon: 'payments',
          isRecurring: false,
          dateMs: Date.parse('2026-09-10T12:00:00+08:00'),
          dateKey: '2026-09-10',
          monthKey: '2026-09',
        },
        {
          id: 'inc-oneoff-out',
          name: 'Old August bonus',
          monthlyAmount: 999,
          sourceType: 'other',
          icon: 'payments',
          isRecurring: false,
          dateMs: Date.parse('2026-08-20T12:00:00+08:00'),
          dateKey: '2026-08-20',
          monthKey: '2026-08',
        },
      ],
      commitments: [
        {
          id: 'c1',
          name: 'Phone plan',
          amount: 50,
          icon: 'wifi',
          iconColorClass: '',
        },
      ],
      expenses: [
        richExpense({ description: 'Aug snack', amount: 100, dateKey: '2026-08-31' }),
        richExpense({ description: 'Sep books', amount: 120, dateKey: '2026-09-12' }),
        richExpense({ description: 'Oct food', amount: 80, dateKey: '2026-10-14' }),
      ],
      academicReminders: reminders,
    });

    const semMetrics = computeSemesterMetrics(s, sem, now, sampleDebts);
    expect(semMetrics.monthsCovered).toBe(4);
    expect(semMetrics.totalIncome).toBe(2800); // 4 * 500 + 800 (excludes Aug 999)
    expect(semMetrics.totalCommitments).toBe(200); // 4 * 50
    expect(semMetrics.totalSpent).toBe(200); // 120 + 80 (excludes Aug 100 and debts)
    expect(semMetrics.netCashFlow).toBe(2400); // 2800 - 200 - 200
    expect(semMetrics.remainingBudget).toBe(2200); // 2400 cap - 200 spent
    expect(semMetrics.expenseCount).toBe(2);
    expect(semMetrics.pendingRemindersCount).toBe(2);
    expect(semMetrics.overdueRemindersCount).toBe(1);
    expect(semMetrics.pendingRemindersTotal).toBe(365);
    expect(semMetrics.activeDebtOwed).toBe(80);
    expect(semMetrics.activeDebtLent).toBe(45);
  });

  it('aggregates upcoming payments sorted overdue-first and excludes completed/settled/beyond-window items', () => {
    const now = new Date('2026-10-15T04:00:00Z'); // MYT 2026-10-15
    const s = stateWith({
      academicReminders: [
        {
          id: 'rem-1',
          title: 'Tuition installment',
          category: 'tuition',
          amount: 400,
          dueDateKey: '2026-10-20',
          notes: '',
          status: 'pending',
          createdAtMs: 1,
        },
        {
          id: 'rem-overdue',
          title: 'Overdue exam fee',
          category: 'registration',
          amount: 50,
          dueDateKey: '2026-10-12',
          notes: '',
          status: 'pending',
          createdAtMs: 1,
        },
        {
          id: 'rem-far',
          title: 'Future convocation fee',
          category: 'other',
          amount: 150,
          dueDateKey: '2026-12-01',
          notes: '',
          status: 'pending',
          createdAtMs: 1,
        },
        {
          id: 'rem-done',
          title: 'Paid hostel',
          category: 'hostel',
          amount: 300,
          dueDateKey: '2026-10-16',
          notes: '',
          status: 'completed',
          createdAtMs: 1,
        },
      ],
      recurringItems: [
        {
          id: 'rec-1',
          kind: 'expense',
          title: 'Digi Prepaid',
          amount: 35,
          category: 'Utiliti',
          paymentMethod: 'DuitNow',
          frequency: 'monthly',
          nextDueDateKey: '2026-10-17',
          dayOfMonth: 17,
          dayOfWeek: 0,
          lastGeneratedDateKey: '',
          active: true,
        },
      ],
      settlements: [
        {
          id: 'set-1',
          groupId: 'g1',
          fromMemberId: 'm1',
          fromName: 'Me',
          fromInitials: 'ME',
          toMemberId: 'm2',
          toName: 'Danial',
          toInitials: 'DA',
          duitNowPhone: '',
          amount: 12,
          description: 'Mamak',
          status: 'action_needed',
          dateKey: '2026-10-15',
        },
        {
          id: 'set-2',
          groupId: 'g1',
          fromMemberId: 'm1',
          fromName: 'Me',
          fromInitials: 'ME',
          toMemberId: 'm3',
          toName: 'Hana',
          toInitials: 'HA',
          duitNowPhone: '',
          amount: 20,
          description: 'Settled',
          status: 'settled',
          dateKey: '2026-10-15',
        },
      ],
    });

    const queue = computeUpcomingPayments(s, [], now, 21);
    expect(queue.map((i) => i.id)).toEqual([
      'rem:rem-overdue',
      'set:set-1',
      'rec:rec-1',
      'rem:rem-1',
    ]);
    expect(queue[0].isOverdue).toBe(true);
    expect(queue[0].daysUntil).toBe(-3);
  });

  it('respects custom budgetAlertThresholdPct and generates academic overdue/upcoming alerts', () => {
    const now = new Date('2026-10-15T04:00:00Z');
    const base = stateWith(
      {
        expenses: [
          richExpense({ description: 'Lunch', amount: 80, category: 'Makan', dateKey: '2026-10-14' }),
        ],
        academicReminders: [
          {
            id: 'rem-due-soon',
            title: 'PTPTN verification',
            category: 'registration',
            amount: 0,
            dueDateKey: '2026-10-17',
            notes: '',
            status: 'pending',
            createdAtMs: 1,
          },
        ],
      },
      100,
    );

    const at75 = { ...base, user: { ...base.user, budgetAlertThresholdPct: 75 } };
    const alerts75 = computeAppAlerts(at75, computeMetrics(at75, '2026-10', now), 'en', now, []);
    expect(alerts75.some((a) => a.id === 'alert-budget-80')).toBe(true);
    expect(alerts75.some((a) => a.id === 'alert-academic-soon')).toBe(true);

    const at90 = { ...base, user: { ...base.user, budgetAlertThresholdPct: 90 } };
    const alerts90 = computeAppAlerts(at90, computeMetrics(at90, '2026-10', now), 'en', now, []);
    expect(alerts90.some((a) => a.id === 'alert-budget-80')).toBe(false);
  });

  it('provides 5 unique student category presets and includes semester/reminder fields in JSON backup', () => {
    expect(STUDENT_CATEGORY_PRESETS).toHaveLength(5);
    const ids = new Set(STUDENT_CATEGORY_PRESETS.map((p) => p.id));
    expect(ids.size).toBe(5);
    STUDENT_CATEGORY_PRESETS.forEach((p) => {
      expect(p.name.trim().length).toBeGreaterThan(0);
      expect(p.nameBm.trim().length).toBeGreaterThan(0);
    });

    const exported = buildFullUserDataExport({
      ...EMPTY_STATE,
      user: {
        ...EMPTY_STATE.user,
        weeklyBudgetTarget: 150,
        budgetAlertThresholdPct: 75,
        activeSemesterId: 'sem-1',
      },
      semesters: [
        {
          id: 'sem-1',
          name: 'Sem 2',
          startDateKey: '2027-03-01',
          endDateKey: '2027-07-01',
          budgetAmount: 3000,
          notes: '',
          isActive: true,
          createdAtMs: 1,
        },
      ],
      academicReminders: [
        {
          id: 'rem-1',
          title: 'Hostel',
          category: 'hostel',
          amount: 420,
          dueDateKey: '2027-03-10',
          notes: '',
          status: 'pending',
          createdAtMs: 1,
        },
      ],
    });

    expect(exported.profile.weeklyBudgetTarget).toBe(150);
    expect(exported.profile.budgetAlertThresholdPct).toBe(75);
    expect(exported.profile.activeSemesterId).toBe('sem-1');
    expect(exported.semesters).toHaveLength(1);
    expect(exported.academicReminders).toHaveLength(1);
  });

  it('computes yearly income only for active or recorded months without multiplying empty past months by 12', () => {
    const dec10Now = new Date('2026-12-10T04:00:00Z'); // MYT 2026-12-10 (month 12)
    const decOnlyUser = stateWith(
      {
        incomeSources: [
          {
            id: 'inc-rec-250',
            name: 'Allowance',
            monthlyAmount: 250,
            sourceType: 'allowance',
            icon: 'payments',
            isRecurring: true,
            dateMs: Date.parse('2026-12-10T12:00:00+08:00'),
            dateKey: '2026-12-10',
            monthKey: 'recurring',
          },
        ],
        commitments: [
          {
            id: 'com-1',
            name: 'Phone',
            amount: 30,
            icon: 'wifi',
            iconColorClass: '',
          },
        ],
        expenses: [richExpense({ description: 'Dec lunch', amount: 15, dateKey: '2026-12-10' })],
      },
      0,
      true,
    );

    const yearlyDecOnly = computeYearlyReportMetrics(decOnlyUser, 2026, dec10Now);
    expect(yearlyDecOnly.activeMonthsCount).toBe(1);
    expect(yearlyDecOnly.income).toBe(250); // NOT 3000 (250 * 12)
    expect(yearlyDecOnly.commitments).toBe(30); // NOT 360 (30 * 12)
    expect(yearlyDecOnly.spent).toBe(15);
    expect(yearlyDecOnly.netCashFlow).toBe(205);

    // Multi-month tracking with carryOverEnabled=true must not double-count carried-over balance
    const multiMonth = stateWith(
      {
        incomeSources: [
          ...decOnlyUser.incomeSources,
          {
            id: 'inc-nov-bonus',
            name: 'Part-time',
            monthlyAmount: 100,
            sourceType: 'part_time',
            icon: 'payments',
            isRecurring: false,
            dateMs: Date.parse('2026-11-15T12:00:00+08:00'),
            dateKey: '2026-11-15',
            monthKey: '2026-11',
          },
        ],
        expenses: [
          richExpense({ description: 'Nov dinner', amount: 20, dateKey: '2026-11-12' }),
          richExpense({ description: 'Dec lunch', amount: 15, dateKey: '2026-12-10' }),
        ],
      },
      0,
      true,
    );
    const yearlyMulti = computeYearlyReportMetrics(multiMonth, 2026, dec10Now);
    expect(yearlyMulti.activeMonthsCount).toBe(2);
    expect(yearlyMulti.income).toBe(600); // 250 (Nov) + 100 (Nov one-off) + 250 (Dec)
    expect(yearlyMulti.recurringIncome).toBe(500); // 250 + 250
    expect(yearlyMulti.oneOffIncome).toBe(100);
    expect(yearlyMulti.spent).toBe(35);

    // Empty past/future years stay at RM 0
    expect(computeYearlyReportMetrics(decOnlyUser, 2025, dec10Now).income).toBe(0);
    expect(computeYearlyReportMetrics(decOnlyUser, 2027, dec10Now).income).toBe(0);
  });
});



