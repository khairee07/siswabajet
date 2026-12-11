import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { deleteUser, onAuthStateChanged, signOut, type User } from 'firebase/auth';
import { CheckCircle2, Loader2, RotateCcw } from 'lucide-react';
import { App as CapApp } from '@capacitor/app';
import { aiPost } from './aiClient';
import { AiAssistantModal } from './components/AiAssistantModal';
import { AppShell } from './components/AppShell';
import { AuthView } from './components/AuthView';
import { DashboardView } from './components/DashboardView';
import { ExitConfirmModal } from './components/ExitConfirmModal';
import { ProfilePhotoViewerModal } from './components/ProfilePhotoViewerModal';
import { SplashScreen } from './components/SplashScreen';
import { ExpensesView } from './components/ExpensesView';
import { GuidedTourModal } from './components/GuidedTourModal';
import { OnboardingModal } from './components/OnboardingModal';
import { QuickAddModal } from './components/QuickAddModal';
import { ReceiptScannerModal } from './components/ReceiptScannerModal';
import type { BudgetPlanExternalIntent } from './components/BudgetPlanView';
import type { SplitBillDraft } from './components/SplitBillWizard';
import { dispatchTopAndroidBackHandler } from './utils/androidBack';
import { auth, consumePendingSignupName } from './firebase';
import {
  bootstrapUserFirestore,
  fsAddExpense,
  fsAddGroupMember,
  fsAddIncomeSource,
  fsCreateGroup,
  fsCreateGroupBillAndSettlements,
  fsDeleteAcademicReminder,
  fsDeleteAllAccountData,
  fsDeleteCategory,
  fsDeleteExpense,
  fsDeleteGroupAndAllData,
  fsDeleteIncomeSource,
  fsDeleteRecurring,
  fsDeleteSavingsGoal,
  fsDeleteSemester,
  fsProcessDueRecurringTransactions,
  fsReplaceCommitments,
  fsRestoreGroupData,
  fsSaveAcademicReminder,
  fsSaveAiInsights,
  fsSaveCategory,
  fsSaveRecurring,
  fsSaveSavingsGoal,
  fsSaveSemester,
  fsSetActiveSemester,
  fsUpdateExpense,
  fsUpdateSettlementStatus,
  fsUpdateUserAvatar,
  fsUpdateUserFields,
  subscribeUserBudgetData,
} from './firebaseSync';
import {
  archiveDebtRecord,
  cancelDebtRecord,
  computeDebtPortfolioSummary,
  createDebtRecord,
  deleteSettledDebtRecord,
  fetchDebtsPage,
  recordDebtPayment,
  updateDebtDetails,
  voidDebtPayment,
  type CreateDebtInput,
  type DebtRecord,
  type RecordDebtPaymentInput,
  type UpdateDebtDetailsInput,
} from './debt';
import { t } from './i18n';
import {
  computeAppAlerts,
  computeMetrics,
  computeSemesterMetrics,
  computeUpcomingPayments,
  computeWeeklySummary,
  downloadFullUserDataJson,
  EMPTY_STATE,
  formatCampusName,
  formatRM,
  getCycleKeyForDate,
  getMalaysiaDateParts,
  hasCompletedGuidedTour,
  loadLocalPrefs,
  markGuidedTourCompleted,
  msUntilNextMalaysiaMidnight,
  pickSmartMoneyTip,
  saveLocalPrefs,
  shiftMonthKey,
} from './store';
import type {
  AcademicReminder,
  AppState,
  BudgetCycleMode,
  CategoryBudget,
  Expense,
  ExpenseCategory,
  FixedCommitment,
  GroupBill,
  GroupSettlement,
  Housemate,
  IncomeSource,
  IncomeSourceType,
  Language,
  NavTab,
  PaymentMethod,
  RecurringTransaction,
  ReminderPreferences,
  SavingsGoal,
  SemesterPlan,
  SplitGroup,
} from './types';

const BudgetPlanView = lazy(() =>
  import('./components/BudgetPlanView').then((m) => ({
    default: m.BudgetPlanView,
  })),
);
const InsightsView = lazy(() =>
  import('./components/InsightsView').then((m) => ({
    default: m.InsightsView,
  })),
);
const GroupsView = lazy(() =>
  import('./components/GroupsView').then((m) => ({ default: m.GroupsView })),
);
const DebtsView = lazy(() =>
  import('./components/DebtsView').then((m) => ({ default: m.DebtsView })),
);

interface UndoActionState {
  id: number;
  message: string;
  undo: () => Promise<void> | void;
}

export default function App() {
  const initialPrefs = loadLocalPrefs();
  const [state, setState] = useState<AppState>(() => ({
    ...EMPTY_STATE,
    lang: initialPrefs.lang,
    user: {
      ...EMPTY_STATE.user,
      theme: initialPrefs.theme,
    },
  }));

  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [firestoreError, setFirestoreError] = useState<Error | null>(null);

  const [now, setNow] = useState<Date>(() => new Date());
  const todayParts = useMemo(() => getMalaysiaDateParts(now), [now]);
  const showToastRef = useRef<(msg: string) => void>(() => {});
  const langRef = useRef<Language>(initialPrefs.lang);
  const currentPeriodKey = useMemo(
    () =>
      getCycleKeyForDate(
        todayParts.dateKey,
        state.user.budgetCycleMode,
        state.user.paydayDay,
      ),
    [todayParts.dateKey, state.user.budgetCycleMode, state.user.paydayDay],
  );
  const prevPeriodKeyRef = useRef<string>(currentPeriodKey);
  const [selectedMonthKey, setSelectedMonthKey] = useState<string>(
    () =>
      getCycleKeyForDate(
        getMalaysiaDateParts().dateKey,
        EMPTY_STATE.user.budgetCycleMode,
        EMPTY_STATE.user.paydayDay,
      ),
  );

  // Follow the active cycle/month automatically on midnight rollover, profile load, or cycle-mode switch.
  useEffect(() => {
    const prevKey = prevPeriodKeyRef.current;
    prevPeriodKeyRef.current = currentPeriodKey;
    if (prevKey !== currentPeriodKey) {
      setSelectedMonthKey((current) => (current === prevKey ? currentPeriodKey : current));
    }
  }, [currentPeriodKey]);

  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [quickAddInitialMode, setQuickAddInitialMode] = useState<'expense' | 'income'>('expense');
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [settingsIntent, setSettingsIntent] = useState<BudgetPlanExternalIntent | null>(null);
  const lastExpenseSaveRef = useRef<{ sig: string; ts: number } | null>(null);
  const [onboardingDismissed, setOnboardingDismissed] = useState(false);
  const [splitWizardOpen, setSplitWizardOpen] = useState(false);
  const [splitWizardDraft, setSplitWizardDraft] = useState<SplitBillDraft | null>(null);
  const [aiChatOpen, setAiChatOpen] = useState(false);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [tourOpen, setTourOpen] = useState(false);
  const [photoViewerOpen, setPhotoViewerOpen] = useState(false);
  const [exitConfirmOpen, setExitConfirmOpen] = useState(false);
  const [splashScreenVisible, setSplashScreenVisible] = useState(true);
  const tourCheckedUidRef = useRef<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [undoSnackbar, setUndoSnackbar] = useState<UndoActionState | null>(null);
  const undoTimerRef = useRef<number | null>(null);
  const [tipRotation, setTipRotation] = useState(0);
  const advanceSmartTip = () => setTipRotation((n) => n + 1);

  const [debts, setDebts] = useState<DebtRecord[]>([]);
  const [debtsLoading, setDebtsLoading] = useState(false);
  const [debtsLoadingMore, setDebtsLoadingMore] = useState(false);
  const [debtsNextCursor, setDebtsNextCursor] = useState<unknown>(null);
  const [debtsHasMore, setDebtsHasMore] = useState(false);

  if (firestoreError) {
    throw firestoreError;
  }

  // Capacitor Android Hardware Back Button Handler
  const activeTabRef = useRef(activeTab);
  activeTabRef.current = activeTab;
  const quickAddOpenRef = useRef(quickAddOpen);
  quickAddOpenRef.current = quickAddOpen;
  const scannerOpenRef = useRef(scannerOpen);
  scannerOpenRef.current = scannerOpen;
  const aiChatOpenRef = useRef(aiChatOpen);
  aiChatOpenRef.current = aiChatOpen;
  const tourOpenRef = useRef(tourOpen);
  tourOpenRef.current = tourOpen;
  const photoViewerOpenRef = useRef(photoViewerOpen);
  photoViewerOpenRef.current = photoViewerOpen;
  const splitWizardOpenRef = useRef(splitWizardOpen);
  splitWizardOpenRef.current = splitWizardOpen;
  const authReadyRef = useRef(authReady);
  authReadyRef.current = authReady;
  const isAuthenticatedRef = useRef(false);
  isAuthenticatedRef.current = Boolean(firebaseUser && state.isAuthenticated);
  const showOnboardingRef = useRef(false);
  const exitConfirmOpenRef = useRef(exitConfirmOpen);
  exitConfirmOpenRef.current = exitConfirmOpen;

  useEffect(() => {
    let handle: { remove: () => void } | null = null;
    try {
      void CapApp.addListener('backButton', () => {
        // 1. Exit confirmation dialog closes first if open
        if (exitConfirmOpenRef.current) {
          setExitConfirmOpen(false);
          return;
        }
        // 2. Any registered sheet/modal/popover in the LIFO stack closes next
        if (dispatchTopAndroidBackHandler()) {
          return;
        }
        // 3. App-level modals managed in App.tsx
        if (photoViewerOpenRef.current) {
          setPhotoViewerOpen(false);
          return;
        }
        if (quickAddOpenRef.current) {
          setQuickAddOpen(false);
          return;
        }
        if (scannerOpenRef.current) {
          setScannerOpen(false);
          return;
        }
        if (aiChatOpenRef.current) {
          setAiChatOpen(false);
          return;
        }
        if (tourOpenRef.current) {
          setTourOpen(false);
          return;
        }
        if (!authReadyRef.current) {
          return;
        }
        if (!isAuthenticatedRef.current) {
          setExitConfirmOpen(true);
          return;
        }
        if (showOnboardingRef.current) {
          return; // prevent bypassing mandatory onboarding via back button
        }
        // 4. Close split-bill wizard inside Groups before leaving Groups tab
        if (activeTabRef.current === 'groups' && splitWizardOpenRef.current) {
          setSplitWizardOpen(false);
          return;
        }
        // 5. If on secondary tab / view, return to Dashboard
        if (activeTabRef.current !== 'dashboard') {
          setActiveTab('dashboard');
          return;
        }
        // 6. If on Main Lobby / Dashboard, show exit confirmation dialog
        setExitConfirmOpen(true);
      }).then((listener) => {
        handle = listener;
      });
    } catch {
      // Running in browser where capacitor app plugin might not be native
    }

    return () => {
      if (handle) {
        handle.remove();
      }
    };
  }, []);

  // Keep "today" correct: re-check when the app wakes up (phones suspend timers while asleep),
  // on window focus, and every minute, plus an exact timer for Malaysia midnight.
  useEffect(() => {
    let midnightTimer: number | null = null;

    const syncNow = () => {
      const next = new Date();
      setNow((prev) => {
        const prevParts = getMalaysiaDateParts(prev);
        const nextParts = getMalaysiaDateParts(next);
        // Only replace state when the Malaysian calendar day actually changed.
        if (prevParts.dateKey === nextParts.dateKey) return prev;
        return next;
      });
    };

    const scheduleMidnightRefresh = () => {
      midnightTimer = window.setTimeout(() => {
        syncNow();
        scheduleMidnightRefresh();
      }, msUntilNextMalaysiaMidnight(new Date()));
    };

    const onVisible = () => {
      if (document.visibilityState === 'visible') syncNow();
    };

    scheduleMidnightRefresh();
    const interval = window.setInterval(syncNow, 60_000);
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', syncNow);
    window.addEventListener('online', syncNow);
    return () => {
      if (midnightTimer) window.clearTimeout(midnightTimer);
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', syncNow);
      window.removeEventListener('online', syncNow);
    };
  }, []);

  // Sync dark mode class on <html>, Android browser/WebView theme-color, and save local preferences
  useEffect(() => {
    const root = document.documentElement;
    if (state.user.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) {
      themeMeta.setAttribute(
        'content',
        state.user.theme === 'dark' ? '#0b1420' : '#00685f',
      );
    }
    saveLocalPrefs(state.lang, state.user.theme);
  }, [state.lang, state.user.theme]);

  // Firebase Auth listener (preserve hydrated session when Firebase refreshes the same UID)
  const [resolvedDisplayName, setResolvedDisplayName] = useState<string | null>(null);
  const resolvedDisplayNameRef = useRef<string | null>(null);
  const prevAuthUidRef = useRef<string | null>(null);
  const startedNewAccountUidRef = useRef<string | null>(null);
  const autoHealedOnboardingUidRef = useRef<string | null>(null);
  const [hydratedCollections, setHydratedCollections] = useState<{
    uid: string | null;
    categories: boolean;
    expenses: boolean;
    income: boolean;
  }>({
    uid: null,
    categories: false,
    expenses: false,
    income: false,
  });

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (fbUser) => {
      setFirebaseUser(fbUser);
      setAuthReady(true);
      if (fbUser) {
        const isSameUser = prevAuthUidRef.current === fbUser.uid;
        prevAuthUidRef.current = fbUser.uid;
        const pendingName = consumePendingSignupName();
        const displayName =
          pendingName || fbUser.displayName || resolvedDisplayNameRef.current || 'Siswa User';
        const firstName = displayName.split(' ')[0] || 'Siswa';
        resolvedDisplayNameRef.current = displayName;
        setResolvedDisplayName(displayName);

        if (!isSameUser) {
          startedNewAccountUidRef.current = null;
          autoHealedOnboardingUidRef.current = null;
          setOnboardingDismissed(false);
          setHydratedCollections({
            uid: fbUser.uid,
            categories: false,
            expenses: false,
            income: false,
          });
        }

        setState((prev) => ({
          ...prev,
          isAuthenticated: true,
          profileLoaded: isSameUser ? prev.profileLoaded : false,
          user: {
            ...prev.user,
            name: isSameUser ? prev.user.name : displayName,
            firstName: isSameUser ? prev.user.firstName : firstName,
            email: fbUser.email || prev.user.email,
            isGuest: false,
          },
        }));
      } else {
        prevAuthUidRef.current = null;
        resolvedDisplayNameRef.current = null;
        startedNewAccountUidRef.current = null;
        autoHealedOnboardingUidRef.current = null;
        setResolvedDisplayName(null);
        setHydratedCollections({
          uid: null,
          categories: false,
          expenses: false,
          income: false,
        });
        setState((prev) => ({
          ...EMPTY_STATE,
          lang: prev.lang,
          user: { ...EMPTY_STATE.user, theme: prev.user.theme },
          isAuthenticated: false,
          profileLoaded: false,
        }));
        setActiveTab('dashboard');
        setTipRotation(0);
      }
    });
    return unsubscribe;
  }, []);

  // Bootstrap and subscribe to Cloud Firestore
  const firebaseUid = firebaseUser?.uid ?? null;
  useEffect(() => {
    if (!authReady || !firebaseUid || !firebaseUser) return;

    let cancelled = false;
    let unsubFirestore: (() => void) | null = null;

    void bootstrapUserFirestore(
      firebaseUid,
      {
        displayName: resolvedDisplayNameRef.current || resolvedDisplayName || firebaseUser.displayName,
        email: firebaseUser.email,
      },
      state.lang,
      state.user.theme,
    )
      .then(() => {
        if (cancelled) return;
        unsubFirestore = subscribeUserBudgetData(firebaseUid, {
          onProfile: (profile) => {
            setState((prev) => ({
              ...prev,
              profileLoaded: true,
              lang: profile.lang,
              savingsGoal: profile.savingsGoal,
              savedThisMonth: profile.savedThisMonth,
              user: {
                ...prev.user,
                name: profile.name ?? prev.user.name,
                firstName: profile.firstName ?? prev.user.firstName,
                campus: profile.campus ?? prev.user.campus,
                paydayDay: profile.paydayDay ?? prev.user.paydayDay,
                budgetCycleMode: profile.budgetCycleMode ?? prev.user.budgetCycleMode,
                monthlyAllowance: profile.monthlyAllowance ?? prev.user.monthlyAllowance,
                carryOverEnabled: profile.carryOverEnabled ?? prev.user.carryOverEnabled,
                budgetLimitsEnabled: profile.budgetLimitsEnabled ?? prev.user.budgetLimitsEnabled,
                dailySafeToSpendEnabled:
                  profile.dailySafeToSpendEnabled ?? prev.user.dailySafeToSpendEnabled,
                weeklyBudgetTarget: profile.weeklyBudgetTarget ?? prev.user.weeklyBudgetTarget,
                budgetAlertThresholdPct:
                  profile.budgetAlertThresholdPct ?? prev.user.budgetAlertThresholdPct,
                activeSemesterId: profile.activeSemesterId ?? prev.user.activeSemesterId,
                onboardingCompleted: profile.onboardingCompleted ?? prev.user.onboardingCompleted,
                theme: profile.theme ?? prev.user.theme,
                reminderPrefs: profile.reminderPrefs ?? prev.user.reminderPrefs,
                avatarUrl: profile.avatarUrl,
                isGuest: false,
              },
            }));
          },
          onPrivateInfo: (email) => {
            if (!email) return;
            setState((prev) => ({
              ...prev,
              user: { ...prev.user, email },
            }));
          },
          onCategories: (categories) => {
            setHydratedCollections((prev) =>
              prev.uid === firebaseUid ? { ...prev, categories: true } : prev,
            );
            setState((prev) => ({ ...prev, categories }));
          },
          onExpenses: (expenses) => {
            setHydratedCollections((prev) =>
              prev.uid === firebaseUid ? { ...prev, expenses: true } : prev,
            );
            setState((prev) => ({ ...prev, expenses }));
          },
          onIncomeSources: (incomeSources) => {
            setHydratedCollections((prev) =>
              prev.uid === firebaseUid ? { ...prev, income: true } : prev,
            );
            setState((prev) => ({ ...prev, incomeSources }));
          },
          onCommitments: (commitments) => {
            setState((prev) => ({ ...prev, commitments }));
          },
          onRecurring: (recurringItems) => {
            setState((prev) => ({ ...prev, recurringItems }));
          },
          onSavingsGoals: (savingsGoals) => {
            setState((prev) => ({ ...prev, savingsGoals }));
          },
          onSemesters: (semesters) => {
            setState((prev) => ({ ...prev, semesters }));
          },
          onReminders: (academicReminders) => {
            setState((prev) => ({ ...prev, academicReminders }));
          },
          onGroupsAndBills: (groups, groupBills) => {
            setState((prev) => ({
              ...prev,
              groups,
              groupBills,
              activeGroupId: groups.some((g) => g.id === prev.activeGroupId)
                ? prev.activeGroupId
                : (groups[0]?.id ?? ''),
            }));
          },
          onSettlements: (settlements) => {
            setState((prev) => ({ ...prev, settlements }));
          },
          onAiInsights: (aiTips) => {
            setState((prev) => ({ ...prev, aiTips }));
          },
          onFatalError: (err) => {
            setFirestoreError(err);
          },
          onLimitReached: () => {
            showToastRef.current(
              langRef.current === 'bm'
                ? 'Had rekod dicapai. Eksport CSV dan padam rekod lama untuk terus guna dengan tepat.'
                : 'Record limit reached. Export a CSV and delete old records to keep totals accurate.',
            );
          },
        });
      })
      .catch((err) => {
        if (!cancelled) {
          setFirestoreError(err instanceof Error ? err : new Error(String(err)));
        }
      });

    return () => {
      cancelled = true;
      if (unsubFirestore) unsubFirestore();
    };
  }, [authReady, firebaseUid]);

  // Load initial paginated page of Debt & Lending records for authenticated user
  useEffect(() => {
    if (!authReady) return;
    if (!firebaseUid) {
      setDebts([]);
      setDebtsNextCursor(null);
      setDebtsHasMore(false);
      setDebtsLoading(false);
      return;
    }

    let cancelled = false;
    setDebtsLoading(true);
    void fetchDebtsPage(firebaseUid, { pageSize: 50 })
      .then((page) => {
        if (cancelled) return;
        setDebts(page.items);
        setDebtsNextCursor(page.nextCursor);
        setDebtsHasMore(page.hasMore);
      })
      .catch((err) => {
        if (cancelled) return;
        console.error('Failed to load debt records:', err);
      })
      .finally(() => {
        if (!cancelled) setDebtsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [authReady, firebaseUid]);

  // Auto-process due recurring transactions
  useEffect(() => {
    if (!firebaseUid || !state.profileLoaded || state.recurringItems.length === 0) return;
    void fsProcessDueRecurringTransactions(
      firebaseUid,
      state.recurringItems,
      state.lang,
      todayParts.dateKey,
    ).catch((err) => {
      console.error('Recurring processing failed:', err);
    });
  }, [firebaseUid, state.profileLoaded, state.recurringItems, state.lang, todayParts.dateKey]);

  const metrics = useMemo(
    () => computeMetrics(state, selectedMonthKey, now),
    [state, selectedMonthKey, now],
  );
  const weeklySummary = useMemo(
    () =>
      computeWeeklySummary(
        state.expenses,
        now,
        selectedMonthKey,
        state.user.budgetCycleMode,
        state.user.paydayDay,
      ),
    [state.expenses, now, selectedMonthKey, state.user.budgetCycleMode, state.user.paydayDay],
  );
  const alerts = useMemo(
    () => computeAppAlerts(state, metrics, state.lang, now, debts),
    [state, metrics, now, debts],
  );
  const smartTip = useMemo(
    () =>
      pickSmartMoneyTip({
        now,
        activeTab,
        topCategoryName: weeklySummary.topCategory?.name ?? null,
        totalOwed: metrics.totalOwed,
        hasSavingsGoals: state.savingsGoals.length > 0,
        remaining: metrics.remaining,
        rotationStep: tipRotation,
      }),
    [
      now,
      activeTab,
      weeklySummary.topCategory?.name,
      metrics.totalOwed,
      state.savingsGoals.length,
      metrics.remaining,
      tipRotation,
    ],
  );
  const activeGroup = useMemo(
    () => state.groups.find((g) => g.id === state.activeGroupId) ?? state.groups[0],
    [state.groups, state.activeGroupId],
  );
  const debtSummary = useMemo(() => computeDebtPortfolioSummary(debts), [debts]);
  const activeSemester = useMemo(
    () =>
      state.semesters.find((s) => s.id === state.user.activeSemesterId) ??
      state.semesters.find((s) => s.isActive) ??
      state.semesters[0] ??
      null,
    [state.semesters, state.user.activeSemesterId],
  );
  const semesterMetrics = useMemo(
    () => (activeSemester ? computeSemesterMetrics(state, activeSemester, now, debts) : null),
    [state, activeSemester, now, debts],
  );
  const upcomingPayments = useMemo(
    () => computeUpcomingPayments(state, debts, now, 21),
    [state, debts, now],
  );

  const showToast = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? null : prev));
    }, 2800);
  };

  showToastRef.current = showToast;
  langRef.current = state.lang;

  const showUndoSnackbar = (message: string, undo: () => Promise<void> | void) => {
    if (undoTimerRef.current) {
      window.clearTimeout(undoTimerRef.current);
    }
    const id = Date.now();
    setUndoSnackbar({ id, message, undo });
    undoTimerRef.current = window.setTimeout(() => {
      setUndoSnackbar((prev) => (prev?.id === id ? null : prev));
    }, 5000);
  };

  const toggleLanguage = () => {
    const nextLang = state.lang === 'en' ? 'bm' : 'en';
    setState((prev) => ({ ...prev, lang: nextLang }));
    advanceSmartTip();
    if (firebaseUid) {
      void fsUpdateUserFields(firebaseUid, { lang: nextLang }).catch((err) =>
        setFirestoreError(err instanceof Error ? err : new Error(String(err))),
      );
    }
  };

  const toggleTheme = () => {
    const nextTheme = state.user.theme === 'dark' ? 'light' : 'dark';
    setState((prev) => ({
      ...prev,
      user: { ...prev.user, theme: nextTheme },
    }));
    advanceSmartTip();
    if (firebaseUid) {
      void fsUpdateUserFields(firebaseUid, { theme: nextTheme }).catch((err) =>
        setFirestoreError(err instanceof Error ? err : new Error(String(err))),
      );
    }
  };

  const hasSavedRecords =
    state.incomeSources.length > 0 ||
    state.expenses.length > 0 ||
    state.groups.length > 0 ||
    state.savingsGoals.length > 0 ||
    state.commitments.length > 0;

  const isDataHydrated =
    Boolean(firebaseUid) &&
    state.profileLoaded &&
    hydratedCollections.uid === firebaseUid &&
    hydratedCollections.categories &&
    hydratedCollections.expenses &&
    hydratedCollections.income;

  // Onboarding & First-run 4-step Guided Tour (never re-triggers for returning users)
  const showOnboarding =
    isDataHydrated &&
    !state.user.onboardingCompleted &&
    !onboardingDismissed &&
    !hasSavedRecords;
  showOnboardingRef.current = showOnboarding;

  useEffect(() => {
    if (!firebaseUid) {
      tourCheckedUidRef.current = null;
      setTourOpen(false);
      return;
    }
    if (!isDataHydrated) return;

    if (!state.user.onboardingCompleted && !hasSavedRecords && startedNewAccountUidRef.current === null) {
      startedNewAccountUidRef.current = firebaseUid;
    }

    if (!state.user.onboardingCompleted && hasSavedRecords && autoHealedOnboardingUidRef.current !== firebaseUid) {
      autoHealedOnboardingUidRef.current = firebaseUid;
      setState((prev) => ({
        ...prev,
        user: { ...prev.user, onboardingCompleted: true },
      }));
      void fsUpdateUserFields(firebaseUid, { onboardingCompleted: true }).catch(() => {});
    }

    if (showOnboarding) return;
    if (tourCheckedUidRef.current === firebaseUid) return;
    tourCheckedUidRef.current = firebaseUid;

    const isReturningUser =
      (state.user.onboardingCompleted || hasSavedRecords) &&
      startedNewAccountUidRef.current !== firebaseUid;

    if (isReturningUser) {
      markGuidedTourCompleted(firebaseUid);
      return;
    }

    if (!hasCompletedGuidedTour(firebaseUid)) {
      setTourOpen(true);
    }
  }, [
    firebaseUid,
    isDataHydrated,
    showOnboarding,
    state.user.onboardingCompleted,
    hasSavedRecords,
  ]);

  const handleCompleteGuidedTour = () => {
    markGuidedTourCompleted(firebaseUid);
    setTourOpen(false);
    setActiveTab('dashboard');
  };

  const handleCompleteOnboarding = async (payload: {
    name: string;
    monthlyAllowance: number;
    sources: IncomeSourceType[];
  }) => {
    const firstName = payload.name.split(/\s+/)[0] || 'Siswa';
    setState((prev) => ({
      ...prev,
      user: {
        ...prev.user,
        name: payload.name,
        firstName,
        monthlyAllowance: payload.monthlyAllowance,
        onboardingCompleted: true,
      },
    }));
    if (firebaseUid) {
      await fsUpdateUserFields(firebaseUid, {
        displayName: payload.name,
        firstName,
        monthlyAllowance: payload.monthlyAllowance,
        onboardingCompleted: true,
      });
      const labelMap: Record<IncomeSourceType, string> = {
        ptptn: 'PTPTN',
        jpa: 'JPA Scholarship',
        mara: 'MARA',
        allowance: state.lang === 'bm' ? 'Elaun Keluarga' : 'Family Allowance',
        part_time: state.lang === 'bm' ? 'Kerja Sambilan' : 'Part-time',
        other: state.lang === 'bm' ? 'Lain-lain' : 'Other',
      };
      const primarySource = payload.sources[0] || 'allowance';
      const newSrc: IncomeSource = {
        id: `inc-${Date.now()}`,
        name: payload.sources.map((s) => labelMap[s]).join(' + '),
        monthlyAmount: payload.monthlyAllowance,
        sourceType: primarySource,
        icon: 'payments',
        isRecurring: true,
        dateMs: Date.now(),
        dateKey: todayParts.dateKey,
        monthKey: 'recurring',
      };
      await fsAddIncomeSource(firebaseUid, newSrc);
    }
    showToast(state.lang === 'bm' ? 'Tetapan bajet disimpan!' : 'Budget setup saved!');
  };

  const handleSkipOnboarding = async () => {
    setOnboardingDismissed(true);
    setState((prev) => ({
      ...prev,
      user: { ...prev.user, onboardingCompleted: true },
    }));
    if (firebaseUid) {
      await fsUpdateUserFields(firebaseUid, { onboardingCompleted: true });
    }
  };

  // Expense CRUD + 5-second Undo on Delete
  const handleSaveExpense = (
    payload: {
      amount: number;
      category: ExpenseCategory;
      paymentMethod: PaymentMethod;
      description: string;
      notes?: string;
      dateKey: string;
      dateMs: number;
      monthKey: string;
      dateLabel: string;
      isOneOff: boolean;
    },
    editingId?: string,
  ) => {
    const cleanNotes = payload.notes?.trim() || undefined;
    if (editingId) {
      const existing = state.expenses.find((e) => e.id === editingId);
      if (!existing) return;
      const updated: Expense = {
        ...existing,
        ...payload,
        notes: cleanNotes,
        isToday: payload.dateKey === todayParts.dateKey,
      };
      setState((prev) => ({
        ...prev,
        expenses: prev.expenses.map((e) => (e.id === editingId ? updated : e)),
      }));
      if (firebaseUid) {
        void fsUpdateExpense(firebaseUid, updated).catch((err) =>
          setFirestoreError(err instanceof Error ? err : new Error(String(err))),
        );
      }
      showToast(
        state.lang === 'bm'
          ? `Dikemaskini ${formatRM(payload.amount)}`
          : `Updated ${formatRM(payload.amount)}`,
      );
    } else {
      const nowMs = Date.now();
      const sig = `${payload.amount}|${payload.description.trim()}|${payload.category}|${payload.dateKey}`;
      if (
        lastExpenseSaveRef.current &&
        lastExpenseSaveRef.current.sig === sig &&
        nowMs - lastExpenseSaveRef.current.ts < 1500
      ) {
        return;
      }
      lastExpenseSaveRef.current = { sig, ts: nowMs };

      const newExpense: Expense = {
        id: `exp-${nowMs}`,
        description: payload.description,
        notes: cleanNotes,
        amount: payload.amount,
        category: payload.category,
        paymentMethod: payload.paymentMethod,
        dateLabel: payload.dateLabel,
        dateMs: payload.dateMs,
        dateKey: payload.dateKey,
        monthKey: payload.monthKey,
        isToday: payload.dateKey === todayParts.dateKey,
        isOneOff: payload.isOneOff,
        createdAt: nowMs,
      };
      setState((prev) => ({
        ...prev,
        expenses: [newExpense, ...prev.expenses],
      }));
      if (firebaseUid) {
        void fsAddExpense(firebaseUid, newExpense).catch((err) =>
          setFirestoreError(err instanceof Error ? err : new Error(String(err))),
        );
      }
      showToast(
        state.lang === 'en'
          ? `Added ${formatRM(payload.amount)} · ${payload.description}`
          : `Ditambah ${formatRM(payload.amount)} · ${payload.description}`,
      );
    }
    advanceSmartTip();
  };

  const handleDeleteExpenseWithUndo = (exp: Expense) => {
    setState((prev) => ({
      ...prev,
      expenses: prev.expenses.filter((e) => e.id !== exp.id),
    }));
    advanceSmartTip();
    if (firebaseUid) {
      void fsDeleteExpense(firebaseUid, exp.id).catch((err) =>
        setFirestoreError(err instanceof Error ? err : new Error(String(err))),
      );
    }
    showUndoSnackbar(
      state.lang === 'bm'
        ? `Perbelanjaan "${exp.description}" dipadam`
        : `Deleted "${exp.description}"`,
      async () => {
        setState((prev) => ({
          ...prev,
          expenses: [exp, ...prev.expenses].sort((a, b) => b.dateMs - a.dateMs),
        }));
        if (firebaseUid) {
          await fsAddExpense(firebaseUid, exp);
        }
      },
    );
  };

  // Group CRUD + Bug #1 atomic delete + 5-second undo
  const handleCreateGroup = (group: SplitGroup) => {
    setState((prev) => ({
      ...prev,
      groups: [...prev.groups, group],
      activeGroupId: group.id,
    }));
    if (firebaseUid) {
      void fsCreateGroup(firebaseUid, group).catch((err) =>
        setFirestoreError(err instanceof Error ? err : new Error(String(err))),
      );
    }
    showToast(
      state.lang === 'en' ? `Group "${group.name}" created!` : `Kumpulan "${group.name}" dicipta!`,
    );
  };

  const handleDeleteGroup = async (groupId: string) => {
    const groupSnapshot = state.groups.find((g) => g.id === groupId);
    if (!groupSnapshot) return;
    const billsSnapshot = state.groupBills.filter((b) => b.groupId === groupId);
    const settlementsSnapshot = state.settlements.filter((s) => s.groupId === groupId);

    // Delete in Firestore first so permission or network failures surface cleanly
    if (firebaseUid) {
      await fsDeleteGroupAndAllData(firebaseUid, groupId);
    }

    // Update UI immediately: remove group, bills, settlements, and reset active group / wizard
    setSplitWizardOpen(false);
    setSplitWizardDraft(null);
    setState((prev) => {
      const remainingGroups = prev.groups.filter((g) => g.id !== groupId);
      return {
        ...prev,
        groups: remainingGroups,
        groupBills: prev.groupBills.filter((b) => b.groupId !== groupId),
        settlements: prev.settlements.filter((s) => s.groupId !== groupId),
        activeGroupId:
          prev.activeGroupId === groupId ? (remainingGroups[0]?.id ?? '') : prev.activeGroupId,
      };
    });

    showUndoSnackbar(
      state.lang === 'bm'
        ? `Kumpulan "${groupSnapshot.name}" dipadam`
        : `Group "${groupSnapshot.name}" deleted`,
      async () => {
        setState((prev) => ({
          ...prev,
          groups: [...prev.groups, groupSnapshot],
          groupBills: [...billsSnapshot, ...prev.groupBills],
          settlements: [...settlementsSnapshot, ...prev.settlements],
          activeGroupId: groupSnapshot.id,
        }));
        if (firebaseUid) {
          await fsRestoreGroupData(firebaseUid, {
            group: groupSnapshot,
            bills: billsSnapshot,
            settlements: settlementsSnapshot,
          });
        }
      },
    );
  };

  const handleAddMember = (groupId: string, member: Housemate) => {
    setState((prev) => ({
      ...prev,
      groups: prev.groups.map((g) =>
        g.id === groupId ? { ...g, members: [...g.members, member] } : g,
      ),
    }));
    if (firebaseUid) {
      void fsAddGroupMember(firebaseUid, groupId, member).catch((err) =>
        setFirestoreError(err instanceof Error ? err : new Error(String(err))),
      );
    }
    showToast(state.lang === 'en' ? `${member.name} added to group!` : `${member.name} ditambah!`);
  };

  const handleRecordPayment = (settlementId: string) => {
    const target = state.settlements.find((s) => s.id === settlementId);
    const paidVia =
      state.lang === 'en' ? 'Paid via DuitNow · Today' : 'Dibayar melalui DuitNow · Hari ini';
    setState((prev) => ({
      ...prev,
      settlements: prev.settlements.map((s) =>
        s.id === settlementId ? { ...s, status: 'pending_confirmation', paidVia } : s,
      ),
    }));
    if (firebaseUid) {
      void fsUpdateSettlementStatus(firebaseUid, settlementId, {
        status: 'pending_confirmation',
        paidVia,
      }).catch((err) => setFirestoreError(err instanceof Error ? err : new Error(String(err))));
    }
    advanceSmartTip();
    if (target) {
      showToast(
        state.lang === 'en'
          ? `Payment of ${formatRM(target.amount)} recorded!`
          : `Bayaran ${formatRM(target.amount)} direkodkan!`,
      );
    }
  };

  const handleConfirmSettlement = (settlementId: string) => {
    const target = state.settlements.find((s) => s.id === settlementId);
    const updatedLabel = state.lang === 'en' ? 'Settled today' : 'Selesai hari ini';
    setState((prev) => ({
      ...prev,
      settlements: prev.settlements.map((s) =>
        s.id === settlementId ? { ...s, status: 'settled', updatedLabel } : s,
      ),
    }));
    if (firebaseUid) {
      void fsUpdateSettlementStatus(firebaseUid, settlementId, {
        status: 'settled',
        updatedLabel,
      }).catch((err) => setFirestoreError(err instanceof Error ? err : new Error(String(err))));
    }
    advanceSmartTip();
    if (target) {
      showToast(
        state.lang === 'en'
          ? `${target.fromName} → ${target.toName} marked settled!`
          : `${target.fromName} → ${target.toName} disahkan selesai!`,
      );
    }
  };

  const handleSaveSplitBill = (payload: {
    bill: GroupBill;
    payer: Housemate;
    settlementsToCreate: Array<Omit<GroupSettlement, 'id'>>;
  }) => {
    const baseTs = Date.now();
    const createdSettlements: GroupSettlement[] = payload.settlementsToCreate.map((s, idx) => ({
      ...s,
      id: `set-${baseTs}-${idx}`,
    }));
    setState((prev) => ({
      ...prev,
      groupBills: [payload.bill, ...prev.groupBills],
      settlements: [...createdSettlements, ...prev.settlements],
    }));
    if (firebaseUid) {
      void fsCreateGroupBillAndSettlements(firebaseUid, payload.bill, createdSettlements).catch(
        (err) => setFirestoreError(err instanceof Error ? err : new Error(String(err))),
      );
    }
    setSplitWizardOpen(false);
    setSplitWizardDraft(null);
    advanceSmartTip();
    showToast(
      state.lang === 'en'
        ? `Split "${payload.bill.title}" (${formatRM(payload.bill.total)}) saved!`
        : `Bil kongsi "${payload.bill.title}" (${formatRM(payload.bill.total)}) disimpan!`,
    );
  };

  // Debt & Lending Handlers (authoritative repository + transactional writes)
  const handleLoadMoreDebts = async () => {
    if (!firebaseUid || !debtsHasMore || debtsLoadingMore || !debtsNextCursor) return;
    setDebtsLoadingMore(true);
    try {
      const page = await fetchDebtsPage(firebaseUid, {
        pageSize: 50,
        cursor: debtsNextCursor,
      });
      setDebts((prev) => {
        const seen = new Set(prev.map((d) => d.id));
        const nextItems = page.items.filter((d) => !seen.has(d.id));
        return [...prev, ...nextItems];
      });
      setDebtsNextCursor(page.nextCursor);
      setDebtsHasMore(page.hasMore);
    } catch (err) {
      showToast(
        err instanceof Error
          ? err.message
          : state.lang === 'bm'
            ? 'Gagal memuatkan lebih banyak rekod.'
            : 'Failed to load more records.',
      );
    } finally {
      setDebtsLoadingMore(false);
    }
  };

  const handleCreateDebtRecord = async (input: CreateDebtInput) => {
    if (!firebaseUid) return;
    const created = await createDebtRecord(firebaseUid, input);
    setDebts((prev) => [created, ...prev.filter((d) => d.id !== created.id)]);
    showToast(
      state.lang === 'bm'
        ? `Rekod hutang ${formatRM(created.totalAmount)} disimpan!`
        : `Debt record (${formatRM(created.totalAmount)}) saved!`,
    );
  };

  const handleUpdateDebtDetails = async (debtId: string, input: UpdateDebtDetailsInput) => {
    if (!firebaseUid) return;
    await updateDebtDetails(firebaseUid, debtId, input);
    const nowMs = Date.now();
    setDebts((prev) =>
      prev.map((d) =>
        d.id === debtId
          ? {
              ...d,
              counterpartyName:
                input.counterpartyName !== undefined
                  ? input.counterpartyName.trim()
                  : d.counterpartyName,
              counterpartyPhone:
                input.counterpartyPhone !== undefined
                  ? input.counterpartyPhone.trim()
                  : d.counterpartyPhone,
              title: input.title !== undefined ? input.title.trim() : d.title,
              notes: input.notes !== undefined ? input.notes.trim() : d.notes,
              dueDateKey:
                input.dueDateKey !== undefined ? input.dueDateKey.trim() : d.dueDateKey,
              updatedAtMs: nowMs,
            }
          : d,
      ),
    );
    showToast(state.lang === 'bm' ? 'Butiran rekod dikemaskini' : 'Record details updated');
  };

  const handleRecordDebtPayment = async (debtId: string, input: RecordDebtPaymentInput) => {
    if (!firebaseUid) return;
    const result = await recordDebtPayment(firebaseUid, debtId, input);
    setDebts((prev) => prev.map((d) => (d.id === debtId ? result.debt : d)));
    if (result.debt.status === 'settled') {
      showToast(
        state.lang === 'bm'
          ? `Selesai sepenuhnya! (${formatRM(result.payment.amount)})`
          : `Settled in full! (${formatRM(result.payment.amount)})`,
      );
    } else {
      showToast(
        state.lang === 'bm'
          ? `Bayaran ${formatRM(result.payment.amount)} direkodkan`
          : `Payment of ${formatRM(result.payment.amount)} recorded`,
      );
    }
  };

  const handleVoidDebtPayment = async (debtId: string, paymentId: string, reason: string) => {
    if (!firebaseUid) return;
    const result = await voidDebtPayment(firebaseUid, debtId, paymentId, {
      voidReason: reason,
    });
    setDebts((prev) => prev.map((d) => (d.id === debtId ? result.debt : d)));
    showToast(
      state.lang === 'bm'
        ? `Bayaran ${formatRM(result.payment.amount)} dibatalkan`
        : `Payment of ${formatRM(result.payment.amount)} voided`,
    );
  };

  const handleArchiveDebtToggle = async (debt: DebtRecord, archived: boolean) => {
    if (!firebaseUid) return;
    const updated = await archiveDebtRecord(firebaseUid, debt.id, archived);
    setDebts((prev) => prev.map((d) => (d.id === debt.id ? updated : d)));
    showToast(
      archived
        ? state.lang === 'bm'
          ? 'Rekod diarkibkan'
          : 'Record archived'
        : state.lang === 'bm'
          ? 'Rekod dipulihkan daripada arkib'
          : 'Record restored from archive',
    );
  };

  const handleCancelDebtRecord = async (debt: DebtRecord) => {
    if (!firebaseUid) return;
    const updated = await cancelDebtRecord(firebaseUid, debt.id);
    setDebts((prev) => prev.map((d) => (d.id === debt.id ? updated : d)));
    showToast(state.lang === 'bm' ? 'Rekod hutang dibatalkan' : 'Debt record cancelled');
  };

  const handleDebtUpdated = (updatedDebt: DebtRecord) => {
    setDebts((prev) => prev.map((d) => (d.id === updatedDebt.id ? updatedDebt : d)));
  };

  const handleDeleteSettledDebtRecord = async (debt: DebtRecord) => {
    if (!firebaseUid) return;
    await deleteSettledDebtRecord(firebaseUid, debt.id);
    setDebts((prev) => prev.filter((d) => d.id !== debt.id));
    showToast(
      state.lang === 'bm'
        ? `Rekod selesai "${debt.title}" telah dipadam.`
        : `Settled debt "${debt.title}" permanently deleted.`,
    );
  };

  const handleRefreshAiTips = async () => {
    const data = await aiPost<{ tips?: typeof state.aiTips }>('insights', {
      lang: state.lang,
      summary: {
        monthlyIncome: metrics.totalIncome,
        commitments: metrics.totalCommitments,
        savingsGoal: state.savingsGoal,
        savedThisMonth: state.savedThisMonth,
        spentThisMonth: metrics.totalSpent,
        dailySafeToSpend: Number(metrics.dailySafeToSpend.toFixed(2)),
        daysLeft: metrics.daysLeft,
        categoryTotals: metrics.categoryTotals,
        recentExpenses: metrics.monthExpenses.slice(0, 6).map((e) => ({
          description: e.description,
          amount: e.amount,
          category: e.category,
        })),
        totalOwed: metrics.totalOwed,
        weeklyBudgetTarget: state.user.weeklyBudgetTarget ?? 0,
        budgetAlertThresholdPct: state.user.budgetAlertThresholdPct ?? 80,
        savingsGoals: state.savingsGoals.map((g) => ({
          title: g.title,
          currentAmount: g.currentAmount,
          targetAmount: g.targetAmount,
          targetDateKey: g.targetDateKey,
        })),
        activeSemester: semesterMetrics
          ? {
              name: semesterMetrics.semester.name,
              budgetAmount: semesterMetrics.semester.budgetAmount,
              totalSpent: semesterMetrics.totalSpent,
              remainingBudget: semesterMetrics.remainingBudget,
              netCashFlow: semesterMetrics.netCashFlow,
              daysLeft: semesterMetrics.daysLeft,
            }
          : null,
        upcomingReminders: upcomingPayments.slice(0, 5).map((u) => ({
          title: u.title,
          amount: u.amount,
          dueDateKey: u.dueDateKey,
          daysUntil: u.daysUntil,
          source: u.source,
        })),
        debtSummary,
      },
    });
    const nextTips = data.tips;
    if (Array.isArray(nextTips) && nextTips.length > 0) {
      setState((prev) => ({ ...prev, aiTips: nextTips }));
      if (firebaseUid) {
        void fsSaveAiInsights(firebaseUid, nextTips).catch((err) =>
          setFirestoreError(err instanceof Error ? err : new Error(String(err))),
        );
      }
      showToast(state.lang === 'en' ? 'AI insights updated!' : 'Tip AI dikemaskini!');
    }
  };

  // Settings & Budget CRUD
  const handleAddIncome = (source: Omit<IncomeSource, 'id'>) => {
    const newSrc: IncomeSource = { ...source, id: `inc-${Date.now()}` };
    setState((prev) => ({
      ...prev,
      incomeSources: [...prev.incomeSources, newSrc],
    }));
    if (firebaseUid) {
      void fsAddIncomeSource(firebaseUid, newSrc).catch((err) =>
        setFirestoreError(err instanceof Error ? err : new Error(String(err))),
      );
    }
    advanceSmartTip();
    showToast(state.lang === 'en' ? 'Income added' : 'Pendapatan ditambah');
  };

  const handleDeleteIncome = (id: string) => {
    setState((prev) => ({
      ...prev,
      incomeSources: prev.incomeSources.filter((s) => s.id !== id),
    }));
    if (firebaseUid) {
      void fsDeleteIncomeSource(firebaseUid, id).catch((err) =>
        setFirestoreError(err instanceof Error ? err : new Error(String(err))),
      );
    }
  };

  const handleSaveCategory = (cat: CategoryBudget, isNew: boolean) => {
    setState((prev) => ({
      ...prev,
      categories: isNew
        ? [...prev.categories, cat]
        : prev.categories.map((c) => (c.id === cat.id ? cat : c)),
    }));
    if (firebaseUid) {
      void fsSaveCategory(firebaseUid, cat, isNew).catch((err) =>
        setFirestoreError(err instanceof Error ? err : new Error(String(err))),
      );
    }
    advanceSmartTip();
    showToast(state.lang === 'bm' ? 'Kategori disimpan' : 'Category saved');
  };

  const handleDeleteCategory = (id: string) => {
    setState((prev) => ({
      ...prev,
      categories: prev.categories.filter((c) => c.id !== id),
    }));
    if (firebaseUid) {
      void fsDeleteCategory(firebaseUid, id).catch((err) =>
        setFirestoreError(err instanceof Error ? err : new Error(String(err))),
      );
    }
  };

  const handleUpdateCommitments = (next: FixedCommitment[]) => {
    const prevIds = state.commitments.map((c) => c.id);
    setState((prev) => ({ ...prev, commitments: next }));
    if (firebaseUid) {
      void fsReplaceCommitments(firebaseUid, prevIds, next).catch((err) =>
        setFirestoreError(err instanceof Error ? err : new Error(String(err))),
      );
    }
    advanceSmartTip();
    showToast(state.lang === 'en' ? 'Commitments updated' : 'Komitmen dikemaskini');
  };

  const handleSaveRecurring = (item: RecurringTransaction, isNew: boolean) => {
    setState((prev) => ({
      ...prev,
      recurringItems: isNew
        ? [...prev.recurringItems, item]
        : prev.recurringItems.map((r) => (r.id === item.id ? item : r)),
    }));
    if (firebaseUid) {
      void fsSaveRecurring(firebaseUid, item, isNew).catch((err) =>
        setFirestoreError(err instanceof Error ? err : new Error(String(err))),
      );
    }
    advanceSmartTip();
    showToast(state.lang === 'bm' ? 'Jadual berulang disimpan' : 'Recurring schedule saved');
  };

  const handleDeleteRecurring = (id: string) => {
    setState((prev) => ({
      ...prev,
      recurringItems: prev.recurringItems.filter((r) => r.id !== id),
    }));
    if (firebaseUid) {
      void fsDeleteRecurring(firebaseUid, id).catch((err) =>
        setFirestoreError(err instanceof Error ? err : new Error(String(err))),
      );
    }
  };

  const handleSaveSavingsGoal = (goal: SavingsGoal, isNew: boolean) => {
    setState((prev) => ({
      ...prev,
      savingsGoals: isNew
        ? [...prev.savingsGoals, goal]
        : prev.savingsGoals.map((g) => (g.id === goal.id ? goal : g)),
    }));
    if (firebaseUid) {
      void fsSaveSavingsGoal(firebaseUid, goal, isNew).catch((err) =>
        setFirestoreError(err instanceof Error ? err : new Error(String(err))),
      );
    }
    advanceSmartTip();
    showToast(state.lang === 'bm' ? 'Sasaran simpanan disimpan' : 'Savings goal updated');
  };

  const handleDeleteSavingsGoal = (id: string) => {
    setState((prev) => ({
      ...prev,
      savingsGoals: prev.savingsGoals.filter((g) => g.id !== id),
    }));
    if (firebaseUid) {
      void fsDeleteSavingsGoal(firebaseUid, id).catch((err) =>
        setFirestoreError(err instanceof Error ? err : new Error(String(err))),
      );
    }
  };

  const handleUpdateBudgetSettings = (patch: {
    weeklyBudgetTarget?: number;
    budgetAlertThresholdPct?: number;
  }) => {
    const fsPatch: Record<string, unknown> = {};
    let nextWeeklyTarget: number | undefined;
    let nextThresholdPct: number | undefined;

    if (typeof patch.weeklyBudgetTarget === 'number' && Number.isFinite(patch.weeklyBudgetTarget)) {
      nextWeeklyTarget = Math.max(0, Math.min(100000, Math.round(patch.weeklyBudgetTarget * 100) / 100));
      fsPatch.weeklyBudgetTarget = nextWeeklyTarget;
    }
    if (
      typeof patch.budgetAlertThresholdPct === 'number' &&
      Number.isFinite(patch.budgetAlertThresholdPct)
    ) {
      nextThresholdPct = Math.max(50, Math.min(99, Math.round(patch.budgetAlertThresholdPct)));
      fsPatch.budgetAlertThresholdPct = nextThresholdPct;
    }
    if (Object.keys(fsPatch).length === 0) return;

    setState((prev) => ({
      ...prev,
      user: {
        ...prev.user,
        weeklyBudgetTarget: nextWeeklyTarget ?? prev.user.weeklyBudgetTarget,
        budgetAlertThresholdPct: nextThresholdPct ?? prev.user.budgetAlertThresholdPct,
      },
    }));
    if (firebaseUid) {
      void fsUpdateUserFields(firebaseUid, fsPatch).catch((err) =>
        setFirestoreError(err instanceof Error ? err : new Error(String(err))),
      );
    }
    advanceSmartTip();
    showToast(state.lang === 'bm' ? 'Tetapan bajet disimpan' : 'Budget settings saved');
  };

  const handleSaveSemester = (semester: SemesterPlan, isNew: boolean) => {
    const prevSemesters = state.semesters;
    const wasActive = state.user.activeSemesterId === semester.id;
    setState((prev) => {
      const baseList = isNew
        ? [...prev.semesters, semester]
        : prev.semesters.map((s) => (s.id === semester.id ? semester : s));
      const normalizedList = semester.isActive
        ? baseList.map((s) => ({ ...s, isActive: s.id === semester.id }))
        : baseList;
      return {
        ...prev,
        semesters: normalizedList,
        user: {
          ...prev.user,
          activeSemesterId: semester.isActive
            ? semester.id
            : wasActive
              ? ''
              : prev.user.activeSemesterId,
        },
      };
    });

    if (firebaseUid) {
      void fsSaveSemester(firebaseUid, semester, isNew)
        .then(() => {
          if (semester.isActive) {
            return fsSetActiveSemester(
              firebaseUid,
              semester.id,
              isNew ? [...prevSemesters, semester] : prevSemesters.map((s) => (s.id === semester.id ? semester : s)),
            );
          }
          if (wasActive && !semester.isActive) {
            return fsUpdateUserFields(firebaseUid, { activeSemesterId: '' });
          }
          return undefined;
        })
        .catch((err) => setFirestoreError(err instanceof Error ? err : new Error(String(err))));
    }
    advanceSmartTip();
    showToast(state.lang === 'bm' ? 'Pelan semester disimpan' : 'Semester plan saved');
  };

  const handleSetActiveSemester = (semesterId: string) => {
    const prevSemesters = state.semesters;
    setState((prev) => ({
      ...prev,
      semesters: prev.semesters.map((s) => ({ ...s, isActive: s.id === semesterId })),
      user: { ...prev.user, activeSemesterId: semesterId },
    }));
    if (firebaseUid) {
      void fsSetActiveSemester(firebaseUid, semesterId, prevSemesters).catch((err) =>
        setFirestoreError(err instanceof Error ? err : new Error(String(err))),
      );
    }
    advanceSmartTip();
    showToast(state.lang === 'bm' ? 'Semester aktif dikemaskini' : 'Active semester updated');
  };

  const handleDeleteSemester = (semesterId: string) => {
    const target = state.semesters.find((s) => s.id === semesterId);
    const wasActive = Boolean(target?.isActive || state.user.activeSemesterId === semesterId);
    setState((prev) => ({
      ...prev,
      semesters: prev.semesters.filter((s) => s.id !== semesterId),
      user: {
        ...prev.user,
        activeSemesterId:
          prev.user.activeSemesterId === semesterId ? '' : prev.user.activeSemesterId,
      },
    }));
    if (firebaseUid) {
      void fsDeleteSemester(firebaseUid, semesterId, wasActive).catch((err) =>
        setFirestoreError(err instanceof Error ? err : new Error(String(err))),
      );
    }
    advanceSmartTip();
    showToast(state.lang === 'bm' ? 'Pelan semester dipadam' : 'Semester plan deleted');
  };

  const handleSaveReminder = (reminder: AcademicReminder, isNew: boolean) => {
    setState((prev) => ({
      ...prev,
      academicReminders: isNew
        ? [...prev.academicReminders, reminder]
        : prev.academicReminders.map((r) => (r.id === reminder.id ? reminder : r)),
    }));
    if (firebaseUid) {
      void fsSaveAcademicReminder(firebaseUid, reminder, isNew).catch((err) =>
        setFirestoreError(err instanceof Error ? err : new Error(String(err))),
      );
    }
    advanceSmartTip();
    showToast(state.lang === 'bm' ? 'Peringatan disimpan' : 'Reminder saved');
  };

  const handleDeleteReminder = (reminderId: string) => {
    setState((prev) => ({
      ...prev,
      academicReminders: prev.academicReminders.filter((r) => r.id !== reminderId),
    }));
    if (firebaseUid) {
      void fsDeleteAcademicReminder(firebaseUid, reminderId).catch((err) =>
        setFirestoreError(err instanceof Error ? err : new Error(String(err))),
      );
    }
    advanceSmartTip();
    showToast(state.lang === 'bm' ? 'Peringatan dipadam' : 'Reminder deleted');
  };

  const handleToggleReminderDone = (reminderId: string) => {
    const target = state.academicReminders.find((r) => r.id === reminderId);
    if (!target) return;
    const updated: AcademicReminder = {
      ...target,
      status: target.status === 'completed' ? 'pending' : 'completed',
    };
    setState((prev) => ({
      ...prev,
      academicReminders: prev.academicReminders.map((r) => (r.id === reminderId ? updated : r)),
    }));
    if (firebaseUid) {
      void fsSaveAcademicReminder(firebaseUid, updated, false).catch((err) =>
        setFirestoreError(err instanceof Error ? err : new Error(String(err))),
      );
    }
    advanceSmartTip();
    showToast(
      updated.status === 'completed'
        ? state.lang === 'bm'
          ? 'Ditanda selesai'
          : 'Marked as paid'
        : state.lang === 'bm'
          ? 'Ditanda belum selesai'
          : 'Marked as pending',
    );
  };

  const handleUpdateProfile = (patch: {
    name: string;
    firstName: string;
    campus: string;
    paydayDay: number;
    monthlyAllowance: number;
    carryOverEnabled: boolean;
  }) => {
    const cleanCampus = formatCampusName(patch.campus) || 'UiTM Kota Kinabalu';
    setState((prev) => ({
      ...prev,
      user: {
        ...prev.user,
        name: patch.name,
        firstName: patch.firstName,
        campus: cleanCampus,
        paydayDay: patch.paydayDay,
        monthlyAllowance: patch.monthlyAllowance,
        carryOverEnabled: patch.carryOverEnabled,
      },
    }));
    if (firebaseUid) {
      void fsUpdateUserFields(firebaseUid, {
        displayName: patch.name,
        firstName: patch.firstName,
        campus: cleanCampus,
        paydayDay: patch.paydayDay,
        monthlyAllowance: patch.monthlyAllowance,
        carryOverEnabled: patch.carryOverEnabled,
      }).catch((err) => setFirestoreError(err instanceof Error ? err : new Error(String(err))));
    }
    advanceSmartTip();
    showToast(state.lang === 'en' ? 'Profile updated' : 'Profil dikemaskini');
  };

  const handleUpdateAvatar = async (avatarUrl: string) => {
    setState((prev) => ({
      ...prev,
      user: {
        ...prev.user,
        avatarUrl: avatarUrl || undefined,
      },
    }));
    if (firebaseUid) {
      await fsUpdateUserAvatar(firebaseUid, avatarUrl);
    }
    showToast(
      avatarUrl
        ? state.lang === 'bm'
          ? 'Foto profil dikemaskini'
          : 'Profile photo updated'
        : state.lang === 'bm'
          ? 'Foto profil dipadam'
          : 'Profile photo removed',
    );
  };

  const handleToggleCarryOver = (enabled: boolean) => {
    setState((prev) => ({
      ...prev,
      user: { ...prev.user, carryOverEnabled: enabled },
    }));
    advanceSmartTip();
    if (firebaseUid) {
      void fsUpdateUserFields(firebaseUid, { carryOverEnabled: enabled }).catch((err) =>
        setFirestoreError(err instanceof Error ? err : new Error(String(err))),
      );
    }
  };

  const handleToggleBudgetLimits = (enabled: boolean) => {
    setState((prev) => ({
      ...prev,
      user: { ...prev.user, budgetLimitsEnabled: enabled },
    }));
    advanceSmartTip();
    if (firebaseUid) {
      void fsUpdateUserFields(firebaseUid, { budgetLimitsEnabled: enabled }).catch((err) =>
        setFirestoreError(err instanceof Error ? err : new Error(String(err))),
      );
    }
    showToast(
      state.lang === 'bm'
        ? enabled
          ? 'Had bajet diaktifkan'
          : 'Had bajet dimatikan'
        : enabled
          ? 'Budget limits enabled'
          : 'Budget limits turned off',
    );
  };

  const handleToggleDailySafeToSpend = (enabled: boolean) => {
    setState((prev) => ({
      ...prev,
      user: { ...prev.user, dailySafeToSpendEnabled: enabled },
    }));
    advanceSmartTip();
    if (firebaseUid) {
      void fsUpdateUserFields(firebaseUid, { dailySafeToSpendEnabled: enabled }).catch((err) =>
        setFirestoreError(err instanceof Error ? err : new Error(String(err))),
      );
    }
    showToast(
      state.lang === 'bm'
        ? enabled
          ? 'Had harian selamat diaktifkan'
          : 'Had harian selamat dimatikan'
        : enabled
          ? 'Daily safe-to-spend enabled'
          : 'Daily safe-to-spend turned off',
    );
  };

  const handleUpdateBudgetCycle = (mode: BudgetCycleMode, paydayDay?: number) => {
    const resolvedPayday = Math.max(
      1,
      Math.min(31, Math.round(paydayDay ?? state.user.paydayDay ?? 1)),
    );
    setState((prev) => ({
      ...prev,
      user: {
        ...prev.user,
        budgetCycleMode: mode,
        paydayDay: resolvedPayday,
      },
    }));
    const nextActiveKey = getCycleKeyForDate(todayParts.dateKey, mode, resolvedPayday);
    prevPeriodKeyRef.current = nextActiveKey;
    setSelectedMonthKey(nextActiveKey);
    advanceSmartTip();
    if (firebaseUid) {
      void fsUpdateUserFields(firebaseUid, {
        budgetCycleMode: mode,
        paydayDay: resolvedPayday,
      }).catch((err) => setFirestoreError(err instanceof Error ? err : new Error(String(err))));
    }
    showToast(
      state.lang === 'bm'
        ? mode === 'payday'
          ? `Kitaran hari gaji (hari ke-${resolvedPayday}) diaktifkan`
          : 'Mod bulan kalendar diaktifkan'
        : mode === 'payday'
          ? `Payday cycle (day ${resolvedPayday}) enabled`
          : 'Calendar month mode enabled',
    );
  };

  const handleUpdateReminderPrefs = (prefs: ReminderPreferences) => {
    setState((prev) => ({
      ...prev,
      user: { ...prev.user, reminderPrefs: prefs },
    }));
    advanceSmartTip();
    if (firebaseUid) {
      void fsUpdateUserFields(firebaseUid, { reminderPrefs: prefs }).catch((err) =>
        setFirestoreError(err instanceof Error ? err : new Error(String(err))),
      );
    }
  };

  const handleDeleteAccount = async () => {
    if (!firebaseUid || !auth.currentUser) return;
    await fsDeleteAllAccountData(firebaseUid);
    try {
      await deleteUser(auth.currentUser);
    } catch (err) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code ?? '')
          : '';
      if (code === 'auth/requires-recent-login') {
        await signOut(auth);
        throw new Error(
          state.lang === 'bm'
            ? 'Data telah dipadam. Sila log masuk semula untuk melengkapkan pemadaman akaun.'
            : 'Data erased. Please sign in again to complete Firebase Auth deletion.',
        );
      }
      throw err;
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
  };

  let breadcrumbParent: string | undefined;
  let breadcrumbCurrent = t(state.lang, 'nav_dashboard');
  let onBreadcrumbParentClick: (() => void) | undefined;

  if (activeTab === 'expenses') {
    breadcrumbCurrent = t(state.lang, 'nav_expenses');
  } else if (activeTab === 'groups') {
    breadcrumbParent = t(state.lang, 'nav_groups');
    breadcrumbCurrent = splitWizardOpen
      ? `${activeGroup?.name ?? 'Group'} · ${t(state.lang, 'split_bill_title')}`
      : (activeGroup?.name ?? t(state.lang, 'nav_groups'));
    onBreadcrumbParentClick = () => setSplitWizardOpen(false);
  } else if (activeTab === 'debts') {
    breadcrumbCurrent = t(state.lang, 'debts_title');
  } else if (activeTab === 'insights') {
    breadcrumbCurrent = t(state.lang, 'nav_insights');
  } else if (activeTab === 'profile') {
    breadcrumbCurrent = t(state.lang, 'income_budget');
  }

  let mainContent: React.ReactNode;
  if (!authReady) {
    mainContent = (
      <div className="min-h-dvh ambient-canvas flex flex-col items-center justify-center px-4 py-8 gap-4">
        <div className="w-full max-w-md space-y-3 animate-pulse">
          <div className="h-12 rounded-2xl bg-surface-container-high/70" />
          <div className="h-44 rounded-2xl bg-surface-container-low/80" />
          <div className="grid grid-cols-2 gap-3">
            <div className="h-24 rounded-2xl bg-surface-container-low/80" />
            <div className="h-24 rounded-2xl bg-surface-container-low/80" />
          </div>
        </div>
      </div>
    );
  } else if (!firebaseUser || !state.isAuthenticated) {
    mainContent = <AuthView lang={state.lang} onToggleLang={toggleLanguage} />;
  } else if (!isDataHydrated) {
    mainContent = (
      <div className="min-h-dvh ambient-canvas px-4 py-6 flex flex-col gap-4 max-w-3xl mx-auto">
        <div className="flex items-center justify-between animate-pulse">
          <div className="space-y-2">
            <div className="h-5 w-32 rounded-lg bg-surface-container-high/80" />
            <div className="h-3.5 w-44 rounded-lg bg-surface-container-low" />
          </div>
          <div className="w-11 h-11 rounded-xl bg-surface-container-low" />
        </div>
        <div className="h-14 rounded-2xl bg-surface-container-low animate-pulse" />
        <div className="h-52 rounded-2xl bg-surface-container-high/55 animate-pulse" />
        <div className="grid grid-cols-2 gap-3 animate-pulse">
          <div className="h-24 rounded-2xl bg-surface-container-low" />
          <div className="h-24 rounded-2xl bg-surface-container-low" />
        </div>
        <div className="flex items-center justify-center gap-2 text-xs font-semibold text-on-surface-variant pt-2">
          <Loader2 size={15} className="animate-spin text-primary shrink-0" aria-hidden="true" />
          <span>{state.lang === 'bm' ? 'Memuatkan bajet anda...' : 'Loading your budget...'}</span>
        </div>
      </div>
    );
  } else {
    mainContent = (
      <>
        <AppShell
          lang={state.lang}
          now={now}
          selectedMonthKey={selectedMonthKey}
          cycleMode={state.user.budgetCycleMode}
          activeTab={activeTab}
          breadcrumbCurrent={breadcrumbCurrent}
          breadcrumbParent={breadcrumbParent}
          onBreadcrumbParentClick={onBreadcrumbParentClick}
          onSelectTab={(tab) => {
            if (tab !== activeTab) {
              advanceSmartTip();
            }
            setActiveTab(tab);
            if (tab !== 'groups') {
              setSplitWizardOpen(false);
            }
          }}
          onOpenQuickAdd={() => {
            setEditingExpense(null);
            setQuickAddInitialMode('expense');
            setQuickAddOpen(true);
          }}
          onOpenPhotoViewer={() => setPhotoViewerOpen(true)}
          user={state.user}
          activeGroup={activeGroup}
          remainingBalance={metrics.remaining}
          daysLeft={metrics.daysLeft}
          daysRemainingAfterToday={metrics.daysRemainingAfterToday}
          alerts={alerts}
          debtSummary={debtSummary}
          smartTip={smartTip}
          onCycleSmartTip={advanceSmartTip}
        >
          <Suspense
            fallback={
              <div className="flex flex-col gap-4 animate-pulse" role="status" aria-live="polite">
                <div className="h-14 rounded-2xl bg-surface-container-low" />
                <div className="h-44 rounded-2xl bg-surface-container-low" />
                <div className="h-32 rounded-2xl bg-surface-container-low" />
                <span className="sr-only">{state.lang === 'bm' ? 'Memuatkan…' : 'Loading…'}</span>
              </div>
            }
          >
            {activeTab === 'dashboard' && (
              <DashboardView
                lang={state.lang}
                firstName={state.user.firstName}
                campus={state.user.campus}
                now={now}
                todayMonthKey={currentPeriodKey}
                selectedMonthKey={selectedMonthKey}
                cycleMode={state.user.budgetCycleMode}
                paydayDay={state.user.paydayDay}
                isCurrentMonth={metrics.isCurrentMonth}
                isPastMonth={metrics.isPastMonth}
                hasPeriodRecords={metrics.hasPeriodRecords}
                onboardingCompleted={state.user.onboardingCompleted}
                budgetLimitsEnabled={state.user.budgetLimitsEnabled}
                dailySafeToSpendEnabled={state.user.dailySafeToSpendEnabled}
                carryOverEnabled={state.user.carryOverEnabled}
                weeklyBudgetTarget={state.user.weeklyBudgetTarget}
                budgetAlertThresholdPct={state.user.budgetAlertThresholdPct}
                dailySafeToSpend={metrics.dailySafeToSpend}
                leftToday={metrics.leftToday}
                daysInMonth={metrics.daysInMonth}
                daysElapsed={metrics.daysElapsed}
                daysLeft={metrics.daysLeft}
                daysRemainingAfterToday={metrics.daysRemainingAfterToday}
                monthProgressPct={metrics.monthProgressPct}
                totalIncome={metrics.totalIncome}
                totalCommitments={metrics.totalCommitments}
                totalSpent={metrics.totalSpent}
                remaining={metrics.remaining}
                carryOverAmount={metrics.carryOverAmount}
                totalOwed={metrics.totalOwed}
                activeGroupCount={state.groups.length}
                categories={state.categories}
                categoryTotals={metrics.categoryTotals}
                savingsGoals={state.savingsGoals}
                recentExpenses={metrics.monthExpenses}
                weeklySummary={weeklySummary}
                alerts={alerts}
                smartTip={smartTip}
                semesters={state.semesters}
                activeSemester={activeSemester}
                semesterMetrics={semesterMetrics}
                upcomingPayments={upcomingPayments}
                onCycleSmartTip={advanceSmartTip}
                onShiftMonth={(delta) => {
                  setSelectedMonthKey((prev) => shiftMonthKey(prev, delta));
                  advanceSmartTip();
                }}
                onNavigate={(tab) => {
                  if (tab !== activeTab) advanceSmartTip();
                  setActiveTab(tab);
                }}
                onOpenQuickAdd={() => {
                  setEditingExpense(null);
                  setQuickAddInitialMode('expense');
                  setQuickAddOpen(true);
                }}
                onOpenIncomeAdd={() => {
                  setEditingExpense(null);
                  setQuickAddInitialMode('income');
                  setQuickAddOpen(true);
                }}
                onOpenGoalModal={() => {
                  setSettingsIntent({ tab: 'categories', modal: 'goal', nonce: Date.now() });
                  setActiveTab('profile');
                }}
                onOpenReminderModal={() => {
                  setSettingsIntent({ tab: 'categories', modal: 'reminder', nonce: Date.now() });
                  setActiveTab('profile');
                }}
                onSaveSavingsGoal={handleSaveSavingsGoal}
                onSaveReminder={handleSaveReminder}
                onShowToast={showToast}
                onToggleReminderDone={handleToggleReminderDone}
                onSelectSemester={handleSetActiveSemester}
                onOpenOnboarding={() => setOnboardingDismissed(false)}
                onBackToCurrentMonth={() => {
                  setSelectedMonthKey(currentPeriodKey);
                  advanceSmartTip();
                }}
                debtSummary={debtSummary}
              />
            )}

            {activeTab === 'expenses' && (
              <ExpensesView
                lang={state.lang}
                now={now}
                expenses={state.expenses}
                categories={state.categories}
                selectedMonthKey={selectedMonthKey}
                cycleRange={metrics.cycleRange}
                isPastMonth={metrics.isPastMonth}
                hasPeriodRecords={metrics.hasPeriodRecords}
                onBackToCurrentMonth={() => setSelectedMonthKey(currentPeriodKey)}
                onEditExpense={(exp) => {
                  setEditingExpense(exp);
                  setQuickAddInitialMode('expense');
                  setQuickAddOpen(true);
                }}
                onDeleteExpense={handleDeleteExpenseWithUndo}
                onOpenQuickAdd={() => {
                  setEditingExpense(null);
                  setQuickAddInitialMode('expense');
                  setQuickAddOpen(true);
                }}
              />
            )}

            {activeTab === 'groups' && (
              <GroupsView
                lang={state.lang}
                selectedMonthKey={selectedMonthKey}
                cycleRange={metrics.cycleRange}
                groups={state.groups}
                activeGroupId={state.activeGroupId}
                groupBills={state.groupBills}
                settlements={state.settlements}
                wizardOpen={splitWizardOpen}
                wizardDraft={splitWizardDraft}
                onSelectGroup={(groupId) => setState((prev) => ({ ...prev, activeGroupId: groupId }))}
                onCreateGroup={handleCreateGroup}
                onDeleteGroup={handleDeleteGroup}
                onAddMember={handleAddMember}
                onOpenWizard={() => {
                  setSplitWizardDraft(null);
                  setSplitWizardOpen(true);
                }}
                onCloseWizard={() => {
                  setSplitWizardOpen(false);
                  setSplitWizardDraft(null);
                }}
                onRecordPayment={handleRecordPayment}
                onConfirmSettlement={handleConfirmSettlement}
                onSaveSplitBill={handleSaveSplitBill}
                onShowToast={showToast}
              />
            )}

            {activeTab === 'debts' && firebaseUid && (
              <DebtsView
                lang={state.lang}
                uid={firebaseUid}
                accountHolderName={state.user.name}
                debts={debts}
                isLoading={debtsLoading}
                hasMore={debtsHasMore}
                loadingMore={debtsLoadingMore}
                onLoadMore={handleLoadMoreDebts}
                onCreateDebt={handleCreateDebtRecord}
                onUpdateDebtDetails={handleUpdateDebtDetails}
                onRecordPayment={handleRecordDebtPayment}
                onVoidPayment={handleVoidDebtPayment}
                onArchiveToggle={handleArchiveDebtToggle}
                onCancelDebt={handleCancelDebtRecord}
                onDebtUpdated={handleDebtUpdated}
                onDeleteSettledDebt={handleDeleteSettledDebtRecord}
                onShowToast={showToast}
              />
            )}

            {activeTab === 'insights' && (
              <InsightsView
                lang={state.lang}
                now={now}
                todayMonthKey={currentPeriodKey}
                selectedMonthKey={selectedMonthKey}
                cycleMode={state.user.budgetCycleMode}
                paydayDay={state.user.paydayDay}
                cycleRange={metrics.cycleRange}
                isPastMonth={metrics.isPastMonth}
                hasPeriodRecords={metrics.hasPeriodRecords}
                onShiftMonth={(delta) => {
                  setSelectedMonthKey((prev) => shiftMonthKey(prev, delta));
                  advanceSmartTip();
                }}
                onBackToCurrentMonth={() => {
                  setSelectedMonthKey(currentPeriodKey);
                  advanceSmartTip();
                }}
                totalIncome={metrics.totalIncome}
                totalCommitments={metrics.totalCommitments}
                totalSpent={metrics.totalSpent}
                dailySafeToSpend={metrics.dailySafeToSpend}
                dailySafeToSpendEnabled={state.user.dailySafeToSpendEnabled}
                budgetLimitsEnabled={state.user.budgetLimitsEnabled}
                budgetAlertThresholdPct={state.user.budgetAlertThresholdPct}
                incomeSources={state.incomeSources}
                monthlyAllowance={state.user.monthlyAllowance}
                commitments={state.commitments}
                groupBills={state.groupBills}
                settlements={state.settlements}
                savingsGoals={state.savingsGoals}
                semesters={state.semesters}
                debts={debts}
                academicReminders={state.academicReminders}
                userName={state.user.name}
                campus={state.user.campus}
                categories={state.categories}
                categoryTotals={metrics.categoryTotals}
                expenses={state.expenses}
                aiTips={state.aiTips}
                onRefreshAiTips={handleRefreshAiTips}
                onOpenAiChat={() => setAiChatOpen(true)}
                onOpenReceiptScanner={() => setScannerOpen(true)}
                onOpenQuickAdd={() => {
                  setEditingExpense(null);
                  setQuickAddInitialMode('expense');
                  setQuickAddOpen(true);
                }}
                onOpenIncomeAdd={() => {
                  setEditingExpense(null);
                  setQuickAddInitialMode('income');
                  setQuickAddOpen(true);
                }}
              />
            )}

            {activeTab === 'profile' && (
              <BudgetPlanView
                lang={state.lang}
                theme={state.user.theme}
                user={state.user}
                categories={state.categories}
                expenses={state.expenses}
                incomeSources={state.incomeSources}
                commitments={state.commitments}
                recurringItems={state.recurringItems}
                savingsGoals={state.savingsGoals}
                semesters={state.semesters}
                academicReminders={state.academicReminders}
                externalIntent={settingsIntent}
                onClearExternalIntent={() => setSettingsIntent(null)}
                onOpenPhotoViewer={() => setPhotoViewerOpen(true)}
                totalIncome={metrics.totalIncome}
                totalCommitments={metrics.totalCommitments}
                netFreeToSpend={metrics.netFreeToSpend}
                onToggleLang={toggleLanguage}
                onToggleTheme={toggleTheme}
                onToggleCarryOver={handleToggleCarryOver}
                onToggleBudgetLimits={handleToggleBudgetLimits}
                onToggleDailySafeToSpend={handleToggleDailySafeToSpend}
                onUpdateBudgetSettings={handleUpdateBudgetSettings}
                onUpdateBudgetCycle={handleUpdateBudgetCycle}
                onUpdateReminderPrefs={handleUpdateReminderPrefs}
                onAddIncome={handleAddIncome}
                onDeleteIncome={handleDeleteIncome}
                onSaveCategory={handleSaveCategory}
                onDeleteCategory={handleDeleteCategory}
                onUpdateCommitments={handleUpdateCommitments}
                onSaveRecurring={handleSaveRecurring}
                onDeleteRecurring={handleDeleteRecurring}
                onSaveSavingsGoal={handleSaveSavingsGoal}
                onDeleteSavingsGoal={handleDeleteSavingsGoal}
                onSaveSemester={handleSaveSemester}
                onSetActiveSemester={handleSetActiveSemester}
                onDeleteSemester={handleDeleteSemester}
                onSaveReminder={handleSaveReminder}
                onDeleteReminder={handleDeleteReminder}
                onUpdateProfile={handleUpdateProfile}
                onUpdateAvatar={handleUpdateAvatar}
                onDownloadAllData={() => {
                  downloadFullUserDataJson(state);
                  showToast(
                    state.lang === 'bm'
                      ? 'Semua data anda berjaya dimuat turun (JSON)!'
                      : 'All your data downloaded (JSON)!',
                  );
                }}
                onStartGuidedTour={() => {
                  setActiveTab('dashboard');
                  setTourOpen(true);
                }}
                onDeleteAccount={handleDeleteAccount}
                onSignOut={handleSignOut}
                onShowToast={showToast}
              />
            )}
          </Suspense>
        </AppShell>

        {/* Modals */}
        <OnboardingModal
          lang={state.lang}
          isOpen={showOnboarding}
          initialName={state.user.name}
          onSkip={handleSkipOnboarding}
          onComplete={handleCompleteOnboarding}
        />

        <GuidedTourModal
          lang={state.lang}
          isOpen={tourOpen && !showOnboarding}
          onComplete={handleCompleteGuidedTour}
          onNavigateTab={(tab) => setActiveTab(tab)}
        />

        <QuickAddModal
          lang={state.lang}
          isOpen={quickAddOpen}
          categories={state.categories}
          expenses={state.expenses}
          editingExpense={editingExpense}
          initialMode={quickAddInitialMode}
          defaultDateKey={
            selectedMonthKey === currentPeriodKey ? todayParts.dateKey : metrics.cycleRange.startDateKey
          }
          onClose={() => {
            setQuickAddOpen(false);
            setEditingExpense(null);
          }}
          onSave={handleSaveExpense}
          onAddIncome={handleAddIncome}
          onOpenReceiptScanner={() => {
            setQuickAddOpen(false);
            setScannerOpen(true);
          }}
        />

        <AiAssistantModal
          lang={state.lang}
          isOpen={aiChatOpen}
          onClose={() => setAiChatOpen(false)}
          financialContext={{
            selectedMonthKey,
            budgetCycleMode: state.user.budgetCycleMode,
            paydayDay: state.user.paydayDay,
            cycleRange: `${metrics.cycleRange.startDateKey} to ${metrics.cycleRange.endDateKey}`,
            monthlyIncome: metrics.totalIncome,
            commitments: metrics.totalCommitments,
            savingsGoal: state.savingsGoal,
            spentThisMonth: metrics.totalSpent,
            remainingThisMonth: metrics.remaining,
            dailySafeToSpend: Number(metrics.dailySafeToSpend.toFixed(2)),
            leftToday: Number(metrics.leftToday.toFixed(2)),
            daysLeft: metrics.daysLeft,
            categoryTotals: metrics.categoryTotals,
            totalOwedInGroups: metrics.totalOwed,
            weeklyBudgetTarget: state.user.weeklyBudgetTarget ?? 0,
            budgetAlertThresholdPct: state.user.budgetAlertThresholdPct ?? 80,
            savingsGoals: state.savingsGoals.map((g) => ({
              title: g.title,
              currentAmount: g.currentAmount,
              targetAmount: g.targetAmount,
              targetDateKey: g.targetDateKey,
            })),
            activeSemester: semesterMetrics
              ? {
                  name: semesterMetrics.semester.name,
                  budgetAmount: semesterMetrics.semester.budgetAmount,
                  totalSpent: semesterMetrics.totalSpent,
                  remainingBudget: semesterMetrics.remainingBudget,
                  netCashFlow: semesterMetrics.netCashFlow,
                  daysLeft: semesterMetrics.daysLeft,
                }
              : null,
            upcomingReminders: upcomingPayments.slice(0, 5).map((u) => ({
              title: u.title,
              amount: u.amount,
              dueDateKey: u.dueDateKey,
              daysUntil: u.daysUntil,
              source: u.source,
            })),
            debtSummary,
          }}
        />

        <ReceiptScannerModal
          lang={state.lang}
          isOpen={scannerOpen}
          onClose={() => setScannerOpen(false)}
          onSavePersonalExpense={(payload) => handleSaveExpense(payload)}
          onSendToSplitWizard={(draft) => {
            setSplitWizardDraft(draft);
            setActiveTab('groups');
            setSplitWizardOpen(true);
          }}
        />

        <ProfilePhotoViewerModal
          isOpen={photoViewerOpen}
          onClose={() => setPhotoViewerOpen(false)}
          user={state.user}
          lang={state.lang}
          onUpdateAvatar={handleUpdateAvatar}
          onShowToast={showToast}
        />

        {/* 5-second Undo Snackbar */}
        {undoSnackbar && (
          <div
            role="status"
            className="fixed bottom-[calc(5.25rem+env(safe-area-inset-bottom))] md:bottom-6 left-1/2 -translate-x-1/2 z-50 max-w-[calc(100vw-2rem)] flex items-center gap-3 px-4 py-2.5 rounded-xl bg-inverse-surface text-inverse-on-surface shadow-xl text-xs font-semibold"
          >
            <span className="truncate">{undoSnackbar.message}</span>
            <button
              type="button"
              onClick={() => {
                const fn = undoSnackbar.undo;
                setUndoSnackbar(null);
                void fn();
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-primary text-on-primary font-bold hover:opacity-90 shrink-0"
            >
              <RotateCcw size={13} />
              <span>{t(state.lang, 'undo')}</span>
            </button>
          </div>
        )}

        {/* Toast Notification */}
        {toastMsg && !undoSnackbar && (
          <div className="fixed bottom-[calc(5.25rem+env(safe-area-inset-bottom))] md:bottom-6 left-1/2 -translate-x-1/2 z-50 max-w-[calc(100vw-2rem)] flex items-center gap-2 px-4 py-2.5 rounded-xl bg-inverse-surface text-inverse-on-surface shadow-lg text-xs font-semibold">
            <CheckCircle2 size={16} className="text-primary-fixed-dim shrink-0" />
            <span className="truncate">{toastMsg}</span>
          </div>
        )}
      </>
    );
  }

  return (
    <>
      {splashScreenVisible && (
        <SplashScreen
          lang={state.lang}
          onFinish={() => setSplashScreenVisible(false)}
        />
      )}

      {mainContent}

      <ExitConfirmModal
        isOpen={exitConfirmOpen}
        lang={state.lang}
        onCancel={() => setExitConfirmOpen(false)}
        onConfirmExit={() => {
          setExitConfirmOpen(false);
          void CapApp.exitApp();
        }}
      />
    </>
  );
}
