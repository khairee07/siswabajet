import { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import { AiAssistantModal } from './components/AiAssistantModal';
import { AppShell } from './components/AppShell';
import { AuthView } from './components/AuthView';
import { BudgetPlanView } from './components/BudgetPlanView';
import { DashboardView } from './components/DashboardView';
import { ExpensesView } from './components/ExpensesView';
import { GroupsView } from './components/GroupsView';
import { InsightsView } from './components/InsightsView';
import { QuickAddModal } from './components/QuickAddModal';
import { ReceiptScannerModal } from './components/ReceiptScannerModal';
import type { SplitBillDraft } from './components/SplitBillWizard';
import { auth, consumePendingSignupName } from './firebase';
import {
  bootstrapUserFirestore,
  fsAddExpense,
  fsAddGroupMember,
  fsAddIncomeSource,
  fsClearAllUserData,
  fsCreateGroup,
  fsCreateSettlements,
  fsDeleteExpense,
  fsDeleteIncomeSource,
  fsLoadSampleBudget,
  fsReplaceCommitments,
  fsSaveAiInsights,
  fsUpdateSettlementStatus,
  fsUpdateUserFields,
  subscribeUserBudgetData,
} from './firebaseSync';
import { t } from './i18n';
import {
  computeMetrics,
  EMPTY_STATE,
  formatRM,
  loadPreferredLang,
  savePreferredLang,
} from './store';
import type {
  AppState,
  Expense,
  ExpenseCategory,
  FixedCommitment,
  GroupSettlement,
  Housemate,
  IncomeSource,
  NavTab,
  PaymentMethod,
  SplitGroup,
} from './types';

export default function App() {
  const [state, setState] = useState<AppState>(() => ({
    ...EMPTY_STATE,
    lang: loadPreferredLang(),
  }));
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [firestoreError, setFirestoreError] = useState<Error | null>(null);

  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [splitWizardOpen, setSplitWizardOpen] = useState(false);
  const [splitWizardDraft, setSplitWizardDraft] = useState<SplitBillDraft | null>(null);
  const [aiChatOpen, setAiChatOpen] = useState(false);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Throw structured Firestore errors up to ErrorBoundary
  if (firestoreError) {
    throw firestoreError;
  }

  // Track Firebase Authentication state (login required gate)
  const [resolvedDisplayName, setResolvedDisplayName] = useState<string | null>(null);
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (fbUser) => {
      setFirebaseUser(fbUser);
      setAuthReady(true);
      if (fbUser) {
        const pendingName = consumePendingSignupName();
        const displayName = pendingName || fbUser.displayName || 'Siswa User';
        const firstName = displayName.split(' ')[0] || 'Siswa';
        setResolvedDisplayName(displayName);
        setState((prev) => ({
          ...prev,
          isAuthenticated: true,
          user: {
            ...prev.user,
            name: displayName,
            firstName,
            email: fbUser.email || prev.user.email,
            isGuest: false,
          },
        }));
      } else {
        setResolvedDisplayName(null);
        setState((prev) => ({
          ...EMPTY_STATE,
          lang: prev.lang,
          isAuthenticated: false,
        }));
        setActiveTab('dashboard');
      }
    });
    return unsubscribe;
  }, []);

  // Bootstrap and subscribe to Cloud Firestore when authenticated via Firebase
  const firebaseUid = firebaseUser?.uid ?? null;
  useEffect(() => {
    if (!authReady || !firebaseUid || !firebaseUser) return;

    let cancelled = false;
    let unsubFirestore: (() => void) | null = null;

    void bootstrapUserFirestore(
      firebaseUid,
      {
        displayName: resolvedDisplayName || firebaseUser.displayName,
        email: firebaseUser.email,
      },
      state.lang,
    )
      .then(() => {
        if (cancelled) return;
        unsubFirestore = subscribeUserBudgetData(firebaseUid, {
          onProfile: (profile) => {
            setState((prev) => ({
              ...prev,
              lang: profile.lang,
              savingsGoal: profile.savingsGoal,
              savedThisMonth: profile.savedThisMonth,
              user: {
                ...prev.user,
                name: profile.name ?? prev.user.name,
                firstName: profile.firstName ?? prev.user.firstName,
                campus: profile.campus ?? prev.user.campus,
                paydayDay: profile.paydayDay ?? prev.user.paydayDay,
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
          onExpenses: (expenses) => {
            setState((prev) => ({ ...prev, expenses }));
          },
          onIncomeSources: (incomeSources) => {
            setState((prev) => ({ ...prev, incomeSources }));
          },
          onCommitments: (commitments) => {
            setState((prev) => ({ ...prev, commitments }));
          },
          onGroups: (groups) => {
            setState((prev) => ({
              ...prev,
              groups,
              activeGroupId: groups.some((g) => g.id === prev.activeGroupId)
                ? prev.activeGroupId
                : groups[0]?.id ?? '',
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

  // Persist language preference locally
  useEffect(() => {
    savePreferredLang(state.lang);
  }, [state.lang]);

  const metrics = useMemo(() => computeMetrics(state), [state]);
  const activeGroup = useMemo(
    () => state.groups.find((g) => g.id === state.activeGroupId) ?? state.groups[0],
    [state.groups, state.activeGroupId],
  );

  const hasAnyData =
    state.expenses.length > 0 ||
    state.incomeSources.length > 0 ||
    state.commitments.length > 0 ||
    state.groups.length > 0 ||
    state.settlements.length > 0 ||
    state.aiTips.length > 0;

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? null : prev));
    }, 2600);
  };

  const toggleLanguage = () => {
    const nextLang = state.lang === 'en' ? 'bm' : 'en';
    setState((prev) => ({
      ...prev,
      lang: nextLang,
    }));
    if (firebaseUid) {
      void fsUpdateUserFields(firebaseUid, { lang: nextLang }).catch((err) =>
        setFirestoreError(err instanceof Error ? err : new Error(String(err))),
      );
    }
  };

  const handleAddExpense = (payload: {
    amount: number;
    category: ExpenseCategory;
    paymentMethod: PaymentMethod;
    description: string;
    isOneOff: boolean;
  }) => {
    const newExpense: Expense = {
      id: `exp-${Date.now()}`,
      description: payload.description,
      amount: payload.amount,
      category: payload.category,
      paymentMethod: payload.paymentMethod,
      dateLabel: state.lang === 'en' ? 'Today, Just now' : 'Hari ini, Sebentar tadi',
      isToday: true,
      isOneOff: payload.isOneOff,
      createdAt: Date.now(),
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
  };

  const handleDeleteExpense = (id: string) => {
    setState((prev) => ({
      ...prev,
      expenses: prev.expenses.filter((e) => e.id !== id),
    }));
    if (firebaseUid) {
      void fsDeleteExpense(firebaseUid, id).catch((err) =>
        setFirestoreError(err instanceof Error ? err : new Error(String(err))),
      );
    }
    showToast(state.lang === 'en' ? 'Expense removed' : 'Perbelanjaan dipadam');
  };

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
      state.lang === 'en'
        ? `Group "${group.name}" created!`
        : `Kumpulan "${group.name}" dicipta!`,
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
    showToast(
      state.lang === 'en' ? `${member.name} added to group!` : `${member.name} ditambah!`,
    );
  };

  const handleRecordPayment = (settlementId: string) => {
    const target = state.settlements.find((s) => s.id === settlementId);
    const paidVia =
      state.lang === 'en' ? 'Paid via DuitNow · Today' : 'Dibayar melalui DuitNow · Hari ini';
    setState((prev) => ({
      ...prev,
      settlements: prev.settlements.map((s) =>
        s.id === settlementId
          ? {
              ...s,
              status: 'pending_confirmation',
              paidVia,
            }
          : s,
      ),
    }));
    if (firebaseUid) {
      void fsUpdateSettlementStatus(firebaseUid, settlementId, {
        status: 'pending_confirmation',
        paidVia,
      }).catch((err) => setFirestoreError(err instanceof Error ? err : new Error(String(err))));
    }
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
        s.id === settlementId
          ? {
              ...s,
              status: 'settled',
              updatedLabel,
            }
          : s,
      ),
    }));
    if (firebaseUid) {
      void fsUpdateSettlementStatus(firebaseUid, settlementId, {
        status: 'settled',
        updatedLabel,
      }).catch((err) => setFirestoreError(err instanceof Error ? err : new Error(String(err))));
    }
    if (target) {
      showToast(
        state.lang === 'en'
          ? `${target.fromName} → ${target.toName} marked settled!`
          : `${target.fromName} → ${target.toName} disahkan selesai!`,
      );
    }
  };

  const handleSaveSplitBill = (payload: {
    title: string;
    total: number;
    payer: Housemate;
    settlementsToCreate: Array<Omit<GroupSettlement, 'id'>>;
  }) => {
    const baseTs = Date.now();
    const created: GroupSettlement[] = payload.settlementsToCreate.map((s, idx) => ({
      ...s,
      id: `set-${baseTs}-${idx}`,
    }));
    setState((prev) => ({
      ...prev,
      settlements: [...created, ...prev.settlements],
    }));
    if (firebaseUid && created.length > 0) {
      void fsCreateSettlements(firebaseUid, created).catch((err) =>
        setFirestoreError(err instanceof Error ? err : new Error(String(err))),
      );
    }
    setSplitWizardOpen(false);
    setSplitWizardDraft(null);
    showToast(
      state.lang === 'en'
        ? `Split "${payload.title}" (${formatRM(payload.total)}) saved!`
        : `Bil kongsi "${payload.title}" (${formatRM(payload.total)}) disimpan!`,
    );
  };

  const handleRefreshAiTips = async () => {
    const res = await fetch('/api/ai/insights', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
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
          recentExpenses: state.expenses.slice(0, 6).map((e) => ({
            description: e.description,
            amount: e.amount,
            category: e.category,
          })),
          totalOwed: metrics.totalOwed,
        },
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Failed to generate AI tips.');
    }
    if (Array.isArray(data.tips) && data.tips.length > 0) {
      setState((prev) => ({
        ...prev,
        aiTips: data.tips,
      }));
      if (firebaseUid) {
        void fsSaveAiInsights(firebaseUid, data.tips).catch((err) =>
          setFirestoreError(err instanceof Error ? err : new Error(String(err))),
        );
      }
      showToast(state.lang === 'en' ? 'AI insights updated!' : 'Tip AI dikemaskini!');
    }
  };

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
    showToast(state.lang === 'en' ? 'Income source added' : 'Sumber pendapatan ditambah');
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

  const handleUpdateCommitments = (next: FixedCommitment[]) => {
    const prevIds = state.commitments.map((c) => c.id);
    setState((prev) => ({
      ...prev,
      commitments: next,
    }));
    if (firebaseUid) {
      void fsReplaceCommitments(firebaseUid, prevIds, next).catch((err) =>
        setFirestoreError(err instanceof Error ? err : new Error(String(err))),
      );
    }
    showToast(state.lang === 'en' ? 'Commitments updated' : 'Komitmen dikemaskini');
  };

  const handleUpdateSavings = (goal: number, saved: number) => {
    setState((prev) => ({
      ...prev,
      savingsGoal: goal,
      savedThisMonth: saved,
    }));
    if (firebaseUid) {
      void fsUpdateUserFields(firebaseUid, {
        savingsGoal: goal,
        savedThisMonth: saved,
      }).catch((err) => setFirestoreError(err instanceof Error ? err : new Error(String(err))));
    }
    showToast(state.lang === 'en' ? 'Savings goal updated' : 'Sasaran simpanan dikemaskini');
  };

  const handleUpdateProfile = (patch: {
    name: string;
    firstName: string;
    campus: string;
    paydayDay: number;
  }) => {
    setState((prev) => ({
      ...prev,
      user: {
        ...prev.user,
        name: patch.name,
        firstName: patch.firstName,
        campus: patch.campus,
        paydayDay: patch.paydayDay,
      },
    }));
    if (firebaseUid) {
      void fsUpdateUserFields(firebaseUid, {
        displayName: patch.name,
        firstName: patch.firstName,
        campus: patch.campus,
        paydayDay: patch.paydayDay,
      }).catch((err) => setFirestoreError(err instanceof Error ? err : new Error(String(err))));
    }
    showToast(state.lang === 'en' ? 'Profile updated' : 'Profil dikemaskini');
  };

  const handleLoadSampleData = async () => {
    if (!firebaseUid) return;
    await fsLoadSampleBudget(firebaseUid);
    showToast(
      state.lang === 'en' ? 'Sample student budget loaded!' : 'Data bajet contoh dimuatkan!',
    );
  };

  const handleClearAllData = async () => {
    if (!firebaseUid) return;
    await fsClearAllUserData(firebaseUid);
    showToast(
      state.lang === 'en'
        ? 'All budget data cleared. Start fresh!'
        : 'Semua data dikosongkan. Mula baharu!',
    );
  };

  const handleSignOut = async () => {
    await signOut(auth);
  };

  if (!authReady) {
    return (
      <div className="min-h-screen ambient-canvas flex items-center justify-center">
        <div className="glass-card rounded-2xl px-6 py-4 flex items-center gap-3 text-sm font-semibold text-primary">
          <span className="material-symbols-outlined animate-spin">progress_activity</span>
          <span>Loading SiswaBajet...</span>
        </div>
      </div>
    );
  }

  if (!firebaseUser || !state.isAuthenticated) {
    return <AuthView lang={state.lang} onToggleLang={toggleLanguage} />;
  }

  let breadcrumbParent: string | undefined;
  let breadcrumbCurrent = t(state.lang, 'nav_dashboard');
  let onBreadcrumbParentClick: (() => void) | undefined;

  if (activeTab === 'expenses') {
    breadcrumbCurrent = t(state.lang, 'nav_expenses');
  } else if (activeTab === 'groups') {
    breadcrumbParent = t(state.lang, 'nav_groups');
    breadcrumbCurrent = splitWizardOpen
      ? `${activeGroup?.name ?? 'Group'} · ${t(state.lang, 'split_bill_title')}`
      : activeGroup?.name ?? t(state.lang, 'nav_groups');
    onBreadcrumbParentClick = () => setSplitWizardOpen(false);
  } else if (activeTab === 'insights') {
    breadcrumbCurrent = t(state.lang, 'nav_insights');
  } else if (activeTab === 'profile') {
    breadcrumbParent = t(state.lang, 'nav_profile');
    breadcrumbCurrent = t(state.lang, 'income_budget');
    onBreadcrumbParentClick = () => setActiveTab('profile');
  }

  return (
    <>
      <AppShell
        lang={state.lang}
        activeTab={activeTab}
        breadcrumbCurrent={breadcrumbCurrent}
        breadcrumbParent={breadcrumbParent}
        onBreadcrumbParentClick={onBreadcrumbParentClick}
        onSelectTab={(tab) => {
          setActiveTab(tab);
          if (tab !== 'groups') {
            setSplitWizardOpen(false);
          }
        }}
        onToggleLang={toggleLanguage}
        onOpenQuickAdd={() => setQuickAddOpen(true)}
        showQuickAddButton={activeTab === 'dashboard' || activeTab === 'expenses'}
        user={state.user}
        activeGroup={activeGroup}
        remainingBalance={metrics.remaining}
        daysLeft={metrics.daysLeft}
      >
        {activeTab === 'dashboard' && (
          <DashboardView
            lang={state.lang}
            firstName={state.user.firstName}
            campus={state.user.campus}
            dailySafeToSpend={metrics.dailySafeToSpend}
            leftToday={metrics.leftToday}
            daysLeft={metrics.daysLeft}
            monthProgressPct={metrics.monthProgressPct}
            totalIncome={metrics.totalIncome}
            totalCommitments={metrics.totalCommitments}
            totalSpent={metrics.totalSpent}
            remaining={metrics.remaining}
            totalOwed={metrics.totalOwed}
            activeGroupCount={state.groups.length}
            recentExpenses={state.expenses}
            onNavigate={(tab) => setActiveTab(tab)}
            onOpenQuickAdd={() => setQuickAddOpen(true)}
            onLoadSampleData={() => void handleLoadSampleData()}
          />
        )}

        {activeTab === 'expenses' && (
          <ExpensesView
            lang={state.lang}
            expenses={state.expenses}
            onDeleteExpense={handleDeleteExpense}
            onOpenQuickAdd={() => setQuickAddOpen(true)}
          />
        )}

        {activeTab === 'groups' && (
          <GroupsView
            lang={state.lang}
            groups={state.groups}
            activeGroupId={state.activeGroupId}
            settlements={state.settlements}
            wizardOpen={splitWizardOpen}
            wizardDraft={splitWizardDraft}
            onSelectGroup={(groupId) =>
              setState((prev) => ({ ...prev, activeGroupId: groupId }))
            }
            onCreateGroup={handleCreateGroup}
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

        {activeTab === 'insights' && (
          <InsightsView
            lang={state.lang}
            totalSpent={metrics.totalSpent}
            categoryTotals={metrics.categoryTotals}
            monthlyTrendHistory={state.monthlyTrendHistory}
            aiTips={state.aiTips}
            onRefreshAiTips={handleRefreshAiTips}
            onOpenAiChat={() => setAiChatOpen(true)}
            onOpenReceiptScanner={() => setScannerOpen(true)}
          />
        )}

        {activeTab === 'profile' && (
          <BudgetPlanView
            lang={state.lang}
            user={state.user}
            incomeSources={state.incomeSources}
            commitments={state.commitments}
            savingsGoal={state.savingsGoal}
            savedThisMonth={state.savedThisMonth}
            totalIncome={metrics.totalIncome}
            totalCommitments={metrics.totalCommitments}
            netFreeToSpend={metrics.netFreeToSpend}
            hasAnyData={hasAnyData}
            onAddIncome={handleAddIncome}
            onDeleteIncome={handleDeleteIncome}
            onUpdateCommitments={handleUpdateCommitments}
            onUpdateSavings={handleUpdateSavings}
            onUpdateProfile={handleUpdateProfile}
            onLoadSampleData={handleLoadSampleData}
            onClearAllData={handleClearAllData}
            onSignOut={handleSignOut}
          />
        )}
      </AppShell>

      {/* Modals */}
      <QuickAddModal
        lang={state.lang}
        isOpen={quickAddOpen}
        onClose={() => setQuickAddOpen(false)}
        onSave={handleAddExpense}
      />

      <AiAssistantModal
        lang={state.lang}
        isOpen={aiChatOpen}
        onClose={() => setAiChatOpen(false)}
        financialContext={{
          monthlyIncome: metrics.totalIncome,
          commitments: metrics.totalCommitments,
          savingsGoal: state.savingsGoal,
          savedThisMonth: state.savedThisMonth,
          spentThisMonth: metrics.totalSpent,
          remainingThisMonth: metrics.remaining,
          dailySafeToSpend: Number(metrics.dailySafeToSpend.toFixed(2)),
          leftToday: Number(metrics.leftToday.toFixed(2)),
          daysLeft: metrics.daysLeft,
          categoryTotals: metrics.categoryTotals,
          totalOwedInGroups: metrics.totalOwed,
        }}
      />

      <ReceiptScannerModal
        lang={state.lang}
        isOpen={scannerOpen}
        onClose={() => setScannerOpen(false)}
        onSavePersonalExpense={handleAddExpense}
        onSendToSplitWizard={(draft) => {
          setSplitWizardDraft(draft);
          setActiveTab('groups');
          setSplitWizardOpen(true);
        }}
      />

      {/* Toast Notification */}
      {toastMsg && (
        <div className="fixed bottom-20 md:bottom-6 right-6 z-50 flex items-center gap-2 px-4 py-2.5 rounded-xl bg-inverse-surface text-inverse-on-surface shadow-lg text-xs font-semibold">
          <span className="material-symbols-outlined text-[18px] text-primary-fixed-dim">
            check_circle
          </span>
          <span>{toastMsg}</span>
        </div>
      )}
    </>
  );
}
