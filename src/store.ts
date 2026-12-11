import { translateCategory } from './i18n';
import { buildXlsxBytesFromTable } from './xlsxExport';
import type { DebtRecord } from './debt/types';
import type {
  AcademicReminder,
  AcademicReminderCategory,
  AppAlert,
  AppState,
  BudgetCycleMode,
  CategoryBudget,
  Expense,
  ExpenseCategory,
  Language,
  NavTab,
  PaymentMethod,
  ReminderPreferences,
  SemesterPlan,
} from './types';

export const STORAGE_KEY = 'siswabajet_prefs_v3';

export const DEFAULT_REMINDER_PREFS: ReminderPreferences = {
  budget80: true,
  overDailyLimit: true,
  monthEnd3Days: true,
  unpaidSplitBill: true,
  recurringTomorrow: true,
};

export const DEFAULT_CATEGORIES: CategoryBudget[] = [
  {
    id: 'cat-makan',
    name: 'Makan',
    nameBm: 'Makan',
    icon: 'utensils',
    color: '#00685f',
    monthlyBudget: 0,
    isDefault: true,
    order: 0,
  },
  {
    id: 'cat-transport',
    name: 'Transport',
    nameBm: 'Pengangkutan',
    icon: 'bus',
    color: '#fea619',
    monthlyBudget: 0,
    isDefault: true,
    order: 1,
  },
  {
    id: 'cat-sewa',
    name: 'Sewa',
    nameBm: 'Sewa',
    icon: 'home',
    color: '#008378',
    monthlyBudget: 0,
    isDefault: true,
    order: 2,
  },
  {
    id: 'cat-utiliti',
    name: 'Utiliti',
    nameBm: 'Utiliti',
    icon: 'zap',
    color: '#924628',
    monthlyBudget: 0,
    isDefault: true,
    order: 3,
  },
  {
    id: 'cat-belajar',
    name: 'Belajar',
    nameBm: 'Belajar',
    icon: 'book-open',
    color: '#2563eb',
    monthlyBudget: 0,
    isDefault: true,
    order: 4,
  },
  {
    id: 'cat-hiburan',
    name: 'Hiburan',
    nameBm: 'Hiburan',
    icon: 'gamepad-2',
    color: '#7c3aed',
    monthlyBudget: 0,
    isDefault: true,
    order: 5,
  },
  {
    id: 'cat-kesihatan',
    name: 'Kesihatan',
    nameBm: 'Kesihatan',
    icon: 'heart-pulse',
    color: '#e11d48',
    monthlyBudget: 0,
    isDefault: true,
    order: 6,
  },
  {
    id: 'cat-lain',
    name: 'Lain-lain',
    nameBm: 'Lain-lain',
    icon: 'ellipsis',
    color: '#475569',
    monthlyBudget: 0,
    isDefault: true,
    order: 7,
  },
];

export interface StudentCategoryPreset {
  id: string;
  name: string;
  nameBm: string;
  icon: string;
  color: string;
  suggestedBudget: number;
}

export const STUDENT_CATEGORY_PRESETS: StudentCategoryPreset[] = [
  {
    id: 'preset-books',
    name: 'Books & Stationery',
    nameBm: 'Buku & Alat Tulis',
    icon: 'book-open',
    color: '#2563eb',
    suggestedBudget: 100,
  },
  {
    id: 'preset-printing',
    name: 'Printing & Photostat',
    nameBm: 'Cetakan & Fotostat',
    icon: 'file-text',
    color: '#0284c7',
    suggestedBudget: 40,
  },
  {
    id: 'preset-groceries',
    name: 'Groceries',
    nameBm: 'Barang Dapur',
    icon: 'shopping-bag',
    color: '#059669',
    suggestedBudget: 200,
  },
  {
    id: 'preset-phone',
    name: 'Phone & Internet',
    nameBm: 'Telefon & Internet',
    icon: 'wifi',
    color: '#7c3aed',
    suggestedBudget: 60,
  },
  {
    id: 'preset-laundry',
    name: 'Hostel & Laundry',
    nameBm: 'Kolej & Dobi',
    icon: 'home',
    color: '#008378',
    suggestedBudget: 80,
  },
];

export const PAYMENT_METHODS: PaymentMethod[] = ['Cash', 'DuitNow', 'TNG eWallet', 'Card', 'Bank'];

export const EMPTY_STATE: AppState = {
  isAuthenticated: false,
  profileLoaded: false,
  lang: 'en',
  user: {
    name: 'Siswa User',
    firstName: 'Siswa',
    email: '',
    campus: 'UiTM Shah Alam',
    paydayDay: 1,
    budgetCycleMode: 'calendar',
    monthlyAllowance: 0,
    carryOverEnabled: false,
    budgetLimitsEnabled: true,
    dailySafeToSpendEnabled: true,
    onboardingCompleted: false,
    theme: 'light',
    reminderPrefs: { ...DEFAULT_REMINDER_PREFS },
    isGuest: false,
    budgetAlertThresholdPct: 80,
  },
  categories: DEFAULT_CATEGORIES,
  expenses: [],
  incomeSources: [],
  commitments: [],
  recurringItems: [],
  savingsGoals: [],
  semesters: [],
  academicReminders: [],
  savingsGoal: 0,
  savedThisMonth: 0,
  groups: [],
  activeGroupId: '',
  groupBills: [],
  settlements: [],
  aiTips: [],
  monthlyTrendHistory: [],
};

// ---------------- Malaysia (Asia/Kuala_Lumpur) Date Helpers ----------------

export interface MalaysiaDateParts {
  year: number;
  month: number; // 1..12
  day: number; // 1..31
  hour: number;
  minute: number;
  second: number;
  dayOfWeek: number; // 0..6 (Sun..Sat)
  dateKey: string; // YYYY-MM-DD
  monthKey: string; // YYYY-MM
}

export function getMalaysiaDateParts(date: Date = new Date()): MalaysiaDateParts {
  const fmt = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kuala_Lumpur',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    weekday: 'short',
    hour12: false,
  });
  const parts = fmt.formatToParts(date);
  const map: Record<string, string> = {};
  for (const p of parts) {
    if (p.type !== 'literal') map[p.type] = p.value;
  }
  const year = Number(map.year || 2026);
  const month = Number(map.month || 1);
  const day = Number(map.day || 1);
  const hour = Number(map.hour === '24' ? 0 : map.hour || 0);
  const minute = Number(map.minute || 0);
  const second = Number(map.second || 0);
  const weekdayMap: Record<string, number> = {
    Sun: 0,
    Mon: 1,
    Tue: 2,
    Wed: 3,
    Thu: 4,
    Fri: 5,
    Sat: 6,
  };
  const dayOfWeek = weekdayMap[map.weekday || 'Mon'] ?? 1;
  const pad = (n: number) => String(n).padStart(2, '0');
  const dateKey = `${year}-${pad(month)}-${pad(day)}`;
  const monthKey = `${year}-${pad(month)}`;
  return { year, month, day, hour, minute, second, dayOfWeek, dateKey, monthKey };
}

export function msUntilNextMalaysiaMidnight(now: Date = new Date()): number {
  const p = getMalaysiaDateParts(now);
  const elapsedTodayMs = ((p.hour * 60 + p.minute) * 60 + p.second) * 1000;
  const msInDay = 24 * 60 * 60 * 1000;
  return Math.max(2000, msInDay - elapsedTodayMs + 2000);
}

export function getDaysInMonth(year: number, month1to12: number): number {
  return new Date(Date.UTC(year, month1to12, 0)).getUTCDate();
}

export function parseMonthKey(monthKey: string): { year: number; month: number } {
  const [yStr, mStr] = monthKey.split('-');
  const y = Number(yStr);
  const m = Number(mStr);
  if (!Number.isFinite(y) || !Number.isFinite(m) || m < 1 || m > 12) {
    const now = getMalaysiaDateParts();
    return { year: now.year, month: now.month };
  }
  return { year: y, month: m };
}

export function shiftMonthKey(monthKey: string, deltaMonths: number): string {
  const { year, month } = parseMonthKey(monthKey);
  const d = new Date(Date.UTC(year, month - 1 + deltaMonths, 1));
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

export function addDaysToDateKey(dateKey: string, deltaDays: number): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(Date.UTC(y || 2026, (m || 1) - 1, (d || 1) + deltaDays));
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(dt.getUTCDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

export function computeNextMonthlyDateKey(dateKey: string, dayOfMonth: number): string {
  const [y, m] = dateKey.split('-').map(Number);
  const nextMonthDate = new Date(Date.UTC(y, m, 1)); // month is 1-based so m is next month in 0-based
  const ny = nextMonthDate.getUTCFullYear();
  const nm = nextMonthDate.getUTCMonth() + 1;
  const maxDays = getDaysInMonth(ny, nm);
  const clampedDay = Math.max(1, Math.min(maxDays, dayOfMonth));
  return `${ny}-${String(nm).padStart(2, '0')}-${String(clampedDay).padStart(2, '0')}`;
}

export function dateKeyToMs(dateKey: string): number {
  const parsed = Date.parse(`${dateKey}T12:00:00+08:00`);
  return Number.isFinite(parsed) ? parsed : Date.now();
}

export function formatMalaysiaHeaderDate(lang: Language, now: Date = new Date()): string {
  return new Intl.DateTimeFormat(lang === 'bm' ? 'ms-MY' : 'en-MY', {
    timeZone: 'Asia/Kuala_Lumpur',
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(now);
}

export function formatMonthYearLabel(monthKey: string, lang: Language): string {
  const { year, month } = parseMonthKey(monthKey);
  const d = new Date(Date.UTC(year, month - 1, 15));
  return new Intl.DateTimeFormat(lang === 'bm' ? 'ms-MY' : 'en-MY', {
    timeZone: 'Asia/Kuala_Lumpur',
    month: 'long',
    year: 'numeric',
  }).format(d);
}

export function getShortMonthFromKey(monthKey: string, lang: Language): string {
  const { year, month } = parseMonthKey(monthKey);
  const d = new Date(Date.UTC(year, month - 1, 15));
  return new Intl.DateTimeFormat(lang === 'bm' ? 'ms-MY' : 'en-MY', {
    timeZone: 'Asia/Kuala_Lumpur',
    month: 'short',
  }).format(d);
}

// ---------------- Budget Cycle (Calendar Month vs Payday Cycle) ----------------

export interface BudgetCycleRange {
  cycleKey: string; // 'YYYY-MM' (calendar month, or start payday's YYYY-MM in payday mode)
  mode: BudgetCycleMode;
  paydayDay: number;
  startDateKey: string; // YYYY-MM-DD (inclusive)
  endDateKey: string; // YYYY-MM-DD (inclusive)
  nextPaydayKey: string; // YYYY-MM-DD
  daysInCycle: number;
}

export function clampPaydayDay(year: number, month1to12: number, paydayDay: number): number {
  const safe = Math.max(1, Math.min(31, Math.round(paydayDay || 1)));
  return Math.min(safe, getDaysInMonth(year, month1to12));
}

export function getPaydayDateKey(monthKey: string, paydayDay: number): string {
  const { year, month } = parseMonthKey(monthKey);
  const day = clampPaydayDay(year, month, paydayDay);
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function diffDateKeys(fromDateKey: string, toDateKey: string): number {
  const [y1, m1, d1] = fromDateKey.split('-').map(Number);
  const [y2, m2, d2] = toDateKey.split('-').map(Number);
  const utc1 = Date.UTC(y1 || 2026, (m1 || 1) - 1, d1 || 1);
  const utc2 = Date.UTC(y2 || 2026, (m2 || 1) - 1, d2 || 1);
  return Math.round((utc2 - utc1) / 86_400_000);
}

export function getBudgetCycleRange(
  cycleKey: string,
  mode: BudgetCycleMode = 'calendar',
  paydayDay = 1,
): BudgetCycleRange {
  const normalizedPayday = Math.max(1, Math.min(31, Math.round(paydayDay || 1)));
  if (mode === 'calendar') {
    const { year, month } = parseMonthKey(cycleKey);
    const days = getDaysInMonth(year, month);
    const startDateKey = `${year}-${String(month).padStart(2, '0')}-01`;
    const endDateKey = `${year}-${String(month).padStart(2, '0')}-${String(days).padStart(2, '0')}`;
    const nextPaydayKey = addDaysToDateKey(endDateKey, 1);
    return {
      cycleKey: `${year}-${String(month).padStart(2, '0')}`,
      mode,
      paydayDay: normalizedPayday,
      startDateKey,
      endDateKey,
      nextPaydayKey,
      daysInCycle: days,
    };
  }

  const startDateKey = getPaydayDateKey(cycleKey, normalizedPayday);
  const nextCycleKey = shiftMonthKey(cycleKey, 1);
  const nextPaydayKey = getPaydayDateKey(nextCycleKey, normalizedPayday);
  const endDateKey = addDaysToDateKey(nextPaydayKey, -1);
  const daysInCycle = Math.max(1, diffDateKeys(startDateKey, nextPaydayKey));

  return {
    cycleKey,
    mode,
    paydayDay: normalizedPayday,
    startDateKey,
    endDateKey,
    nextPaydayKey,
    daysInCycle,
  };
}

export function getCycleKeyForDate(
  dateKey: string,
  mode: BudgetCycleMode = 'calendar',
  paydayDay = 1,
): string {
  const mKey = dateKey.slice(0, 7);
  if (mode === 'calendar') return mKey;
  const paydayInMonth = getPaydayDateKey(mKey, paydayDay);
  if (dateKey >= paydayInMonth) return mKey;
  return shiftMonthKey(mKey, -1);
}

export function isDateInCycle(dateKey: string, range: BudgetCycleRange): boolean {
  return dateKey >= range.startDateKey && dateKey <= range.endDateKey;
}

export function formatCycleLabel(
  cycleKey: string,
  mode: BudgetCycleMode,
  paydayDay: number,
  lang: Language,
): string {
  if (mode === 'calendar') {
    return formatMonthYearLabel(cycleKey, lang);
  }
  const range = getBudgetCycleRange(cycleKey, 'payday', paydayDay);
  const locale = lang === 'bm' ? 'ms-MY' : 'en-MY';
  const startYear = range.startDateKey.slice(0, 4);
  const endYear = range.endDateKey.slice(0, 4);
  const startFmt = new Intl.DateTimeFormat(locale, {
    timeZone: 'Asia/Kuala_Lumpur',
    day: 'numeric',
    month: 'short',
    ...(startYear !== endYear ? { year: 'numeric' } : {}),
  }).format(new Date(dateKeyToMs(range.startDateKey)));
  const endFmt = new Intl.DateTimeFormat(locale, {
    timeZone: 'Asia/Kuala_Lumpur',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(dateKeyToMs(range.endDateKey)));
  return `${startFmt} – ${endFmt}`;
}

export function formatShortDayMonth(dateKey: string, lang: Language): string {
  return new Intl.DateTimeFormat(lang === 'bm' ? 'ms-MY' : 'en-MY', {
    timeZone: 'Asia/Kuala_Lumpur',
    day: 'numeric',
    month: 'short',
  }).format(new Date(dateKeyToMs(dateKey)));
}

export function formatGroupDateHeading(
  dateKey: string,
  todayKey: string,
  yesterdayKey: string,
  lang: Language,
): string {
  if (dateKey === todayKey) return lang === 'bm' ? 'Hari Ini' : 'Today';
  if (dateKey === yesterdayKey) return lang === 'bm' ? 'Semalam' : 'Yesterday';
  const ms = dateKeyToMs(dateKey);
  return new Intl.DateTimeFormat(lang === 'bm' ? 'ms-MY' : 'en-MY', {
    timeZone: 'Asia/Kuala_Lumpur',
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(ms));
}

export function formatShortDate(dateKey: string, lang: Language): string {
  const ms = dateKeyToMs(dateKey);
  return new Intl.DateTimeFormat(lang === 'bm' ? 'ms-MY' : 'en-MY', {
    timeZone: 'Asia/Kuala_Lumpur',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(ms));
}

export function formatExpenseDisplayDate(
  exp: Pick<Expense, 'dateKey' | 'dateMs' | 'dateLabel'>,
  now: Date,
  lang: Language,
): string {
  const resolvedKey =
    exp.dateKey && /^\d{4}-\d{2}-\d{2}$/.test(exp.dateKey)
      ? exp.dateKey
      : Number.isFinite(exp.dateMs)
        ? getMalaysiaDateParts(new Date(exp.dateMs)).dateKey
        : '';
  if (!resolvedKey) return exp.dateLabel || '';
  const todayKey = getMalaysiaDateParts(now).dateKey;
  const yesterdayKey = addDaysToDateKey(todayKey, -1);
  if (resolvedKey === todayKey) return lang === 'bm' ? 'Hari Ini' : 'Today';
  if (resolvedKey === yesterdayKey) return lang === 'bm' ? 'Semalam' : 'Yesterday';
  return formatShortDate(resolvedKey, lang);
}

export function getDynamicGreeting(lang: Language, now: Date = new Date()): string {
  const { hour } = getMalaysiaDateParts(now);
  if (lang === 'bm') {
    if (hour < 12) return 'Selamat pagi';
    if (hour < 18) return 'Selamat petang';
    return 'Selamat malam';
  }
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

export function getMonthLabel(lang: Language): string {
  return formatMonthYearLabel(getMalaysiaDateParts().monthKey, lang);
}

export function getShortMonth(lang: Language, offsetMonths = 0): string {
  const key = shiftMonthKey(getMalaysiaDateParts().monthKey, offsetMonths);
  return getShortMonthFromKey(key, lang);
}

// ---------------- Formatting & Validation Helpers ----------------

export function formatRM(value: number): string {
  const safe = Number.isFinite(value) ? value : 0;
  return `RM ${safe.toLocaleString('en-MY', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function validateAmountInput(
  raw: string,
  lang: Language,
  options?: { allowZero?: boolean; max?: number },
): { valid: boolean; value: number; error?: string } {
  const trimmed = raw.trim();
  if (!trimmed) {
    return {
      valid: false,
      value: 0,
      error: lang === 'bm' ? 'Sila masukkan jumlah dalam RM.' : 'Please enter an amount in RM.',
    };
  }
  if (!/^\d+(\.\d{1,2})?$/.test(trimmed)) {
    return {
      valid: false,
      value: 0,
      error:
        lang === 'bm'
          ? 'Gunakan nombor sah dengan maksimum 2 tempat perpuluhan.'
          : 'Enter a valid number with up to 2 decimal places.',
    };
  }
  const num = Number.parseFloat(trimmed);
  const allowZero = Boolean(options?.allowZero);
  if (!Number.isFinite(num) || (allowZero ? num < 0 : num <= 0)) {
    return {
      valid: false,
      value: 0,
      error:
        lang === 'bm'
          ? 'Jumlah mestilah lebih daripada RM 0.00.'
          : 'Amount must be greater than RM 0.00.',
    };
  }
  const max = options?.max ?? 100000;
  if (num > max) {
    return {
      valid: false,
      value: 0,
      error:
        lang === 'bm'
          ? `Jumlah maksimum ialah ${formatRM(max)}.`
          : `Maximum amount is ${formatRM(max)}.`,
    };
  }
  return { valid: true, value: Math.round(num * 100) / 100 };
}

export function sanitizeDecimalDraft(next: string): string {
  const cleaned = next.replace(/[^0-9.]/g, '');
  const parts = cleaned.split('.');
  if (parts.length > 2) {
    return `${parts[0]}.${parts.slice(1).join('').slice(0, 2)}`;
  }
  if (parts.length === 2) {
    return `${parts[0]}.${parts[1].slice(0, 2)}`;
  }
  return cleaned;
}

export function normalizeCategoryName(cat: string): string {
  if (cat === 'Food & Drink' || cat === 'Groceries') return 'Makan';
  if (cat === 'Utilities') return 'Utiliti';
  return cat;
}

export function normalizePaymentMethod(pm: string): PaymentMethod {
  if (pm === 'DuitNow QR') return 'DuitNow';
  if (pm === 'Debit Card') return 'Card';
  if (pm === 'Cash' || pm === 'DuitNow' || pm === 'TNG eWallet' || pm === 'Card' || pm === 'Bank') {
    return pm;
  }
  return 'DuitNow';
}

const CAMPUS_SPECIAL_TOKENS: Record<string, string> = {
  uitm: 'UiTM',
  utm: 'UTM',
  ukm: 'UKM',
  upm: 'UPM',
  usm: 'USM',
  um: 'UM',
  uia: 'UIA',
  iium: 'IIUM',
  uum: 'UUM',
  ums: 'UMS',
  unimas: 'UNIMAS',
  ump: 'UMP',
  umpsa: 'UMPSA',
  uthm: 'UTHM',
  utem: 'UTeM',
  unimap: 'UniMAP',
  unisza: 'UniSZA',
  umt: 'UMT',
  umk: 'UMK',
  upsi: 'UPSI',
  usim: 'USIM',
  upnm: 'UPNM',
  unikl: 'UniKL',
  utar: 'UTAR',
  mmu: 'MMU',
  uniten: 'UNITEN',
  kl: 'KL',
  kk: 'KK',
};

const LOWERCASE_CAMPUS_CONNECTORS = new Set(['di', 'ke', 'dan', 'of', 'at', 'in', 'the', 'and']);

/**
 * Formats campus names consistently (e.g. "uitm kota kinabalu" -> "UiTM Kota Kinabalu")
 * while preserving acronyms and multi-word Malaysian university names.
 */
export function formatCampusName(raw?: string | null): string {
  if (typeof raw !== 'string') return '';
  const collapsed = raw.trim().replace(/\s+/g, ' ');
  if (!collapsed) return '';
  return collapsed
    .split(' ')
    .map((word, idx) => {
      const cleaned = word.replace(/[().,]/g, '').toLowerCase();
      const special = CAMPUS_SPECIAL_TOKENS[cleaned];
      if (special) {
        return word.replace(/[a-zA-Z]+/, special);
      }
      const lower = word.toLowerCase();
      if (idx > 0 && LOWERCASE_CAMPUS_CONNECTORS.has(lower)) {
        return lower;
      }
      return lower.charAt(0).toUpperCase() + lower.slice(1);
    })
    .join(' ');
}

// ---------------- Local Preferences Persistence ----------------

export function loadLocalPrefs(): { lang: Language; theme: 'light' | 'dark' } {
  try {
    const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem('siswabajet_prefs_v2');
    if (!raw) return { lang: 'en', theme: 'light' };
    const parsed = JSON.parse(raw) as { lang?: Language; theme?: 'light' | 'dark' };
    return {
      lang: parsed.lang === 'bm' ? 'bm' : 'en',
      theme: parsed.theme === 'dark' ? 'dark' : 'light',
    };
  } catch {
    return { lang: 'en', theme: 'light' };
  }
}

export function loadPreferredLang(): Language {
  return loadLocalPrefs().lang;
}

export function savePreferredLang(lang: Language, theme?: 'light' | 'dark'): void {
  try {
    const current = loadLocalPrefs();
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ lang, theme: theme ?? current.theme }));
  } catch {
    // Ignore storage quota errors
  }
}

export function saveLocalPrefs(lang: Language, theme: 'light' | 'dark'): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ lang, theme }));
  } catch {
    // Ignore
  }
}

// ---------------- Budget & Monthly Metrics ----------------

export interface MonthlyBudgetMetrics {
  selectedMonthKey: string;
  cycleMode: BudgetCycleMode;
  paydayDay: number;
  cycleRange: BudgetCycleRange;
  isCurrentMonth: boolean;
  isPastMonth: boolean;
  hasPeriodRecords: boolean;
  daysInMonth: number;
  daysElapsed: number;
  daysLeft: number;
  daysRemainingAfterToday: number;
  monthProgressPct: number;
  baseAllowance: number;
  recurringIncomeSum: number;
  oneOffIncomeThisMonth: number;
  monthIncomeEntries: number;
  carryOverAmount: number;
  totalIncome: number;
  totalCommitments: number;
  monthlySavingsAllocated: number;
  totalSpent: number;
  spentToday: number;
  remaining: number;
  netFreeToSpend: number;
  dailySafeToSpend: number;
  leftToday: number;
  categoryTotals: Record<string, number>;
  totalOwed: number;
  activeSettlementsCount: number;
  monthExpenses: Expense[];
}

function isExpenseInRange(e: Expense, range: BudgetCycleRange): boolean {
  if (e.dateKey) return isDateInCycle(e.dateKey, range);
  return e.monthKey === range.cycleKey;
}

function isRecurringIncomeSource(s: AppState['incomeSources'][number]): boolean {
  if (s.isRecurring === true || s.monthKey === 'recurring') return true;
  if (s.isRecurring === false) return false;
  return !s.monthKey && !s.dateKey;
}

function computeCycleIncomeTotal(state: AppState, range: BudgetCycleRange): number {
  let recurringSum = 0;
  let oneOffSum = 0;
  for (const s of state.incomeSources) {
    if (isRecurringIncomeSource(s)) {
      recurringSum += s.monthlyAmount;
    } else {
      const matches = s.dateKey ? isDateInCycle(s.dateKey, range) : s.monthKey === range.cycleKey;
      if (matches) oneOffSum += s.monthlyAmount;
    }
  }
  const baseAllowance = recurringSum > 0 ? 0 : state.user.monthlyAllowance || 0;
  return baseAllowance + recurringSum + oneOffSum;
}

const MAX_CARRY_OVER_MONTHS = 36;

function roundMoney(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * Cumulative carry-over into `selectedCycleKey`.
 * Walks forward from the first cycle/month that has activity, so a balance left over in
 * an earlier period still counts later even if intermediate periods were quiet.
 * Never looks past the active current cycle (future cycles inherit what the current cycle ends with).
 */
export function computeCarryOver(
  state: AppState,
  selectedCycleKey: string,
  currentCycleKey?: string,
): number {
  if (!state.user.carryOverEnabled) return 0;

  const mode: BudgetCycleMode = state.user.budgetCycleMode || 'calendar';
  const paydayDay = state.user.paydayDay || 1;
  const resolvedCurrentKey =
    currentCycleKey ?? getCycleKeyForDate(getMalaysiaDateParts().dateKey, mode, paydayDay);

  let earliest: string | null = null;
  for (const e of state.expenses) {
    const key = e.dateKey ? getCycleKeyForDate(e.dateKey, mode, paydayDay) : e.monthKey;
    if (key && (earliest === null || key < earliest)) earliest = key;
  }
  for (const src of state.incomeSources) {
    if (isRecurringIncomeSource(src)) continue;
    const key = src.dateKey ? getCycleKeyForDate(src.dateKey, mode, paydayDay) : src.monthKey;
    if (key && (earliest === null || key < earliest)) earliest = key;
  }
  if (earliest === null || earliest >= selectedCycleKey) return 0;

  const oldestAllowed = shiftMonthKey(selectedCycleKey, -MAX_CARRY_OVER_MONTHS);
  let cursor = earliest < oldestAllowed ? oldestAllowed : earliest;
  const lastCycle =
    selectedCycleKey <= resolvedCurrentKey
      ? shiftMonthKey(selectedCycleKey, -1)
      : resolvedCurrentKey;

  const commitments = state.commitments.reduce((acc, c) => acc + c.amount, 0);
  const savings = state.savingsGoal || 0;

  let carry = 0;
  while (cursor <= lastCycle) {
    const range = getBudgetCycleRange(cursor, mode, paydayDay);
    const income = computeCycleIncomeTotal(state, range);
    const spent = state.expenses.reduce(
      (acc, e) => acc + (isExpenseInRange(e, range) ? e.amount : 0),
      0,
    );
    carry = Math.max(0, roundMoney(carry + income - commitments - savings - spent));
    cursor = shiftMonthKey(cursor, 1);
  }
  return carry;
}

export function computeMetrics(
  state: AppState,
  selectedMonthKey?: string,
  now: Date = new Date(),
): MonthlyBudgetMetrics {
  const today = getMalaysiaDateParts(now);
  const cycleMode: BudgetCycleMode = state.user.budgetCycleMode || 'calendar';
  const paydayDay = state.user.paydayDay || 1;
  const currentCycleKey = getCycleKeyForDate(today.dateKey, cycleMode, paydayDay);
  const activeCycleKey = selectedMonthKey ?? currentCycleKey;
  const cycleRange = getBudgetCycleRange(activeCycleKey, cycleMode, paydayDay);
  const daysInMonth = cycleRange.daysInCycle;

  const isCurrentMonth = activeCycleKey === currentCycleKey;
  const isPastMonth = activeCycleKey < currentCycleKey;

  const daysLeft = isCurrentMonth
    ? Math.max(1, diffDateKeys(today.dateKey, cycleRange.nextPaydayKey))
    : isPastMonth
      ? 0
      : daysInMonth;

  const daysRemainingAfterToday = isCurrentMonth
    ? Math.max(0, diffDateKeys(today.dateKey, cycleRange.endDateKey))
    : isPastMonth
      ? 0
      : daysInMonth;

  const daysElapsed = isCurrentMonth
    ? Math.max(1, Math.min(daysInMonth, diffDateKeys(cycleRange.startDateKey, today.dateKey) + 1))
    : isPastMonth
      ? daysInMonth
      : 0;
  const monthProgressPct = Math.max(
    0,
    Math.min(100, Math.round((daysElapsed / daysInMonth) * 100)),
  );

  const monthExpenses = state.expenses
    .filter((e) => isExpenseInRange(e, cycleRange))
    .slice()
    .sort((a, b) => b.dateMs - a.dateMs || b.createdAt - a.createdAt);
  const oneOffIncomeSources = state.incomeSources.filter((s) => {
    if (isRecurringIncomeSource(s)) return false;
    return s.dateKey ? isDateInCycle(s.dateKey, cycleRange) : s.monthKey === activeCycleKey;
  });
  const monthSettlements = state.settlements.filter((s) =>
    s.dateKey ? isDateInCycle(s.dateKey, cycleRange) : !s.monthKey || s.monthKey === activeCycleKey,
  );
  const periodDatedSettlements = state.settlements.filter((s) =>
    s.dateKey ? isDateInCycle(s.dateKey, cycleRange) : s.monthKey === activeCycleKey,
  );
  const monthBills = state.groupBills.filter((b) =>
    b.dateKey ? isDateInCycle(b.dateKey, cycleRange) : b.monthKey === activeCycleKey,
  );
  const hasPeriodRecords =
    monthExpenses.length > 0 ||
    oneOffIncomeSources.length > 0 ||
    periodDatedSettlements.length > 0 ||
    monthBills.length > 0;

  const isFutureMonth = !isCurrentMonth && !isPastMonth;
  const isEmptyPastPeriod = isPastMonth && !hasPeriodRecords;
  const suppressAutoMonthlyPlan = isFutureMonth || isEmptyPastPeriod;

  const totalSpent = monthExpenses.reduce((acc, e) => acc + e.amount, 0);
  const nonOneOffSpent = monthExpenses.reduce((acc, e) => acc + (e.isOneOff ? 0 : e.amount), 0);
  const spentToday = isCurrentMonth
    ? monthExpenses.reduce(
        (acc, e) => acc + (e.dateKey === today.dateKey && !e.isOneOff ? e.amount : 0),
        0,
      )
    : 0;

  const totalCommitments = suppressAutoMonthlyPlan
    ? 0
    : state.commitments.reduce((acc, c) => acc + c.amount, 0);

  const recurringIncomeSources = state.incomeSources.filter((s) => isRecurringIncomeSource(s));
  const oneOffIncomeThisMonth = oneOffIncomeSources.reduce((acc, s) => acc + s.monthlyAmount, 0);
  const recurringIncomeSum = suppressAutoMonthlyPlan
    ? 0
    : recurringIncomeSources.reduce((acc, s) => acc + s.monthlyAmount, 0);

  const baseAllowance = suppressAutoMonthlyPlan
    ? 0
    : recurringIncomeSum > 0
      ? 0
      : state.user.monthlyAllowance || 0;
  const monthIncomeEntries = recurringIncomeSum + oneOffIncomeThisMonth;

  // Optional carry-over: unspent balance rolls forward cycle after cycle (cumulative).
  // Future months haven't started yet, so they don't inherit unfinalized current-month balance.
  const carryOverAmount = suppressAutoMonthlyPlan
    ? 0
    : computeCarryOver(state, activeCycleKey, currentCycleKey);

  const totalIncome = baseAllowance + monthIncomeEntries + carryOverAmount;
  const monthlySavingsAllocated = suppressAutoMonthlyPlan ? 0 : state.savingsGoal || 0;
  const netFreeToSpend = Math.max(0, totalIncome - totalCommitments - monthlySavingsAllocated);
  const remaining = isEmptyPastPeriod
    ? 0
    : totalIncome - totalCommitments - monthlySavingsAllocated - totalSpent;

  const effectiveDaysLeft = Math.max(1, daysLeft || daysInMonth);
  const remainingForDaily = Math.max(
    0,
    totalIncome - totalCommitments - monthlySavingsAllocated - nonOneOffSpent,
  );
  const dailySafeToSpend =
    !isFutureMonth && totalIncome > 0
      ? isCurrentMonth
        ? (remainingForDaily + spentToday) / effectiveDaysLeft
        : netFreeToSpend / daysInMonth
      : 0;
  const leftToday = isCurrentMonth ? dailySafeToSpend - spentToday : dailySafeToSpend;

  const categoryTotals: Record<string, number> = {};
  for (const cat of state.categories) {
    categoryTotals[cat.name] = 0;
  }
  for (const exp of monthExpenses) {
    const normalized = normalizeCategoryName(exp.category);
    categoryTotals[normalized] = (categoryTotals[normalized] ?? 0) + exp.amount;
  }

  const totalOwed = suppressAutoMonthlyPlan
    ? 0
    : monthSettlements
        .filter((s) => s.status !== 'settled')
        .reduce((acc, s) => acc + s.amount, 0);

  const activeSettlementsCount = suppressAutoMonthlyPlan
    ? 0
    : monthSettlements.filter((s) => s.status !== 'settled').length;

  return {
    selectedMonthKey: activeCycleKey,
    cycleMode,
    paydayDay,
    cycleRange,
    isCurrentMonth,
    isPastMonth,
    hasPeriodRecords,
    daysInMonth,
    daysElapsed,
    daysLeft,
    daysRemainingAfterToday,
    monthProgressPct,
    baseAllowance,
    recurringIncomeSum,
    oneOffIncomeThisMonth,
    monthIncomeEntries,
    carryOverAmount,
    totalIncome,
    totalCommitments,
    monthlySavingsAllocated,
    totalSpent,
    spentToday,
    remaining,
    netFreeToSpend,
    dailySafeToSpend,
    leftToday,
    categoryTotals,
    totalOwed,
    activeSettlementsCount,
    monthExpenses,
  };
}

export interface YearlyReportMetrics {
  year: number;
  activeMonthsCount: number;
  income: number;
  recurringIncome: number;
  oneOffIncome: number;
  commitments: number;
  spent: number;
  netCashFlow: number;
  expenses: Expense[];
  categoryTotals: Record<string, number>;
}

/**
 * Aggregates a calendar year (or payday-cycle year) across its 12 periods using
 * the same per-period rules as `computeMetrics`:
 * - Empty past periods and unstarted future periods do not invent recurring income or commitments.
 * - Carry-over is excluded so unspent money rolling forward isn't double-counted as new yearly income.
 */
export function computeYearlyReportMetrics(
  state: AppState,
  year: number,
  now: Date = new Date(),
): YearlyReportMetrics {
  const noCarryState: AppState = state.user.carryOverEnabled
    ? { ...state, user: { ...state.user, carryOverEnabled: false } }
    : state;

  let income = 0;
  let recurringIncome = 0;
  let oneOffIncome = 0;
  let commitments = 0;
  let activeMonthsCount = 0;
  const seenExpenseIds = new Set<string>();
  const expenses: Expense[] = [];

  for (let m = 1; m <= 12; m += 1) {
    const mKey = `${year}-${String(m).padStart(2, '0')}`;
    const mMetrics = computeMetrics(noCarryState, mKey, now);
    const periodNewIncome = mMetrics.baseAllowance + mMetrics.monthIncomeEntries;
    income += periodNewIncome;
    recurringIncome += mMetrics.baseAllowance + mMetrics.recurringIncomeSum;
    oneOffIncome += mMetrics.oneOffIncomeThisMonth;
    commitments += mMetrics.totalCommitments;

    if (
      mMetrics.hasPeriodRecords ||
      periodNewIncome > 0 ||
      mMetrics.totalCommitments > 0 ||
      mMetrics.totalSpent > 0
    ) {
      activeMonthsCount += 1;
    }

    for (const exp of mMetrics.monthExpenses) {
      if (!seenExpenseIds.has(exp.id)) {
        seenExpenseIds.add(exp.id);
        expenses.push(exp);
      }
    }
  }

  const spent = roundMoney(expenses.reduce((acc, e) => acc + e.amount, 0));
  const roundedIncome = roundMoney(income);
  const roundedRecurring = roundMoney(recurringIncome);
  const roundedOneOff = roundMoney(oneOffIncome);
  const roundedCommitments = roundMoney(commitments);
  const netCashFlow = roundMoney(roundedIncome - roundedCommitments - spent);

  const categoryTotals: Record<string, number> = {};
  for (const cat of state.categories) {
    categoryTotals[cat.name] = 0;
  }
  for (const exp of expenses) {
    const norm = normalizeCategoryName(exp.category);
    categoryTotals[norm] = roundMoney((categoryTotals[norm] ?? 0) + exp.amount);
  }

  return {
    year,
    activeMonthsCount,
    income: roundedIncome,
    recurringIncome: roundedRecurring,
    oneOffIncome: roundedOneOff,
    commitments: roundedCommitments,
    spent,
    netCashFlow,
    expenses,
    categoryTotals,
  };
}

// ---------------- Weekly Summary & No-Spend Streak (Asia/Kuala_Lumpur) ----------------

export interface WeeklySummaryDayBar {
  dateKey: string;
  dayIndex: number; // 0=Mon .. 6=Sun
  amount: number;
  isToday: boolean;
  isFutureDay: boolean;
}

export interface WeeklySummary {
  todayKey: string;
  thisWeekStartKey: string; // Monday YYYY-MM-DD
  thisWeekEndKey: string; // Sunday YYYY-MM-DD
  lastWeekStartKey: string; // Previous Monday YYYY-MM-DD
  lastWeekEndKey: string; // Previous Sunday YYYY-MM-DD
  thisWeekSpent: number;
  lastWeekSpent: number;
  deltaAmount: number;
  deltaPct: number | null;
  topCategory: {
    name: string;
    amount: number;
    count: number;
  } | null;
  bestDay: {
    dateKey: string;
    amount: number;
  } | null;
  noSpendStreak: number;
  noSpendDaysThisWeek: number;
  elapsedDaysThisWeek: number;
  hasTrackingHistory: boolean;
  thisWeekCount: number;
  lastWeekCount: number;
  dailyBars: WeeklySummaryDayBar[];
  isSelectedCurrentPeriod: boolean;
  isSelectedFuturePeriod: boolean;
}

function getDateKeyUtcDow(dateKey: string): number {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(Date.UTC(y || 2026, (m || 1) - 1, d || 1)).getUTCDay();
}

function resolveExpenseDateKey(exp: Expense): string {
  const rawKey = typeof exp.dateKey === 'string' ? exp.dateKey.trim() : '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(rawKey)) {
    return rawKey;
  }
  const fallbackMs =
    Number.isFinite(exp.dateMs) && exp.dateMs > 0
      ? exp.dateMs
      : Number.isFinite(exp.createdAt) && exp.createdAt > 0
        ? exp.createdAt
        : Date.now();
  return getMalaysiaDateParts(new Date(fallbackMs)).dateKey;
}

function resolveExpenseTimeMs(exp: Expense, resolvedDateKey: string): number {
  if (Number.isFinite(exp.createdAt) && exp.createdAt > 0) {
    const createdKey = getMalaysiaDateParts(new Date(exp.createdAt)).dateKey;
    if (createdKey === resolvedDateKey) return exp.createdAt;
  }
  if (Number.isFinite(exp.dateMs) && exp.dateMs > 0) return exp.dateMs;
  if (Number.isFinite(exp.createdAt) && exp.createdAt > 0) return exp.createdAt;
  return 0;
}

export function formatWeeklyDateRange(startKey: string, endKey: string, lang: Language): string {
  const locale = lang === 'bm' ? 'ms-MY' : 'en-MY';
  const crossesYear = startKey.slice(0, 4) !== endKey.slice(0, 4);
  const startFmt = new Intl.DateTimeFormat(locale, {
    timeZone: 'Asia/Kuala_Lumpur',
    day: 'numeric',
    month: 'short',
    ...(crossesYear ? { year: 'numeric' } : {}),
  }).format(new Date(dateKeyToMs(startKey)));
  const endFmt = new Intl.DateTimeFormat(locale, {
    timeZone: 'Asia/Kuala_Lumpur',
    day: 'numeric',
    month: 'short',
    ...(crossesYear ? { year: 'numeric' } : {}),
  }).format(new Date(dateKeyToMs(endKey)));
  return `${startFmt} – ${endFmt}`;
}

export function formatShortWeekdayDay(dateKey: string, lang: Language): string {
  return new Intl.DateTimeFormat(lang === 'bm' ? 'ms-MY' : 'en-MY', {
    timeZone: 'Asia/Kuala_Lumpur',
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  }).format(new Date(dateKeyToMs(dateKey)));
}

export function computeWeeklySummary(
  expenses: Expense[],
  now: Date = new Date(),
  selectedMonthKey?: string,
  cycleMode: BudgetCycleMode = 'calendar',
  paydayDay = 1,
): WeeklySummary {
  const today = getMalaysiaDateParts(now);
  const todayKey = today.dateKey;
  const currentCycleKey = getCycleKeyForDate(todayKey, cycleMode, paydayDay);
  const activeCycleKey = selectedMonthKey ?? currentCycleKey;
  const isSelectedCurrentPeriod = activeCycleKey === currentCycleKey;
  const isSelectedFuturePeriod = activeCycleKey > currentCycleKey;

  let thisWeekStartKey: string;
  let elapsedDaysThisWeek: number;

  if (isSelectedCurrentPeriod) {
    // Monday start: Mon=0 .. Sun=6
    const daysSinceMonday = (today.dayOfWeek + 6) % 7;
    thisWeekStartKey = addDaysToDateKey(todayKey, -daysSinceMonday);
    elapsedDaysThisWeek = daysSinceMonday + 1;
  } else {
    const cycleRange = getBudgetCycleRange(activeCycleKey, cycleMode, paydayDay);
    if (isSelectedFuturePeriod) {
      // First Mon-Sun week starting inside the future period
      const startDow = getDateKeyUtcDow(cycleRange.startDateKey); // 0=Sun..6=Sat
      const offsetToMon = (8 - startDow) % 7;
      thisWeekStartKey = addDaysToDateKey(cycleRange.startDateKey, offsetToMon);
      elapsedDaysThisWeek = 0;
    } else {
      // Last Mon-Sun week ending inside the past period
      const endDow = getDateKeyUtcDow(cycleRange.endDateKey); // 0=Sun..6=Sat
      const lastSundayInPeriod =
        endDow === 0 ? cycleRange.endDateKey : addDaysToDateKey(cycleRange.endDateKey, -endDow);
      const candidateMon = addDaysToDateKey(lastSundayInPeriod, -6);
      thisWeekStartKey =
        candidateMon >= cycleRange.startDateKey
          ? candidateMon
          : addDaysToDateKey(cycleRange.endDateKey, -6);
      elapsedDaysThisWeek = 7;
    }
  }

  const thisWeekEndKey = addDaysToDateKey(thisWeekStartKey, 6);
  const lastWeekStartKey = addDaysToDateKey(thisWeekStartKey, -7);
  const lastWeekEndKey = addDaysToDateKey(thisWeekStartKey, -1);

  let thisWeekSpent = 0;
  let lastWeekSpent = 0;
  let thisWeekCount = 0;
  let lastWeekCount = 0;
  let earliestDateKey: string | null = null;

  const spentDates = new Set<string>();
  const thisWeekDailyTotals: Record<string, number> = {};
  const thisWeekCategoryTotals: Record<string, { amount: number; count: number }> = {};

  for (const exp of expenses) {
    if (!Number.isFinite(exp.amount) || exp.amount <= 0) continue;
    const key = resolveExpenseDateKey(exp);

    if (key <= todayKey) {
      spentDates.add(key);
      if (earliestDateKey === null || key < earliestDateKey) {
        earliestDateKey = key;
      }
    }

    if (key >= thisWeekStartKey && key <= thisWeekEndKey) {
      thisWeekSpent += exp.amount;
      thisWeekCount += 1;
      thisWeekDailyTotals[key] = (thisWeekDailyTotals[key] ?? 0) + exp.amount;

      const catName = normalizeCategoryName(exp.category);
      const prevCat = thisWeekCategoryTotals[catName] ?? { amount: 0, count: 0 };
      thisWeekCategoryTotals[catName] = {
        amount: prevCat.amount + exp.amount,
        count: prevCat.count + 1,
      };
    } else if (key >= lastWeekStartKey && key <= lastWeekEndKey) {
      lastWeekSpent += exp.amount;
      lastWeekCount += 1;
    }
  }

  thisWeekSpent = roundMoney(thisWeekSpent);
  lastWeekSpent = roundMoney(lastWeekSpent);
  const deltaAmount = roundMoney(thisWeekSpent - lastWeekSpent);
  const deltaPct =
    lastWeekSpent > 0 ? Math.round(((thisWeekSpent - lastWeekSpent) / lastWeekSpent) * 100) : null;

  let topCategory: WeeklySummary['topCategory'] = null;
  for (const [name, info] of Object.entries(thisWeekCategoryTotals)) {
    const roundedAmt = roundMoney(info.amount);
    if (
      !topCategory ||
      roundedAmt > topCategory.amount ||
      (roundedAmt === topCategory.amount &&
        (info.count > topCategory.count ||
          (info.count === topCategory.count && name.localeCompare(topCategory.name) < 0)))
    ) {
      topCategory = { name, amount: roundedAmt, count: info.count };
    }
  }

  let noSpendDaysThisWeek = 0;
  let lowestDay: { dateKey: string; amount: number } | null = null;
  for (let i = 0; i < elapsedDaysThisWeek; i += 1) {
    const dKey = addDaysToDateKey(thisWeekStartKey, i);
    const dayAmt = roundMoney(thisWeekDailyTotals[dKey] ?? 0);
    if (dayAmt === 0) {
      noSpendDaysThisWeek += 1;
    }
    if (!lowestDay || dayAmt <= lowestDay.amount) {
      lowestDay = { dateKey: dKey, amount: dayAmt };
    }
  }
  const bestDay = thisWeekCount > 0 && elapsedDaysThisWeek > 0 ? lowestDay : null;

  const dailyBars: WeeklySummaryDayBar[] = Array.from({ length: 7 }, (_, i) => {
    const dKey = addDaysToDateKey(thisWeekStartKey, i);
    return {
      dateKey: dKey,
      dayIndex: i,
      amount: roundMoney(thisWeekDailyTotals[dKey] ?? 0),
      isToday: dKey === todayKey,
      isFutureDay: isSelectedFuturePeriod || (isSelectedCurrentPeriod && dKey > todayKey),
    };
  });

  const hasTrackingHistory = earliestDateKey !== null;
  let noSpendStreak = 0;
  if (hasTrackingHistory && earliestDateKey !== null) {
    let cursor = todayKey;
    let guard = 0;
    while (cursor >= earliestDateKey && !spentDates.has(cursor) && guard < 3660) {
      noSpendStreak += 1;
      cursor = addDaysToDateKey(cursor, -1);
      guard += 1;
    }
  }

  return {
    todayKey,
    thisWeekStartKey,
    thisWeekEndKey,
    lastWeekStartKey,
    lastWeekEndKey,
    thisWeekSpent,
    lastWeekSpent,
    deltaAmount,
    deltaPct,
    topCategory,
    bestDay,
    noSpendStreak,
    noSpendDaysThisWeek,
    elapsedDaysThisWeek,
    hasTrackingHistory,
    thisWeekCount,
    lastWeekCount,
    dailyBars,
    isSelectedCurrentPeriod,
    isSelectedFuturePeriod,
  };
}

// ---------------- In-App Alerts / Reminders ----------------

export function computeAppAlerts(
  state: AppState,
  metrics: MonthlyBudgetMetrics,
  lang: Language,
  now: Date = new Date(),
  debts: ReadonlyArray<DebtRecord> = [],
): AppAlert[] {
  const alerts: AppAlert[] = [];
  const prefs = state.user.reminderPrefs ?? DEFAULT_REMINDER_PREFS;
  const today = getMalaysiaDateParts(now);
  const tomorrowKey = addDaysToDateKey(today.dateKey, 1);
  const isPaydayMode = metrics.cycleMode === 'payday';

  const budgetLimitsEnabled = state.user.budgetLimitsEnabled !== false;
  const dailySafeToSpendEnabled = state.user.dailySafeToSpendEnabled !== false;
  const rawThreshold = state.user.budgetAlertThresholdPct;
  const thresholdPct =
    typeof rawThreshold === 'number' && Number.isFinite(rawThreshold)
      ? Math.max(50, Math.min(99, Math.round(rawThreshold)))
      : 80;

  if (budgetLimitsEnabled && prefs.budget80 && metrics.netFreeToSpend > 0) {
    const pct = (metrics.totalSpent / metrics.netFreeToSpend) * 100;
    if (pct >= thresholdPct) {
      alerts.push({
        id: 'alert-budget-80',
        tone: pct >= 100 ? 'danger' : 'warning',
        title:
          lang === 'bm'
            ? isPaydayMode
              ? `${Math.min(999, Math.round(pct))}% bajet kitaran gaji telah digunakan (had ${thresholdPct}%)`
              : `${Math.min(999, Math.round(pct))}% bajet bulanan telah digunakan (had ${thresholdPct}%)`
            : isPaydayMode
              ? `${Math.min(999, Math.round(pct))}% of cycle budget used (${thresholdPct}% alert)`
              : `${Math.min(999, Math.round(pct))}% of monthly budget used (${thresholdPct}% alert)`,
        message:
          lang === 'bm'
            ? `Anda telah membelanjakan ${formatRM(metrics.totalSpent)} daripada ${formatRM(metrics.netFreeToSpend)}.`
            : `You have spent ${formatRM(metrics.totalSpent)} out of ${formatRM(metrics.netFreeToSpend)}.`,
        actionTab: 'insights',
      });
    }
  }

  if (
    dailySafeToSpendEnabled &&
    prefs.overDailyLimit &&
    metrics.isCurrentMonth &&
    metrics.totalIncome > 0 &&
    metrics.leftToday < 0
  ) {
    alerts.push({
      id: 'alert-over-daily',
      tone: 'danger',
      title: lang === 'bm' ? 'Melebihi had harian hari ini' : 'Over today’s daily limit',
      message:
        lang === 'bm'
          ? `Perbelanjaan hari ini melebihi had sebanyak ${formatRM(Math.abs(metrics.leftToday))}.`
          : `Today's spending is over your daily safe limit by ${formatRM(Math.abs(metrics.leftToday))}.`,
      actionTab: 'expenses',
    });
  }

  if (prefs.monthEnd3Days && metrics.isCurrentMonth && metrics.daysLeft <= 3) {
    alerts.push({
      id: 'alert-month-end',
      tone: 'info',
      title: isPaydayMode
        ? lang === 'bm'
          ? `Hari gaji dalam ${metrics.daysLeft} hari`
          : `Payday in ${metrics.daysLeft} day${metrics.daysLeft === 1 ? '' : 's'}`
        : lang === 'bm'
          ? `Hujung bulan dalam ${metrics.daysLeft} hari`
          : `Month ends in ${metrics.daysLeft} day${metrics.daysLeft === 1 ? '' : 's'}`,
      message: isPaydayMode
        ? lang === 'bm'
          ? `Baki kitaran ini: ${formatRM(metrics.remaining)}. Masa sesuai untuk tambah simpanan anda!`
          : `Remaining this cycle: ${formatRM(metrics.remaining)}. Great time to top up your savings goal!`
        : lang === 'bm'
          ? `Baki bulan ini: ${formatRM(metrics.remaining)}. Semak semula sasaran simpanan anda!`
          : `Remaining this month: ${formatRM(metrics.remaining)}. Great time to top up your savings goal!`,
      actionTab: 'profile',
    });
  }

  if (prefs.unpaidSplitBill) {
    const unpaid = state.settlements.filter((s) => s.status !== 'settled');
    if (unpaid.length > 0) {
      const sum = unpaid.reduce((acc, s) => acc + s.amount, 0);
      alerts.push({
        id: 'alert-unpaid-split',
        tone: 'warning',
        title:
          lang === 'bm'
            ? `${unpaid.length} bil kongsi belum selesai`
            : `${unpaid.length} unpaid split-bill settlement${unpaid.length > 1 ? 's' : ''}`,
        message:
          lang === 'bm'
            ? `Jumlah belum selesai ialah ${formatRM(sum)} dalam kumpulan anda.`
            : `Total unsettled split amount is ${formatRM(sum)} across your groups.`,
        actionTab: 'groups',
      });
    }
  }

  if (prefs.recurringTomorrow) {
    const dueTomorrow = state.recurringItems.filter(
      (r) => r.active && r.nextDueDateKey === tomorrowKey,
    );
    if (dueTomorrow.length > 0) {
      const names = dueTomorrow.map((r) => `${r.title} (${formatRM(r.amount)})`).join(', ');
      alerts.push({
        id: 'alert-recurring-tomorrow',
        tone: 'info',
        title:
          lang === 'bm' ? 'Bil berulang dijadualkan esok' : 'Recurring transaction due tomorrow',
        message: names,
        actionTab: 'profile',
      });
    }
  }

  if (debts.length > 0) {
    let overdueCount = 0;
    let overdueSum = 0;
    let dueSoonCount = 0;
    let dueSoonSum = 0;

    for (const d of debts) {
      if (d.status === 'settled' || d.status === 'cancelled') continue;
      const rem = Number.isFinite(d.remainingAmount) ? Math.max(0, d.remainingAmount) : 0;
      if (rem <= 0) continue;
      const dueKey = (d.dueDateKey || '').trim();
      if (!/^\d{4}-\d{2}-\d{2}$/.test(dueKey)) continue;
      const diff = diffDateKeys(today.dateKey, dueKey);
      if (diff < 0) {
        overdueCount += 1;
        overdueSum = roundMoney(overdueSum + rem);
      } else if (diff <= 3) {
        dueSoonCount += 1;
        dueSoonSum = roundMoney(dueSoonSum + rem);
      }
    }

    if (overdueCount > 0) {
      alerts.push({
        id: 'alert-debt-overdue',
        tone: 'danger',
        title:
          lang === 'bm'
            ? `${overdueCount} rekod hutang lewat tarikh akhir`
            : `${overdueCount} overdue debt ${overdueCount === 1 ? 'record' : 'records'}`,
        message:
          lang === 'bm'
            ? `Jumlah baki tertunggak yang lewat ialah ${formatRM(overdueSum)}.`
            : `Total overdue outstanding balance is ${formatRM(overdueSum)}.`,
        actionTab: 'debts',
      });
    }

    if (dueSoonCount > 0) {
      alerts.push({
        id: 'alert-debt-due-soon',
        tone: 'warning',
        title:
          lang === 'bm'
            ? `${dueSoonCount} hutang akan tamat dalam 3 hari`
            : `${dueSoonCount} debt ${dueSoonCount === 1 ? 'record' : 'records'} due soon`,
        message:
          lang === 'bm'
            ? `Baki yang perlu disemak segera berjumlah ${formatRM(dueSoonSum)}.`
            : `Outstanding amount due within 3 days: ${formatRM(dueSoonSum)}.`,
        actionTab: 'debts',
      });
    }
  }

  if (state.academicReminders.length > 0) {
    let overdueRemCount = 0;
    let overdueRemSum = 0;
    let soonRemCount = 0;
    let soonRemSum = 0;

    for (const r of state.academicReminders) {
      if (r.status === 'completed') continue;
      if (!/^\d{4}-\d{2}-\d{2}$/.test(r.dueDateKey)) continue;
      const diff = diffDateKeys(today.dateKey, r.dueDateKey);
      const amt = Number.isFinite(r.amount) ? Math.max(0, r.amount) : 0;
      if (diff < 0) {
        overdueRemCount += 1;
        overdueRemSum = roundMoney(overdueRemSum + amt);
      } else if (diff <= 5) {
        soonRemCount += 1;
        soonRemSum = roundMoney(soonRemSum + amt);
      }
    }

    if (overdueRemCount > 0) {
      alerts.push({
        id: 'alert-academic-overdue',
        tone: 'danger',
        title:
          lang === 'bm'
            ? `${overdueRemCount} peringatan yuran/bil akademik lewat`
            : `${overdueRemCount} overdue academic / bill ${overdueRemCount === 1 ? 'reminder' : 'reminders'}`,
        message:
          overdueRemSum > 0
            ? lang === 'bm'
              ? `Jumlah tertunggak: ${formatRM(overdueRemSum)}.`
              : `Total due: ${formatRM(overdueRemSum)}.`
            : lang === 'bm'
              ? 'Semak senarai peringatan anda dalam Tetapan.'
              : 'Review your due reminders in Settings.',
        actionTab: 'profile',
      });
    }

    if (soonRemCount > 0) {
      alerts.push({
        id: 'alert-academic-soon',
        tone: 'warning',
        title:
          lang === 'bm'
            ? `${soonRemCount} bayaran akademik perlu dibayar tidak lama lagi`
            : `${soonRemCount} academic / bill ${soonRemCount === 1 ? 'payment' : 'payments'} due soon`,
        message:
          soonRemSum > 0
            ? lang === 'bm'
              ? `Jumlah anggaran dalam 5 hari: ${formatRM(soonRemSum)}.`
              : `Due within 5 days: ${formatRM(soonRemSum)}.`
            : lang === 'bm'
              ? 'Tarikh akhir dalam masa 5 hari.'
              : 'Due within the next 5 days.',
        actionTab: 'profile',
      });
    }
  }

  return alerts;
}

// ---------------- Safe Inline Calculator & Semester / Upcoming Payment Aggregators ----------------

export function evaluateSimpleCalculatorInput(expr: string): {
  value: number | null;
  error?: string;
} {
  const cleaned = expr.replace(/,/g, '').replace(/\s+/g, '').replace(/×/g, '*').replace(/÷/g, '/');
  if (!cleaned) return { value: null };
  if (!/^[0-9.+\-*/]+$/.test(cleaned)) {
    return { value: null, error: 'invalid_characters' };
  }

  const tokens: Array<number | '+' | '-' | '*' | '/'> = [];
  let i = 0;
  while (i < cleaned.length) {
    const ch = cleaned[i];
    const expectsUnary = i === 0 || typeof tokens[tokens.length - 1] !== 'number';
    if (expectsUnary && (ch === '+' || ch === '-')) {
      const start = i;
      i += 1;
      if (i >= cleaned.length || !/[0-9.]/.test(cleaned[i])) {
        return { value: null, error: 'invalid_expression' };
      }
      while (i < cleaned.length && /[0-9.]/.test(cleaned[i])) i += 1;
      const num = Number(cleaned.slice(start, i));
      if (!Number.isFinite(num)) return { value: null, error: 'invalid_number' };
      tokens.push(num);
    } else if (/[0-9.]/.test(ch)) {
      const start = i;
      let dotCount = 0;
      while (i < cleaned.length && /[0-9.]/.test(cleaned[i])) {
        if (cleaned[i] === '.') dotCount += 1;
        if (dotCount > 1) return { value: null, error: 'invalid_number' };
        i += 1;
      }
      const numStr = cleaned.slice(start, i);
      if (numStr === '.') return { value: null, error: 'invalid_number' };
      const num = Number(numStr);
      if (!Number.isFinite(num)) return { value: null, error: 'invalid_number' };
      tokens.push(num);
    } else if (ch === '+' || ch === '-' || ch === '*' || ch === '/') {
      if (tokens.length === 0 || typeof tokens[tokens.length - 1] !== 'number') {
        return { value: null, error: 'invalid_expression' };
      }
      tokens.push(ch);
      i += 1;
    } else {
      return { value: null, error: 'invalid_expression' };
    }
  }

  if (tokens.length === 0 || typeof tokens[tokens.length - 1] !== 'number') {
    return { value: null, error: 'incomplete_expression' };
  }

  // Pass 1: * and /
  const pass1: Array<number | '+' | '-'> = [tokens[0] as number];
  for (let idx = 1; idx < tokens.length; idx += 2) {
    const op = tokens[idx];
    const rhs = tokens[idx + 1] as number;
    if (op === '*' || op === '/') {
      const lhs = pass1.pop() as number;
      if (op === '/' && Math.abs(rhs) < 1e-9) {
        return { value: null, error: 'division_by_zero' };
      }
      const res = op === '*' ? lhs * rhs : lhs / rhs;
      if (!Number.isFinite(res)) return { value: null, error: 'overflow' };
      pass1.push(res);
    } else {
      pass1.push(op as '+' | '-');
      pass1.push(rhs);
    }
  }

  // Pass 2: + and -
  let total = pass1[0] as number;
  for (let idx = 1; idx < pass1.length; idx += 2) {
    const op = pass1[idx];
    const rhs = pass1[idx + 1] as number;
    total = op === '+' ? total + rhs : total - rhs;
  }

  if (!Number.isFinite(total)) return { value: null, error: 'overflow' };
  const rounded = roundMoney(total);
  if (rounded <= 0 || rounded > 100000) {
    return { value: null, error: 'out_of_range' };
  }
  return { value: rounded };
}

export interface SemesterMetrics {
  semester: SemesterPlan;
  monthsCovered: number;
  totalDays: number;
  daysElapsed: number;
  daysLeft: number;
  progressPct: number;
  totalIncome: number;
  totalSpent: number;
  totalCommitments: number;
  netCashFlow: number;
  budgetAmount: number;
  remainingBudget: number;
  budgetUsedPct: number;
  expenseCount: number;
  pendingRemindersCount: number;
  overdueRemindersCount: number;
  pendingRemindersTotal: number;
  activeDebtOwed: number;
  activeDebtLent: number;
}

function countMonthsInclusive(startKey: string, endKey: string): number {
  const startMonth = startKey.slice(0, 7);
  const endMonth = endKey.slice(0, 7);
  if (!/^\d{4}-\d{2}$/.test(startMonth) || !/^\d{4}-\d{2}$/.test(endMonth) || endMonth < startMonth) {
    return 1;
  }
  const s = parseMonthKey(startMonth);
  const e = parseMonthKey(endMonth);
  return Math.max(1, (e.year - s.year) * 12 + (e.month - s.month) + 1);
}

export function computeSemesterMetrics(
  state: AppState,
  semester: SemesterPlan,
  now: Date = new Date(),
  debts: ReadonlyArray<DebtRecord> = [],
): SemesterMetrics {
  const todayKey = getMalaysiaDateParts(now).dateKey;
  const startKey = semester.startDateKey;
  const endKey = semester.endDateKey >= startKey ? semester.endDateKey : startKey;

  const totalDays = Math.max(1, diffDateKeys(startKey, endKey) + 1);
  const daysElapsed =
    todayKey < startKey
      ? 0
      : todayKey > endKey
        ? totalDays
        : Math.max(1, Math.min(totalDays, diffDateKeys(startKey, todayKey) + 1));
  const daysLeft =
    todayKey > endKey
      ? 0
      : todayKey < startKey
        ? totalDays
        : Math.max(0, diffDateKeys(todayKey, endKey));
  const progressPct = Math.max(0, Math.min(100, Math.round((daysElapsed / totalDays) * 100)));

  const monthsCovered = countMonthsInclusive(startKey, endKey);

  const recurringIncomePerMonth = state.incomeSources
    .filter((s) => isRecurringIncomeSource(s))
    .reduce((acc, s) => acc + s.monthlyAmount, 0);
  const baseRecurringIncome =
    recurringIncomePerMonth > 0 ? recurringIncomePerMonth : state.user.monthlyAllowance || 0;

  const oneOffIncomeInSemester = state.incomeSources
    .filter((s) => {
      if (isRecurringIncomeSource(s)) return false;
      if (s.dateKey && /^\d{4}-\d{2}-\d{2}$/.test(s.dateKey)) {
        return s.dateKey >= startKey && s.dateKey <= endKey;
      }
      const startMonth = startKey.slice(0, 7);
      const endMonth = endKey.slice(0, 7);
      return s.monthKey >= startMonth && s.monthKey <= endMonth;
    })
    .reduce((acc, s) => acc + s.monthlyAmount, 0);

  const totalIncome = roundMoney(baseRecurringIncome * monthsCovered + oneOffIncomeInSemester);

  const semesterExpenses = state.expenses.filter((exp) => {
    const key = resolveExpenseDateKey(exp);
    return key >= startKey && key <= endKey;
  });
  const totalSpent = roundMoney(semesterExpenses.reduce((acc, e) => acc + e.amount, 0));

  const monthlyCommitments = state.commitments.reduce((acc, c) => acc + c.amount, 0);
  const totalCommitments = roundMoney(monthlyCommitments * monthsCovered);
  const netCashFlow = roundMoney(totalIncome - totalCommitments - totalSpent);

  const budgetAmount = roundMoney(Math.max(0, semester.budgetAmount));
  const remainingBudget = roundMoney(budgetAmount - totalSpent);
  const budgetUsedPct =
    budgetAmount > 0 ? Math.min(999, Math.round((totalSpent / budgetAmount) * 100)) : 0;

  const semesterReminders = state.academicReminders.filter(
    (r) => r.status === 'pending' && r.dueDateKey >= startKey && r.dueDateKey <= endKey,
  );
  const pendingRemindersCount = semesterReminders.length;
  const overdueRemindersCount = semesterReminders.filter((r) => r.dueDateKey < todayKey).length;
  const pendingRemindersTotal = roundMoney(
    semesterReminders.reduce((acc, r) => acc + (r.amount || 0), 0),
  );

  const activeDebts = debts.filter((d) => d.status === 'active' || d.status === 'partially_paid');
  const activeDebtOwed = roundMoney(
    activeDebts
      .filter((d) => d.direction === 'owed')
      .reduce((acc, d) => acc + Math.max(0, d.remainingAmount), 0),
  );
  const activeDebtLent = roundMoney(
    activeDebts
      .filter((d) => d.direction === 'lent')
      .reduce((acc, d) => acc + Math.max(0, d.remainingAmount), 0),
  );

  return {
    semester,
    monthsCovered,
    totalDays,
    daysElapsed,
    daysLeft,
    progressPct,
    totalIncome,
    totalSpent,
    totalCommitments,
    netCashFlow,
    budgetAmount,
    remainingBudget,
    budgetUsedPct,
    expenseCount: semesterExpenses.length,
    pendingRemindersCount,
    overdueRemindersCount,
    pendingRemindersTotal,
    activeDebtOwed,
    activeDebtLent,
  };
}

export interface UpcomingPaymentItem {
  id: string;
  source: 'reminder' | 'recurring' | 'debt' | 'settlement';
  title: string;
  subtitle: string;
  amount: number;
  dueDateKey: string;
  daysUntil: number;
  isOverdue: boolean;
  reminderCategory?: AcademicReminderCategory;
  debtDirection?: 'owed' | 'lent';
  sourceId: string;
}

export function computeUpcomingPayments(
  state: AppState,
  debts: ReadonlyArray<DebtRecord> = [],
  now: Date = new Date(),
  windowDays = 21,
): UpcomingPaymentItem[] {
  const todayKey = getMalaysiaDateParts(now).dateKey;
  const maxDateKey = addDaysToDateKey(todayKey, Math.max(1, windowDays));
  const items: UpcomingPaymentItem[] = [];

  for (const r of state.academicReminders) {
    if (r.status === 'completed') continue;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(r.dueDateKey)) continue;
    if (r.dueDateKey > maxDateKey) continue;
    const daysUntil = diffDateKeys(todayKey, r.dueDateKey);
    items.push({
      id: `rem:${r.id}`,
      source: 'reminder',
      title: r.title,
      subtitle: r.notes || r.category,
      amount: roundMoney(r.amount || 0),
      dueDateKey: r.dueDateKey,
      daysUntil,
      isOverdue: daysUntil < 0,
      reminderCategory: r.category,
      sourceId: r.id,
    });
  }

  for (const rec of state.recurringItems) {
    if (!rec.active || rec.kind !== 'expense') continue;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(rec.nextDueDateKey)) continue;
    if (rec.nextDueDateKey > maxDateKey) continue;
    const daysUntil = diffDateKeys(todayKey, rec.nextDueDateKey);
    items.push({
      id: `rec:${rec.id}`,
      source: 'recurring',
      title: rec.title,
      subtitle: rec.category,
      amount: roundMoney(rec.amount || 0),
      dueDateKey: rec.nextDueDateKey,
      daysUntil,
      isOverdue: daysUntil < 0,
      sourceId: rec.id,
    });
  }

  for (const d of debts) {
    if (d.status !== 'active' && d.status !== 'partially_paid') continue;
    if (d.remainingAmount <= 0) continue;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d.dueDateKey)) continue;
    if (d.dueDateKey > maxDateKey) continue;
    const daysUntil = diffDateKeys(todayKey, d.dueDateKey);
    items.push({
      id: `debt:${d.id}`,
      source: 'debt',
      title: d.title || d.counterpartyName,
      subtitle: d.counterpartyName,
      amount: roundMoney(d.remainingAmount),
      dueDateKey: d.dueDateKey,
      daysUntil,
      isOverdue: daysUntil < 0,
      debtDirection: d.direction,
      sourceId: d.id,
    });
  }

  for (const s of state.settlements) {
    if (s.status === 'settled' || s.amount <= 0) continue;
    const dateKey =
      s.dateKey && /^\d{4}-\d{2}-\d{2}$/.test(s.dateKey) ? s.dateKey : todayKey;
    const daysUntil = diffDateKeys(todayKey, dateKey);
    items.push({
      id: `set:${s.id}`,
      source: 'settlement',
      title: s.description || `${s.fromName} -> ${s.toName}`,
      subtitle: `${s.fromName} -> ${s.toName}`,
      amount: roundMoney(s.amount),
      dueDateKey: dateKey,
      daysUntil,
      isOverdue: daysUntil < 0,
      sourceId: s.id,
    });
  }

  return items.sort((a, b) => {
    if (a.isOverdue !== b.isOverdue) return a.isOverdue ? -1 : 1;
    if (a.dueDateKey !== b.dueDateKey) return a.dueDateKey.localeCompare(b.dueDateKey);
    return b.amount - a.amount;
  });
}

// ---------------- CSV & Excel (.xlsx) Export ----------------

function escapeCsvCell(val: string | number | boolean, isText = false): string {
  let s = String(val ?? '').replace(/[\r\n\t]+/g, ' ').trim();
  // Stop spreadsheet apps from running user text as a formula (CSV injection).
  if (isText && /^\s*[=+\-@]/.test(s)) s = `'${s}`;
  if (/[",]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

function formatMalaysiaTime(ms: number): string {
  if (!Number.isFinite(ms) || ms <= 0) return '--:--';
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kuala_Lumpur',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(new Date(ms));
}

export interface ExpenseExportOptions {
  lang?: Language;
  categories?: CategoryBudget[];
  includeGroupColumn?: boolean;
}

function buildExpenseExportTable(expenses: Expense[], options: ExpenseExportOptions = {}) {
  const lang = options.lang ?? 'en';
  const isBm = lang === 'bm';
  const categories = options.categories ?? [];

  const sorted = [...expenses].sort((a, b) => {
    const aKey = resolveExpenseDateKey(a);
    const bKey = resolveExpenseDateKey(b);
    if (aKey !== bKey) return bKey.localeCompare(aKey);
    const aTs = resolveExpenseTimeMs(a, aKey);
    const bTs = resolveExpenseTimeMs(b, bKey);
    return bTs - aTs;
  });

  const hasAnyGroup =
    options.includeGroupColumn ??
    sorted.some((e) => typeof e.groupTag === 'string' && e.groupTag.trim().length > 0);

  const headers = isBm
    ? [
        'Tarikh',
        'Masa (MYT)',
        'Penerangan',
        'Kategori',
        'Kaedah Bayaran',
        'Jenis',
        'Jumlah (RM)',
        ...(hasAnyGroup ? ['Kumpulan'] : []),
      ]
    : [
        'Date',
        'Time (MYT)',
        'Description',
        'Category',
        'Payment Method',
        'Type',
        'Amount (RM)',
        ...(hasAnyGroup ? ['Group'] : []),
      ];

  let totalAmount = 0;
  const rows: Array<Array<string | number>> = sorted.map((e) => {
    const dateKey = resolveExpenseDateKey(e);
    const timeStr = formatMalaysiaTime(resolveExpenseTimeMs(e, dateKey));
    const normCat = normalizeCategoryName(e.category);
    const matchedCat = categories.find((c) => c.name === normCat);
    const categoryLabel = translateCategory(lang, normCat, matchedCat?.nameBm);
    const paymentLabel = normalizePaymentMethod(e.paymentMethod);
    const typeLabel = e.isOneOff
      ? isBm
        ? 'Sekali'
        : 'One-Off'
      : isBm
        ? 'Biasa'
        : 'Regular';
    const amt = Number.isFinite(e.amount) && e.amount > 0 ? roundMoney(e.amount) : 0;
    totalAmount = roundMoney(totalAmount + amt);

    return [
      dateKey,
      timeStr,
      e.description?.trim() || '-',
      categoryLabel,
      paymentLabel,
      typeLabel,
      amt,
      ...(hasAnyGroup ? [e.groupTag?.trim() || ''] : []),
    ];
  });

  const summaryLabel =
    sorted.length > 0
      ? isBm
        ? `Jumlah (${sorted.length} rekod)`
        : `Total (${sorted.length} ${sorted.length === 1 ? 'item' : 'items'})`
      : '';

  return {
    lang,
    isBm,
    headers,
    rows,
    hasAnyGroup,
    totalAmount,
    summaryLabel,
  };
}

function triggerBlobDownload(blob: Blob, filename: string): void {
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

export function buildExpensesCsv(
  expenses: Expense[],
  options: ExpenseExportOptions = {},
): string {
  const { headers, rows, hasAnyGroup, totalAmount, summaryLabel } = buildExpenseExportTable(
    expenses,
    options,
  );

  const csvRows: string[][] = rows.map((r) => [
    String(r[0]),
    String(r[1]),
    String(r[2]),
    String(r[3]),
    String(r[4]),
    String(r[5]),
    typeof r[6] === 'number' ? r[6].toFixed(2) : String(r[6]),
    ...(hasAnyGroup ? [String(r[7] ?? '')] : []),
  ]);

  if (rows.length > 0) {
    // Keep Date column (index 0) purely dates; place Total label beside Amount (index 5).
    csvRows.push([
      '',
      '',
      '',
      '',
      '',
      summaryLabel,
      totalAmount.toFixed(2),
      ...(hasAnyGroup ? [''] : []),
    ]);
  }

  // Amount (RM) at column index 6 is numeric so Excel/Sheets =SUM() works directly.
  const numericColumns = new Set([6]);
  return (
    [headers, ...csvRows]
      .map((row) => row.map((cell, i) => escapeCsvCell(cell, !numericColumns.has(i))).join(','))
      .join('\r\n') + '\r\n'
  );
}

export function exportExpensesToCsv(
  expenses: Expense[],
  filename = 'siswabajet-expenses.csv',
  options: ExpenseExportOptions = {},
): void {
  const csv = buildExpensesCsv(expenses, options);
  // BOM so Excel opens UTF-8 (Bahasa Malaysia characters) correctly.
  const blob = new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8;' });
  triggerBlobDownload(blob, filename);
}

export function buildExpensesXlsxBytes(
  expenses: Expense[],
  options: ExpenseExportOptions = {},
): Uint8Array {
  const { isBm, headers, rows, hasAnyGroup, totalAmount, summaryLabel } = buildExpenseExportTable(
    expenses,
    options,
  );
  return buildXlsxBytesFromTable({
    sheetName: isBm ? 'Perbelanjaan' : 'Expenses',
    headers,
    rows,
    numericColumns: [6],
    columnMinWidths: hasAnyGroup ? [14, 12, 26, 18, 16, 16, 15, 18] : [14, 12, 26, 18, 16, 16, 15],
    summaryRow:
      rows.length > 0
        ? {
            labelColumnIndex: 5,
            label: summaryLabel,
            sumColumnIndex: 6,
            sumValue: totalAmount,
          }
        : undefined,
  });
}

export function exportExpensesToXlsx(
  expenses: Expense[],
  filename = 'siswabajet-expenses.xlsx',
  options: ExpenseExportOptions = {},
): void {
  const bytes = buildExpensesXlsxBytes(expenses, options);
  const buffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  triggerBlobDownload(blob, filename);
}

// ---------------- Quick-Add Suggestions & History Category Matching ----------------

export const FAVORITES_STORAGE_KEY = 'siswabajet_fav_expenses_v1';

export interface QuickExpenseChip {
  key: string;
  description: string;
  amount: number;
  category: ExpenseCategory;
  paymentMethod: PaymentMethod;
  isOneOff: boolean;
  count: number;
  lastDateMs: number;
  isPinned: boolean;
  isFavorite: boolean;
}

export function getQuickExpenseChipKey(
  description: string,
  amount: number,
  category: ExpenseCategory,
): string {
  return `${description.trim().toLowerCase()}::${amount.toFixed(2)}::${normalizeCategoryName(category)}`;
}

export function loadFavoriteExpenseKeys(): string[] {
  try {
    const raw = localStorage.getItem(FAVORITES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function saveFavoriteExpenseKeys(keys: string[]): void {
  try {
    localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(keys.slice(0, 30)));
  } catch {
    // Ignore storage quota errors
  }
}

export function computeQuickExpenseSuggestions(
  expenses: Expense[],
  pinnedKeys: string[] = [],
  maxCount = 6,
): QuickExpenseChip[] {
  if (expenses.length === 0 || maxCount <= 0) return [];
  const pinnedSet = new Set(pinnedKeys);
  const grouped = new Map<string, QuickExpenseChip>();

  for (const exp of expenses) {
    const cleanDesc = exp.description?.trim();
    if (!cleanDesc || !Number.isFinite(exp.amount) || exp.amount <= 0) continue;
    const category = normalizeCategoryName(exp.category);
    const key = getQuickExpenseChipKey(cleanDesc, exp.amount, category);
    const ts = Math.max(exp.dateMs || 0, exp.createdAt || 0);
    const existing = grouped.get(key);
    if (existing) {
      existing.count += 1;
      if (ts >= existing.lastDateMs) {
        existing.lastDateMs = ts;
        existing.description = cleanDesc;
        existing.paymentMethod = normalizePaymentMethod(exp.paymentMethod);
        existing.isOneOff = Boolean(exp.isOneOff);
      }
      existing.isFavorite = existing.isPinned || existing.count >= 2;
    } else {
      const isPinned = pinnedSet.has(key);
      grouped.set(key, {
        key,
        description: cleanDesc,
        amount: Math.round(exp.amount * 100) / 100,
        category,
        paymentMethod: normalizePaymentMethod(exp.paymentMethod),
        isOneOff: Boolean(exp.isOneOff),
        count: 1,
        lastDateMs: ts,
        isPinned,
        isFavorite: isPinned,
      });
    }
  }

  return Array.from(grouped.values())
    .sort((a, b) => {
      if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
      const aHabit = a.count >= 2 ? 1 : 0;
      const bHabit = b.count >= 2 ? 1 : 0;
      if (aHabit !== bHabit) return bHabit - aHabit;
      if (aHabit === 1 && a.count !== b.count) return b.count - a.count;
      return b.lastDateMs - a.lastDateMs;
    })
    .slice(0, maxCount);
}

export interface CategorySuggestion {
  category: ExpenseCategory;
  reason: 'exact' | 'prefix' | 'token';
  matches: number;
}

const SUGGESTION_STOP_WORDS = new Set([
  'di',
  'ke',
  'dan',
  'yg',
  'yang',
  'to',
  'at',
  'in',
  'on',
  'for',
  'the',
  'and',
  'of',
  'rm',
]);

function tokenizeDescription(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((tok) => tok.length >= 2 && !SUGGESTION_STOP_WORDS.has(tok));
}

export function suggestCategoryFromHistory(
  description: string,
  expenses: Expense[],
  validCategoryNames?: string[],
): CategorySuggestion | null {
  const query = description.trim().toLowerCase();
  if (query.length < 2 || expenses.length === 0) return null;

  const validSet = validCategoryNames
    ? new Set(validCategoryNames.map(normalizeCategoryName))
    : null;

  const candidates = expenses
    .map((e) => ({
      desc: (e.description || '').trim().toLowerCase(),
      category: normalizeCategoryName(e.category),
      ts: Math.max(e.dateMs || 0, e.createdAt || 0),
    }))
    .filter((c) => c.desc.length > 0 && (!validSet || validSet.has(c.category)));

  if (candidates.length === 0) return null;

  const pickBest = (
    tally: Map<string, { score: number; matches: number; latestTs: number }>,
    reason: CategorySuggestion['reason'],
  ): CategorySuggestion | null => {
    if (tally.size === 0) return null;
    let bestCat = '';
    let best = { score: -1, matches: 0, latestTs: -1 };
    for (const [cat, stats] of tally.entries()) {
      if (
        stats.score > best.score ||
        (stats.score === best.score && stats.latestTs > best.latestTs)
      ) {
        bestCat = cat;
        best = stats;
      }
    }
    return bestCat ? { category: bestCat, reason, matches: best.matches } : null;
  };

  // Tier 1: Exact description match
  const exactTally = new Map<string, { score: number; matches: number; latestTs: number }>();
  for (const c of candidates) {
    if (c.desc !== query) continue;
    const prev = exactTally.get(c.category) ?? { score: 0, matches: 0, latestTs: 0 };
    exactTally.set(c.category, {
      score: prev.score + 1,
      matches: prev.matches + 1,
      latestTs: Math.max(prev.latestTs, c.ts),
    });
  }
  const exactHit = pickBest(exactTally, 'exact');
  if (exactHit) return exactHit;

  // Tier 2: Prefix or substring match (requires >= 3 chars to stay accurate)
  if (query.length >= 3) {
    const prefixTally = new Map<string, { score: number; matches: number; latestTs: number }>();
    for (const c of candidates) {
      let weight = 0;
      if (c.desc.startsWith(query)) weight = 3;
      else if (c.desc.length >= 3 && (query.startsWith(c.desc) || c.desc.includes(query))) {
        weight = 2;
      }
      if (weight === 0) continue;
      const prev = prefixTally.get(c.category) ?? { score: 0, matches: 0, latestTs: 0 };
      prefixTally.set(c.category, {
        score: prev.score + weight,
        matches: prev.matches + 1,
        latestTs: Math.max(prev.latestTs, c.ts),
      });
    }
    const prefixHit = pickBest(prefixTally, 'prefix');
    if (prefixHit) return prefixHit;
  }

  // Tier 3: Token overlap match
  const queryTokens = tokenizeDescription(query);
  if (queryTokens.length === 0) return null;
  const queryTokenSet = new Set(queryTokens);

  const tokenTally = new Map<string, { score: number; matches: number; latestTs: number }>();
  for (const c of candidates) {
    const candTokens = tokenizeDescription(c.desc);
    let shared = 0;
    for (const tok of candTokens) {
      if (queryTokenSet.has(tok)) shared += 1;
    }
    if (shared === 0) continue;
    const prev = tokenTally.get(c.category) ?? { score: 0, matches: 0, latestTs: 0 };
    tokenTally.set(c.category, {
      score: prev.score + shared * 2,
      matches: prev.matches + 1,
      latestTs: Math.max(prev.latestTs, c.ts),
    });
  }
  return pickBest(tokenTally, 'token');
}

// ---------------- Malaysian Phone (+60) & Safe Split-Bill Sharing Helpers ----------------

export interface NormalizedMYPhone {
  e164: string; // e.g. '+60123456789'
  waDigits: string; // e.g. '60123456789'
}

/**
 * Strips formatting characters and accepts ONLY Malaysian (+60 / 60 / 0) phone numbers.
 * Returns null for invalid, too short/long, or non-Malaysian numbers.
 */
export function normalizeMalaysianPhone(rawPhone?: string | null): NormalizedMYPhone | null {
  if (typeof rawPhone !== 'string') return null;
  const trimmed = rawPhone.trim();
  if (!trimmed) return null;

  const compact = trimmed.replace(/[\s\-().]/g, '');
  let digits = '';
  if (compact.startsWith('+60')) {
    digits = compact.slice(1);
  } else if (compact.startsWith('60')) {
    digits = compact;
  } else if (compact.startsWith('0') && !compact.startsWith('00')) {
    digits = `60${compact.slice(1)}`;
  } else {
    return null;
  }

  // Malaysian numbers after '60': mobile 1X (9-10 digits) or geographic 3..9 (8-9 digits)
  if (!/^60(1\d{8,9}|[3-9]\d{7,8})$/.test(digits)) {
    return null;
  }
  return {
    e164: `+${digits}`,
    waDigits: digits,
  };
}

/**
 * Strips ASCII control characters and Unicode directional overrides from user text
 * before embedding into WhatsApp messages, URLs, or shared plain-text summaries.
 */
export function sanitizeShareText(raw?: string | null, maxLen = 120): string {
  if (typeof raw !== 'string') return '';
  return raw
    .replace(/[\u0000-\u001F\u007F\u200E\u200F\u202A-\u202E\u2066-\u2069]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

export function buildWhatsAppReminderMessage(params: {
  lang: Language;
  groupName: string;
  fromName: string;
  toName: string;
  description: string;
  amount: number;
  duitNowPhone?: string | null;
}): string {
  const group = sanitizeShareText(params.groupName, 80) || 'Group';
  const debtor = sanitizeShareText(params.fromName, 60) || (params.lang === 'bm' ? 'Rakan' : 'Friend');
  const payer = sanitizeShareText(params.toName, 60) || (params.lang === 'bm' ? 'Pembayar' : 'Payer');
  const item = sanitizeShareText(params.description, 80);
  const amountStr = formatRM(params.amount);
  const normalizedPhone = normalizeMalaysianPhone(params.duitNowPhone);
  const safePhone = normalizedPhone?.e164 ?? '';

  if (params.lang === 'bm') {
    const itemPart = item ? ` (${item})` : '';
    const phonePart = safePhone ? ` melalui DuitNow ${safePhone}` : '';
    return `Hai ${debtor}! Peringatan mesra untuk ${group}${itemPart}: ${amountStr} kepada ${payer}${phonePart}. Terima kasih!`;
  }
  const itemPart = item ? ` (${item})` : '';
  const phonePart = safePhone ? ` via DuitNow ${safePhone}` : '';
  return `Hi ${debtor}! Friendly reminder for ${group}${itemPart}: ${amountStr} to ${payer}${phonePart}. Thanks!`;
}

export function buildWhatsAppUrl(params: {
  recipientPhone?: string | null;
  message: string;
}): string {
  const normalized = normalizeMalaysianPhone(params.recipientPhone);
  const safeMsg = encodeURIComponent(params.message);
  if (normalized) {
    return `https://wa.me/${normalized.waDigits}?text=${safeMsg}`;
  }
  return `https://wa.me/?text=${safeMsg}`;
}

export function buildPaymentDetailsText(params: {
  lang: Language;
  groupName: string;
  fromName: string;
  toName: string;
  description: string;
  amount: number;
  duitNowPhone?: string | null;
}): string {
  const group = sanitizeShareText(params.groupName, 80) || 'Group';
  const debtor = sanitizeShareText(params.fromName, 60) || '-';
  const payer = sanitizeShareText(params.toName, 60) || '-';
  const item = sanitizeShareText(params.description, 80) || '-';
  const amountStr = formatRM(params.amount);
  const normalizedPhone = normalizeMalaysianPhone(params.duitNowPhone);
  const phoneLine = normalizedPhone?.e164;

  if (params.lang === 'bm') {
    const lines = [
      'SiswaBajet · Butiran Bayaran',
      `Kumpulan: ${group}`,
      `Perkara: ${item}`,
      `Bayar: ${debtor} -> ${payer}`,
      `Jumlah: ${amountStr}`,
    ];
    if (phoneLine) lines.push(`DuitNow: ${phoneLine}`);
    return lines.join('\n');
  }
  const lines = [
    'SiswaBajet · Payment Details',
    `Group: ${group}`,
    `Item: ${item}`,
    `Pay: ${debtor} -> ${payer}`,
    `Amount: ${amountStr}`,
  ];
  if (phoneLine) lines.push(`DuitNow: ${phoneLine}`);
  return lines.join('\n');
}

export function buildGroupBalancesSummaryText(params: {
  lang: Language;
  groupName: string;
  totalOwed: number;
  rows: Array<{
    fromName: string;
    toName: string;
    amount: number;
    duitNowPhone?: string | null;
  }>;
  periodLabel?: string;
}): string {
  const group = sanitizeShareText(params.groupName, 80) || 'Group';
  const period = sanitizeShareText(params.periodLabel, 60);
  const header = period
    ? `SiswaBajet · ${group} (${period})`
    : `SiswaBajet · ${group}`;

  if (params.rows.length === 0) {
    return params.lang === 'bm'
      ? `${header}\nSemua bil kongsi telah selesai (RM 0.00)!`
      : `${header}\nAll group bills are settled (RM 0.00)!`;
  }

  const lines = params.rows.map((r) => {
    const from = sanitizeShareText(r.fromName, 60);
    const to = sanitizeShareText(r.toName, 60);
    const phone = normalizeMalaysianPhone(r.duitNowPhone)?.e164;
    const phoneSuffix = phone ? ` (DuitNow: ${phone})` : '';
    return `- ${from} -> ${to}: ${formatRM(r.amount)}${phoneSuffix}`;
  });

  if (params.lang === 'bm') {
    return [
      header,
      'Ringkasan Baki Kumpulan:',
      ...lines,
      `Jumlah belum selesai: ${formatRM(params.totalOwed)}`,
    ].join('\n');
  }
  return [
    header,
    'Group Balances Summary:',
    ...lines,
    `Total pending: ${formatRM(params.totalOwed)}`,
  ].join('\n');
}

// ---------------- Support, First-Run Tour, Full JSON Export & Error Reporting ----------------

export const SUPPORT_EMAIL = 'khairee0807@gmail.com';
export const TOUR_STORAGE_KEY_PREFIX = 'siswabajet_tour_v1';

function getTourStorageKey(uid?: string | null): string {
  const cleanUid = (uid || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
  return cleanUid ? `${TOUR_STORAGE_KEY_PREFIX}_${cleanUid}` : TOUR_STORAGE_KEY_PREFIX;
}

export function hasCompletedGuidedTour(uid?: string | null): boolean {
  try {
    return localStorage.getItem(getTourStorageKey(uid)) === 'done';
  } catch {
    return false;
  }
}

export function markGuidedTourCompleted(uid?: string | null): void {
  try {
    localStorage.setItem(getTourStorageKey(uid), 'done');
  } catch {
    // Ignore storage quota errors
  }
}

export function buildFullUserDataExport(
  state: AppState,
  exportedAt: string = new Date().toISOString(),
) {
  return {
    app: 'SiswaBajet',
    exportVersion: 1,
    exportedAt,
    profile: {
      name: state.user.name,
      firstName: state.user.firstName,
      email: state.user.email,
      campus: state.user.campus,
      paydayDay: state.user.paydayDay,
      budgetCycleMode: state.user.budgetCycleMode,
      monthlyAllowance: state.user.monthlyAllowance,
      carryOverEnabled: state.user.carryOverEnabled,
      budgetLimitsEnabled: state.user.budgetLimitsEnabled,
      dailySafeToSpendEnabled: state.user.dailySafeToSpendEnabled,
      onboardingCompleted: state.user.onboardingCompleted,
      lang: state.lang,
      theme: state.user.theme,
      reminderPrefs: state.user.reminderPrefs,
      weeklyBudgetTarget: state.user.weeklyBudgetTarget ?? 0,
      budgetAlertThresholdPct: state.user.budgetAlertThresholdPct ?? 80,
      activeSemesterId: state.user.activeSemesterId ?? '',
    },
    budgetSummary: {
      savingsGoal: state.savingsGoal,
      savedThisMonth: state.savedThisMonth,
      activeGroupId: state.activeGroupId,
    },
    categories: state.categories,
    expenses: state.expenses,
    incomeSources: state.incomeSources,
    commitments: state.commitments,
    recurringItems: state.recurringItems,
    savingsGoals: state.savingsGoals,
    semesters: state.semesters,
    academicReminders: state.academicReminders,
    groups: state.groups,
    groupBills: state.groupBills,
    settlements: state.settlements,
    aiTips: state.aiTips,
  };
}

export function downloadFullUserDataJson(state: AppState, filename?: string): void {
  const today = getMalaysiaDateParts().dateKey;
  const targetName = filename || `siswabajet-data-${today}.json`;
  const payload = buildFullUserDataExport(state);
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json;charset=utf-8;',
  });
  triggerBlobDownload(blob, targetName);
}

export function buildProblemReportMailto(params: {
  errorMessage?: string;
  lang: Language;
  appOrigin?: string;
  timestamp?: string;
}): string {
  const cleanError = sanitizeShareText(params.errorMessage, 240) || 'Unexpected error';
  const cleanOrigin = sanitizeShareText(params.appOrigin, 120);
  const cleanTime = sanitizeShareText(params.timestamp || new Date().toISOString(), 40);

  const subject =
    params.lang === 'bm'
      ? 'Laporan Masalah SiswaBajet'
      : 'SiswaBajet Problem Report';

  const bodyLines =
    params.lang === 'bm'
      ? [
          'Hai pasukan SiswaBajet,',
          '',
          'Saya menghadapi ralat semasa menggunakan aplikasi:',
          `Butiran ralat: ${cleanError}`,
          cleanOrigin ? `URL aplikasi: ${cleanOrigin}` : '',
          `Masa: ${cleanTime}`,
          '',
          'Apa yang saya lakukan sebelum ralat berlaku:',
          '(Sila terangkan langkah ringkas di sini)',
        ]
      : [
          'Hi SiswaBajet team,',
          '',
          'I ran into an unexpected error while using the app:',
          `Error summary: ${cleanError}`,
          cleanOrigin ? `App URL: ${cleanOrigin}` : '',
          `Time: ${cleanTime}`,
          '',
          'What I was doing before it happened:',
          '(Please describe briefly here)',
        ];

  const body = bodyLines.filter((line, idx, arr) => line !== '' || arr[idx - 1] !== '').join('\n');
  return `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

// ---------------- Varied Everyday Money Tips ----------------

export interface MoneyTip {
  id: string;
  topicEn: string;
  topicBm: string;
  textEn: string;
  textBm: string;
}

export const MONEY_TIPS: MoneyTip[] = [
  {
    id: 'tip-groceries',
    topicEn: 'Groceries',
    topicBm: 'Belanja Dapur',
    textEn:
      'Compare unit prices per 100g or 1kg on staples like rice, oil, and detergent—store brands often save 20–30%.',
    textBm:
      'Bandingkan harga per 100g atau 1kg untuk beras, minyak, dan sabun—jenama pasar raya selalunya jimat 20–30%.',
  },
  {
    id: 'tip-cooking',
    topicEn: 'Food & Meals',
    topicBm: 'Makanan',
    textEn:
      'Cooking dinner twice a week or packing lunch can save RM 45–RM 90 a month in food and delivery fees.',
    textBm:
      'Masak dua kali seminggu atau bawa bekal boleh jimat RM 45–RM 90 sebulan berbanding caj penghantaran.',
  },
  {
    id: 'tip-24h',
    topicEn: 'Shopping',
    topicBm: 'Beli-Belah',
    textEn:
      'Wait 24 hours before checking out non-essential online cart items—most impulse wants fade by tomorrow.',
    textBm:
      'Tunggu 24 jam sebelum bayar barang bukan keperluan dalam troli online—keinginan spontan selalunya hilang esoknya.',
  },
  {
    id: 'tip-subs',
    topicEn: 'Subscriptions',
    topicBm: 'Langganan',
    textEn:
      'Audit auto-renewing apps and streaming plans monthly; cancelling one unused RM 15 plan saves RM 180 a year.',
    textBm:
      'Semak langganan automatik setiap bulan; membatalkan satu pelan RM 15 yang jarang dipakai jimat RM 180 setahun.',
  },
  {
    id: 'tip-save-first',
    topicEn: 'Savings',
    topicBm: 'Simpanan',
    textEn:
      'Move your savings amount into a separate tabung the day income arrives instead of waiting for leftovers.',
    textBm:
      'Asingkan jumlah simpanan ke tabung berasingan pada hari duit masuk, jangan tunggu baki hujung bulan.',
  },
  {
    id: 'tip-drinks',
    topicEn: 'Daily Habits',
    topicBm: 'Tabiat Harian',
    textEn:
      'A daily RM 7 iced drink adds up to over RM 200 a month—making it a 2–3x weekly treat frees up real cash.',
    textBm:
      'Minuman RM 7 setiap hari mencecah RM 200+ sebulan—jadikan ia ganjaran 2–3 kali seminggu untuk jimat besar.',
  },
  {
    id: 'tip-cashless',
    topicEn: 'Cashflow',
    topicBm: 'Aliran Tunai',
    textEn:
      'E-wallets and QR scans feel invisible. A quick 60-second look at your Expenses tab every night keeps small taps in check.',
    textBm:
      'Bayaran QR dan e-dompet terasa ringan. Luangkan 60 saat setiap malam semak tab Transaksi supaya belanja kecil terkawal.',
  },
  {
    id: 'tip-transport',
    topicEn: 'Transport',
    topicBm: 'Pengangkutan',
    textEn:
      'Combine nearby errands into a single trip or use monthly transit passes to cut fuel, parking, and e-hailing costs.',
    textBm:
      'Gabungkan urusan berdekatan dalam satu perjalanan atau guna pas pengangkutan bulanan untuk kurangkan kos minyak dan parkir.',
  },
  {
    id: 'tip-utilities',
    topicEn: 'Utilities',
    topicBm: 'Utiliti',
    textEn:
      'Set an AC sleep timer and switch off water heaters when not in use—small habits noticeably trim monthly TNB bills.',
    textBm:
      'Tetapkan pemasa penyaman udara dan tutup suis pemanas air bila tidak digunakan untuk rendahkan bil TNB bulanan.',
  },
  {
    id: 'tip-emergency',
    topicEn: 'Emergency Fund',
    topicBm: 'Dana Kecemasan',
    textEn:
      'Build a starter RM 300–RM 500 emergency cushion first so sudden clinic visits or repairs never break your monthly budget.',
    textBm:
      'Kumpul dana kecemasan asas RM 300–RM 500 dahulu supaya bil klinik atau baiki kerosakan mengejut tidak ganggu bajet.',
  },
  {
    id: 'tip-split',
    topicEn: 'Shared Bills',
    topicBm: 'Bil Kongsi',
    textEn:
      'Log shared groceries, utilities, or meals the same day and settle weekly via DuitNow so small debts stay light.',
    textBm:
      'Rekod barang dapur, bil, atau makan kongsi pada hari yang sama dan selesaikan setiap minggu supaya hutang tidak bertimbun.',
  },
  {
    id: 'tip-nospend',
    topicEn: 'Mindset',
    topicBm: 'Disiplin',
    textEn:
      'Pick 1–2 planned no-spend days each week using food at home—each RM 0 day strengthens your remaining balance.',
    textBm:
      'Pilih 1–2 hari tanpa belanja setiap minggu dengan stok di rumah—setiap hari RM 0 mengukuhkan baki bulanan anda.',
  },
  {
    id: 'tip-weekend',
    topicEn: 'Weekend Plan',
    topicBm: 'Hujung Minggu',
    textEn:
      'Weekends often take 40% of flexible spending. Set a simple weekend cap on Friday night before heading out.',
    textBm:
      'Hujung minggu kerap makan 40% belanja fleksibel. Tetapkan had ringkas pada malam Jumaat sebelum keluar.',
  },
  {
    id: 'tip-health',
    topicEn: 'Everyday Prep',
    topicBm: 'Persediaan',
    textEn:
      'Carry a refillable bottle and keep basic snacks or essentials in your bag to avoid pricey convenience-store markups.',
    textBm:
      'Bawa botol air sendiri dan simpan snek atau keperluan asas dalam beg untuk elak harga mahal kedai serbaneka.',
  },
];

export function getDailyMoneyTipIndex(now: Date = new Date()): number {
  const { year, month, day } = getMalaysiaDateParts(now);
  const seed = year * 372 + month * 31 + day;
  return ((seed % MONEY_TIPS.length) + MONEY_TIPS.length) % MONEY_TIPS.length;
}

export interface SmartMoneyTipResult {
  id?: string;
  topicEn: string;
  topicBm: string;
  textEn: string;
  textBm: string;
  actionTab?: NavTab;
  actionLabelEn?: string;
  actionLabelBm?: string;
}

export function pickSmartMoneyTip(params: {
  now?: Date;
  activeTab?: NavTab;
  topCategoryName?: string | null;
  totalOwed?: number;
  hasSavingsGoals?: boolean;
  remaining?: number;
  rotationStep?: number;
}): SmartMoneyTipResult {
  const now = params.now ?? new Date();
  const { day, dayOfWeek, hour } = getMalaysiaDateParts(now);
  const tipById = (id: string) => MONEY_TIPS.find((tip) => tip.id === id) ?? MONEY_TIPS[0];

  const pool: SmartMoneyTipResult[] = [];
  const seenIds = new Set<string>();
  const addTip = (tip: SmartMoneyTipResult) => {
    const key = tip.id || `${tip.topicEn}::${tip.textEn}`;
    if (seenIds.has(key)) return;
    seenIds.add(key);
    pool.push(tip);
  };

  if ((params.totalOwed ?? 0) > 0) {
    const amt = formatRM(params.totalOwed ?? 0);
    addTip({
      id: 'ctx-split-bills',
      topicEn: 'Shared Bills',
      topicBm: 'Bil Kongsi',
      textEn: `You have ${amt} in unsettled group splits—settling weekly via DuitNow keeps shared balances clear.`,
      textBm: `Masih ada ${amt} bil kongsi belum selesai—selesaikan mingguan melalui DuitNow supaya baki kumpulan teratur.`,
      actionTab: 'groups',
      actionLabelEn: 'View groups',
      actionLabelBm: 'Lihat kumpulan',
    });
    seenIds.add('tip-split');
  }

  const isWeekendWindow = dayOfWeek === 0 || dayOfWeek === 6 || (dayOfWeek === 5 && hour >= 17);
  if (isWeekendWindow) {
    addTip(tipById('tip-weekend'));
  }

  const topCat = params.topCategoryName ? normalizeCategoryName(params.topCategoryName) : '';
  if (topCat === 'Makan') {
    addTip(tipById(day % 2 === 0 ? 'tip-cooking' : 'tip-drinks'));
  } else if (topCat === 'Transport') {
    addTip(tipById('tip-transport'));
  } else if (topCat === 'Utiliti') {
    addTip(tipById('tip-utilities'));
  } else if (topCat === 'Hiburan') {
    addTip(tipById('tip-24h'));
  }

  if (params.hasSavingsGoals === false && (params.remaining ?? 0) > 50) {
    const savingsTip = tipById(day % 2 === 0 ? 'tip-save-first' : 'tip-emergency');
    addTip({
      ...savingsTip,
      actionTab: 'profile',
      actionLabelEn: 'Set a goal',
      actionLabelBm: 'Cipta tabung',
    });
  }

  if (params.activeTab === 'expenses') {
    ['tip-cashless', 'tip-cooking', 'tip-drinks', 'tip-groceries', 'tip-24h', 'tip-nospend'].forEach(
      (id) => addTip(tipById(id)),
    );
  } else if (params.activeTab === 'groups') {
    addTip(tipById('tip-split'));
  } else if (params.activeTab === 'profile') {
    ['tip-save-first', 'tip-emergency', 'tip-subs', 'tip-utilities'].forEach((id) =>
      addTip(tipById(id)),
    );
  }

  const startIdx = getDailyMoneyTipIndex(now);
  for (let offset = 0; offset < MONEY_TIPS.length; offset += 1) {
    const candidate = MONEY_TIPS[(startIdx + offset) % MONEY_TIPS.length];
    addTip(candidate);
  }

  const rawStep = Number.isFinite(params.rotationStep) ? Math.floor(params.rotationStep!) : 0;
  const idx = ((rawStep % pool.length) + pool.length) % pool.length;
  return pool[idx];
}



