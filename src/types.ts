export type Language = 'en' | 'bm';

export type ThemeMode = 'light' | 'dark';

export type BudgetCycleMode = 'calendar' | 'payday';

export type NavTab = 'dashboard' | 'expenses' | 'groups' | 'debts' | 'insights' | 'profile';

export type ExpenseCategory = string;

export type PaymentMethod =
  | 'Cash'
  | 'DuitNow'
  | 'TNG eWallet'
  | 'Card'
  | 'Bank'
  | 'DuitNow QR'
  | 'Debit Card';

export type IncomeSourceType =
  | 'allowance'
  | 'ptptn'
  | 'jpa'
  | 'mara'
  | 'part_time'
  | 'other';

export interface ReminderPreferences {
  budget80: boolean;
  overDailyLimit: boolean;
  monthEnd3Days: boolean;
  unpaidSplitBill: boolean;
  recurringTomorrow: boolean;
}

export interface CategoryBudget {
  id: string;
  name: string;
  nameBm?: string;
  icon: string;
  color: string;
  monthlyBudget: number;
  isDefault: boolean;
  order: number;
}

export interface UserProfile {
  name: string;
  firstName: string;
  email: string;
  campus: string;
  paydayDay: number;
  budgetCycleMode: BudgetCycleMode;
  monthlyAllowance: number;
  carryOverEnabled: boolean;
  budgetLimitsEnabled: boolean;
  dailySafeToSpendEnabled: boolean;
  onboardingCompleted: boolean;
  theme: ThemeMode;
  reminderPrefs: ReminderPreferences;
  isGuest?: boolean;
  avatarUrl?: string;
  weeklyBudgetTarget?: number;
  budgetAlertThresholdPct?: number;
  activeSemesterId?: string;
}

export interface Expense {
  id: string;
  description: string;
  amount: number;
  category: ExpenseCategory;
  paymentMethod: PaymentMethod;
  dateLabel: string;
  dateMs: number;
  dateKey: string; // YYYY-MM-DD in Asia/Kuala_Lumpur
  monthKey: string; // YYYY-MM in Asia/Kuala_Lumpur
  isToday: boolean;
  isOneOff: boolean;
  groupTag?: string;
  notes?: string;
  recurringId?: string;
  createdAt: number;
}

export interface IncomeSource {
  id: string;
  name: string;
  monthlyAmount: number;
  sourceType: IncomeSourceType;
  icon: string;
  isRecurring: boolean;
  isSemesterSmoothed?: boolean;
  semesterTotal?: number;
  semesterMonths?: number;
  dateMs: number;
  dateKey: string;
  monthKey: string; // YYYY-MM or 'recurring'
}

export interface FixedCommitment {
  id: string;
  name: string;
  amount: number;
  icon: string;
  iconColorClass: string;
}

export interface RecurringTransaction {
  id: string;
  kind: 'expense' | 'income';
  title: string;
  amount: number;
  category: string;
  paymentMethod: PaymentMethod;
  frequency: 'weekly' | 'monthly';
  dayOfMonth: number; // 1..31
  dayOfWeek: number; // 0..6 (Sun..Sat)
  nextDueDateKey: string; // YYYY-MM-DD
  lastGeneratedDateKey: string;
  active: boolean;
}

export interface SavingsGoal {
  id: string;
  title: string;
  targetAmount: number;
  currentAmount: number;
  targetDateKey: string; // YYYY-MM-DD or ''
  icon: string;
}

export interface Housemate {
  id: string;
  name: string;
  initials: string;
  phone: string;
  avatarClass: string;
}

export interface GroupBill {
  id: string;
  groupId: string;
  title: string;
  subtotal: number;
  serviceCharge: number;
  sst: number;
  total: number;
  payerMemberId: string;
  payerName: string;
  splitMethod: string;
  dateMs: number;
  dateKey: string;
  monthKey: string;
}

export interface GroupSettlement {
  id: string;
  groupId: string;
  billId?: string;
  fromMemberId: string;
  fromName: string;
  fromInitials: string;
  toMemberId: string;
  toName: string;
  toInitials: string;
  description: string;
  amount: number;
  duitNowPhone: string;
  status: 'action_needed' | 'pending_confirmation' | 'settled';
  paidVia?: string;
  updatedLabel?: string;
  dateMs?: number;
  dateKey?: string;
  monthKey?: string;
}

export interface SplitGroup {
  id: string;
  name: string;
  location: string;
  monthlyPool: number;
  members: Housemate[];
}

export interface AiInsightTip {
  icon: string;
  badge: string;
  badgeTone: 'success' | 'warning' | 'primary';
  title: string;
  description: string;
}

export interface AppAlert {
  id: string;
  tone: 'warning' | 'danger' | 'info';
  title: string;
  message: string;
  actionTab?: NavTab;
}

export interface SemesterPlan {
  id: string;
  name: string;
  startDateKey: string; // YYYY-MM-DD
  endDateKey: string; // YYYY-MM-DD
  budgetAmount: number;
  notes: string;
  isActive: boolean;
  createdAtMs: number;
}

export type AcademicReminderCategory =
  | 'tuition'
  | 'hostel'
  | 'registration'
  | 'bill'
  | 'book'
  | 'other';

export interface AcademicReminder {
  id: string;
  title: string;
  category: AcademicReminderCategory;
  amount: number;
  dueDateKey: string; // YYYY-MM-DD
  notes: string;
  status: 'pending' | 'completed';
  linkedDebtId?: string;
  createdAtMs: number;
}

export interface AppState {
  isAuthenticated: boolean;
  profileLoaded: boolean;
  lang: Language;
  user: UserProfile;
  categories: CategoryBudget[];
  expenses: Expense[];
  incomeSources: IncomeSource[];
  commitments: FixedCommitment[];
  recurringItems: RecurringTransaction[];
  savingsGoals: SavingsGoal[];
  semesters: SemesterPlan[];
  academicReminders: AcademicReminder[];
  savingsGoal: number;
  savedThisMonth: number;
  groups: SplitGroup[];
  activeGroupId: string;
  groupBills: GroupBill[];
  settlements: GroupSettlement[];
  aiTips: AiInsightTip[];
  monthlyTrendHistory: Array<{ month: string; amount: number }>;
}
