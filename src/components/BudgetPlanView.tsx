import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  BellRing,
  CalendarClock,
  Camera,
  Check,
  CheckCircle2,
  ChevronRight,
  Coins,
  Compass,
  Download,
  Edit3,
  FileJson,
  FileSpreadsheet,
  FileText,
  Globe,
  GraduationCap,
  Loader2,
  LogOut,
  Mail,
  Plus,
  Repeat,
  ShieldCheck,
  SlidersHorizontal,
  Tag,
  Target,
  Trash2,
  User,
  Wallet,
  X,
} from 'lucide-react';
import { t, translateCategory } from '../i18n';
import { fileToAvatarDataUrl } from '../imageUtils';
import {
  addDaysToDateKey,
  computeNextMonthlyDateKey,
  dateKeyToMs,
  exportExpensesToCsv,
  exportExpensesToXlsx,
  formatCampusName,
  formatCycleLabel,
  formatRM,
  formatShortDate,
  getCycleKeyForDate,
  getMalaysiaDateParts,
  PAYMENT_METHODS,
  sanitizeDecimalDraft,
  STUDENT_CATEGORY_PRESETS,
  SUPPORT_EMAIL,
  validateAmountInput,
} from '../store';
import type {
  AcademicReminder,
  AcademicReminderCategory,
  BudgetCycleMode,
  CategoryBudget,
  Expense,
  FixedCommitment,
  IncomeSource,
  IncomeSourceType,
  Language,
  PaymentMethod,
  RecurringTransaction,
  ReminderPreferences,
  SavingsGoal,
  SemesterPlan,
  ThemeMode,
  UserProfile,
} from '../types';
import { CATEGORY_ICON_OPTIONS, CategoryIcon } from './CategoryIcon';
import { LegalDocsView, type LegalTab } from './LegalDocsView';
import { useAndroidBackHandler } from '../utils/androidBack';

export type BudgetPlanExternalIntent = {
  tab?: 'budget' | 'categories' | 'account';
  modal?: 'goal' | 'reminder' | 'semester';
  nonce: number;
};

interface BudgetPlanViewProps {
  lang: Language;
  theme: ThemeMode;
  user: UserProfile;
  categories: CategoryBudget[];
  expenses: Expense[];
  incomeSources: IncomeSource[];
  commitments: FixedCommitment[];
  recurringItems: RecurringTransaction[];
  savingsGoals: SavingsGoal[];
  semesters?: SemesterPlan[];
  academicReminders?: AcademicReminder[];
  externalIntent?: BudgetPlanExternalIntent | null;
  onClearExternalIntent?: () => void;
  onOpenPhotoViewer?: () => void;
  totalIncome: number;
  totalCommitments: number;
  netFreeToSpend: number;
  onToggleLang: () => void;
  onToggleTheme: () => void;
  onToggleCarryOver: (enabled: boolean) => void;
  onToggleBudgetLimits: (enabled: boolean) => void;
  onToggleDailySafeToSpend: (enabled: boolean) => void;
  onUpdateBudgetCycle: (mode: BudgetCycleMode, paydayDay?: number) => void;
  onUpdateBudgetSettings?: (patch: {
    weeklyBudgetTarget?: number;
    budgetAlertThresholdPct?: number;
  }) => void;
  onUpdateReminderPrefs: (prefs: ReminderPreferences) => void;
  onAddIncome: (source: Omit<IncomeSource, 'id'>) => void;
  onDeleteIncome: (id: string) => void;
  onSaveCategory: (cat: CategoryBudget, isNew: boolean) => void;
  onDeleteCategory: (id: string) => void;
  onUpdateCommitments: (next: FixedCommitment[]) => void;
  onSaveRecurring: (item: RecurringTransaction, isNew: boolean) => void;
  onDeleteRecurring: (id: string) => void;
  onSaveSavingsGoal: (goal: SavingsGoal, isNew: boolean) => void;
  onDeleteSavingsGoal: (id: string) => void;
  onSaveSemester?: (semester: SemesterPlan, isNew: boolean) => void;
  onSetActiveSemester?: (semesterId: string) => void;
  onDeleteSemester?: (semesterId: string) => void;
  onSaveReminder?: (reminder: AcademicReminder, isNew: boolean) => void;
  onDeleteReminder?: (reminderId: string) => void;
  onUpdateProfile: (patch: {
    name: string;
    firstName: string;
    campus: string;
    paydayDay: number;
    monthlyAllowance: number;
    carryOverEnabled: boolean;
  }) => void;
  onUpdateAvatar: (avatarUrl: string) => Promise<void>;
  onDownloadAllData: () => void;
  onStartGuidedTour: () => void;
  onDeleteAccount: () => Promise<void>;
  onSignOut: () => void;
  onShowToast?: (msg: string) => void;
}

type SettingsTab = 'budget' | 'categories' | 'account';

const ALERT_THRESHOLD_OPTIONS = [70, 75, 80, 85, 90] as const;

const REMINDER_CATEGORY_LABELS: Record<
  AcademicReminderCategory,
  { en: string; bm: string }
> = {
  tuition: { en: 'Tuition Fee', bm: 'Yuran Pengajian' },
  hostel: { en: 'Hostel / College', bm: 'Kolej Kediaman' },
  registration: { en: 'Registration', bm: 'Pendaftaran' },
  bill: { en: 'Bill / Utilities', bm: 'Bil / Utiliti' },
  book: { en: 'Books / Supplies', bm: 'Buku / Alat Tulis' },
  other: { en: 'Other', bm: 'Lain-lain' },
};

const COLOR_SWATCHES = ['#00685f', '#008378', '#fea619', '#924628', '#2563eb', '#7c3aed', '#e11d48', '#475569'];

const SwitchRow: React.FC<{
  id: string;
  label: string;
  description?: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}> = ({ id, label, description, checked, onChange }) => (
  <div className="min-h-[52px] py-3 flex items-center justify-between gap-4">
    <label htmlFor={id} className="min-w-0 flex-1 cursor-pointer select-none">
      <span className="block text-sm font-semibold text-on-surface leading-snug">{label}</span>
      {description && (
        <span className="block text-xs text-on-surface-variant leading-relaxed mt-0.5">
          {description}
        </span>
      )}
    </label>
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
        checked
          ? 'bg-primary border-primary'
          : 'bg-surface-container-high border-outline-variant/60'
      }`}
    >
      <span
        className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition-transform ${
          checked ? 'translate-x-6' : 'translate-x-1'
        }`}
      />
    </button>
  </div>
);

export const BudgetPlanView: React.FC<BudgetPlanViewProps> = ({
  lang,
  theme,
  user,
  categories,
  expenses,
  incomeSources,
  commitments,
  recurringItems,
  savingsGoals,
  semesters = [],
  academicReminders = [],
  externalIntent = null,
  onClearExternalIntent,
  onOpenPhotoViewer,
  totalIncome,
  totalCommitments,
  netFreeToSpend,
  onToggleLang,
  onToggleTheme,
  onToggleCarryOver,
  onToggleBudgetLimits,
  onToggleDailySafeToSpend,
  onUpdateBudgetCycle,
  onUpdateBudgetSettings,
  onUpdateReminderPrefs,
  onAddIncome,
  onDeleteIncome,
  onSaveCategory,
  onDeleteCategory,
  onUpdateCommitments,
  onSaveRecurring,
  onDeleteRecurring,
  onSaveSavingsGoal,
  onDeleteSavingsGoal,
  onSaveSemester,
  onSetActiveSemester,
  onDeleteSemester,
  onSaveReminder,
  onDeleteReminder,
  onUpdateProfile,
  onUpdateAvatar,
  onDownloadAllData,
  onStartGuidedTour,
  onDeleteAccount,
  onSignOut,
  onShowToast,
}) => {
  const today = getMalaysiaDateParts();
  const budgetLimitsEnabled = user.budgetLimitsEnabled !== false;
  const dailySafeToSpendEnabled = user.dailySafeToSpendEnabled !== false;
  const thresholdPct = user.budgetAlertThresholdPct ?? 80;
  const displayCampus = formatCampusName(user.campus) || 'UiTM Kota Kinabalu';
  const avatarInputRef = useRef<HTMLInputElement | null>(null);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [avatarError, setAvatarError] = useState<string | null>(null);

  const [settingsTab, setSettingsTab] = useState<SettingsTab>('budget');

  // Weekly Spending Target draft
  const [weeklyTargetDraft, setWeeklyTargetDraft] = useState(
    user.weeklyBudgetTarget && user.weeklyBudgetTarget > 0 ? user.weeklyBudgetTarget.toFixed(2) : '',
  );
  const [weeklyTargetError, setWeeklyTargetError] = useState<string | null>(null);
  useEffect(() => {
    setWeeklyTargetDraft(
      user.weeklyBudgetTarget && user.weeklyBudgetTarget > 0
        ? user.weeklyBudgetTarget.toFixed(2)
        : '',
    );
  }, [user.weeklyBudgetTarget]);

  // Add Income modal (amount starts empty)
  const [addIncomeOpen, setAddIncomeOpen] = useState(false);
  const [incName, setIncName] = useState('');
  const [incAmount, setIncAmount] = useState('');
  const [incType, setIncType] = useState<IncomeSourceType>('allowance');
  const [incRecurring, setIncRecurring] = useState(true);
  const [incSmoothed, setIncSmoothed] = useState(false);
  const [incSemMonths, setIncSemMonths] = useState('4');
  const [incDateKey, setIncDateKey] = useState(today.dateKey);
  const [incError, setIncError] = useState<string | null>(null);

  // Category modal (add or edit budget)
  const [catModalOpen, setCatModalOpen] = useState(false);
  const [editingCat, setEditingCat] = useState<CategoryBudget | null>(null);
  const [catName, setCatName] = useState('');
  const [catBudget, setCatBudget] = useState('');
  const [catIcon, setCatIcon] = useState<string>('tag');
  const [catColor, setCatColor] = useState('#00685f');
  const [catError, setCatError] = useState<string | null>(null);

  // Commitments modal
  const [editCommitmentsOpen, setEditCommitmentsOpen] = useState(false);
  const [draftCommitments, setDraftCommitments] = useState<FixedCommitment[]>(commitments);
  const [newComName, setNewComName] = useState('');
  const [newComAmount, setNewComAmount] = useState('');

  // Recurring Transactions modal
  const [recModalOpen, setRecModalOpen] = useState(false);
  const [recKind, setRecKind] = useState<'expense' | 'income'>('expense');
  const [recTitle, setRecTitle] = useState('');
  const [recAmount, setRecAmount] = useState('');
  const [recCat, setRecCat] = useState(categories[0]?.name || 'Sewa');
  const [recPm, setRecPm] = useState<PaymentMethod>('Bank');
  const [recFreq, setRecFreq] = useState<'weekly' | 'monthly'>('monthly');
  const [recNextDate, setRecNextDate] = useState(today.dateKey);
  const [recError, setRecError] = useState<string | null>(null);

  // Savings Goals modal (create + top-up)
  const [goalModalOpen, setGoalModalOpen] = useState(false);
  const [goalTitle, setGoalTitle] = useState('');
  const [goalTarget, setGoalTarget] = useState('');
  const [goalDate, setGoalDate] = useState('');
  const [goalError, setGoalError] = useState<string | null>(null);

  const [topUpGoal, setTopUpGoal] = useState<SavingsGoal | null>(null);
  const [topUpAmount, setTopUpAmount] = useState('');
  const [topUpError, setTopUpError] = useState<string | null>(null);

  // Semester Plan modal
  const [semModalOpen, setSemModalOpen] = useState(false);
  const [editingSem, setEditingSem] = useState<SemesterPlan | null>(null);
  const [semName, setSemName] = useState('');
  const [semStartDate, setSemStartDate] = useState(today.dateKey);
  const [semEndDate, setSemEndDate] = useState(addDaysToDateKey(today.dateKey, 120));
  const [semBudget, setSemBudget] = useState('');
  const [semNotes, setSemNotes] = useState('');
  const [semMakeActive, setSemMakeActive] = useState(true);
  const [semError, setSemError] = useState<string | null>(null);

  // Academic & Bill Reminder modal
  const [remModalOpen, setRemModalOpen] = useState(false);
  const [editingRem, setEditingRem] = useState<AcademicReminder | null>(null);
  const [remTitle, setRemTitle] = useState('');
  const [remCategory, setRemCategory] = useState<AcademicReminderCategory>('tuition');
  const [remDueDate, setRemDueDate] = useState(addDaysToDateKey(today.dateKey, 7));
  const [remAmount, setRemAmount] = useState('');
  const [remNotes, setRemNotes] = useState('');
  const [remError, setRemError] = useState<string | null>(null);
  const [notifPermission, setNotifPermission] = useState<NotificationPermission | 'unsupported'>(() =>
    typeof window !== 'undefined' && 'Notification' in window ? Notification.permission : 'unsupported',
  );

  // Profile modal
  const [editProfileOpen, setEditProfileOpen] = useState(false);
  const [draftName, setDraftName] = useState(user.name);
  const [draftCampus, setDraftCampus] = useState(user.campus);
  const [draftPayday, setDraftPayday] = useState(String(user.paydayDay || 1));
  const [draftAllowance, setDraftAllowance] = useState(
    user.monthlyAllowance > 0 ? user.monthlyAllowance.toFixed(2) : '',
  );
  const [draftCarryOver, setDraftCarryOver] = useState(user.carryOverEnabled);

  // Delete Account confirmation, Legal modal & Data & Help feedback
  const [deleteAcctOpen, setDeleteAcctOpen] = useState(false);
  const [deletingAcct, setDeletingAcct] = useState(false);
  const [deleteAcctError, setDeleteAcctError] = useState<string | null>(null);
  const [legalTabOpen, setLegalTabOpen] = useState<LegalTab | null>(null);
  const [completedExport, setCompletedExport] = useState<'xlsx' | 'csv' | 'json' | null>(null);

  useAndroidBackHandler(addIncomeOpen, () => {
    setAddIncomeOpen(false);
    return true;
  });
  useAndroidBackHandler(catModalOpen, () => {
    setCatModalOpen(false);
    return true;
  });
  useAndroidBackHandler(editCommitmentsOpen, () => {
    setEditCommitmentsOpen(false);
    return true;
  });
  useAndroidBackHandler(recModalOpen, () => {
    setRecModalOpen(false);
    return true;
  });
  useAndroidBackHandler(goalModalOpen, () => {
    setGoalModalOpen(false);
    return true;
  });
  useAndroidBackHandler(Boolean(topUpGoal), () => {
    setTopUpGoal(null);
    return true;
  });
  useAndroidBackHandler(semModalOpen, () => {
    setSemModalOpen(false);
    return true;
  });
  useAndroidBackHandler(remModalOpen, () => {
    setRemModalOpen(false);
    return true;
  });
  useAndroidBackHandler(editProfileOpen, () => {
    setEditProfileOpen(false);
    return true;
  });
  useAndroidBackHandler(deleteAcctOpen, () => {
    if (!deletingAcct) setDeleteAcctOpen(false);
    return true;
  });
  useAndroidBackHandler(Boolean(legalTabOpen), () => {
    setLegalTabOpen(null);
    return true;
  });

  useEffect(() => {
    if (!externalIntent) return;
    if (externalIntent.tab) setSettingsTab(externalIntent.tab);
    if (externalIntent.modal === 'goal') {
      setGoalTitle('');
      setGoalTarget('');
      setGoalDate('');
      setGoalError(null);
      setGoalModalOpen(true);
    } else if (externalIntent.modal === 'reminder') {
      setEditingRem(null);
      setRemTitle('');
      setRemCategory('tuition');
      setRemDueDate(addDaysToDateKey(today.dateKey, 7));
      setRemAmount('');
      setRemNotes('');
      setRemError(null);
      setRemModalOpen(true);
    } else if (externalIntent.modal === 'semester') {
      setEditingSem(null);
      setSemName('');
      setSemStartDate(today.dateKey);
      setSemEndDate(addDaysToDateKey(today.dateKey, 120));
      setSemBudget('');
      setSemNotes('');
      setSemMakeActive(true);
      setSemError(null);
      setSemModalOpen(true);
    }
    // Clear external intent immediately so it never re-triggers unexpectedly on return
    onClearExternalIntent?.();
  }, [externalIntent?.nonce, onClearExternalIntent]);

  const markExportDone = (kind: 'xlsx' | 'csv' | 'json') => {
    setCompletedExport(kind);
    window.setTimeout(() => {
      setCompletedExport((prev) => (prev === kind ? null : prev));
    }, 2200);
  };

  const handleAvatarFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setAvatarError(null);
    setUploadingAvatar(true);
    try {
      const dataUrl = await fileToAvatarDataUrl(file);
      await onUpdateAvatar(dataUrl);
      onShowToast?.(
        lang === 'bm' ? 'Foto profil berjaya dikemaskini!' : 'Profile photo updated!',
      );
    } catch (err) {
      setAvatarError(
        err instanceof Error
          ? err.message
          : lang === 'bm'
            ? 'Gagal memuat naik foto.'
            : 'Unable to upload photo.',
      );
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleRemoveAvatar = async () => {
    setAvatarError(null);
    setUploadingAvatar(true);
    try {
      await onUpdateAvatar('');
      onShowToast?.(
        lang === 'bm' ? 'Foto profil dipadam.' : 'Profile photo removed.',
      );
    } catch (err) {
      setAvatarError(
        err instanceof Error
          ? err.message
          : lang === 'bm'
            ? 'Gagal memadam foto.'
            : 'Unable to remove photo.',
      );
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleSaveIncome = (e: React.FormEvent) => {
    e.preventDefault();
    setIncError(null);
    if (!incName.trim()) {
      setIncError(lang === 'bm' ? 'Masukkan nama sumber.' : 'Enter a source name.');
      return;
    }
    const check = validateAmountInput(incAmount, lang);
    if (!check.valid) {
      setIncError(check.error || null);
      return;
    }
    const months = Math.max(1, Math.min(12, Number.parseInt(incSemMonths, 10) || 4));
    const monthlyAmount = incSmoothed
      ? Math.round((check.value / months) * 100) / 100
      : check.value;
    const cleanDate = /^\d{4}-\d{2}-\d{2}$/.test(incDateKey) ? incDateKey : today.dateKey;
    onAddIncome({
      name: incName.trim(),
      monthlyAmount,
      sourceType: incType,
      icon: incSmoothed ? 'school' : 'payments',
      isRecurring: incRecurring,
      isSemesterSmoothed: incSmoothed,
      semesterTotal: incSmoothed ? check.value : undefined,
      semesterMonths: incSmoothed ? months : undefined,
      dateMs: dateKeyToMs(cleanDate),
      dateKey: cleanDate,
      monthKey: incRecurring ? 'recurring' : cleanDate.slice(0, 7),
    });
    setIncName('');
    setIncAmount('');
    setIncSmoothed(false);
    setAddIncomeOpen(false);
  };

  const openCategoryModal = (cat?: CategoryBudget) => {
    setCatError(null);
    if (cat) {
      setEditingCat(cat);
      setCatName(cat.name);
      setCatBudget(cat.monthlyBudget > 0 ? cat.monthlyBudget.toFixed(2) : '');
      setCatIcon(cat.icon);
      setCatColor(cat.color);
    } else {
      setEditingCat(null);
      setCatName('');
      setCatBudget('');
      setCatIcon('tag');
      setCatColor('#00685f');
    }
    setCatModalOpen(true);
  };

  const handleSaveCategorySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setCatError(null);
    if (!catName.trim()) {
      setCatError(lang === 'bm' ? 'Masukkan nama kategori.' : 'Enter a category name.');
      return;
    }
    let parsedBudget = editingCat?.monthlyBudget ?? 0;
    if (budgetLimitsEnabled) {
      parsedBudget = 0;
      if (catBudget.trim()) {
        const check = validateAmountInput(catBudget, lang, { allowZero: true });
        if (!check.valid) {
          setCatError(check.error || null);
          return;
        }
        parsedBudget = check.value;
      }
    }
    const isNew = !editingCat;
    const cat: CategoryBudget = editingCat
      ? {
          ...editingCat,
          name: editingCat.isDefault ? editingCat.name : catName.trim(),
          nameBm: editingCat.isDefault ? editingCat.nameBm : catName.trim(),
          icon: catIcon,
          color: catColor,
          monthlyBudget: parsedBudget,
        }
      : {
          id: `cat-${Date.now()}`,
          name: catName.trim(),
          nameBm: catName.trim(),
          icon: catIcon,
          color: catColor,
          monthlyBudget: parsedBudget,
          isDefault: false,
          order: categories.length,
        };
    onSaveCategory(cat, isNew);
    setCatModalOpen(false);
  };

  const handleSaveRecurringSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setRecError(null);
    if (!recTitle.trim()) {
      setRecError(lang === 'bm' ? 'Masukkan tajuk transaksi berulang.' : 'Enter a title.');
      return;
    }
    const check = validateAmountInput(recAmount, lang);
    if (!check.valid) {
      setRecError(check.error || null);
      return;
    }
    const cleanDate = /^\d{4}-\d{2}-\d{2}$/.test(recNextDate) ? recNextDate : today.dateKey;
    const dayOfMonth = Number(cleanDate.slice(8, 10)) || 1;
    const dt = new Date(dateKeyToMs(cleanDate));
    const dayOfWeek = dt.getUTCDay();
    onSaveRecurring(
      {
        id: `rec-${Date.now()}`,
        kind: recKind,
        title: recTitle.trim(),
        amount: check.value,
        category: recKind === 'income' ? 'Income' : recCat,
        paymentMethod: recPm,
        frequency: recFreq,
        dayOfMonth,
        dayOfWeek,
        nextDueDateKey: cleanDate,
        lastGeneratedDateKey: '',
        active: true,
      },
      true,
    );
    setRecTitle('');
    setRecAmount('');
    setRecModalOpen(false);
  };

  const handleSaveGoalSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setGoalError(null);
    if (!goalTitle.trim()) {
      setGoalError(lang === 'bm' ? 'Masukkan nama sasaran.' : 'Enter a goal title.');
      return;
    }
    const check = validateAmountInput(goalTarget, lang, { max: 1000000 });
    if (!check.valid) {
      setGoalError(check.error || null);
      return;
    }
    onSaveSavingsGoal(
      {
        id: `goal-${Date.now()}`,
        title: goalTitle.trim(),
        targetAmount: check.value,
        currentAmount: 0,
        targetDateKey: goalDate,
        icon: 'target',
      },
      true,
    );
    setGoalTitle('');
    setGoalTarget('');
    setGoalDate('');
    setGoalModalOpen(false);
  };

  const handleTopUpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!topUpGoal) return;
    setTopUpError(null);
    const check = validateAmountInput(topUpAmount, lang, { max: 1000000 });
    if (!check.valid) {
      setTopUpError(check.error || null);
      return;
    }
    onSaveSavingsGoal(
      {
        ...topUpGoal,
        currentAmount: Math.round((topUpGoal.currentAmount + check.value) * 100) / 100,
      },
      false,
    );
    setTopUpAmount('');
    setTopUpGoal(null);
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = draftName.trim().slice(0, 80) || user.name;
    const firstName = cleanName.split(/\s+/)[0]?.slice(0, 40) || 'Siswa';
    const cleanCampus = formatCampusName(draftCampus.trim().slice(0, 80)) || 'UiTM Kota Kinabalu';
    const paydayDay = Math.max(1, Math.min(31, Number.parseInt(draftPayday, 10) || 1));
    const parsedAllowance = draftAllowance.trim()
      ? Math.max(0, Number.parseFloat(draftAllowance) || 0)
      : 0;
    onUpdateProfile({
      name: cleanName,
      firstName,
      campus: cleanCampus,
      paydayDay,
      monthlyAllowance: parsedAllowance,
      carryOverEnabled: draftCarryOver,
    });
    setEditProfileOpen(false);
  };

  const handleSaveWeeklyTarget = (e: React.FormEvent) => {
    e.preventDefault();
    setWeeklyTargetError(null);
    if (!weeklyTargetDraft.trim()) {
      onUpdateBudgetSettings?.({ weeklyBudgetTarget: 0 });
      return;
    }
    const check = validateAmountInput(weeklyTargetDraft, lang, { allowZero: true, max: 100000 });
    if (!check.valid) {
      setWeeklyTargetError(check.error || null);
      return;
    }
    onUpdateBudgetSettings?.({ weeklyBudgetTarget: check.value });
  };

  const openSemesterModal = (sem?: SemesterPlan) => {
    setSemError(null);
    if (sem) {
      setEditingSem(sem);
      setSemName(sem.name);
      setSemStartDate(sem.startDateKey);
      setSemEndDate(sem.endDateKey);
      setSemBudget(sem.budgetAmount > 0 ? sem.budgetAmount.toFixed(2) : '');
      setSemNotes(sem.notes);
      setSemMakeActive(sem.isActive);
    } else {
      setEditingSem(null);
      setSemName('');
      setSemStartDate(today.dateKey);
      setSemEndDate(addDaysToDateKey(today.dateKey, 120));
      setSemBudget('');
      setSemNotes('');
      setSemMakeActive(semesters.length === 0);
    }
    setSemModalOpen(true);
  };

  const handleSaveSemesterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSemError(null);
    const cleanName = semName.trim().slice(0, 80);
    if (!cleanName) {
      setSemError(lang === 'bm' ? 'Masukkan nama semester.' : 'Enter a semester name.');
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(semStartDate) || !/^\d{4}-\d{2}-\d{2}$/.test(semEndDate)) {
      setSemError(lang === 'bm' ? 'Pilih tarikh mula & tamat yang sah.' : 'Choose valid start and end dates.');
      return;
    }
    if (semEndDate < semStartDate) {
      setSemError(
        lang === 'bm'
          ? 'Tarikh tamat mestilah sama atau selepas tarikh mula.'
          : 'End date must be on or after the start date.',
      );
      return;
    }
    let parsedBudget = 0;
    if (semBudget.trim()) {
      const check = validateAmountInput(semBudget, lang, { allowZero: true, max: 500000 });
      if (!check.valid) {
        setSemError(check.error || null);
        return;
      }
      parsedBudget = check.value;
    }
    const isNew = !editingSem;
    const saved: SemesterPlan = editingSem
      ? {
          ...editingSem,
          name: cleanName,
          startDateKey: semStartDate,
          endDateKey: semEndDate,
          budgetAmount: parsedBudget,
          notes: semNotes.trim().slice(0, 300),
          isActive: semMakeActive,
        }
      : {
          id: `sem-${Date.now()}`,
          name: cleanName,
          startDateKey: semStartDate,
          endDateKey: semEndDate,
          budgetAmount: parsedBudget,
          notes: semNotes.trim().slice(0, 300),
          isActive: semMakeActive,
          createdAtMs: Date.now(),
        };
    onSaveSemester?.(saved, isNew);
    setSemModalOpen(false);
  };

  const openReminderModal = (rem?: AcademicReminder) => {
    setRemError(null);
    if (rem) {
      setEditingRem(rem);
      setRemTitle(rem.title);
      setRemCategory(rem.category);
      setRemDueDate(rem.dueDateKey);
      setRemAmount(rem.amount > 0 ? rem.amount.toFixed(2) : '');
      setRemNotes(rem.notes);
    } else {
      setEditingRem(null);
      setRemTitle('');
      setRemCategory('tuition');
      setRemDueDate(addDaysToDateKey(today.dateKey, 7));
      setRemAmount('');
      setRemNotes('');
    }
    setRemModalOpen(true);
  };

  const handleSaveReminderSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setRemError(null);
    const cleanTitle = remTitle.trim().slice(0, 100);
    if (!cleanTitle) {
      setRemError(lang === 'bm' ? 'Masukkan tajuk peringatan.' : 'Enter a reminder title.');
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(remDueDate)) {
      setRemError(lang === 'bm' ? 'Pilih tarikh akhir yang sah.' : 'Choose a valid due date.');
      return;
    }
    let parsedAmt = 0;
    if (remAmount.trim()) {
      const check = validateAmountInput(remAmount, lang, { allowZero: true, max: 500000 });
      if (!check.valid) {
        setRemError(check.error || null);
        return;
      }
      parsedAmt = check.value;
    }
    const isNew = !editingRem;
    const saved: AcademicReminder = editingRem
      ? {
          ...editingRem,
          title: cleanTitle,
          category: remCategory,
          amount: parsedAmt,
          dueDateKey: remDueDate,
          notes: remNotes.trim().slice(0, 300),
        }
      : {
          id: `rem-${Date.now()}`,
          title: cleanTitle,
          category: remCategory,
          amount: parsedAmt,
          dueDateKey: remDueDate,
          notes: remNotes.trim().slice(0, 300),
          status: 'pending',
          createdAtMs: Date.now(),
        };
    onSaveReminder?.(saved, isNew);
    setRemModalOpen(false);
  };

  const handleRequestBrowserNotifications = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    try {
      const result = await Notification.requestPermission();
      setNotifPermission(result);
      if (result === 'granted') {
        onShowToast?.(
          lang === 'bm'
            ? 'Pemberitahuan pelayar dibenarkan!'
            : 'Browser notifications enabled!',
        );
      }
    } catch {
      // Ignore permission rejection errors
    }
  };

  const availablePresets = useMemo(() => {
    const existingNames = new Set(
      categories.flatMap((c) => [c.name.toLowerCase(), (c.nameBm || '').toLowerCase()]).filter(Boolean),
    );
    return STUDENT_CATEGORY_PRESETS.filter(
      (p) => !existingNames.has(p.name.toLowerCase()) && !existingNames.has(p.nameBm.toLowerCase()),
    );
  }, [categories]);

  const sortedSemesters = useMemo(
    () =>
      semesters
        .slice()
        .sort((a, b) => (a.isActive === b.isActive ? b.startDateKey.localeCompare(a.startDateKey) : a.isActive ? -1 : 1)),
    [semesters],
  );

  const sortedReminders = useMemo(
    () =>
      academicReminders
        .slice()
        .sort((a, b) => {
          if (a.status !== b.status) return a.status === 'pending' ? -1 : 1;
          return a.dueDateKey.localeCompare(b.dueDateKey);
        }),
    [academicReminders],
  );

  const isPaydayMode = user.budgetCycleMode === 'payday';
  const currentCyclePreview = formatCycleLabel(
    getCycleKeyForDate(today.dateKey, 'payday', user.paydayDay || 1),
    'payday',
    user.paydayDay || 1,
    lang,
  );

  const allReminderItems: Array<{ key: keyof ReminderPreferences; en: string; bm: string }> = [
    {
      key: 'budget80',
      en: isPaydayMode
        ? `${thresholdPct}% of cycle budget used`
        : `${thresholdPct}% of monthly budget used`,
      bm: isPaydayMode
        ? `${thresholdPct}% bajet kitaran digunakan`
        : `${thresholdPct}% bajet bulanan digunakan`,
    },
    {
      key: 'overDailyLimit',
      en: 'Over daily safe-to-spend limit',
      bm: 'Melebihi had harian selamat',
    },
    {
      key: 'monthEnd3Days',
      en: isPaydayMode ? 'Payday in 3 days' : 'Month ending in 3 days',
      bm: isPaydayMode ? 'Hari gaji dalam 3 hari' : 'Hujung bulan dalam 3 hari',
    },
    {
      key: 'unpaidSplitBill',
      en: 'Unpaid split-bill reminders',
      bm: 'Peringatan bil kongsi belum selesai',
    },
    {
      key: 'recurringTomorrow',
      en: 'Recurring bill due tomorrow',
      bm: 'Bil berulang esok',
    },
  ];

  const visibleReminderItems = allReminderItems.filter((item) => {
    if (item.key === 'budget80' && !budgetLimitsEnabled) return false;
    if (item.key === 'overDailyLimit' && !dailySafeToSpendEnabled) return false;
    return true;
  });

  const userInitials =
    user.name
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0].toUpperCase())
      .join('') || 'SB';

  const tabOptions: Array<{ id: SettingsTab; en: string; bm: string; icon: React.ReactNode }> = [
    {
      id: 'budget',
      en: 'Budget & Limits',
      bm: 'Bajet & Had',
      icon: <SlidersHorizontal size={15} />,
    },
    {
      id: 'categories',
      en: 'Categories & Goals',
      bm: 'Kategori & Tabung',
      icon: <Tag size={15} />,
    },
    {
      id: 'account',
      en: 'Account & App',
      bm: 'Akaun & Pilihan',
      icon: <User size={15} />,
    },
  ];

  return (
    <div className="flex flex-col gap-4 min-w-0">
      {/* Compact Header */}
      <header className="flex flex-col gap-1 min-w-0">
        <h1 className="text-2xl sm:text-[28px] leading-tight tracking-[-0.015em] font-bold text-on-surface break-words">
          {t(lang, 'income_budget')}
        </h1>
        <p className="text-sm text-on-surface-variant break-words">
          {user.name} · {displayCampus}
        </p>
      </header>

      {/* Clean 3-Tab Segmented Switcher — full option names visible on all screens */}
      <div
        role="tablist"
        aria-label={lang === 'bm' ? 'Bahagian Tetapan' : 'Settings Sections'}
        className="grid grid-cols-3 gap-1.5 p-1.5 rounded-2xl bg-surface-container-low border border-outline-variant/40"
      >
        {tabOptions.map((tab) => {
          const active = settingsTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setSettingsTab(tab.id)}
              className={`min-h-[54px] sm:min-h-[44px] py-2 px-1.5 sm:px-3 rounded-xl text-[12px] sm:text-xs font-semibold transition-all flex flex-col sm:flex-row items-center justify-center text-center gap-1 sm:gap-1.5 min-w-0 ${
                active
                  ? 'bg-primary text-on-primary shadow-sm'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              <span className="shrink-0">{tab.icon}</span>
              <span className="whitespace-normal break-words leading-tight">
                {lang === 'bm' ? tab.bm : tab.en}
              </span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: BUDGET & LIMITS */}
      {settingsTab === 'budget' && (
        <div className="flex flex-col gap-5">
          {/* Tracking Options (Optional Daily Safe-to-Spend, Budget Limits, Carry-over, Cycle) */}
          <section className="glass-card rounded-2xl p-5 sm:p-6 flex flex-col gap-2">
            <div className="mb-1">
              <h2 className="text-base font-bold text-on-surface">
                {lang === 'bm' ? 'Pilihan Penjejakan Bajet' : 'Budget & Tracking Options'}
              </h2>
              <p className="text-xs text-on-surface-variant mt-0.5">
                {lang === 'bm'
                  ? 'Hidupkan ciri yang anda perlukan sahaja — semuanya pilihan anda.'
                  : 'Choose which tracking guides appear on your dashboard and charts.'}
              </p>
            </div>

            <div className="divide-y divide-outline-variant/25">
              <SwitchRow
                id="toggle-daily-safe"
                label={lang === 'bm' ? 'Had Harian Selamat' : 'Daily Safe-to-Spend'}
                description={
                  lang === 'bm'
                    ? 'Papar baki selamat dibelanja setiap hari & garis had pada graf.'
                    : 'Show daily spending allowance on dashboard & limit line on charts.'
                }
                checked={dailySafeToSpendEnabled}
                onChange={onToggleDailySafeToSpend}
              />

              <SwitchRow
                id="toggle-budget-limits"
                label={lang === 'bm' ? 'Had Bajet Kategori' : 'Category Budget Limits'}
                description={
                  lang === 'bm'
                    ? `Tetapkan had bulanan bagi setiap kategori & terima amaran pada ${thresholdPct}%.`
                    : `Track monthly caps per category and show ${thresholdPct}% usage warnings.`
                }
                checked={budgetLimitsEnabled}
                onChange={onToggleBudgetLimits}
              />

              <SwitchRow
                id="toggle-carry-over"
                label={
                  lang === 'bm'
                    ? isPaydayMode
                      ? 'Bawa Baki Kitaran Lepas'
                      : 'Bawa Baki Bulan Lepas'
                    : isPaydayMode
                      ? 'Carry Over Unspent Cycle Balance'
                      : 'Carry Over Unspent Balance'
                }
                description={
                  lang === 'bm'
                    ? 'Tambah baki yang tidak digunakan ke tempoh seterusnya secara automatik.'
                    : 'Roll unspent positive balance forward into your next budget period.'
                }
                checked={user.carryOverEnabled}
                onChange={onToggleCarryOver}
              />

              {/* Weekly Spending Target (RM) */}
              {onUpdateBudgetSettings && (
                <form onSubmit={handleSaveWeeklyTarget} className="py-3.5 flex flex-col gap-2.5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                    <div className="min-w-0">
                      <label
                        htmlFor="weekly-budget-target"
                        className="block text-sm font-semibold text-on-surface"
                      >
                        {t(lang, 'weekly_target')} (RM)
                      </label>
                      <span className="block text-xs text-on-surface-variant mt-0.5">
                        {lang === 'bm'
                          ? 'Sasaran belanja mingguan pilihan (dipaparkan di Ringkasan Minggu, berasingan daripada baki tunai).'
                          : 'Optional weekly spending cap shown in Weekly Summary (separate from cash balance).'}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <div className="relative flex items-center w-36">
                        <span className="absolute left-3 text-xs font-bold text-on-surface-variant">
                          RM
                        </span>
                        <input
                          id="weekly-budget-target"
                          type="text"
                          inputMode="decimal"
                          placeholder="0.00"
                          value={weeklyTargetDraft}
                          onChange={(e) => {
                            setWeeklyTargetError(null);
                            setWeeklyTargetDraft(sanitizeDecimalDraft(e.target.value));
                          }}
                          className="w-full min-h-[44px] pl-10 pr-2.5 rounded-xl bg-surface-container-low border border-outline-variant text-base sm:text-sm font-bold tabular-nums"
                        />
                      </div>
                      <button
                        type="submit"
                        className="min-h-[44px] px-3.5 rounded-xl bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container shrink-0"
                      >
                        {lang === 'bm' ? 'Simpan' : 'Save'}
                      </button>
                    </div>
                  </div>
                  {weeklyTargetError && (
                    <p className="text-xs font-semibold text-danger">{weeklyTargetError}</p>
                  )}
                </form>
              )}

              {/* Budget Alert Threshold % */}
              {onUpdateBudgetSettings && budgetLimitsEnabled && (
                <div className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div className="min-w-0">
                    <span className="block text-sm font-semibold text-on-surface">
                      {t(lang, 'budget_alert_threshold')}
                    </span>
                    <span className="block text-xs text-on-surface-variant mt-0.5">
                      {lang === 'bm'
                        ? 'Terima amaran apabila kategori menghampiri peratus had ini.'
                        : 'Trigger category alerts when spending reaches this percentage.'}
                    </span>
                  </div>
                  <div
                    role="group"
                    aria-label={t(lang, 'budget_alert_threshold')}
                    className="grid grid-cols-5 gap-1 p-1 rounded-xl bg-surface-container-low border border-outline-variant/40 shrink-0"
                  >
                    {ALERT_THRESHOLD_OPTIONS.map((pct) => {
                      const active = thresholdPct === pct;
                      return (
                        <button
                          key={pct}
                          type="button"
                          aria-pressed={active}
                          onClick={() =>
                            onUpdateBudgetSettings({ budgetAlertThresholdPct: pct })
                          }
                          className={`min-h-[40px] px-2.5 rounded-lg text-xs font-bold tabular-nums transition-all ${
                            active
                              ? 'bg-primary text-on-primary shadow-sm'
                              : 'text-on-surface-variant hover:text-on-surface'
                          }`}
                        >
                          {pct}%
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Budget Cycle Mode */}
              <div className="py-3.5 flex flex-col gap-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div>
                    <span className="block text-sm font-semibold text-on-surface">
                      {lang === 'bm' ? 'Mod Kitaran Bajet' : 'Budget Cycle'}
                    </span>
                    <span className="block text-xs text-on-surface-variant mt-0.5">
                      {lang === 'bm'
                        ? 'Ikut bulan kalendar atau tarikh masuk elaun/gaji.'
                        : 'Track by calendar month or from one payday to the next.'}
                    </span>
                  </div>
                  <div
                    role="group"
                    aria-label={lang === 'bm' ? 'Mod Kitaran Bajet' : 'Budget Cycle Mode'}
                    className="grid grid-cols-2 sm:inline-flex p-1 rounded-xl bg-surface-container-low border border-outline-variant/40 gap-1"
                  >
                    <button
                      type="button"
                      aria-pressed={!isPaydayMode}
                      onClick={() => onUpdateBudgetCycle('calendar')}
                      className={`min-h-[38px] px-3 rounded-lg text-xs font-semibold transition-all ${
                        !isPaydayMode
                          ? 'bg-primary text-on-primary shadow-sm'
                          : 'text-on-surface-variant hover:text-on-surface'
                      }`}
                    >
                      {lang === 'bm' ? 'Bulan kalendar' : 'Calendar month'}
                    </button>
                    <button
                      type="button"
                      aria-pressed={isPaydayMode}
                      onClick={() => onUpdateBudgetCycle('payday', user.paydayDay || 15)}
                      className={`min-h-[38px] px-3 rounded-lg text-xs font-semibold transition-all ${
                        isPaydayMode
                          ? 'bg-primary text-on-primary shadow-sm'
                          : 'text-on-surface-variant hover:text-on-surface'
                      }`}
                    >
                      {lang === 'bm' ? 'Kitaran hari gaji' : 'Payday cycle'}
                    </button>
                  </div>
                </div>

                {isPaydayMode && (
                  <div className="p-3 rounded-xl bg-surface-container-low/75 border border-outline-variant/30 flex flex-wrap items-center justify-between gap-2.5">
                    <div className="min-w-0">
                      <label
                        htmlFor="payday-day-select"
                        className="block text-xs font-semibold text-on-surface"
                      >
                        {lang === 'bm' ? 'Tarikh Gaji / Elaun Masuk' : 'Payday / Allowance Day'}
                      </label>
                      <p className="text-[11px] text-on-surface-variant truncate mt-0.5">
                        {lang === 'bm' ? 'Kitaran semasa:' : 'Current cycle:'}{' '}
                        <span className="font-semibold text-primary">{currentCyclePreview}</span>
                      </p>
                    </div>
                    <select
                      id="payday-day-select"
                      value={user.paydayDay || 1}
                      onChange={(e) =>
                        onUpdateBudgetCycle('payday', Number.parseInt(e.target.value, 10) || 1)
                      }
                      className="min-h-[44px] px-3 rounded-xl bg-surface-container-lowest border border-outline-variant text-base sm:text-xs font-bold text-on-surface tabular-nums"
                    >
                      {Array.from({ length: 31 }, (_, i) => i + 1).map((d) => (
                        <option key={d} value={d}>
                          {lang === 'bm' ? `Hari ke-${d}` : `Day ${d}`}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* Compact Net Free-to-Spend Summary */}
          <section className="glass-card rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <span className="text-xs font-semibold text-on-surface-variant">
                {t(lang, 'monthly_net_free')}
              </span>
              <div className="text-[30px] sm:text-[34px] leading-tight font-bold text-primary tabular-nums mt-0.5">
                {formatRM(netFreeToSpend)}
              </div>
            </div>
            <div className="flex items-center justify-between sm:justify-start gap-4 bg-surface-container-low/70 px-4 py-3 rounded-xl border border-outline-variant/30 text-xs">
              <div>
                <p className="text-on-surface-variant">{t(lang, 'income')}</p>
                <p className="text-sm font-bold text-on-surface tabular-nums">
                  {formatRM(totalIncome)}
                </p>
              </div>
              <span className="text-base font-bold text-outline">−</span>
              <div>
                <p className="text-on-surface-variant">{t(lang, 'commitments')}</p>
                <p className="text-sm font-bold text-on-surface tabular-nums">
                  {formatRM(totalCommitments)}
                </p>
              </div>
            </div>
          </section>

          {/* Income Sources & Fixed Commitments */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
            {/* Income Sources */}
            <section className="glass-card rounded-2xl p-5 sm:p-6 flex flex-col gap-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold text-on-surface">{t(lang, 'income_sources')}</h2>
                  <p className="text-xs text-on-surface-variant tabular-nums">
                    {lang === 'bm' ? 'Jumlah' : 'Total'} {formatRM(totalIncome)}/
                    {lang === 'en' ? 'month' : 'bulan'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setIncName('');
                    setIncAmount('');
                    setIncError(null);
                    setIncDateKey(today.dateKey);
                    setAddIncomeOpen(true);
                  }}
                  className="min-h-[44px] px-3.5 rounded-xl bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container inline-flex items-center gap-1"
                >
                  <Plus size={15} />
                  <span>{t(lang, 'add')}</span>
                </button>
              </div>

              {user.monthlyAllowance > 0 && incomeSources.every((s) => !s.isRecurring) && (
                <div className="p-3 rounded-xl bg-primary-fixed/30 border border-primary/20 flex items-center justify-between text-xs">
                  <span className="font-semibold text-on-surface">
                    {lang === 'bm' ? 'Elaun Bulanan Asas' : 'Base Monthly Allowance'}
                  </span>
                  <span className="font-bold text-primary tabular-nums">
                    {formatRM(user.monthlyAllowance)}
                  </span>
                </div>
              )}

              {incomeSources.length === 0 ? (
                <div className="py-5 px-4 rounded-xl bg-surface-container-low/60 border border-dashed border-outline-variant/50 text-center flex flex-col items-center gap-2">
                  <div className="w-9 h-9 rounded-xl bg-success/15 text-success flex items-center justify-center">
                    <Wallet size={17} />
                  </div>
                  <p className="text-xs font-semibold text-on-surface">
                    {lang === 'en' ? 'No income sources yet' : 'Tiada sumber pendapatan lagi'}
                  </p>
                  <p className="text-xs text-on-surface-variant max-w-sm">
                    {lang === 'en'
                      ? 'Add PTPTN, JPA, MARA, family allowance, or part-time income separately from expenses.'
                      : 'Tambah PTPTN, JPA, MARA, elaun keluarga, atau kerja sambilan berasingan daripada belanja.'}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setIncName('');
                      setIncAmount('');
                      setIncError(null);
                      setIncDateKey(today.dateKey);
                      setAddIncomeOpen(true);
                    }}
                    className="mt-1 min-h-[44px] px-4 rounded-xl bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container inline-flex items-center gap-1"
                  >
                    <Plus size={14} />
                    <span>{lang === 'bm' ? 'Tambah Pendapatan' : 'Add Income'}</span>
                  </button>
                </div>
              ) : (
                <div className="flex flex-col gap-2">
                  {incomeSources.map((src) => (
                    <div
                      key={src.id}
                      className="p-3.5 rounded-xl bg-surface-container-lowest/75 border border-outline-variant/30 flex items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-9 h-9 rounded-lg bg-success/15 text-success flex items-center justify-center shrink-0">
                          <Wallet size={17} />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-on-surface truncate">{src.name}</p>
                          <p className="text-xs text-on-surface-variant">
                            {src.isRecurring
                              ? lang === 'bm'
                                ? 'Bulanan berulang'
                                : 'Monthly recurring'
                              : formatShortDate(src.dateKey, lang)}
                            {src.isSemesterSmoothed && src.semesterMonths
                              ? ` · ${src.semesterMonths} mo smoothed`
                              : ''}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <span className="text-sm font-bold text-success tabular-nums">
                          +{formatRM(src.monthlyAmount)}
                        </span>
                        <button
                          type="button"
                          aria-label={lang === 'bm' ? `Padam ${src.name}` : `Delete ${src.name}`}
                          onClick={() => onDeleteIncome(src.id)}
                          className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-lg text-outline hover:text-danger flex items-center justify-center"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Fixed Commitments */}
            <section className="glass-card rounded-2xl p-5 sm:p-6 flex flex-col gap-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold text-on-surface">
                    {t(lang, 'fixed_commitments')}
                  </h2>
                  <p className="text-xs text-on-surface-variant tabular-nums">
                    {lang === 'bm' ? 'Jumlah' : 'Total'} {formatRM(totalCommitments)}/
                    {lang === 'en' ? 'month' : 'bulan'}
                  </p>
                </div>
                <button
                  type="button"
                  aria-label={lang === 'bm' ? 'Sunting komitmen' : 'Edit commitments'}
                  onClick={() => {
                    setDraftCommitments(commitments);
                    setNewComName('');
                    setNewComAmount('');
                    setEditCommitmentsOpen(true);
                  }}
                  className="min-h-[44px] px-3.5 rounded-xl bg-surface-container-lowest border border-outline-variant/40 text-primary text-xs font-semibold flex items-center gap-1.5 hover:bg-surface-container"
                >
                  <Edit3 size={14} />
                  <span>{lang === 'bm' ? 'Sunting' : 'Edit'}</span>
                </button>
              </div>

              {commitments.length === 0 ? (
                <div className="py-5 px-4 rounded-xl bg-surface-container-low/60 border border-dashed border-outline-variant/50 text-center flex flex-col items-center gap-2">
                  <p className="text-xs font-semibold text-on-surface">
                    {lang === 'en' ? 'No fixed commitments yet' : 'Tiada komitmen tetap lagi'}
                  </p>
                  <p className="text-xs text-on-surface-variant max-w-sm">
                    {lang === 'en'
                      ? 'Add monthly fixed commitments like room rent, WiFi, or phone plan.'
                      : 'Tambah komitmen tetap bulanan seperti sewa bilik, WiFi, atau pelan telefon.'}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setDraftCommitments(commitments);
                      setNewComName('');
                      setNewComAmount('');
                      setEditCommitmentsOpen(true);
                    }}
                    className="mt-1 min-h-[44px] px-4 rounded-xl bg-surface-container-lowest border border-outline-variant/60 text-primary text-xs font-semibold hover:bg-surface-container inline-flex items-center gap-1.5"
                  >
                    <Edit3 size={13} />
                    <span>{lang === 'bm' ? 'Tambah Komitmen' : 'Add Commitments'}</span>
                  </button>
                </div>
              ) : (
                <div className="flex flex-col gap-2">
                  {commitments.map((c) => (
                    <div
                      key={c.id}
                      className="py-3 px-3.5 rounded-xl bg-surface-container-lowest/75 border border-outline-variant/30 flex items-center justify-between"
                    >
                      <span className="text-sm font-medium text-on-surface">{c.name}</span>
                      <span className="text-sm font-semibold text-on-surface tabular-nums">
                        {formatRM(c.amount)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          {/* Semester Plans (Opt-in eSaku-inspired tracking) */}
          {onSaveSemester && (
            <section className="glass-card rounded-2xl p-5 sm:p-6 flex flex-col gap-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <GraduationCap size={18} className="text-primary shrink-0" />
                  <div className="min-w-0">
                    <h2 className="text-base font-bold text-on-surface truncate">
                      {t(lang, 'semester_plans')}
                    </h2>
                    <p className="text-xs text-on-surface-variant">
                      {lang === 'bm'
                        ? 'Jejak perbelanjaan mengikut penggal kuliah (cth. Sem 1, Sem 2) untuk bajet PTPTN.'
                        : 'Track spending across academic terms (e.g. Sem 1, Sem 2) for semester allowances.'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => openSemesterModal()}
                  className="min-h-[44px] px-3.5 rounded-xl bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container inline-flex items-center gap-1 shrink-0"
                >
                  <Plus size={14} />
                  <span>{t(lang, 'add')}</span>
                </button>
              </div>

              {sortedSemesters.length === 0 ? (
                <div className="py-5 px-4 rounded-xl bg-surface-container-low/60 border border-dashed border-outline-variant/50 text-center flex flex-col items-center gap-2">
                  <div className="w-9 h-9 rounded-xl bg-primary-fixed/60 text-primary flex items-center justify-center">
                    <GraduationCap size={17} />
                  </div>
                  <p className="text-xs font-semibold text-on-surface">
                    {lang === 'bm' ? 'Belum ada pelan semester' : 'No semester plans yet'}
                  </p>
                  <p className="text-xs text-on-surface-variant max-w-sm">
                    {lang === 'bm'
                      ? 'Cipta pelan semester (pilihan) untuk melihat ringkasan perbelanjaan keseluruhan penggal di Papan Pemuka & Laporan.'
                      : 'Create an optional semester plan to track whole-term spending on Dashboard & Reports.'}
                  </p>
                  <button
                    type="button"
                    onClick={() => openSemesterModal()}
                    className="mt-1 min-h-[44px] px-4 rounded-xl bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container inline-flex items-center gap-1"
                  >
                    <Plus size={14} />
                    <span>{lang === 'bm' ? 'Cipta Pelan Semester' : 'New Semester Plan'}</span>
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {sortedSemesters.map((sem) => {
                    const spentInTerm = expenses
                      .filter(
                        (e) =>
                          e.dateKey &&
                          e.dateKey >= sem.startDateKey &&
                          e.dateKey <= sem.endDateKey,
                      )
                      .reduce((acc, e) => acc + e.amount, 0);
                    const pct =
                      sem.budgetAmount > 0
                        ? Math.min(100, Math.round((spentInTerm / sem.budgetAmount) * 100))
                        : 0;
                    const over = sem.budgetAmount > 0 && spentInTerm > sem.budgetAmount;
                    return (
                      <div
                        key={sem.id}
                        className={`p-4 rounded-xl border flex flex-col gap-2.5 ${
                          sem.isActive
                            ? 'bg-primary-fixed/20 border-primary/40'
                            : 'bg-surface-container-lowest/75 border-outline-variant/30'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-sm font-bold text-on-surface truncate">
                                {sem.name}
                              </span>
                              {sem.isActive && (
                                <span className="px-2 py-0.5 rounded-md bg-primary text-on-primary text-[10px] font-bold uppercase tracking-wider">
                                  {lang === 'bm' ? 'Aktif' : 'Active'}
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-on-surface-variant tabular-nums mt-0.5">
                              {formatShortDate(sem.startDateKey, lang)} –{' '}
                              {formatShortDate(sem.endDateKey, lang)}
                            </p>
                          </div>
                          <div className="flex items-center gap-0.5 shrink-0">
                            {!sem.isActive && onSetActiveSemester && (
                              <button
                                type="button"
                                onClick={() => onSetActiveSemester(sem.id)}
                                className="min-h-[40px] px-2.5 rounded-lg bg-surface-container-low border border-outline-variant/40 text-xs font-semibold text-primary hover:bg-surface-container"
                              >
                                {lang === 'bm' ? 'Aktifkan' : 'Set Active'}
                              </button>
                            )}
                            <button
                              type="button"
                              aria-label={lang === 'bm' ? `Sunting ${sem.name}` : `Edit ${sem.name}`}
                              onClick={() => openSemesterModal(sem)}
                              className="w-10 h-10 min-w-[40px] min-h-[40px] rounded-lg text-outline hover:text-primary flex items-center justify-center"
                            >
                              <Edit3 size={15} />
                            </button>
                            {onDeleteSemester && (
                              <button
                                type="button"
                                aria-label={lang === 'bm' ? `Padam ${sem.name}` : `Delete ${sem.name}`}
                                onClick={() => onDeleteSemester(sem.id)}
                                className="w-10 h-10 min-w-[40px] min-h-[40px] rounded-lg text-outline hover:text-danger flex items-center justify-center"
                              >
                                <Trash2 size={15} />
                              </button>
                            )}
                          </div>
                        </div>

                        <div className="flex items-baseline justify-between text-xs tabular-nums">
                          <span className="text-on-surface-variant">
                            {lang === 'bm' ? 'Dibelanja:' : 'Spent:'}{' '}
                            <strong className={over ? 'text-danger' : 'text-on-surface'}>
                              {formatRM(spentInTerm)}
                            </strong>
                          </span>
                          {sem.budgetAmount > 0 && (
                            <span className="text-on-surface-variant">
                              {lang === 'bm' ? 'Sasaran:' : 'Target:'}{' '}
                              <strong className="text-on-surface">{formatRM(sem.budgetAmount)}</strong>{' '}
                              ({pct}%)
                            </span>
                          )}
                        </div>
                        {sem.budgetAmount > 0 && (
                          <div className="w-full h-2 rounded-full bg-surface-container-high overflow-hidden">
                            <div
                              className={`h-full rounded-full ${over ? 'bg-danger' : 'bg-primary'}`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        )}
                        {sem.notes && (
                          <p className="text-xs text-on-surface-variant break-words">{sem.notes}</p>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          )}
        </div>
      )}

      {/* TAB 2: CATEGORIES, RECURRING & SAVINGS GOALS */}
      {settingsTab === 'categories' && (
        <div className="flex flex-col gap-5">
          {/* Categories Manager */}
          <section className="glass-card rounded-2xl p-5 sm:p-6 flex flex-col gap-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Tag size={18} className="text-primary shrink-0" />
                <h2 className="text-base font-bold text-on-surface truncate">
                  {budgetLimitsEnabled
                    ? lang === 'bm'
                      ? 'Kategori & Had Bajet'
                      : 'Categories & Budget Limits'
                    : lang === 'bm'
                      ? 'Kategori Perbelanjaan'
                      : 'Expense Categories'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => openCategoryModal()}
                className="min-h-[44px] px-3.5 rounded-xl bg-primary text-on-primary text-xs font-semibold inline-flex items-center gap-1 shrink-0"
              >
                <Plus size={14} />
                <span>{lang === 'bm' ? 'Kategori' : 'Custom'}</span>
              </button>
            </div>

            {!budgetLimitsEnabled && (
              <p className="text-xs text-on-surface-variant bg-surface-container-low/75 px-3.5 py-2.5 rounded-xl border border-outline-variant/30">
                {lang === 'bm'
                  ? 'Had bajet kategori dimatikan buat masa ini. Hidupkannya di tab "Bajet & Had" bila-bila masa.'
                  : 'Category budget limits are currently off. Enable them anytime under "Budget & Limits".'}
              </p>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {categories.map((cat) => (
                <div
                  key={cat.id}
                  className="p-3 rounded-xl bg-surface-container-lowest/75 border border-outline-variant/30 flex items-center justify-between gap-2"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="w-9 h-9 rounded-lg flex items-center justify-center text-white shrink-0"
                      style={{ backgroundColor: cat.color || '#00685f' }}
                    >
                      <CategoryIcon icon={cat.icon} size={16} />
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-on-surface truncate">
                        {translateCategory(lang, cat.name, cat.nameBm)}
                      </p>
                      {budgetLimitsEnabled ? (
                        <p className="text-[11px] text-on-surface-variant tabular-nums">
                          {cat.monthlyBudget > 0
                            ? `${formatRM(cat.monthlyBudget)}/${lang === 'bm' ? 'bln' : 'mo'}`
                            : lang === 'bm'
                              ? 'Tiada had'
                              : 'No limit'}
                        </p>
                      ) : !cat.isDefault ? (
                        <p className="text-[11px] text-on-surface-variant">
                          {lang === 'bm' ? 'Kategori tersuai' : 'Custom'}
                        </p>
                      ) : null}
                    </div>
                  </div>
                  <div className="flex items-center gap-0.5 shrink-0">
                    <button
                      type="button"
                      aria-label={lang === 'bm' ? `Sunting ${cat.name}` : `Edit ${cat.name}`}
                      onClick={() => openCategoryModal(cat)}
                      className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-lg text-outline hover:text-primary flex items-center justify-center"
                    >
                      <Edit3 size={15} />
                    </button>
                    {!cat.isDefault && (
                      <button
                        type="button"
                        aria-label={lang === 'bm' ? `Padam ${cat.name}` : `Delete ${cat.name}`}
                        onClick={() => onDeleteCategory(cat.id)}
                        className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-lg text-outline hover:text-danger flex items-center justify-center"
                      >
                        <Trash2 size={15} />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {availablePresets.length > 0 && (
              <div className="pt-3 border-t border-outline-variant/25 flex flex-col gap-2">
                <span className="text-xs font-semibold text-on-surface-variant">
                  {t(lang, 'student_presets')}
                </span>
                <div className="flex flex-wrap gap-2">
                  {availablePresets.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() =>
                        onSaveCategory(
                          {
                            id: `cat-${Date.now()}-${preset.id}`,
                            name: preset.name,
                            nameBm: preset.nameBm,
                            icon: preset.icon,
                            color: preset.color,
                            monthlyBudget: budgetLimitsEnabled ? preset.suggestedBudget : 0,
                            isDefault: false,
                            order: categories.length,
                          },
                          true,
                        )
                      }
                      className="min-h-[44px] px-3 rounded-xl bg-surface-container-low hover:bg-surface-container border border-outline-variant/45 text-xs font-semibold text-on-surface inline-flex items-center gap-2 transition-colors"
                    >
                      <span
                        className="w-6 h-6 rounded-md flex items-center justify-center text-white shrink-0"
                        style={{ backgroundColor: preset.color }}
                      >
                        <CategoryIcon icon={preset.icon} size={13} />
                      </span>
                      <span>+ {lang === 'bm' ? preset.nameBm : preset.name}</span>
                      {budgetLimitsEnabled && (
                        <span className="text-[11px] text-primary tabular-nums">
                          ({formatRM(preset.suggestedBudget)})
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* Recurring Transactions & Savings Goals */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
            {/* Recurring Transactions */}
            <section className="glass-card rounded-2xl p-5 sm:p-6 flex flex-col gap-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Repeat size={18} className="text-primary" />
                  <h2 className="text-base font-bold text-on-surface">
                    {lang === 'bm' ? 'Transaksi Berulang' : 'Recurring Transactions'}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setRecTitle('');
                    setRecAmount('');
                    setRecNextDate(today.dateKey);
                    setRecError(null);
                    setRecModalOpen(true);
                  }}
                  className="min-h-[44px] px-3.5 rounded-xl bg-primary text-on-primary text-xs font-semibold inline-flex items-center gap-1"
                >
                  <Plus size={14} />
                  <span>{t(lang, 'add')}</span>
                </button>
              </div>

              {recurringItems.length === 0 ? (
                <div className="py-5 px-4 rounded-xl bg-surface-container-low/60 border border-dashed border-outline-variant/50 text-center flex flex-col items-center gap-2">
                  <div className="w-9 h-9 rounded-xl bg-primary-fixed/60 text-primary flex items-center justify-center">
                    <Repeat size={17} />
                  </div>
                  <p className="text-xs font-semibold text-on-surface">
                    {lang === 'bm' ? 'Tiada jadual berulang lagi' : 'No recurring schedules yet'}
                  </p>
                  <p className="text-xs text-on-surface-variant max-w-sm">
                    {lang === 'bm'
                      ? 'Jadualkan sewa, langganan, atau elaun mingguan supaya direkod secara automatik.'
                      : 'Schedule rent, subscriptions, or weekly allowance so transactions are created automatically on due date.'}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setRecTitle('');
                      setRecAmount('');
                      setRecNextDate(today.dateKey);
                      setRecError(null);
                      setRecModalOpen(true);
                    }}
                    className="mt-1 min-h-[44px] px-4 rounded-xl bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container inline-flex items-center gap-1"
                  >
                    <Plus size={14} />
                    <span>{lang === 'bm' ? 'Tambah Jadual' : 'Add Schedule'}</span>
                  </button>
                </div>
              ) : (
                <div className="flex flex-col gap-2">
                  {recurringItems.map((item) => (
                    <div
                      key={item.id}
                      className="p-3.5 rounded-xl bg-surface-container-lowest/75 border border-outline-variant/30 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-on-surface truncate">
                          {item.title} ·{' '}
                          <span className={item.kind === 'income' ? 'text-success' : 'text-danger'}>
                            {item.kind === 'income' ? '+' : '-'}
                            {formatRM(item.amount)}
                          </span>
                        </p>
                        <p className="text-[11px] text-on-surface-variant">
                          {item.frequency === 'weekly'
                            ? lang === 'bm'
                              ? 'Mingguan'
                              : 'Weekly'
                            : lang === 'bm'
                              ? 'Bulanan'
                              : 'Monthly'}{' '}
                          · {lang === 'bm' ? 'Seterusnya' : 'Next'}: {item.nextDueDateKey}
                        </p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            onSaveRecurring(
                              {
                                ...item,
                                active: !item.active,
                                nextDueDateKey:
                                  item.nextDueDateKey < today.dateKey
                                    ? item.frequency === 'weekly'
                                      ? addDaysToDateKey(today.dateKey, 7)
                                      : computeNextMonthlyDateKey(today.dateKey, item.dayOfMonth)
                                    : item.nextDueDateKey,
                              },
                              false,
                            )
                          }
                          className={`min-h-[44px] px-3 rounded-lg text-xs font-bold ${
                            item.active
                              ? 'bg-success/15 text-success'
                              : 'bg-surface-container text-on-surface-variant'
                          }`}
                        >
                          {item.active ? (lang === 'bm' ? 'Aktif' : 'Active') : lang === 'bm' ? 'Jeda' : 'Paused'}
                        </button>
                        <button
                          type="button"
                          aria-label={lang === 'bm' ? `Padam ${item.title}` : `Delete ${item.title}`}
                          onClick={() => onDeleteRecurring(item.id)}
                          className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-lg text-outline hover:text-danger flex items-center justify-center"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Savings Goals */}
            <section className="glass-card rounded-2xl p-5 sm:p-6 flex flex-col gap-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Target size={18} className="text-primary" />
                  <h2 className="text-base font-bold text-on-surface">{t(lang, 'savings_goal')}</h2>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setGoalTitle('');
                    setGoalTarget('');
                    setGoalDate('');
                    setGoalError(null);
                    setGoalModalOpen(true);
                  }}
                  className="min-h-[44px] px-3.5 rounded-xl bg-primary text-on-primary text-xs font-semibold inline-flex items-center gap-1"
                >
                  <Plus size={14} />
                  <span>{lang === 'bm' ? 'Sasaran' : 'New Goal'}</span>
                </button>
              </div>

              {savingsGoals.length === 0 ? (
                <div className="py-5 px-4 rounded-xl bg-surface-container-low/60 border border-dashed border-outline-variant/50 text-center flex flex-col items-center gap-2">
                  <div className="w-9 h-9 rounded-xl bg-primary-fixed/60 text-primary flex items-center justify-center">
                    <Target size={17} />
                  </div>
                  <p className="text-xs font-semibold text-on-surface">
                    {lang === 'bm' ? 'Belum ada sasaran simpanan' : 'No savings goals yet'}
                  </p>
                  <p className="text-xs text-on-surface-variant max-w-sm">
                    {lang === 'bm'
                      ? 'Cipta tabung simpanan untuk komputer riba, kecemasan, atau yuran semester.'
                      : 'Create a savings goal with a target date for emergencies, laptop, or semester fees.'}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setGoalTitle('');
                      setGoalTarget('');
                      setGoalDate('');
                      setGoalError(null);
                      setGoalModalOpen(true);
                    }}
                    className="mt-1 min-h-[44px] px-4 rounded-xl bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container inline-flex items-center gap-1"
                  >
                    <Plus size={14} />
                    <span>{lang === 'bm' ? 'Cipta Sasaran' : 'New Goal'}</span>
                  </button>
                </div>
              ) : (
                <div className="flex flex-col gap-3">
                  {savingsGoals.map((g) => {
                    const pct =
                      g.targetAmount > 0
                        ? Math.min(100, Math.round((g.currentAmount / g.targetAmount) * 100))
                        : 0;
                    return (
                      <div
                        key={g.id}
                        className="p-3.5 rounded-xl bg-surface-container-lowest/75 border border-outline-variant/30 flex flex-col gap-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-on-surface truncate">{g.title}</p>
                            <p className="text-[11px] text-on-surface-variant tabular-nums">
                              {formatRM(g.currentAmount)} / {formatRM(g.targetAmount)} ({pct}%)
                              {g.targetDateKey ? ` · ${g.targetDateKey}` : ''}
                            </p>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                setTopUpGoal(g);
                                setTopUpAmount('');
                                setTopUpError(null);
                              }}
                              className="min-h-[44px] px-3 rounded-lg bg-primary-fixed text-on-primary-fixed-variant text-xs font-semibold hover:opacity-90"
                            >
                              + {lang === 'bm' ? 'Tambah' : 'Top Up'}
                            </button>
                            <button
                              type="button"
                              aria-label={lang === 'bm' ? `Padam ${g.title}` : `Delete ${g.title}`}
                              onClick={() => onDeleteSavingsGoal(g.id)}
                              className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-lg text-outline hover:text-danger flex items-center justify-center"
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </div>
                        <div className="w-full h-2 rounded-full bg-surface-container-high overflow-hidden">
                          <div className="h-full rounded-full bg-success" style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>

          {/* Academic & Bill Reminders */}
          {onSaveReminder && (
            <section className="glass-card rounded-2xl p-5 sm:p-6 flex flex-col gap-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <CalendarClock size={18} className="text-primary shrink-0" />
                  <div className="min-w-0">
                    <h2 className="text-base font-bold text-on-surface truncate">
                      {t(lang, 'academic_reminders')}
                    </h2>
                    <p className="text-xs text-on-surface-variant">
                      {lang === 'bm'
                        ? 'Yuran pengajian, kolej kediaman, bil utiliti & tarikh penting.'
                        : 'Tuition fees, hostel rent, registrations, books & campus bills.'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => openReminderModal()}
                  className="min-h-[44px] px-3.5 rounded-xl bg-primary text-on-primary text-xs font-semibold inline-flex items-center gap-1 shrink-0"
                >
                  <Plus size={14} />
                  <span>{t(lang, 'add')}</span>
                </button>
              </div>

              {notifPermission !== 'unsupported' && (
                <div className="p-3 rounded-xl bg-surface-container-low/75 border border-outline-variant/30 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div className="flex items-start gap-2.5 min-w-0">
                    <BellRing size={16} className="text-primary shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-on-surface">
                        {lang === 'bm'
                          ? 'Makluman Dalam Aplikasi & Pelayar'
                          : 'In-App & Browser Alerts'}
                      </p>
                      <p className="text-[11px] text-on-surface-variant leading-relaxed">
                        {lang === 'bm'
                          ? 'Amaran dipaparkan di Papan Pemuka & ikon loceng apabila dibuka. Tiada penggera latar belakang jika aplikasi ditutup.'
                          : 'Reminders show on your Dashboard & bell menu when open. Background alarms when closed are not supported.'}
                      </p>
                    </div>
                  </div>
                  {notifPermission === 'default' ? (
                    <button
                      type="button"
                      onClick={handleRequestBrowserNotifications}
                      className="min-h-[40px] px-3 rounded-lg bg-primary-fixed text-on-primary-fixed-variant text-xs font-semibold shrink-0 hover:opacity-90"
                    >
                      {lang === 'bm' ? 'Benarkan Notifikasi' : 'Enable Browser Alerts'}
                    </button>
                  ) : (
                    <span className="px-2.5 py-1 rounded-lg bg-surface-container text-[11px] font-semibold text-on-surface-variant shrink-0">
                      {notifPermission === 'granted'
                        ? lang === 'bm'
                          ? 'Dibenarkan'
                          : 'Allowed'
                        : lang === 'bm'
                          ? 'Disekat pelayar'
                          : 'Blocked'}
                    </span>
                  )}
                </div>
              )}

              {sortedReminders.length === 0 ? (
                <div className="py-5 px-4 rounded-xl bg-surface-container-low/60 border border-dashed border-outline-variant/50 text-center flex flex-col items-center gap-2">
                  <div className="w-9 h-9 rounded-xl bg-primary-fixed/60 text-primary flex items-center justify-center">
                    <CalendarClock size={17} />
                  </div>
                  <p className="text-xs font-semibold text-on-surface">
                    {lang === 'bm' ? 'Tiada peringatan akademik lagi' : 'No academic or bill reminders yet'}
                  </p>
                  <p className="text-xs text-on-surface-variant max-w-sm">
                    {lang === 'bm'
                      ? 'Simpan tarikh akhir yuran atau bil kolej supaya tidak terlepas.'
                      : 'Add fee deadlines or campus bills so upcoming payments stay visible.'}
                  </p>
                  <button
                    type="button"
                    onClick={() => openReminderModal()}
                    className="mt-1 min-h-[44px] px-4 rounded-xl bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container inline-flex items-center gap-1"
                  >
                    <Plus size={14} />
                    <span>{lang === 'bm' ? 'Tambah Peringatan' : 'Add Reminder'}</span>
                  </button>
                </div>
              ) : (
                <div className="flex flex-col gap-2">
                  {sortedReminders.map((rem) => {
                    const isDone = rem.status === 'completed';
                    const isOverdue = !isDone && rem.dueDateKey < today.dateKey;
                    const catText = REMINDER_CATEGORY_LABELS[rem.category]?.[lang] ?? rem.category;
                    return (
                      <div
                        key={rem.id}
                        className={`p-3.5 rounded-xl border flex items-center justify-between gap-2 ${
                          isOverdue
                            ? 'bg-error-container/30 border-danger/40'
                            : 'bg-surface-container-lowest/75 border-outline-variant/30'
                        }`}
                      >
                        <div className="flex items-start gap-2.5 min-w-0">
                          <button
                            type="button"
                            aria-label={
                              isDone
                                ? lang === 'bm'
                                  ? `Tandakan belum selesai: ${rem.title}`
                                  : `Mark pending: ${rem.title}`
                                : lang === 'bm'
                                  ? `Tandakan selesai: ${rem.title}`
                                  : `Mark completed: ${rem.title}`
                            }
                            onClick={() =>
                              onSaveReminder(
                                {
                                  ...rem,
                                  status: isDone ? 'pending' : 'completed',
                                },
                                false,
                              )
                            }
                            className={`w-10 h-10 min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                              isDone
                                ? 'bg-success/15 text-success'
                                : 'bg-surface-container-low text-outline hover:text-primary'
                            }`}
                          >
                            <CheckCircle2 size={18} />
                          </button>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span
                                className={`text-sm font-bold break-words ${
                                  isDone ? 'line-through text-on-surface-variant' : 'text-on-surface'
                                }`}
                              >
                                {rem.title}
                              </span>
                              <span className="px-2 py-0.5 rounded-md bg-surface-container text-[10px] font-semibold text-on-surface-variant">
                                {catText}
                              </span>
                              {isOverdue && (
                                <span className="px-2 py-0.5 rounded-md bg-danger text-white text-[10px] font-bold">
                                  {lang === 'bm' ? 'Tertunggak' : 'Overdue'}
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-on-surface-variant tabular-nums mt-0.5">
                              {formatShortDate(rem.dueDateKey, lang)}
                              {rem.amount > 0 ? ` · ${formatRM(rem.amount)}` : ''}
                            </p>
                            {rem.notes && (
                              <p className="text-[11px] text-on-surface-variant break-words mt-0.5">
                                {rem.notes}
                              </p>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-0.5 shrink-0">
                          <button
                            type="button"
                            aria-label={lang === 'bm' ? `Sunting ${rem.title}` : `Edit ${rem.title}`}
                            onClick={() => openReminderModal(rem)}
                            className="w-10 h-10 min-w-[40px] min-h-[40px] rounded-lg text-outline hover:text-primary flex items-center justify-center"
                          >
                            <Edit3 size={15} />
                          </button>
                          {onDeleteReminder && (
                            <button
                              type="button"
                              aria-label={lang === 'bm' ? `Padam ${rem.title}` : `Delete ${rem.title}`}
                              onClick={() => onDeleteReminder(rem.id)}
                              className="w-10 h-10 min-w-[40px] min-h-[40px] rounded-lg text-outline hover:text-danger flex items-center justify-center"
                            >
                              <Trash2 size={15} />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          )}
        </div>
      )}

      {/* TAB 3: ACCOUNT, PREFERENCES, DATA & HELP */}
      {settingsTab === 'account' && (
        <div className="flex flex-col gap-4 min-w-0">
          {/* Student Profile Card with Avatar Upload */}
          <section className="glass-card rounded-2xl p-5 sm:p-6 flex flex-col gap-4">
            <input
              ref={avatarInputRef}
              type="file"
              accept="image/*"
              onChange={handleAvatarFileChange}
              className="hidden"
            />
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3.5 min-w-0">
                <button
                  type="button"
                  disabled={uploadingAvatar}
                  onClick={() => (onOpenPhotoViewer ? onOpenPhotoViewer() : avatarInputRef.current?.click())}
                  aria-label={t(lang, user.avatarUrl ? 'change_photo' : 'upload_photo')}
                  className="relative w-16 h-16 rounded-full bg-primary-fixed text-on-primary-fixed-variant flex items-center justify-center text-lg font-bold shrink-0 overflow-hidden border border-primary/20 shadow-sm group active:scale-95 transition-all"
                >
                  {user.avatarUrl ? (
                    <img
                      src={user.avatarUrl}
                      alt={user.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                    />
                  ) : (
                    <span>{userInitials}</span>
                  )}
                  <span className="absolute inset-0 bg-on-background/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
                    <Camera size={18} />
                  </span>
                  {uploadingAvatar && (
                    <span className="absolute inset-0 bg-on-background/55 flex items-center justify-center text-white">
                      <Loader2 size={18} className="animate-spin" />
                    </span>
                  )}
                </button>
                <div className="min-w-0 flex-1">
                  <h2 className="text-base font-bold text-on-surface truncate">{user.name}</h2>
                  <p className="text-sm text-on-surface-variant break-words leading-snug">
                    {user.email}
                  </p>
                  <p className="text-xs font-medium text-primary mt-0.5 break-words">
                    {displayCampus}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={uploadingAvatar}
                  onClick={() => (onOpenPhotoViewer ? onOpenPhotoViewer() : avatarInputRef.current?.click())}
                  className="min-h-[44px] px-3.5 rounded-xl bg-primary-fixed/60 text-on-primary-fixed-variant text-xs font-semibold hover:bg-primary-fixed inline-flex items-center justify-center gap-1.5 disabled:opacity-60 active:scale-95 transition-all shadow-xs"
                >
                  {uploadingAvatar ? (
                    <Loader2 size={14} className="animate-spin" />
                  ) : (
                    <Camera size={14} />
                  )}
                  <span>{t(lang, user.avatarUrl ? 'change_photo' : 'upload_photo')}</span>
                </button>
                {user.avatarUrl && (
                  <button
                    type="button"
                    disabled={uploadingAvatar}
                    onClick={handleRemoveAvatar}
                    className="min-h-[44px] px-3 rounded-xl bg-error-container/40 text-danger text-xs font-semibold hover:bg-error-container inline-flex items-center justify-center gap-1 disabled:opacity-60"
                  >
                    <Trash2 size={14} />
                    <span>{t(lang, 'remove_photo')}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setDraftName(user.name);
                    setDraftCampus(displayCampus);
                    setDraftPayday(String(user.paydayDay || 1));
                    setDraftAllowance(user.monthlyAllowance > 0 ? user.monthlyAllowance.toFixed(2) : '');
                    setDraftCarryOver(user.carryOverEnabled);
                    setAvatarError(null);
                    setEditProfileOpen(true);
                  }}
                  className="min-h-[44px] px-4 rounded-xl bg-surface-container-low text-on-surface text-xs font-semibold hover:bg-surface-container inline-flex items-center justify-center gap-1.5 border border-outline-variant/40"
                >
                  <Edit3 size={14} />
                  <span>{lang === 'en' ? 'Edit Profile' : 'Sunting Profil'}</span>
                </button>
              </div>
            </div>

            {avatarError && (
              <p role="alert" className="text-xs font-semibold text-danger">
                {avatarError}
              </p>
            )}
          </section>

          {/* Appearance, Language & Reminders */}
          <section className="glass-card rounded-2xl p-5 sm:p-6 flex flex-col gap-2">
            <div className="flex items-center gap-2 mb-1">
              <Bell size={18} className="text-primary" />
              <h2 className="text-base font-bold text-on-surface">
                {lang === 'bm' ? 'Paparan, Bahasa & Peringatan' : 'Appearance, Language & Reminders'}
              </h2>
            </div>

            <div className="divide-y divide-outline-variant/25">
              {/* Night Mode Toggle */}
              <SwitchRow
                id="toggle-night-mode"
                label={lang === 'bm' ? 'Mod Malam (Gelap)' : 'Night Mode (Dark)'}
                description={
                  lang === 'bm'
                    ? 'Tukar antara paparan cerah dan gelap untuk keselesaan mata.'
                    : 'Switch between light and dark theme across the whole app.'
                }
                checked={theme === 'dark'}
                onChange={(next) => {
                  if ((next && theme !== 'dark') || (!next && theme === 'dark')) {
                    onToggleTheme();
                  }
                }}
              />

              {/* Language Segmented Control (BM | EN) */}
              <div className="min-h-[56px] py-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <Globe size={16} className="text-primary shrink-0" />
                  <div className="min-w-0">
                    <span className="block text-sm font-semibold text-on-surface">
                      {lang === 'bm' ? 'Bahasa Aplikasi' : 'App Language'}
                    </span>
                    <span className="block text-xs text-on-surface-variant">
                      {lang === 'bm' ? 'Bahasa Melayu atau Inggeris' : 'Bahasa Melayu or English'}
                    </span>
                  </div>
                </div>
                <div
                  role="group"
                  aria-label={lang === 'bm' ? 'Bahasa Aplikasi' : 'App Language'}
                  className="grid grid-cols-2 p-1 rounded-xl bg-surface-container-low border border-outline-variant/40 gap-1 shrink-0"
                >
                  <button
                    type="button"
                    aria-pressed={lang === 'bm'}
                    onClick={() => {
                      if (lang !== 'bm') onToggleLang();
                    }}
                    className={`min-h-[38px] min-w-[46px] px-3 rounded-lg text-xs font-bold transition-all ${
                      lang === 'bm'
                        ? 'bg-primary text-on-primary shadow-sm'
                        : 'text-on-surface-variant hover:text-on-surface'
                    }`}
                  >
                    BM
                  </button>
                  <button
                    type="button"
                    aria-pressed={lang === 'en'}
                    onClick={() => {
                      if (lang !== 'en') onToggleLang();
                    }}
                    className={`min-h-[38px] min-w-[46px] px-3 rounded-lg text-xs font-bold transition-all ${
                      lang === 'en'
                        ? 'bg-primary text-on-primary shadow-sm'
                        : 'text-on-surface-variant hover:text-on-surface'
                    }`}
                  >
                    EN
                  </button>
                </div>
              </div>

              {/* Currency Display Row */}
              <div className="min-h-[56px] py-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <Coins size={16} className="text-primary shrink-0" />
                  <div className="min-w-0">
                    <span className="block text-sm font-semibold text-on-surface">
                      {t(lang, 'currency_label')}
                    </span>
                    <span className="block text-xs text-on-surface-variant">
                      {lang === 'bm' ? 'Mata wang utama aplikasi' : 'Primary display currency'}
                    </span>
                  </div>
                </div>
                <span className="px-3 py-1.5 rounded-xl bg-surface-container-low border border-outline-variant/40 text-xs font-bold text-on-surface shrink-0">
                  {t(lang, 'currency_value')}
                </span>
              </div>

              {/* Reminder Switches */}
              {visibleReminderItems.map((item) => (
                <SwitchRow
                  key={item.key}
                  id={`reminder-${item.key}`}
                  label={lang === 'bm' ? item.bm : item.en}
                  checked={user.reminderPrefs?.[item.key] ?? true}
                  onChange={(checked) =>
                    onUpdateReminderPrefs({
                      ...(user.reminderPrefs ?? {
                        budget80: true,
                        overDailyLimit: true,
                        monthEnd3Days: true,
                        unpaidSplitBill: true,
                        recurringTomorrow: true,
                      }),
                      [item.key]: checked,
                    })
                  }
                />
              ))}
            </div>
          </section>

          {/* Interactive Data & Help Actions */}
          <section className="glass-card rounded-2xl p-5 sm:p-6 flex flex-col gap-5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-on-surface">
                  {lang === 'bm' ? 'Data & Bantuan' : 'Data & Help'}
                </h2>
                <p className="text-xs text-on-surface-variant mt-0.5">
                  {lang === 'bm'
                    ? 'Eksport laporan perbelanjaan, sandaran penuh, atau dapatkan bantuan.'
                    : 'Export your expense reports, download a backup, or get help.'}
                </p>
              </div>
            </div>

            {/* Export & Backup Group */}
            <div className="flex flex-col gap-2.5">
              <span className="text-[11px] font-bold uppercase tracking-wider text-on-surface-variant px-0.5">
                {lang === 'bm' ? 'Eksport & Sandaran' : 'Export & Backup'}
              </span>

              <button
                type="button"
                disabled={expenses.length === 0}
                onClick={() => {
                  exportExpensesToXlsx(expenses, `siswabajet-all-${today.dateKey}.xlsx`, {
                    lang,
                    categories,
                  });
                  markExportDone('xlsx');
                  onShowToast?.(
                    lang === 'bm'
                      ? `${expenses.length} rekod dieksport ke Excel (.xlsx)!`
                      : `Exported ${expenses.length} expenses to Excel (.xlsx)!`,
                  );
                }}
                className="group w-full min-h-[60px] p-3.5 rounded-xl bg-surface-container-low/75 border border-outline-variant/40 flex items-center justify-between gap-3 text-left transition-all hover:bg-surface-container hover:border-primary/40 hover:shadow-sm active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-45 disabled:pointer-events-none"
              >
                <span className="flex items-center gap-3 min-w-0">
                  <span className="w-10 h-10 rounded-xl bg-success/15 text-success flex items-center justify-center shrink-0 transition-transform group-hover:scale-105">
                    {completedExport === 'xlsx' ? <Check size={18} /> : <FileSpreadsheet size={18} />}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold text-on-surface break-words leading-snug">
                      {lang === 'bm' ? 'Eksport Perbelanjaan (Excel .xlsx)' : 'Export Expenses (Excel .xlsx)'}
                    </span>
                    <span className="block text-xs text-on-surface-variant break-words mt-0.5">
                      {expenses.length === 0
                        ? lang === 'bm'
                          ? 'Tiada rekod untuk dieksport lagi'
                          : 'No expenses to export yet'
                        : lang === 'bm'
                          ? `${expenses.length} rekod · Lajur tarikh kemas & formula jumlah`
                          : `${expenses.length} records · Auto-sized dates & SUM formula`}
                    </span>
                  </span>
                </span>
                <span className="flex items-center gap-1.5 shrink-0">
                  {completedExport === 'xlsx' ? (
                    <span className="text-xs font-bold text-success">
                      {lang === 'bm' ? 'Disimpan' : 'Saved'}
                    </span>
                  ) : (
                    <ChevronRight
                      size={16}
                      className="text-on-surface-variant transition-transform group-hover:translate-x-0.5 group-hover:text-primary"
                    />
                  )}
                </span>
              </button>

              <button
                type="button"
                disabled={expenses.length === 0}
                onClick={() => {
                  exportExpensesToCsv(expenses, `siswabajet-all-${today.dateKey}.csv`, {
                    lang,
                    categories,
                  });
                  markExportDone('csv');
                  onShowToast?.(
                    lang === 'bm'
                      ? `${expenses.length} rekod dieksport ke CSV!`
                      : `Exported ${expenses.length} expenses to CSV!`,
                  );
                }}
                className="group w-full min-h-[60px] p-3.5 rounded-xl bg-surface-container-low/75 border border-outline-variant/40 flex items-center justify-between gap-3 text-left transition-all hover:bg-surface-container hover:border-primary/40 hover:shadow-sm active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-45 disabled:pointer-events-none"
              >
                <span className="flex items-center gap-3 min-w-0">
                  <span className="w-10 h-10 rounded-xl bg-primary/15 text-primary flex items-center justify-center shrink-0 transition-transform group-hover:scale-105">
                    {completedExport === 'csv' ? <Check size={18} /> : <Download size={18} />}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold text-on-surface break-words leading-snug">
                      {lang === 'bm' ? 'Eksport Perbelanjaan (CSV)' : 'Export Expenses (CSV)'}
                    </span>
                    <span className="block text-xs text-on-surface-variant break-words mt-0.5">
                      {expenses.length === 0
                        ? lang === 'bm'
                          ? 'Tiada rekod untuk dieksport lagi'
                          : 'No expenses to export yet'
                        : lang === 'bm'
                          ? `${expenses.length} rekod · Fail teks UTF-8 dengan masa MYT`
                          : `${expenses.length} records · Universal UTF-8 text with MYT time`}
                    </span>
                  </span>
                </span>
                <span className="flex items-center gap-1.5 shrink-0">
                  {completedExport === 'csv' ? (
                    <span className="text-xs font-bold text-success">
                      {lang === 'bm' ? 'Disimpan' : 'Saved'}
                    </span>
                  ) : (
                    <ChevronRight
                      size={16}
                      className="text-on-surface-variant transition-transform group-hover:translate-x-0.5 group-hover:text-primary"
                    />
                  )}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onDownloadAllData();
                  markExportDone('json');
                }}
                className="group w-full min-h-[60px] p-3.5 rounded-xl bg-surface-container-low/75 border border-outline-variant/40 flex items-center justify-between gap-3 text-left transition-all hover:bg-surface-container hover:border-primary/40 hover:shadow-sm active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <span className="flex items-center gap-3 min-w-0">
                  <span className="w-10 h-10 rounded-xl bg-secondary-fixed text-on-secondary-fixed flex items-center justify-center shrink-0 transition-transform group-hover:scale-105">
                    {completedExport === 'json' ? <Check size={18} /> : <FileJson size={18} />}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold text-on-surface break-words leading-snug">
                      {lang === 'bm' ? 'Muat Turun Sandaran Penuh (JSON)' : 'Download Full Backup (JSON)'}
                    </span>
                    <span className="block text-xs text-on-surface-variant break-words mt-0.5">
                      {lang === 'bm'
                        ? 'Semua transaksi, pendapatan, sasaran & bil kumpulan'
                        : 'All expenses, income, savings goals & group bills'}
                    </span>
                  </span>
                </span>
                <span className="flex items-center gap-1.5 shrink-0">
                  {completedExport === 'json' ? (
                    <span className="text-xs font-bold text-success">
                      {lang === 'bm' ? 'Disimpan' : 'Saved'}
                    </span>
                  ) : (
                    <ChevronRight
                      size={16}
                      className="text-on-surface-variant transition-transform group-hover:translate-x-0.5 group-hover:text-primary"
                    />
                  )}
                </span>
              </button>
            </div>

            {/* Help & Legal Group */}
            <div className="flex flex-col gap-2.5 pt-2 border-t border-outline-variant/25">
              <span className="text-[11px] font-bold uppercase tracking-wider text-on-surface-variant px-0.5">
                {lang === 'bm' ? 'Bantuan & Dasar' : 'Help & Legal'}
              </span>

              <button
                type="button"
                onClick={onStartGuidedTour}
                className="group w-full min-h-[60px] p-3.5 rounded-xl bg-surface-container-low/75 border border-outline-variant/40 flex items-center justify-between gap-3 text-left transition-all hover:bg-surface-container hover:border-primary/40 hover:shadow-sm active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <span className="flex items-center gap-3 min-w-0">
                  <span className="w-10 h-10 rounded-xl bg-primary-fixed text-on-primary-fixed-variant flex items-center justify-center shrink-0 transition-transform group-hover:scale-105">
                    <Compass size={18} />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold text-on-surface break-words leading-snug">
                      {lang === 'bm' ? 'Ulang Panduan 4-Langkah' : 'Replay 4-Step Guided Tour'}
                    </span>
                    <span className="block text-xs text-on-surface-variant break-words mt-0.5">
                      {lang === 'bm'
                        ? 'Lihat semula fungsi utama papan pemuka, belanja & bil kongsi'
                        : 'Quick walkthrough of Dashboard, Quick Add & Split Bills'}
                    </span>
                  </span>
                </span>
                <ChevronRight
                  size={16}
                  className="text-on-surface-variant shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:text-primary"
                />
              </button>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setLegalTabOpen('privacy')}
                  className="group w-full min-h-[56px] p-3.5 rounded-xl bg-surface-container-low/75 border border-outline-variant/40 flex items-center justify-between gap-2.5 text-left transition-all hover:bg-surface-container hover:border-primary/40 hover:shadow-sm active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <span className="w-9 h-9 rounded-xl bg-primary/12 text-primary flex items-center justify-center shrink-0 transition-transform group-hover:scale-105">
                      <ShieldCheck size={17} />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold text-on-surface break-words leading-snug">
                        {lang === 'bm' ? 'Dasar Privasi' : 'Privacy Policy'}
                      </span>
                      <span className="block text-[11px] text-on-surface-variant break-words">
                        {lang === 'bm' ? 'Keselamatan data anda' : 'How your data stays safe'}
                      </span>
                    </span>
                  </span>
                  <ChevronRight
                    size={15}
                    className="text-on-surface-variant shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:text-primary"
                  />
                </button>

                <button
                  type="button"
                  onClick={() => setLegalTabOpen('terms')}
                  className="group w-full min-h-[56px] p-3.5 rounded-xl bg-surface-container-low/75 border border-outline-variant/40 flex items-center justify-between gap-2.5 text-left transition-all hover:bg-surface-container hover:border-primary/40 hover:shadow-sm active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <span className="w-9 h-9 rounded-xl bg-surface-container-high text-on-surface-variant flex items-center justify-center shrink-0 transition-transform group-hover:scale-105">
                      <FileText size={17} />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold text-on-surface break-words leading-snug">
                        {lang === 'bm' ? 'Terma Penggunaan' : 'Terms of Use'}
                      </span>
                      <span className="block text-[11px] text-on-surface-variant break-words">
                        {lang === 'bm' ? 'Garis panduan aplikasi' : 'App usage guidelines'}
                      </span>
                    </span>
                  </span>
                  <ChevronRight
                    size={15}
                    className="text-on-surface-variant shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:text-primary"
                  />
                </button>
              </div>

              <a
                href={`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(lang === 'bm' ? 'Bantuan SiswaBajet' : 'SiswaBajet Support')}`}
                className="group w-full min-h-[56px] p-3.5 rounded-xl bg-surface-container-low/75 border border-outline-variant/40 flex items-center justify-between gap-3 text-left transition-all hover:bg-surface-container hover:border-primary/40 hover:shadow-sm active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <span className="flex items-center gap-3 min-w-0">
                  <span className="w-9 h-9 rounded-xl bg-surface-container-high text-primary flex items-center justify-center shrink-0 transition-transform group-hover:scale-105">
                    <Mail size={17} />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold text-on-surface break-words leading-snug">
                      {lang === 'bm' ? 'Hubungi Sokongan / Lapor Masalah' : 'Contact Support / Report Issue'}
                    </span>
                    <span className="block text-[11px] text-on-surface-variant break-all">
                      {SUPPORT_EMAIL}
                    </span>
                  </span>
                </span>
                <ChevronRight
                  size={15}
                  className="text-on-surface-variant shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:text-primary"
                />
              </a>
            </div>
          </section>

          {/* Account Actions */}
          <section className="glass-card rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row gap-3">
            <button
              type="button"
              onClick={onSignOut}
              className="flex-1 min-h-[46px] px-4 rounded-xl border border-outline-variant text-on-surface text-sm font-semibold hover:bg-surface-container inline-flex items-center justify-center gap-2"
            >
              <LogOut size={16} />
              <span>{t(lang, 'sign_out')}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setDeleteAcctError(null);
                setDeleteAcctOpen(true);
              }}
              className="flex-1 min-h-[46px] px-4 rounded-xl bg-error-container/50 text-danger text-sm font-semibold hover:bg-error-container inline-flex items-center justify-center gap-2"
            >
              <Trash2 size={16} />
              <span>{lang === 'bm' ? 'Padam Akaun' : 'Delete Account'}</span>
            </button>
          </section>
        </div>
      )}

      {/* Modals (Mobile Bottom-Sheet Responsive: 85dvh + sheet-enter + 16px mobile inputs) */}
      {addIncomeOpen && (
        <div
          className="fixed inset-0 z-50 bg-on-background/45 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setAddIncomeOpen(false);
          }}
        >
          <form
            onSubmit={handleSaveIncome}
            className="w-full max-w-md glass-card bg-surface-container-lowest/95 rounded-t-3xl sm:rounded-2xl p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:pb-6 flex flex-col gap-4 shadow-2xl max-h-[85dvh] overflow-y-auto sheet-enter"
          >
            <div className="w-10 h-1 rounded-full bg-outline-variant/50 mx-auto -mt-2 mb-1 sm:hidden" />
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-on-surface">
                {lang === 'en' ? 'Add Income' : 'Tambah Pendapatan'}
              </h3>
              <button
                type="button"
                aria-label={lang === 'bm' ? 'Tutup' : 'Close'}
                onClick={() => setAddIncomeOpen(false)}
                className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-full bg-surface-container-low flex items-center justify-center"
              >
                <X size={16} />
              </button>
            </div>
            <input
              type="text"
              required
              autoFocus
              value={incName}
              onChange={(e) => setIncName(e.target.value)}
              placeholder={lang === 'en' ? 'e.g. PTPTN / Family Allowance' : 'cth. PTPTN / Elaun'}
              className="w-full min-h-[48px] px-3 rounded-xl bg-surface-container-low border border-outline-variant text-base sm:text-sm"
            />
            <div className="grid grid-cols-2 gap-3">
              <select
                value={incType}
                onChange={(e) => setIncType(e.target.value as IncomeSourceType)}
                className="min-h-[48px] px-3 rounded-xl bg-surface-container-low border border-outline-variant text-base sm:text-xs font-semibold"
              >
                <option value="allowance">{lang === 'bm' ? 'Elaun Keluarga' : 'Allowance'}</option>
                <option value="ptptn">PTPTN</option>
                <option value="jpa">JPA</option>
                <option value="mara">MARA</option>
                <option value="part_time">{lang === 'bm' ? 'Sambilan' : 'Part-time'}</option>
                <option value="other">{lang === 'bm' ? 'Lain-lain' : 'Other'}</option>
              </select>
              <input
                type="date"
                value={incDateKey}
                onChange={(e) => setIncDateKey(e.target.value)}
                className="min-h-[48px] px-3 rounded-xl bg-surface-container-low border border-outline-variant text-base sm:text-xs"
              />
            </div>
            <div className="relative flex items-center">
              <span className="absolute left-3 text-sm font-bold text-on-surface-variant">RM</span>
              <input
                type="text"
                inputMode="decimal"
                placeholder="0.00"
                value={incAmount}
                onChange={(e) => {
                  setIncError(null);
                  setIncAmount(sanitizeDecimalDraft(e.target.value));
                }}
                className="w-full min-h-[48px] pl-11 pr-3 rounded-xl bg-surface-container-low border border-outline-variant text-base font-bold tabular-nums"
              />
            </div>
            <label className="flex items-center gap-2.5 text-sm font-medium text-on-surface cursor-pointer min-h-[44px]">
              <input
                type="checkbox"
                checked={incRecurring}
                onChange={(e) => setIncRecurring(e.target.checked)}
                className="h-4 w-4 rounded text-primary"
              />
              <span>{lang === 'bm' ? 'Berulang setiap bulan' : 'Repeats monthly'}</span>
            </label>
            <label className="flex items-center gap-2.5 text-sm font-medium text-on-surface cursor-pointer min-h-[44px]">
              <input
                type="checkbox"
                checked={incSmoothed}
                onChange={(e) => setIncSmoothed(e.target.checked)}
                className="h-4 w-4 rounded text-primary"
              />
              <span>
                {lang === 'en'
                  ? 'Lump-sum semester allowance (smooth over months)'
                  : 'Elaun semester sekali gus (bahagi ikut bulan)'}
              </span>
            </label>
            {incSmoothed && (
              <div className="flex items-center gap-2">
                <span className="text-sm text-on-surface-variant">
                  {lang === 'en' ? 'Months:' : 'Bulan:'}
                </span>
                <input
                  type="number"
                  min="1"
                  max="12"
                  value={incSemMonths}
                  onChange={(e) => setIncSemMonths(e.target.value)}
                  className="w-24 min-h-[44px] px-3 rounded-lg bg-surface-container-low border border-outline-variant text-base sm:text-sm tabular-nums"
                />
              </div>
            )}
            {incError && <p className="text-xs font-semibold text-danger">{incError}</p>}
            <button
              type="submit"
              className="min-h-[48px] rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container"
            >
              {lang === 'en' ? 'Save Income' : 'Simpan Pendapatan'}
            </button>
          </form>
        </div>
      )}

      {catModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-on-background/45 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setCatModalOpen(false);
          }}
        >
          <form
            onSubmit={handleSaveCategorySubmit}
            className="w-full max-w-md glass-card bg-surface-container-lowest/95 rounded-t-3xl sm:rounded-2xl p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:pb-6 flex flex-col gap-4 shadow-2xl max-h-[85dvh] overflow-y-auto sheet-enter"
          >
            <div className="w-10 h-1 rounded-full bg-outline-variant/50 mx-auto -mt-2 mb-1 sm:hidden" />
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-on-surface">
                {editingCat
                  ? lang === 'bm'
                    ? 'Sunting Kategori'
                    : 'Edit Category'
                  : lang === 'bm'
                    ? 'Tambah Kategori Baharu'
                    : 'Add Custom Category'}
              </h3>
              <button
                type="button"
                aria-label={lang === 'bm' ? 'Tutup' : 'Close'}
                onClick={() => setCatModalOpen(false)}
                className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-full bg-surface-container-low flex items-center justify-center"
              >
                <X size={16} />
              </button>
            </div>
            <div>
              <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                {lang === 'bm' ? 'Nama Kategori' : 'Category Name'}
              </label>
              <input
                type="text"
                required
                disabled={Boolean(editingCat?.isDefault)}
                value={catName}
                onChange={(e) => setCatName(e.target.value)}
                placeholder="e.g. Printing / Dobi"
                className="w-full min-h-[48px] px-3 rounded-xl bg-surface-container-low border border-outline-variant text-base sm:text-sm disabled:opacity-60"
              />
            </div>
            {budgetLimitsEnabled ? (
              <div>
                <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                  {lang === 'bm' ? 'Had Bajet Bulanan (RM, pilihan)' : 'Monthly Budget Limit (RM, optional)'}
                </label>
                <div className="relative flex items-center">
                  <span className="absolute left-3 text-sm font-bold text-on-surface-variant">RM</span>
                  <input
                    type="text"
                    inputMode="decimal"
                    placeholder="0.00"
                    value={catBudget}
                    onChange={(e) => {
                      setCatError(null);
                      setCatBudget(sanitizeDecimalDraft(e.target.value));
                    }}
                    className="w-full min-h-[48px] pl-11 pr-3 rounded-xl bg-surface-container-low border border-outline-variant text-base sm:text-sm tabular-nums"
                  />
                </div>
              </div>
            ) : (
              <p className="text-xs text-on-surface-variant bg-surface-container-low/75 px-3 py-2.5 rounded-xl border border-outline-variant/30">
                {lang === 'bm'
                  ? 'Had bajet kategori dimatikan dalam Tetapan.'
                  : 'Category budget limits are currently disabled in Settings.'}
              </p>
            )}
            <div>
              <span className="block text-xs font-semibold text-on-surface-variant mb-1.5">
                {lang === 'bm' ? 'Ikon & Warna' : 'Icon & Color'}
              </span>
              <div className="flex flex-wrap gap-2 mb-2.5">
                {CATEGORY_ICON_OPTIONS.map((ic) => (
                  <button
                    key={ic}
                    type="button"
                    onClick={() => setCatIcon(ic)}
                    className={`w-11 h-11 rounded-lg flex items-center justify-center border ${
                      catIcon === ic
                        ? 'bg-primary text-on-primary border-primary'
                        : 'bg-surface-container-low text-on-surface-variant border-outline-variant/40'
                    }`}
                  >
                    <CategoryIcon icon={ic} size={16} />
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap gap-2.5">
                {COLOR_SWATCHES.map((col) => (
                  <button
                    key={col}
                    type="button"
                    onClick={() => setCatColor(col)}
                    className={`w-8 h-8 rounded-full border-2 ${
                      catColor === col ? 'border-on-surface scale-110' : 'border-transparent'
                    }`}
                    style={{ backgroundColor: col }}
                  />
                ))}
              </div>
            </div>
            {catError && <p className="text-xs font-semibold text-danger">{catError}</p>}
            <button
              type="submit"
              className="min-h-[48px] rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container"
            >
              {lang === 'bm' ? 'Simpan Kategori' : 'Save Category'}
            </button>
          </form>
        </div>
      )}

      {editCommitmentsOpen && (
        <div
          className="fixed inset-0 z-50 bg-on-background/45 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setEditCommitmentsOpen(false);
          }}
        >
          <div className="w-full max-w-md glass-card bg-surface-container-lowest/95 rounded-t-3xl sm:rounded-2xl p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:pb-6 flex flex-col gap-4 shadow-2xl max-h-[85dvh] overflow-y-auto sheet-enter">
            <div className="w-10 h-1 rounded-full bg-outline-variant/50 mx-auto -mt-2 mb-1 sm:hidden" />
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-on-surface">{t(lang, 'fixed_commitments')}</h3>
              <button
                type="button"
                aria-label={lang === 'bm' ? 'Tutup' : 'Close'}
                onClick={() => setEditCommitmentsOpen(false)}
                className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-full bg-surface-container-low flex items-center justify-center"
              >
                <X size={16} />
              </button>
            </div>
            <div className="space-y-2 max-h-56 overflow-y-auto">
              {draftCommitments.map((c) => (
                <div key={c.id} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={c.name}
                    onChange={(e) =>
                      setDraftCommitments((prev) =>
                        prev.map((item) =>
                          item.id === c.id ? { ...item, name: e.target.value } : item,
                        ),
                      )
                    }
                    className="flex-1 min-w-0 min-h-[44px] px-2.5 rounded-lg bg-surface-container-low border border-outline-variant text-base sm:text-xs"
                  />
                  <input
                    type="number"
                    step="0.01"
                    value={c.amount}
                    onChange={(e) =>
                      setDraftCommitments((prev) =>
                        prev.map((item) =>
                          item.id === c.id
                            ? { ...item, amount: Number.parseFloat(e.target.value) || 0 }
                            : item,
                        ),
                      )
                    }
                    className="w-24 min-h-[44px] px-2.5 rounded-lg bg-surface-container-low border border-outline-variant text-base sm:text-xs tabular-nums"
                  />
                  <button
                    type="button"
                    aria-label={lang === 'bm' ? 'Padam' : 'Delete'}
                    onClick={() =>
                      setDraftCommitments((prev) => prev.filter((item) => item.id !== c.id))
                    }
                    className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-lg text-outline hover:text-danger flex items-center justify-center shrink-0"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              ))}
            </div>
            <div className="flex items-center gap-2 pt-2 border-t border-outline-variant/30">
              <input
                type="text"
                value={newComName}
                onChange={(e) => setNewComName(e.target.value)}
                placeholder={lang === 'en' ? 'New commitment' : 'Komitmen baharu'}
                className="flex-1 min-w-0 min-h-[44px] px-2.5 rounded-lg bg-surface-container-low border border-outline-variant text-base sm:text-xs"
              />
              <input
                type="text"
                inputMode="decimal"
                placeholder="0.00"
                value={newComAmount}
                onChange={(e) => setNewComAmount(sanitizeDecimalDraft(e.target.value))}
                className="w-24 min-h-[44px] px-2.5 rounded-lg bg-surface-container-low border border-outline-variant text-base sm:text-xs tabular-nums"
              />
              <button
                type="button"
                onClick={() => {
                  const check = validateAmountInput(newComAmount, lang);
                  if (!newComName.trim() || !check.valid) return;
                  setDraftCommitments((prev) => [
                    ...prev,
                    {
                      id: `com-${Date.now()}`,
                      name: newComName.trim(),
                      amount: check.value,
                      icon: 'event_repeat',
                      iconColorClass: 'text-primary',
                    },
                  ]);
                  setNewComName('');
                  setNewComAmount('');
                }}
                className="min-h-[44px] px-3 rounded-lg bg-surface-container text-primary text-xs font-semibold shrink-0"
              >
                + {t(lang, 'add')}
              </button>
            </div>
            <button
              type="button"
              onClick={() => {
                onUpdateCommitments(draftCommitments);
                setEditCommitmentsOpen(false);
              }}
              className="min-h-[48px] rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container"
            >
              {lang === 'en' ? 'Save Commitments' : 'Simpan Komitmen'}
            </button>
          </div>
        </div>
      )}

      {recModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-on-background/45 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setRecModalOpen(false);
          }}
        >
          <form
            onSubmit={handleSaveRecurringSubmit}
            className="w-full max-w-md glass-card bg-surface-container-lowest/95 rounded-t-3xl sm:rounded-2xl p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:pb-6 flex flex-col gap-4 shadow-2xl max-h-[85dvh] overflow-y-auto sheet-enter"
          >
            <div className="w-10 h-1 rounded-full bg-outline-variant/50 mx-auto -mt-2 mb-1 sm:hidden" />
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-on-surface">
                {lang === 'bm' ? 'Tambah Transaksi Berulang' : 'New Recurring Transaction'}
              </h3>
              <button
                type="button"
                aria-label={lang === 'bm' ? 'Tutup' : 'Close'}
                onClick={() => setRecModalOpen(false)}
                className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-full bg-surface-container-low flex items-center justify-center"
              >
                <X size={16} />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setRecKind('expense')}
                className={`min-h-[44px] rounded-xl text-xs font-semibold ${
                  recKind === 'expense'
                    ? 'bg-primary text-on-primary'
                    : 'bg-surface-container-low text-on-surface-variant'
                }`}
              >
                {lang === 'bm' ? 'Perbelanjaan' : 'Expense'}
              </button>
              <button
                type="button"
                onClick={() => setRecKind('income')}
                className={`min-h-[44px] rounded-xl text-xs font-semibold ${
                  recKind === 'income'
                    ? 'bg-primary text-on-primary'
                    : 'bg-surface-container-low text-on-surface-variant'
                }`}
              >
                {lang === 'bm' ? 'Pendapatan / Elaun' : 'Income / Allowance'}
              </button>
            </div>
            <input
              type="text"
              required
              autoFocus
              value={recTitle}
              onChange={(e) => setRecTitle(e.target.value)}
              placeholder={lang === 'bm' ? 'cth. Sewa Bilik / Spotify' : 'e.g. Room Rent / Spotify'}
              className="w-full min-h-[48px] px-3 rounded-xl bg-surface-container-low border border-outline-variant text-base sm:text-sm"
            />
            <div className="relative flex items-center">
              <span className="absolute left-3 text-sm font-bold text-on-surface-variant">RM</span>
              <input
                type="text"
                inputMode="decimal"
                placeholder="0.00"
                value={recAmount}
                onChange={(e) => {
                  setRecError(null);
                  setRecAmount(sanitizeDecimalDraft(e.target.value));
                }}
                className="w-full min-h-[48px] pl-11 pr-3 rounded-xl bg-surface-container-low border border-outline-variant text-base sm:text-sm font-bold tabular-nums"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <select
                value={recFreq}
                onChange={(e) => setRecFreq(e.target.value as 'weekly' | 'monthly')}
                className="min-h-[48px] px-2.5 rounded-xl bg-surface-container-low border border-outline-variant text-base sm:text-xs font-semibold"
              >
                <option value="monthly">{lang === 'bm' ? 'Bulanan' : 'Monthly'}</option>
                <option value="weekly">{lang === 'bm' ? 'Mingguan' : 'Weekly'}</option>
              </select>
              <input
                type="date"
                value={recNextDate}
                onChange={(e) => setRecNextDate(e.target.value)}
                className="min-h-[48px] px-2.5 rounded-xl bg-surface-container-low border border-outline-variant text-base sm:text-xs"
              />
            </div>
            {recKind === 'expense' && (
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={recCat}
                  onChange={(e) => setRecCat(e.target.value)}
                  className="min-h-[48px] px-2.5 rounded-xl bg-surface-container-low border border-outline-variant text-base sm:text-xs font-semibold"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.name}>
                      {translateCategory(lang, c.name, c.nameBm)}
                    </option>
                  ))}
                </select>
                <select
                  value={recPm}
                  onChange={(e) => setRecPm(e.target.value as PaymentMethod)}
                  className="min-h-[48px] px-2.5 rounded-xl bg-surface-container-low border border-outline-variant text-base sm:text-xs font-semibold"
                >
                  {PAYMENT_METHODS.map((pm) => (
                    <option key={pm} value={pm}>
                      {pm}
                    </option>
                  ))}
                </select>
              </div>
            )}
            {recError && <p className="text-xs font-semibold text-danger">{recError}</p>}
            <button
              type="submit"
              className="min-h-[48px] rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container"
            >
              {lang === 'bm' ? 'Simpan Jadual' : 'Save Schedule'}
            </button>
          </form>
        </div>
      )}

      {goalModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-on-background/45 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setGoalModalOpen(false);
          }}
        >
          <form
            onSubmit={handleSaveGoalSubmit}
            className="w-full max-w-sm glass-card bg-surface-container-lowest/95 rounded-t-3xl sm:rounded-2xl p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:pb-6 flex flex-col gap-4 shadow-2xl max-h-[85dvh] overflow-y-auto sheet-enter"
          >
            <div className="w-10 h-1 rounded-full bg-outline-variant/50 mx-auto -mt-2 mb-1 sm:hidden" />
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-on-surface">
                {lang === 'bm' ? 'Sasaran Simpanan Baharu' : 'New Savings Goal'}
              </h3>
              <button
                type="button"
                aria-label={lang === 'bm' ? 'Tutup' : 'Close'}
                onClick={() => setGoalModalOpen(false)}
                className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-full bg-surface-container-low flex items-center justify-center"
              >
                <X size={16} />
              </button>
            </div>
            <input
              type="text"
              required
              autoFocus
              value={goalTitle}
              onChange={(e) => setGoalTitle(e.target.value)}
              placeholder={lang === 'bm' ? 'cth. Dana Kecemasan' : 'e.g. Emergency Tabung'}
              className="w-full min-h-[48px] px-3 rounded-xl bg-surface-container-low border border-outline-variant text-base sm:text-sm"
            />
            <div className="relative flex items-center">
              <span className="absolute left-3 text-sm font-bold text-on-surface-variant">RM</span>
              <input
                type="text"
                inputMode="decimal"
                placeholder="0.00"
                value={goalTarget}
                onChange={(e) => {
                  setGoalError(null);
                  setGoalTarget(sanitizeDecimalDraft(e.target.value));
                }}
                className="w-full min-h-[48px] pl-11 pr-3 rounded-xl bg-surface-container-low border border-outline-variant text-base sm:text-sm font-bold tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                {lang === 'bm' ? 'Tarikh Sasaran (pilihan)' : 'Target Date (optional)'}
              </label>
              <input
                type="date"
                value={goalDate}
                onChange={(e) => setGoalDate(e.target.value)}
                className="w-full min-h-[48px] px-3 rounded-xl bg-surface-container-low border border-outline-variant text-base sm:text-xs"
              />
            </div>
            {goalError && <p className="text-xs font-semibold text-danger">{goalError}</p>}
            <button
              type="submit"
              className="min-h-[48px] rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container"
            >
              {lang === 'bm' ? 'Cipta Sasaran' : 'Create Goal'}
            </button>
          </form>
        </div>
      )}

      {topUpGoal && (
        <div
          className="fixed inset-0 z-50 bg-on-background/45 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setTopUpGoal(null);
          }}
        >
          <form
            onSubmit={handleTopUpSubmit}
            className="w-full max-w-sm glass-card bg-surface-container-lowest/95 rounded-t-3xl sm:rounded-2xl p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:pb-6 flex flex-col gap-4 shadow-2xl max-h-[85dvh] overflow-y-auto sheet-enter"
          >
            <div className="w-10 h-1 rounded-full bg-outline-variant/50 mx-auto -mt-2 mb-1 sm:hidden" />
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-on-surface">
                {lang === 'bm' ? 'Tambah Simpanan' : 'Top Up'} · {topUpGoal.title}
              </h3>
              <button
                type="button"
                aria-label={lang === 'bm' ? 'Tutup' : 'Close'}
                onClick={() => setTopUpGoal(null)}
                className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-full bg-surface-container-low flex items-center justify-center"
              >
                <X size={16} />
              </button>
            </div>
            <div className="relative flex items-center">
              <span className="absolute left-3 text-sm font-bold text-on-surface-variant">RM</span>
              <input
                type="text"
                inputMode="decimal"
                autoFocus
                placeholder="0.00"
                value={topUpAmount}
                onChange={(e) => {
                  setTopUpError(null);
                  setTopUpAmount(sanitizeDecimalDraft(e.target.value));
                }}
                className="w-full min-h-[48px] pl-11 pr-3 rounded-xl bg-surface-container-low border border-outline-variant text-base font-bold tabular-nums"
              />
            </div>
            {topUpError && <p className="text-xs font-semibold text-danger">{topUpError}</p>}
            <button
              type="submit"
              className="min-h-[48px] rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container"
            >
              {lang === 'bm' ? 'Simpan' : 'Add to Goal'}
            </button>
          </form>
        </div>
      )}

      {editProfileOpen && (
        <div
          className="fixed inset-0 z-50 bg-on-background/45 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setEditProfileOpen(false);
          }}
        >
          <form
            onSubmit={handleSaveProfile}
            className="w-full max-w-md glass-card bg-surface-container-lowest/95 rounded-t-3xl sm:rounded-2xl p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:pb-6 flex flex-col gap-4 shadow-2xl max-h-[85dvh] overflow-y-auto sheet-enter"
          >
            <div className="w-10 h-1 rounded-full bg-outline-variant/50 mx-auto -mt-2 mb-1 sm:hidden" />
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-on-surface">
                {lang === 'en' ? 'Edit Student Profile' : 'Sunting Profil Pelajar'}
              </h3>
              <button
                type="button"
                aria-label={lang === 'bm' ? 'Tutup' : 'Close'}
                onClick={() => setEditProfileOpen(false)}
                className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-full bg-surface-container-low flex items-center justify-center"
              >
                <X size={16} />
              </button>
            </div>

            {/* Avatar preview & upload inside Edit Profile sheet */}
            <div className="flex items-center gap-3.5 p-3 rounded-xl bg-surface-container-low/70 border border-outline-variant/30">
              <div className="w-14 h-14 rounded-full bg-primary-fixed text-on-primary-fixed-variant flex items-center justify-center text-base font-bold shrink-0 overflow-hidden border border-primary/20">
                {user.avatarUrl ? (
                  <img src={user.avatarUrl} alt={user.name} className="w-full h-full object-cover" />
                ) : (
                  <span>{userInitials}</span>
                )}
              </div>
              <div className="flex flex-wrap gap-2 flex-1 min-w-0">
                <button
                  type="button"
                  disabled={uploadingAvatar}
                  onClick={() => (onOpenPhotoViewer ? onOpenPhotoViewer() : avatarInputRef.current?.click())}
                  className="min-h-[44px] px-3.5 rounded-xl bg-primary-fixed text-on-primary-fixed-variant text-xs font-semibold inline-flex items-center gap-1.5 active:scale-95 transition-all shadow-xs"
                >
                  {uploadingAvatar ? (
                    <Loader2 size={14} className="animate-spin" />
                  ) : (
                    <Camera size={14} />
                  )}
                  <span>{t(lang, user.avatarUrl ? 'change_photo' : 'upload_photo')}</span>
                </button>
                {user.avatarUrl && (
                  <button
                    type="button"
                    disabled={uploadingAvatar}
                    onClick={handleRemoveAvatar}
                    className="min-h-[44px] px-3 rounded-xl bg-error-container/50 text-danger text-xs font-semibold inline-flex items-center gap-1"
                  >
                    <Trash2 size={14} />
                    <span>{t(lang, 'remove_photo')}</span>
                  </button>
                )}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                {lang === 'en' ? 'Display Name' : 'Nama Paparan'}
              </label>
              <input
                type="text"
                required
                value={draftName}
                onChange={(e) => setDraftName(e.target.value)}
                className="w-full min-h-[48px] px-3 rounded-xl bg-surface-container-low border border-outline-variant text-base sm:text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                {lang === 'en' ? 'University / Campus' : 'Universiti / Kampus'}
              </label>
              <input
                type="text"
                required
                value={draftCampus}
                onChange={(e) => setDraftCampus(e.target.value)}
                className="w-full min-h-[48px] px-3 rounded-xl bg-surface-container-low border border-outline-variant text-base sm:text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                  {lang === 'en' ? 'Payday Day (1–31)' : 'Hari Elaun (1–31)'}
                </label>
                <input
                  type="number"
                  min="1"
                  max="31"
                  required
                  value={draftPayday}
                  onChange={(e) => setDraftPayday(e.target.value)}
                  className="w-full min-h-[48px] px-3 rounded-xl bg-surface-container-low border border-outline-variant text-base sm:text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                  {lang === 'en' ? 'Base Allowance (RM)' : 'Elaun Asas (RM)'}
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  placeholder="0.00"
                  value={draftAllowance}
                  onChange={(e) => setDraftAllowance(sanitizeDecimalDraft(e.target.value))}
                  className="w-full min-h-[48px] px-3 rounded-xl bg-surface-container-low border border-outline-variant text-base sm:text-sm tabular-nums"
                />
              </div>
            </div>
            <button
              type="submit"
              className="min-h-[48px] rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container"
            >
              {lang === 'en' ? 'Save Profile' : 'Simpan Profil'}
            </button>
          </form>
        </div>
      )}

      {deleteAcctOpen && (
        <div
          className="fixed inset-0 z-50 bg-on-background/45 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget && !deletingAcct) setDeleteAcctOpen(false);
          }}
        >
          <div className="w-full max-w-sm glass-card bg-surface-container-lowest/95 rounded-t-3xl sm:rounded-2xl p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:pb-6 flex flex-col gap-4 shadow-2xl max-h-[85dvh] overflow-y-auto sheet-enter">
            <div className="w-10 h-1 rounded-full bg-outline-variant/50 mx-auto -mt-2 mb-1 sm:hidden" />
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-error-container text-danger flex items-center justify-center shrink-0">
                <AlertTriangle size={20} />
              </div>
              <h3 className="text-base font-bold text-on-surface">
                {lang === 'bm' ? 'Padam Akaun Selama-lamanya?' : 'Permanently Delete Account?'}
              </h3>
            </div>
            <p className="text-sm text-on-surface-variant leading-relaxed">
              {lang === 'bm'
                ? 'Semua perbelanjaan, pendapatan, kumpulan bil kongsi, dan profil anda akan dipadam daripada sistem dan tidak boleh dikembalikan.'
                : 'All of your expenses, income, split groups, savings goals, and profile data will be permanently erased.'}
            </p>
            {deleteAcctError && (
              <p className="text-xs font-semibold text-danger">{deleteAcctError}</p>
            )}
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                disabled={deletingAcct}
                onClick={() => setDeleteAcctOpen(false)}
                className="min-h-[44px] px-4 rounded-xl bg-surface-container-low text-on-surface text-xs font-semibold"
              >
                {lang === 'bm' ? 'Batal' : 'Cancel'}
              </button>
              <button
                type="button"
                disabled={deletingAcct}
                onClick={async () => {
                  setDeletingAcct(true);
                  setDeleteAcctError(null);
                  try {
                    await onDeleteAccount();
                  } catch (err) {
                    setDeleteAcctError(
                      err instanceof Error ? err.message : 'Unable to delete account.',
                    );
                    setDeletingAcct(false);
                  }
                }}
                className="min-h-[44px] px-4 rounded-xl bg-danger text-white text-xs font-semibold hover:opacity-90 disabled:opacity-60"
              >
                {deletingAcct
                  ? lang === 'bm'
                    ? 'Memadam...'
                    : 'Deleting...'
                  : lang === 'bm'
                    ? 'Padam Akaun'
                    : 'Delete Account'}
              </button>
            </div>
          </div>
        </div>
      )}

      {semModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-on-background/45 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSemModalOpen(false);
          }}
        >
          <form
            onSubmit={handleSaveSemesterSubmit}
            className="w-full max-w-md glass-card bg-surface-container-lowest/95 rounded-t-3xl sm:rounded-2xl p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:pb-6 flex flex-col gap-4 shadow-2xl max-h-[85dvh] overflow-y-auto sheet-enter"
          >
            <div className="w-10 h-1 rounded-full bg-outline-variant/50 mx-auto -mt-2 mb-1 sm:hidden" />
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-on-surface">
                {editingSem
                  ? lang === 'bm'
                    ? 'Sunting Pelan Semester'
                    : 'Edit Semester Plan'
                  : lang === 'bm'
                    ? 'Pelan Semester Baharu'
                    : 'New Semester Plan'}
              </h3>
              <button
                type="button"
                aria-label={lang === 'bm' ? 'Tutup' : 'Close'}
                onClick={() => setSemModalOpen(false)}
                className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-full bg-surface-container-low flex items-center justify-center"
              >
                <X size={16} />
              </button>
            </div>
            <div>
              <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                {lang === 'bm' ? 'Nama Semester' : 'Semester Name'}
              </label>
              <input
                type="text"
                required
                autoFocus
                maxLength={80}
                value={semName}
                onChange={(e) => setSemName(e.target.value)}
                placeholder={lang === 'bm' ? 'cth. Sem 1 2026/2027' : 'e.g. Sem 1 2026/2027'}
                className="w-full min-h-[48px] px-3 rounded-xl bg-surface-container-low border border-outline-variant text-base sm:text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                  {lang === 'bm' ? 'Tarikh Mula' : 'Start Date'}
                </label>
                <input
                  type="date"
                  required
                  value={semStartDate}
                  onChange={(e) => setSemStartDate(e.target.value)}
                  className="w-full min-h-[48px] px-3 rounded-xl bg-surface-container-low border border-outline-variant text-base sm:text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                  {lang === 'bm' ? 'Tarikh Tamat' : 'End Date'}
                </label>
                <input
                  type="date"
                  required
                  value={semEndDate}
                  onChange={(e) => setSemEndDate(e.target.value)}
                  className="w-full min-h-[48px] px-3 rounded-xl bg-surface-container-low border border-outline-variant text-base sm:text-xs"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                {lang === 'bm' ? 'Sasaran Bajet Semester (RM, pilihan)' : 'Semester Budget Target (RM, optional)'}
              </label>
              <div className="relative flex items-center">
                <span className="absolute left-3 text-sm font-bold text-on-surface-variant">RM</span>
                <input
                  type="text"
                  inputMode="decimal"
                  placeholder="0.00"
                  value={semBudget}
                  onChange={(e) => {
                    setSemError(null);
                    setSemBudget(sanitizeDecimalDraft(e.target.value));
                  }}
                  className="w-full min-h-[48px] pl-11 pr-3 rounded-xl bg-surface-container-low border border-outline-variant text-base font-bold tabular-nums"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                {lang === 'bm' ? 'Nota (pilihan)' : 'Notes (optional)'}
              </label>
              <input
                type="text"
                maxLength={300}
                value={semNotes}
                onChange={(e) => setSemNotes(e.target.value)}
                placeholder={lang === 'bm' ? 'cth. Elaun PTPTN + kolej' : 'e.g. PTPTN + hostel budget'}
                className="w-full min-h-[48px] px-3 rounded-xl bg-surface-container-low border border-outline-variant text-base sm:text-sm"
              />
            </div>
            <label className="flex items-center gap-2.5 text-sm font-medium text-on-surface cursor-pointer min-h-[44px]">
              <input
                type="checkbox"
                checked={semMakeActive}
                onChange={(e) => setSemMakeActive(e.target.checked)}
                className="h-4 w-4 rounded text-primary"
              />
              <span>{lang === 'bm' ? 'Jadikan semester aktif' : 'Set as active semester'}</span>
            </label>
            {semError && <p className="text-xs font-semibold text-danger">{semError}</p>}
            <button
              type="submit"
              className="min-h-[48px] rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container"
            >
              {lang === 'bm' ? 'Simpan Pelan Semester' : 'Save Semester Plan'}
            </button>
          </form>
        </div>
      )}

      {remModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-on-background/45 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setRemModalOpen(false);
          }}
        >
          <form
            onSubmit={handleSaveReminderSubmit}
            className="w-full max-w-md glass-card bg-surface-container-lowest/95 rounded-t-3xl sm:rounded-2xl p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:pb-6 flex flex-col gap-4 shadow-2xl max-h-[85dvh] overflow-y-auto sheet-enter"
          >
            <div className="w-10 h-1 rounded-full bg-outline-variant/50 mx-auto -mt-2 mb-1 sm:hidden" />
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-on-surface">
                {editingRem
                  ? lang === 'bm'
                    ? 'Sunting Peringatan'
                    : 'Edit Reminder'
                  : lang === 'bm'
                    ? 'Peringatan Akademik Baharu'
                    : 'New Academic / Bill Reminder'}
              </h3>
              <button
                type="button"
                aria-label={lang === 'bm' ? 'Tutup' : 'Close'}
                onClick={() => setRemModalOpen(false)}
                className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-full bg-surface-container-low flex items-center justify-center"
              >
                <X size={16} />
              </button>
            </div>
            <input
              type="text"
              required
              autoFocus
              maxLength={100}
              value={remTitle}
              onChange={(e) => setRemTitle(e.target.value)}
              placeholder={lang === 'bm' ? 'cth. Yuran Pengajian Sem 2' : 'e.g. Semester 2 Tuition Fee'}
              className="w-full min-h-[48px] px-3 rounded-xl bg-surface-container-low border border-outline-variant text-base sm:text-sm"
            />
            <div className="grid grid-cols-2 gap-3">
              <select
                value={remCategory}
                onChange={(e) => setRemCategory(e.target.value as AcademicReminderCategory)}
                className="min-h-[48px] px-2.5 rounded-xl bg-surface-container-low border border-outline-variant text-base sm:text-xs font-semibold"
              >
                {(Object.keys(REMINDER_CATEGORY_LABELS) as AcademicReminderCategory[]).map((catKey) => (
                  <option key={catKey} value={catKey}>
                    {REMINDER_CATEGORY_LABELS[catKey][lang]}
                  </option>
                ))}
              </select>
              <input
                type="date"
                required
                value={remDueDate}
                onChange={(e) => setRemDueDate(e.target.value)}
                className="min-h-[48px] px-2.5 rounded-xl bg-surface-container-low border border-outline-variant text-base sm:text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                {lang === 'bm' ? 'Jumlah Anggaran (RM, pilihan)' : 'Amount (RM, optional)'}
              </label>
              <div className="relative flex items-center">
                <span className="absolute left-3 text-sm font-bold text-on-surface-variant">RM</span>
                <input
                  type="text"
                  inputMode="decimal"
                  placeholder="0.00"
                  value={remAmount}
                  onChange={(e) => {
                    setRemError(null);
                    setRemAmount(sanitizeDecimalDraft(e.target.value));
                  }}
                  className="w-full min-h-[48px] pl-11 pr-3 rounded-xl bg-surface-container-low border border-outline-variant text-base font-bold tabular-nums"
                />
              </div>
            </div>
            <input
              type="text"
              maxLength={300}
              value={remNotes}
              onChange={(e) => setRemNotes(e.target.value)}
              placeholder={lang === 'bm' ? 'Nota (cth. Portal Bendahari)' : 'Notes (e.g. Student portal)'}
              className="w-full min-h-[48px] px-3 rounded-xl bg-surface-container-low border border-outline-variant text-base sm:text-sm"
            />
            {remError && <p className="text-xs font-semibold text-danger">{remError}</p>}
            <button
              type="submit"
              className="min-h-[48px] rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container"
            >
              {lang === 'bm' ? 'Simpan Peringatan' : 'Save Reminder'}
            </button>
          </form>
        </div>
      )}

      {legalTabOpen && (
        <LegalDocsView
          lang={lang}
          initialTab={legalTabOpen}
          variant="modal"
          onToggleLang={onToggleLang}
          onClose={() => setLegalTabOpen(null)}
        />
      )}
    </div>
  );
};
