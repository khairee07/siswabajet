import type { AppState, ExpenseCategory, Language } from './types';

export const STORAGE_KEY = 'siswabajet_prefs_v2';

export const EMPTY_STATE: AppState = {
  isAuthenticated: false,
  lang: 'en',
  user: {
    name: 'Siswa User',
    firstName: 'Siswa',
    email: '',
    campus: 'UiTM Shah Alam',
    paydayDay: 1,
    isGuest: false,
  },
  expenses: [],
  incomeSources: [],
  commitments: [],
  savingsGoal: 0,
  savedThisMonth: 0,
  groups: [],
  activeGroupId: '',
  settlements: [],
  aiTips: [],
  monthlyTrendHistory: [],
};

export const INITIAL_STATE: AppState = {
  isAuthenticated: false,
  lang: 'en',
  user: {
    name: 'Amirul Zulkifli',
    firstName: 'Amirul',
    email: 'amirul@uitm.edu.my',
    campus: 'UiTM Shah Alam',
    paydayDay: 1,
    isGuest: false,
  },
  expenses: [
    {
      id: 'exp-1',
      description: 'Breakfast · College Cafe',
      amount: 5.0,
      category: 'Food & Drink',
      paymentMethod: 'DuitNow QR',
      dateLabel: 'Today, 8:30 AM',
      isToday: true,
      isOneOff: false,
      createdAt: Date.now() - 1000 * 60 * 60 * 2,
    },
    {
      id: 'exp-2',
      description: 'Split: Groceries',
      amount: 21.92,
      category: 'Groceries',
      paymentMethod: 'TNG eWallet',
      dateLabel: 'Yesterday · Housemates',
      isToday: false,
      isOneOff: false,
      groupTag: 'Housemates',
      createdAt: Date.now() - 1000 * 60 * 60 * 24,
    },
    {
      id: 'exp-3',
      description: 'Nasi Kandar Pelita',
      amount: 16.4,
      category: 'Food & Drink',
      paymentMethod: 'DuitNow QR',
      dateLabel: '2 days ago · Dinner',
      isToday: false,
      isOneOff: false,
      createdAt: Date.now() - 1000 * 60 * 60 * 48,
    },
    {
      id: 'exp-4',
      description: '99 Speedmart Essentials',
      amount: 21.43,
      category: 'Groceries',
      paymentMethod: 'TNG eWallet',
      dateLabel: '3 days ago · Household',
      isToday: false,
      isOneOff: false,
      createdAt: Date.now() - 1000 * 60 * 60 * 72,
    },
    {
      id: 'exp-5',
      description: 'Grab to Komuter Padang Jawa',
      amount: 14.01,
      category: 'Transport',
      paymentMethod: 'TNG eWallet',
      dateLabel: '4 days ago · Campus',
      isToday: false,
      isOneOff: false,
      createdAt: Date.now() - 1000 * 60 * 60 * 96,
    },
    {
      id: 'exp-6',
      description: 'Prepaid Data Add-on',
      amount: 12.0,
      category: 'Utilities',
      paymentMethod: 'DuitNow QR',
      dateLabel: '5 days ago · Mobile',
      isToday: false,
      isOneOff: false,
      createdAt: Date.now() - 1000 * 60 * 60 * 120,
    },
    {
      id: 'exp-7',
      description: 'Zus Coffee Caramel Macchiato',
      amount: 12.9,
      category: 'Food & Drink',
      paymentMethod: 'TNG eWallet',
      dateLabel: '6 days ago · Study Session',
      isToday: false,
      isOneOff: false,
      createdAt: Date.now() - 1000 * 60 * 60 * 144,
    },
    {
      id: 'exp-8',
      description: 'RapidKL & KTM Top-up',
      amount: 12.0,
      category: 'Transport',
      paymentMethod: 'Cash',
      dateLabel: '7 days ago · Transit',
      isToday: false,
      isOneOff: false,
      createdAt: Date.now() - 1000 * 60 * 60 * 168,
    },
    {
      id: 'exp-9',
      description: 'Ayam Penyet Medan Selera',
      amount: 11.5,
      category: 'Food & Drink',
      paymentMethod: 'DuitNow QR',
      dateLabel: '8 days ago · Lunch',
      isToday: false,
      isOneOff: false,
      createdAt: Date.now() - 1000 * 60 * 60 * 192,
    },
    {
      id: 'exp-10',
      description: 'Coin Laundry Seksyen 7',
      amount: 8.81,
      category: 'Utilities',
      paymentMethod: 'Cash',
      dateLabel: '9 days ago · Laundry',
      isToday: false,
      isOneOff: false,
      createdAt: Date.now() - 1000 * 60 * 60 * 216,
    },
    {
      id: 'exp-11',
      description: 'Campus Cafeteria & Mamak Meals',
      amount: 37.43,
      category: 'Food & Drink',
      paymentMethod: 'Cash',
      dateLabel: '10 days ago · Meals',
      isToday: false,
      isOneOff: false,
      createdAt: Date.now() - 1000 * 60 * 60 * 240,
    },
  ],
  incomeSources: [
    {
      id: 'inc-1',
      name: 'PTPTN Living Allowance',
      monthlyAmount: 600.0,
      icon: 'school',
      isSemesterSmoothed: true,
      semesterTotal: 2400,
      semesterMonths: 4,
    },
    {
      id: 'inc-2',
      name: 'Family Allowance',
      monthlyAmount: 400.0,
      icon: 'family_restroom',
      isSemesterSmoothed: false,
    },
  ],
  commitments: [
    {
      id: 'com-1',
      name: 'House Rent Seksyen 7',
      amount: 350.0,
      icon: 'home_work',
      iconColorClass: 'text-primary',
    },
    {
      id: 'com-2',
      name: 'TNB & Air Selangor',
      amount: 60.0,
      icon: 'bolt',
      iconColorClass: 'text-warning',
    },
    {
      id: 'com-3',
      name: 'Unifi & Mobile',
      amount: 90.0,
      icon: 'wifi',
      iconColorClass: 'text-primary',
    },
  ],
  savingsGoal: 100.0,
  savedThisMonth: 75.0,
  groups: [
    {
      id: 'grp-seksyen7',
      name: 'Seksyen 7 House',
      location: '4 housemates · Shah Alam',
      monthlyPool: 640.0,
      members: [
        {
          id: 'm-aiman',
          name: 'Aiman',
          initials: 'A',
          phone: '013-982 1140',
          avatarClass: 'bg-primary text-on-primary',
        },
        {
          id: 'm-aisyah',
          name: 'Aisyah',
          initials: 'A',
          phone: '019-441 7721',
          avatarClass: 'bg-primary-fixed text-on-primary-fixed-variant',
        },
        {
          id: 'm-weijie',
          name: 'Wei Jie',
          initials: 'WJ',
          phone: '012-345 6789',
          avatarClass: 'bg-tertiary-fixed text-on-tertiary-fixed-variant',
        },
        {
          id: 'm-danial',
          name: 'Danial',
          initials: 'D',
          phone: '017-650 3389',
          avatarClass: 'bg-surface-container-high text-on-surface',
        },
      ],
    },
    {
      id: 'grp-fyp',
      name: 'FYP Lab Squad',
      location: '3 coursemates · FSKM',
      monthlyPool: 180.0,
      members: [
        {
          id: 'm-aiman',
          name: 'Aiman',
          initials: 'A',
          phone: '013-982 1140',
          avatarClass: 'bg-primary text-on-primary',
        },
        {
          id: 'm-weijie',
          name: 'Wei Jie',
          initials: 'WJ',
          phone: '012-345 6789',
          avatarClass: 'bg-tertiary-fixed text-on-tertiary-fixed-variant',
        },
        {
          id: 'm-aisyah',
          name: 'Aisyah',
          initials: 'A',
          phone: '019-441 7721',
          avatarClass: 'bg-primary-fixed text-on-primary-fixed-variant',
        },
      ],
    },
  ],
  activeGroupId: 'grp-seksyen7',
  settlements: [
    {
      id: 'set-1',
      groupId: 'grp-seksyen7',
      fromMemberId: 'you',
      fromName: 'You',
      fromInitials: 'You',
      toMemberId: 'm-weijie',
      toName: 'Wei Jie',
      toInitials: 'WJ',
      description: 'Utilities & WiFi split',
      amount: 85.27,
      duitNowPhone: '012-345 6789',
      status: 'action_needed',
    },
    {
      id: 'set-2',
      groupId: 'grp-seksyen7',
      fromMemberId: 'm-aiman',
      fromName: 'Aiman',
      fromInitials: 'AM',
      toMemberId: 'm-weijie',
      toName: 'Wei Jie',
      toInitials: 'WJ',
      description: 'Groceries & cleaning',
      amount: 50.0,
      duitNowPhone: '012-345 6789',
      status: 'pending_confirmation',
      paidVia: 'Paid via DuitNow · Today',
    },
  ],
  aiTips: [
    {
      icon: 'skillet',
      badge: '+RM 65/mo',
      badgeTone: 'success',
      title: 'Cook with housemates',
      description:
        'Sharing 3 dinner meals a week at your kolej/rumah sewa saves ~RM 65/month compared to Mamak delivery.',
    },
    {
      icon: 'directions_car',
      badge: '+18%',
      badgeTone: 'warning',
      title: 'Weekend Grab rides up 18%',
      description:
        'Try splitting rides with coursemates or taking the campus shuttle on Saturdays to keep transport under RM 30.',
    },
    {
      icon: 'savings',
      badge: 'RM 100 Goal',
      badgeTone: 'success',
      title: 'On track for RM 100 savings',
      description:
        "Mantap! At your current pace, you'll hit your RM 100 tabung goal 4 days before month-end.",
    },
  ],
  monthlyTrendHistory: [],
};

export function loadPreferredLang(): Language {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return 'en';
    const parsed = JSON.parse(raw) as { lang?: Language };
    return parsed.lang === 'bm' ? 'bm' : 'en';
  } catch {
    return 'en';
  }
}

export function savePreferredLang(lang: Language): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ lang }));
  } catch {
    // Ignore storage quota errors
  }
}

export function formatRM(value: number): string {
  return `RM ${value.toLocaleString('en-MY', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function getPaydayCycleInfo(paydayDay = 1) {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  const today = now.getDate();

  const safePayday = Math.max(1, Math.min(28, Math.round(paydayDay || 1)));

  let cycleStart: Date;
  let cycleEnd: Date;

  if (today >= safePayday) {
    cycleStart = new Date(year, month, safePayday);
    cycleEnd = new Date(year, month + 1, safePayday);
  } else {
    cycleStart = new Date(year, month - 1, safePayday);
    cycleEnd = new Date(year, month, safePayday);
  }

  const msPerDay = 1000 * 60 * 60 * 24;
  const totalDays = Math.max(1, Math.round((cycleEnd.getTime() - cycleStart.getTime()) / msPerDay));
  const todayMid = new Date(year, month, today);
  const elapsedDays = Math.max(
    1,
    Math.round((todayMid.getTime() - cycleStart.getTime()) / msPerDay) + 1,
  );
  const daysLeft = Math.max(1, totalDays - elapsedDays + 1);
  const monthProgressPct = Math.max(1, Math.min(100, Math.round((elapsedDays / totalDays) * 100)));

  return {
    daysLeft,
    monthProgressPct,
    totalDays,
    safePayday,
  };
}

export function getDynamicGreeting(lang: Language): string {
  const hour = new Date().getHours();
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
  return new Intl.DateTimeFormat(lang === 'bm' ? 'ms-MY' : 'en-MY', {
    month: 'long',
    year: 'numeric',
  }).format(new Date());
}

export function getShortMonth(lang: Language, offsetMonths = 0): string {
  const d = new Date();
  d.setMonth(d.getMonth() + offsetMonths);
  return new Intl.DateTimeFormat(lang === 'bm' ? 'ms-MY' : 'en-MY', {
    month: 'short',
  }).format(d);
}

export function computeMetrics(state: AppState) {
  const totalIncome = state.incomeSources.reduce((acc, s) => acc + s.monthlyAmount, 0);
  const totalCommitments = state.commitments.reduce((acc, c) => acc + c.amount, 0);
  const totalSpent = state.expenses.reduce((acc, e) => acc + e.amount, 0);
  const nonOneOffSpent = state.expenses.reduce((acc, e) => acc + (e.isOneOff ? 0 : e.amount), 0);
  const spentToday = state.expenses.reduce(
    (acc, e) => acc + (e.isToday && !e.isOneOff ? e.amount : 0),
    0,
  );

  const remaining = Math.max(0, totalIncome - totalCommitments - state.savingsGoal - totalSpent);
  const netFreeToSpend = Math.max(0, totalIncome - totalCommitments - state.savingsGoal);
  const { daysLeft, monthProgressPct } = getPaydayCycleInfo(state.user.paydayDay);

  const remainingForDaily = Math.max(
    0,
    totalIncome - totalCommitments - state.savingsGoal - nonOneOffSpent,
  );
  const dailySafeToSpend = totalIncome > 0 ? (remainingForDaily + spentToday) / daysLeft : 0;
  const leftToday = dailySafeToSpend - spentToday;

  const categoryTotals: Record<ExpenseCategory, number> = {
    'Food & Drink': 0,
    Groceries: 0,
    Transport: 0,
    Utilities: 0,
  };
  for (const exp of state.expenses) {
    categoryTotals[exp.category] = (categoryTotals[exp.category] ?? 0) + exp.amount;
  }

  const totalOwed = state.settlements
    .filter((s) => s.status !== 'settled')
    .reduce((acc, s) => acc + s.amount, 0);

  const activeSettlementsCount = state.settlements.filter((s) => s.status !== 'settled').length;

  return {
    totalIncome,
    totalCommitments,
    totalSpent,
    spentToday,
    remaining,
    netFreeToSpend,
    daysLeft,
    monthProgressPct,
    dailySafeToSpend,
    leftToday,
    categoryTotals,
    totalOwed,
    activeSettlementsCount,
  };
}
