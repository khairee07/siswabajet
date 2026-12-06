export type Language = 'en' | 'bm';

export type NavTab = 'dashboard' | 'expenses' | 'groups' | 'insights' | 'profile';

export type ExpenseCategory = 'Food & Drink' | 'Groceries' | 'Transport' | 'Utilities';

export type PaymentMethod = 'DuitNow QR' | 'TNG eWallet' | 'Cash' | 'Debit Card';

export interface UserProfile {
  name: string;
  firstName: string;
  email: string;
  campus: string;
  paydayDay: number;
  isGuest?: boolean;
}

export interface Expense {
  id: string;
  description: string;
  amount: number;
  category: ExpenseCategory;
  paymentMethod: PaymentMethod;
  dateLabel: string;
  isToday: boolean;
  isOneOff: boolean;
  groupTag?: string;
  createdAt: number;
}

export interface IncomeSource {
  id: string;
  name: string;
  monthlyAmount: number;
  icon: string;
  isSemesterSmoothed?: boolean;
  semesterTotal?: number;
  semesterMonths?: number;
}

export interface FixedCommitment {
  id: string;
  name: string;
  amount: number;
  icon: string;
  iconColorClass: string;
}

export interface Housemate {
  id: string;
  name: string;
  initials: string;
  phone: string;
  avatarClass: string;
}

export interface GroupSettlement {
  id: string;
  groupId: string;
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

export interface AppState {
  isAuthenticated: boolean;
  lang: Language;
  user: UserProfile;
  expenses: Expense[];
  incomeSources: IncomeSource[];
  commitments: FixedCommitment[];
  savingsGoal: number;
  savedThisMonth: number;
  groups: SplitGroup[];
  activeGroupId: string;
  settlements: GroupSettlement[];
  aiTips: AiInsightTip[];
  monthlyTrendHistory: Array<{ month: string; amount: number }>;
}
