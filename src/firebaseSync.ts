import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  startAfter,
  updateDoc,
  where,
  writeBatch,
  type DocumentReference,
  type QueryDocumentSnapshot,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import { deleteAllUserDebts } from './debt';
import {
  addDaysToDateKey,
  computeNextMonthlyDateKey,
  dateKeyToMs,
  DEFAULT_CATEGORIES,
  DEFAULT_REMINDER_PREFS,
  formatCampusName,
  formatShortDate,
  getMalaysiaDateParts,
  normalizeCategoryName,
  normalizePaymentMethod,
} from './store';
import type {
  AcademicReminder,
  AcademicReminderCategory,
  AiInsightTip,
  BudgetCycleMode,
  CategoryBudget,
  Expense,
  FixedCommitment,
  GroupBill,
  GroupSettlement,
  Housemate,
  IncomeSource,
  IncomeSourceType,
  Language,
  PaymentMethod,
  RecurringTransaction,
  ReminderPreferences,
  SavingsGoal,
  SemesterPlan,
  SplitGroup,
  ThemeMode,
  UserProfile,
} from './types';

function clampStr(val: string, maxLen: number, fallback = ''): string {
  const clean = (val || fallback).trim();
  if (!clean) return fallback.slice(0, maxLen);
  return clean.slice(0, maxLen);
}

function clampStrAllowEmpty(val: string, maxLen: number): string {
  return (val || '').trim().slice(0, maxLen);
}

function clampNum(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.max(min, Math.min(max, val));
}

async function deleteRefsInBatches(refs: DocumentReference[]): Promise<void> {
  const CHUNK_SIZE = 400;
  for (let i = 0; i < refs.length; i += CHUNK_SIZE) {
    const chunk = refs.slice(i, i + CHUNK_SIZE);
    const batch = writeBatch(db);
    chunk.forEach((r) => batch.delete(r));
    await batch.commit();
  }
}

/**
 * Hard safety caps for live listeners. They are intentionally far above normal personal use
 * (a student logging ~10 items/day stays under 4k expenses a year) so data never silently
 * disappears; when a cap is hit the app is told via onLimitReached.
 */
export const QUERY_LIMITS = {
  expenses: 10000,
  incomeSources: 1000,
  settlements: 5000,
  billsPerGroup: 2000,
} as const;

/**
 * Collect EVERY document in a collection that belongs to uid, page by page
 * (document-ID order, so no composite index is required).
 */
async function collectAllOwnedDocs(
  collectionPath: string,
  uid: string,
): Promise<QueryDocumentSnapshot[]> {
  const PAGE = 400;
  const all: QueryDocumentSnapshot[] = [];
  let last: QueryDocumentSnapshot | undefined;
  for (;;) {
    const q = last
      ? query(
          collection(db, collectionPath),
          where('ownerId', '==', uid),
          startAfter(last),
          limit(PAGE),
        )
      : query(collection(db, collectionPath), where('ownerId', '==', uid), limit(PAGE));
    const snap = await getDocs(q);
    all.push(...snap.docs);
    if (snap.docs.length < PAGE) break;
    last = snap.docs[snap.docs.length - 1];
  }
  return all;
}

export async function bootstrapUserFirestore(
  uid: string,
  authUser: { displayName: string | null; email: string | null },
  preferredLang: Language,
  preferredTheme: ThemeMode = 'light',
): Promise<void> {
  const userDocRef = doc(db, 'users', uid);
  const userPath = `users/${uid}`;
  try {
    let existingSnap = await getDoc(userDocRef);
    if (!existingSnap.exists() && existingSnap.metadata.fromCache) {
      try {
        existingSnap = await getDocFromServer(userDocRef);
      } catch {
        // Offline with no local profile cached yet — never overwrite remote profile with blank defaults.
        return;
      }
    }

    if (existingSnap.exists()) {
      // Backfill default categories asynchronously for legacy accounts without delaying live listeners
      void getDocs(
        query(collection(db, `${userPath}/categories`), where('ownerId', '==', uid), limit(1)),
      )
        .then(async (catSnap) => {
          if (!catSnap.empty || catSnap.metadata.fromCache) return;
          const catBatch = writeBatch(db);
          DEFAULT_CATEGORIES.forEach((cat) => {
            catBatch.set(doc(db, `${userPath}/categories`, cat.id), {
              ownerId: uid,
              name: cat.name,
              nameBm: cat.nameBm || cat.name,
              icon: cat.icon,
              color: cat.color,
              monthlyBudget: cat.monthlyBudget,
              isDefault: true,
              order: cat.order,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          });
          await catBatch.commit();
        })
        .catch(() => {
          // Non-fatal background check
        });
      return;
    }

    const displayName = clampStr(authUser.displayName || 'Siswa User', 80, 'Siswa User');
    const firstName = clampStr(displayName.split(' ')[0] || 'Siswa', 40, 'Siswa');
    const email = clampStr(authUser.email || 'student@siswabajet.my', 160, 'student@siswabajet.my');

    const batch = writeBatch(db);

    batch.set(userDocRef, {
      ownerId: uid,
      displayName,
      firstName,
      campus: 'UiTM Shah Alam',
      lang: preferredLang,
      theme: preferredTheme,
      paydayDay: 1,
      budgetCycleMode: 'calendar',
      monthlyAllowance: 0,
      carryOverEnabled: false,
      budgetLimitsEnabled: true,
      dailySafeToSpendEnabled: true,
      onboardingCompleted: false,
      reminderPrefs: DEFAULT_REMINDER_PREFS,
      budgetAlertThresholdPct: 80,
      savingsGoal: 0,
      savedThisMonth: 0,
      seeded: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batch.set(doc(db, 'users', uid, 'private', 'info'), {
      ownerId: uid,
      email,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    DEFAULT_CATEGORIES.forEach((cat) => {
      batch.set(doc(db, 'users', uid, 'categories', cat.id), {
        ownerId: uid,
        name: cat.name,
        nameBm: cat.nameBm || cat.name,
        icon: cat.icon,
        color: cat.color,
        monthlyBudget: cat.monthlyBudget,
        isDefault: true,
        order: cat.order,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }
}

export interface FirestoreSyncCallbacks {
  onProfile: (
    profile: Partial<UserProfile> & {
      lang: Language;
      savingsGoal: number;
      savedThisMonth: number;
    },
  ) => void;
  onPrivateInfo: (email: string) => void;
  onCategories: (categories: CategoryBudget[]) => void;
  onExpenses: (expenses: Expense[]) => void;
  onIncomeSources: (sources: IncomeSource[]) => void;
  onCommitments: (commitments: FixedCommitment[]) => void;
  onRecurring: (items: RecurringTransaction[]) => void;
  onSavingsGoals: (goals: SavingsGoal[]) => void;
  onSemesters: (semesters: SemesterPlan[]) => void;
  onReminders: (reminders: AcademicReminder[]) => void;
  onGroupsAndBills: (groups: SplitGroup[], bills: GroupBill[]) => void;
  onSettlements: (settlements: GroupSettlement[]) => void;
  onAiInsights: (tips: AiInsightTip[]) => void;
  onFatalError: (err: Error) => void;
  onLimitReached?: (collectionName: string) => void;
}

export function subscribeUserBudgetData(
  uid: string,
  callbacks: FirestoreSyncCallbacks,
): () => void {
  const unsubs: Array<() => void> = [];

  const safeError = (err: unknown, op: OperationType, path: string) => {
    try {
      handleFirestoreError(err, op, path);
    } catch (wrapped) {
      callbacks.onFatalError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
    }
  };

  // 1. User profile doc
  const userPath = `users/${uid}`;
  unsubs.push(
    onSnapshot(
      doc(db, 'users', uid),
      (snap) => {
        if (!snap.exists()) return;
        const d = snap.data();
        const rp = (d.reminderPrefs ?? {}) as Partial<ReminderPreferences>;
        callbacks.onProfile({
          name: String(d.displayName ?? 'Siswa User'),
          firstName: String(d.firstName ?? 'Siswa'),
          campus: formatCampusName(String(d.campus ?? 'UiTM Shah Alam')) || 'UiTM Shah Alam',
          paydayDay: Number(d.paydayDay ?? 1),
          budgetCycleMode: (d.budgetCycleMode === 'payday' ? 'payday' : 'calendar') as BudgetCycleMode,
          monthlyAllowance: Number(d.monthlyAllowance ?? 0),
          carryOverEnabled: d.carryOverEnabled === true,
          budgetLimitsEnabled: d.budgetLimitsEnabled !== false,
          dailySafeToSpendEnabled: d.dailySafeToSpendEnabled !== false,
          onboardingCompleted: d.onboardingCompleted === true,
          theme: (d.theme === 'dark' ? 'dark' : 'light') as ThemeMode,
          reminderPrefs: {
            budget80: rp.budget80 !== false,
            overDailyLimit: rp.overDailyLimit !== false,
            monthEnd3Days: rp.monthEnd3Days !== false,
            unpaidSplitBill: rp.unpaidSplitBill !== false,
            recurringTomorrow: rp.recurringTomorrow !== false,
          },
          lang: (d.lang === 'bm' ? 'bm' : 'en') as Language,
          savingsGoal: Number(d.savingsGoal ?? 0),
          savedThisMonth: Number(d.savedThisMonth ?? 0),
          avatarUrl: d.avatarUrl ? String(d.avatarUrl) : undefined,
          weeklyBudgetTarget:
            typeof d.weeklyBudgetTarget === 'number' && Number.isFinite(d.weeklyBudgetTarget)
              ? Number(d.weeklyBudgetTarget)
              : undefined,
          budgetAlertThresholdPct:
            typeof d.budgetAlertThresholdPct === 'number' &&
            Number.isFinite(d.budgetAlertThresholdPct)
              ? Math.max(50, Math.min(99, Math.round(d.budgetAlertThresholdPct)))
              : 80,
          activeSemesterId: d.activeSemesterId ? String(d.activeSemesterId) : undefined,
        });
      },
      (err) => safeError(err, OperationType.GET, userPath),
    ),
  );

  // 2. Private info doc
  void getDoc(doc(db, 'users', uid, 'private', 'info'))
    .then((snap) => {
      if (snap.exists()) {
        callbacks.onPrivateInfo(String(snap.data().email ?? ''));
      }
    })
    .catch((err) => safeError(err, OperationType.GET, `users/${uid}/private/info`));

  // 3. Categories
  const categoriesPath = `users/${uid}/categories`;
  unsubs.push(
    onSnapshot(
      query(collection(db, categoriesPath), where('ownerId', '==', uid), limit(50)),
      (snap) => {
        const list: CategoryBudget[] = snap.docs
          .map((docSnap) => {
            const d = docSnap.data();
            return {
              id: docSnap.id,
              name: String(d.name ?? 'Lain-lain'),
              nameBm: d.nameBm ? String(d.nameBm) : undefined,
              icon: String(d.icon ?? 'tag'),
              color: String(d.color ?? '#00685f'),
              monthlyBudget: Number(d.monthlyBudget ?? 0),
              isDefault: Boolean(d.isDefault),
              order: Number(d.order ?? 0),
            };
          })
          .sort((a, b) => a.order - b.order);
        callbacks.onCategories(list.length > 0 ? list : DEFAULT_CATEGORIES);
      },
      (err) => safeError(err, OperationType.LIST, categoriesPath),
    ),
  );

  // 4. Expenses
  const expensesPath = `users/${uid}/expenses`;
  unsubs.push(
    onSnapshot(
      query(
        collection(db, expensesPath),
        where('ownerId', '==', uid),
        limit(QUERY_LIMITS.expenses),
      ),
      (snap) => {
        if (snap.size >= QUERY_LIMITS.expenses) callbacks.onLimitReached?.('expenses');
        const todayKey = getMalaysiaDateParts().dateKey;
        const list: Expense[] = snap.docs
          .map((docSnap) => {
            const d = docSnap.data();
            const createdAtMs = Number(d.createdAtMs ?? Date.now());
            const dateMs = Number(d.dateMs ?? createdAtMs);
            const derivedParts = getMalaysiaDateParts(new Date(dateMs));
            const dateKey = String(d.dateKey || derivedParts.dateKey);
            const monthKey = String(d.monthKey || dateKey.slice(0, 7));
            return {
              id: docSnap.id,
              description: String(d.description ?? ''),
              amount: Number(d.amount ?? 0),
              category: normalizeCategoryName(String(d.category ?? 'Lain-lain')),
              paymentMethod: normalizePaymentMethod(String(d.paymentMethod ?? 'DuitNow')),
              dateLabel: String(d.dateLabel ?? ''),
              dateMs,
              dateKey,
              monthKey,
              isToday: dateKey === todayKey,
              isOneOff: Boolean(d.isOneOff),
              groupTag: d.groupTag ? String(d.groupTag) : undefined,
              notes: d.notes ? String(d.notes) : undefined,
              recurringId: d.recurringId ? String(d.recurringId) : undefined,
              createdAt: createdAtMs,
            };
          })
          .sort((a, b) => b.dateMs - a.dateMs || b.createdAt - a.createdAt);
        callbacks.onExpenses(list);
      },
      (err) => safeError(err, OperationType.LIST, expensesPath),
    ),
  );

  // 5. Income Sources
  const incomePath = `users/${uid}/incomeSources`;
  unsubs.push(
    onSnapshot(
      query(
        collection(db, incomePath),
        where('ownerId', '==', uid),
        limit(QUERY_LIMITS.incomeSources),
      ),
      (snap) => {
        const today = getMalaysiaDateParts();
        const list: IncomeSource[] = snap.docs.map((docSnap) => {
          const d = docSnap.data();
          const dateMs = Number(d.dateMs ?? Date.now());
          const dateKey = String(d.dateKey || getMalaysiaDateParts(new Date(dateMs)).dateKey);
          const isRecurring = d.isRecurring !== undefined ? Boolean(d.isRecurring) : true;
          return {
            id: docSnap.id,
            name: String(d.name ?? ''),
            monthlyAmount: Number(d.monthlyAmount ?? 0),
            sourceType: (d.sourceType || 'allowance') as IncomeSourceType,
            icon: String(d.icon ?? 'payments'),
            isRecurring,
            isSemesterSmoothed: Boolean(d.isSemesterSmoothed),
            semesterTotal: Number(d.semesterTotal ?? 0),
            semesterMonths: Number(d.semesterMonths ?? 1),
            dateMs,
            dateKey,
            monthKey: String(d.monthKey || (isRecurring ? 'recurring' : today.monthKey)),
          };
        });
        callbacks.onIncomeSources(list);
      },
      (err) => safeError(err, OperationType.LIST, incomePath),
    ),
  );

  // 6. Commitments
  const commitmentsPath = `users/${uid}/commitments`;
  unsubs.push(
    onSnapshot(
      query(collection(db, commitmentsPath), where('ownerId', '==', uid), limit(30)),
      (snap) => {
        const list: FixedCommitment[] = snap.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            name: String(d.name ?? ''),
            amount: Number(d.amount ?? 0),
            icon: String(d.icon ?? 'event_repeat'),
            iconColorClass: String(d.iconColorClass ?? 'text-primary'),
          };
        });
        callbacks.onCommitments(list);
      },
      (err) => safeError(err, OperationType.LIST, commitmentsPath),
    ),
  );

  // 7. Recurring Transactions
  const recurringPath = `users/${uid}/recurring`;
  unsubs.push(
    onSnapshot(
      query(collection(db, recurringPath), where('ownerId', '==', uid), limit(50)),
      (snap) => {
        const list: RecurringTransaction[] = snap.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            kind: d.kind === 'income' ? 'income' : 'expense',
            title: String(d.title ?? ''),
            amount: Number(d.amount ?? 0),
            category: String(d.category ?? 'Lain-lain'),
            paymentMethod: normalizePaymentMethod(String(d.paymentMethod ?? 'Bank')),
            frequency: d.frequency === 'weekly' ? 'weekly' : 'monthly',
            dayOfMonth: Number(d.dayOfMonth ?? 1),
            dayOfWeek: Number(d.dayOfWeek ?? 1),
            nextDueDateKey: String(d.nextDueDateKey ?? getMalaysiaDateParts().dateKey),
            lastGeneratedDateKey: String(d.lastGeneratedDateKey ?? ''),
            active: d.active !== false,
          };
        });
        callbacks.onRecurring(list);
      },
      (err) => safeError(err, OperationType.LIST, recurringPath),
    ),
  );

  // 8. Savings Goals
  const goalsPath = `users/${uid}/savingsGoals`;
  unsubs.push(
    onSnapshot(
      query(collection(db, goalsPath), where('ownerId', '==', uid), limit(30)),
      (snap) => {
        const list: SavingsGoal[] = snap.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            title: String(d.title ?? ''),
            targetAmount: Number(d.targetAmount ?? 0),
            currentAmount: Number(d.currentAmount ?? 0),
            targetDateKey: String(d.targetDateKey ?? ''),
            icon: String(d.icon ?? 'target'),
          };
        });
        callbacks.onSavingsGoals(list);
      },
      (err) => safeError(err, OperationType.LIST, goalsPath),
    ),
  );

  // 8b. Semesters
  const semestersPath = `users/${uid}/semesters`;
  unsubs.push(
    onSnapshot(
      query(collection(db, semestersPath), where('ownerId', '==', uid), limit(30)),
      (snap) => {
        const list: SemesterPlan[] = snap.docs
          .map((docSnap) => {
            const d = docSnap.data();
            return {
              id: docSnap.id,
              name: String(d.name ?? ''),
              startDateKey: String(d.startDateKey ?? ''),
              endDateKey: String(d.endDateKey ?? ''),
              budgetAmount: Number(d.budgetAmount ?? 0),
              notes: String(d.notes ?? ''),
              isActive: Boolean(d.isActive),
              createdAtMs: Number(d.createdAtMs ?? Date.now()),
            };
          })
          .sort((a, b) => b.startDateKey.localeCompare(a.startDateKey));
        callbacks.onSemesters(list);
      },
      (err) => safeError(err, OperationType.LIST, semestersPath),
    ),
  );

  // 8c. Academic & Bill Reminders
  const remindersPath = `users/${uid}/reminders`;
  unsubs.push(
    onSnapshot(
      query(collection(db, remindersPath), where('ownerId', '==', uid), limit(100)),
      (snap) => {
        const validCats: AcademicReminderCategory[] = [
          'tuition',
          'hostel',
          'registration',
          'bill',
          'book',
          'other',
        ];
        const list: AcademicReminder[] = snap.docs
          .map((docSnap) => {
            const d = docSnap.data();
            const rawCat = String(d.category ?? 'other') as AcademicReminderCategory;
            return {
              id: docSnap.id,
              title: String(d.title ?? ''),
              category: validCats.includes(rawCat) ? rawCat : 'other',
              amount: Number(d.amount ?? 0),
              dueDateKey: String(d.dueDateKey ?? getMalaysiaDateParts().dateKey),
              notes: String(d.notes ?? ''),
              status: (d.status === 'completed' ? 'completed' : 'pending') as
                | 'pending'
                | 'completed',
              linkedDebtId: d.linkedDebtId ? String(d.linkedDebtId) : undefined,
              createdAtMs: Number(d.createdAtMs ?? Date.now()),
            };
          })
          .sort((a, b) => a.dueDateKey.localeCompare(b.dueDateKey));
        callbacks.onReminders(list);
      },
      (err) => safeError(err, OperationType.LIST, remindersPath),
    ),
  );

  // 9. Groups + Members + Bills
  const groupsPath = `users/${uid}/groups`;
  unsubs.push(
    onSnapshot(
      query(collection(db, groupsPath), where('ownerId', '==', uid), limit(25)),
      (snap) => {
        void Promise.all(
          snap.docs.map(async (groupSnap) => {
            const d = groupSnap.data();
            const membersPath = `${groupsPath}/${groupSnap.id}/members`;
            const billsPath = `${groupsPath}/${groupSnap.id}/bills`;
            const [membersSnap, billsSnap] = await Promise.all([
              getDocs(query(collection(db, membersPath), where('ownerId', '==', uid), limit(30))),
              getDocs(
                query(
                  collection(db, billsPath),
                  where('ownerId', '==', uid),
                  limit(QUERY_LIMITS.billsPerGroup),
                ),
              ),
            ]);

            const group: SplitGroup = {
              id: groupSnap.id,
              name: String(d.name ?? ''),
              location: String(d.location ?? ''),
              monthlyPool: Number(d.monthlyPool ?? 0),
              members: membersSnap.docs.map((mSnap) => {
                const md = mSnap.data();
                return {
                  id: mSnap.id,
                  name: String(md.name ?? ''),
                  initials: String(md.initials ?? ''),
                  phone: String(md.phone ?? ''),
                  avatarClass: String(md.avatarClass ?? 'bg-primary text-on-primary'),
                };
              }),
            };

            const bills: GroupBill[] = billsSnap.docs.map((bSnap) => {
              const bd = bSnap.data();
              return {
                id: bSnap.id,
                groupId: groupSnap.id,
                title: String(bd.title ?? ''),
                subtotal: Number(bd.subtotal ?? 0),
                serviceCharge: Number(bd.serviceCharge ?? 0),
                sst: Number(bd.sst ?? 0),
                total: Number(bd.total ?? 0),
                payerMemberId: String(bd.payerMemberId ?? ''),
                payerName: String(bd.payerName ?? ''),
                splitMethod: String(bd.splitMethod ?? 'Equal'),
                dateMs: Number(bd.dateMs ?? Date.now()),
                dateKey: String(bd.dateKey ?? getMalaysiaDateParts().dateKey),
                monthKey: String(bd.monthKey ?? getMalaysiaDateParts().monthKey),
              };
            });

            return { group, bills };
          }),
        )
          .then((results) => {
            const groups = results.map((r) => r.group);
            const bills = results.flatMap((r) => r.bills).sort((a, b) => b.dateMs - a.dateMs);
            callbacks.onGroupsAndBills(groups, bills);
          })
          .catch((err) => safeError(err, OperationType.LIST, groupsPath));
      },
      (err) => safeError(err, OperationType.LIST, groupsPath),
    ),
  );

  // 10. Settlements
  const settlementsPath = `users/${uid}/settlements`;
  unsubs.push(
    onSnapshot(
      query(
        collection(db, settlementsPath),
        where('ownerId', '==', uid),
        limit(QUERY_LIMITS.settlements),
      ),
      (snap) => {
        const list: GroupSettlement[] = snap.docs.map((docSnap) => {
          const d = docSnap.data();
          const dateMs = Number(d.dateMs ?? Date.now());
          const parts = getMalaysiaDateParts(new Date(dateMs));
          return {
            id: docSnap.id,
            groupId: String(d.groupId ?? ''),
            billId: d.billId ? String(d.billId) : undefined,
            fromMemberId: String(d.fromMemberId ?? ''),
            fromName: String(d.fromName ?? ''),
            fromInitials: String(d.fromInitials ?? ''),
            toMemberId: String(d.toMemberId ?? ''),
            toName: String(d.toName ?? ''),
            toInitials: String(d.toInitials ?? ''),
            description: String(d.description ?? ''),
            amount: Number(d.amount ?? 0),
            duitNowPhone: String(d.duitNowPhone ?? ''),
            status: d.status as GroupSettlement['status'],
            paidVia: d.paidVia ? String(d.paidVia) : undefined,
            updatedLabel: d.updatedLabel ? String(d.updatedLabel) : undefined,
            dateMs,
            dateKey: String(d.dateKey || parts.dateKey),
            monthKey: String(d.monthKey || parts.monthKey),
          };
        });
        callbacks.onSettlements(list);
      },
      (err) => safeError(err, OperationType.LIST, settlementsPath),
    ),
  );

  // 11. AI Insights
  const aiPath = `users/${uid}/aiInsights`;
  unsubs.push(
    onSnapshot(
      query(collection(db, aiPath), where('ownerId', '==', uid), limit(10)),
      (snap) => {
        const list: AiInsightTip[] = snap.docs
          .map((docSnap) => {
            const d = docSnap.data();
            return {
              order: Number(d.order ?? 0),
              tip: {
                icon: String(d.icon ?? 'auto_awesome'),
                badge: String(d.badge ?? ''),
                badgeTone: (d.badgeTone === 'warning' || d.badgeTone === 'primary'
                  ? d.badgeTone
                  : 'success') as AiInsightTip['badgeTone'],
                title: String(d.title ?? ''),
                description: String(d.description ?? ''),
              } satisfies AiInsightTip,
            };
          })
          .sort((a, b) => a.order - b.order)
          .map((item) => item.tip);
        callbacks.onAiInsights(list);
      },
      (err) => safeError(err, OperationType.LIST, aiPath),
    ),
  );

  return () => {
    unsubs.forEach((fn) => fn());
  };
}

// ---------------- User Profile & Settings ----------------

export async function fsUpdateUserFields(
  uid: string,
  fields: Record<string, unknown>,
): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      ...fields,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fsUpdateUserAvatar(uid: string, avatarUrl: string): Promise<void> {
  const safeAvatar = avatarUrl.trim();
  if (safeAvatar.length > 70000) {
    throw new Error('Profile photo is too large.');
  }
  await fsUpdateUserFields(uid, { avatarUrl: safeAvatar });
}

// ---------------- Categories ----------------

export async function fsSaveCategory(
  uid: string,
  cat: CategoryBudget,
  isNew: boolean,
): Promise<void> {
  const path = `users/${uid}/categories/${cat.id}`;
  try {
    const ref = doc(db, 'users', uid, 'categories', cat.id);
    if (isNew) {
      await setDoc(ref, {
        ownerId: uid,
        name: clampStr(cat.name, 50, 'Category'),
        nameBm: clampStrAllowEmpty(cat.nameBm || cat.name, 50),
        icon: clampStr(cat.icon, 40, 'tag'),
        color: clampStr(cat.color, 30, '#00685f'),
        monthlyBudget: clampNum(cat.monthlyBudget, 0, 100000),
        isDefault: Boolean(cat.isDefault),
        order: Math.max(0, Math.min(200, Math.round(cat.order))),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        name: clampStr(cat.name, 50, 'Category'),
        nameBm: clampStrAllowEmpty(cat.nameBm || cat.name, 50),
        icon: clampStr(cat.icon, 40, 'tag'),
        color: clampStr(cat.color, 30, '#00685f'),
        monthlyBudget: clampNum(cat.monthlyBudget, 0, 100000),
        order: Math.max(0, Math.min(200, Math.round(cat.order))),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function fsDeleteCategory(uid: string, categoryId: string): Promise<void> {
  const path = `users/${uid}/categories/${categoryId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'categories', categoryId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---------------- Expenses ----------------

export async function fsAddExpense(uid: string, expense: Expense): Promise<void> {
  const path = `users/${uid}/expenses/${expense.id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'expenses', expense.id), {
      ownerId: uid,
      description: clampStrAllowEmpty(expense.description, 120),
      amount: clampNum(expense.amount, 0.01, 100000),
      category: clampStr(expense.category, 50, 'Lain-lain'),
      paymentMethod: expense.paymentMethod,
      dateLabel: clampStr(expense.dateLabel || expense.dateKey, 60, expense.dateKey),
      dateMs: expense.dateMs,
      dateKey: expense.dateKey,
      monthKey: expense.monthKey,
      isToday: Boolean(expense.isToday),
      isOneOff: Boolean(expense.isOneOff),
      groupTag: clampStrAllowEmpty(expense.groupTag ?? '', 60),
      notes: clampStrAllowEmpty(expense.notes ?? '', 300),
      recurringId: clampStrAllowEmpty(expense.recurringId ?? '', 128),
      createdAtMs: expense.createdAt,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fsUpdateExpense(uid: string, expense: Expense): Promise<void> {
  const path = `users/${uid}/expenses/${expense.id}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'expenses', expense.id), {
      description: clampStrAllowEmpty(expense.description, 120),
      amount: clampNum(expense.amount, 0.01, 100000),
      category: clampStr(expense.category, 50, 'Lain-lain'),
      paymentMethod: expense.paymentMethod,
      dateLabel: clampStr(expense.dateLabel || expense.dateKey, 60, expense.dateKey),
      dateMs: expense.dateMs,
      dateKey: expense.dateKey,
      monthKey: expense.monthKey,
      isToday: Boolean(expense.isToday),
      isOneOff: Boolean(expense.isOneOff),
      groupTag: clampStrAllowEmpty(expense.groupTag ?? '', 60),
      notes: clampStrAllowEmpty(expense.notes ?? '', 300),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fsDeleteExpense(uid: string, expenseId: string): Promise<void> {
  const path = `users/${uid}/expenses/${expenseId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'expenses', expenseId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---------------- Income Sources ----------------

export async function fsAddIncomeSource(uid: string, src: IncomeSource): Promise<void> {
  const path = `users/${uid}/incomeSources/${src.id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'incomeSources', src.id), {
      ownerId: uid,
      name: clampStr(src.name, 80, 'Income'),
      monthlyAmount: clampNum(src.monthlyAmount, 0, 100000),
      sourceType: src.sourceType || 'allowance',
      icon: clampStr(src.icon, 40, 'payments'),
      isRecurring: Boolean(src.isRecurring),
      isSemesterSmoothed: Boolean(src.isSemesterSmoothed),
      semesterTotal: clampNum(src.semesterTotal ?? 0, 0, 500000),
      semesterMonths: Math.round(clampNum(src.semesterMonths ?? 1, 1, 12)),
      dateMs: src.dateMs,
      dateKey: src.dateKey,
      monthKey: src.monthKey,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fsUpdateIncomeSource(uid: string, src: IncomeSource): Promise<void> {
  const path = `users/${uid}/incomeSources/${src.id}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'incomeSources', src.id), {
      name: clampStr(src.name, 80, 'Income'),
      monthlyAmount: clampNum(src.monthlyAmount, 0, 100000),
      sourceType: src.sourceType || 'allowance',
      icon: clampStr(src.icon, 40, 'payments'),
      isRecurring: Boolean(src.isRecurring),
      isSemesterSmoothed: Boolean(src.isSemesterSmoothed),
      semesterTotal: clampNum(src.semesterTotal ?? 0, 0, 500000),
      semesterMonths: Math.round(clampNum(src.semesterMonths ?? 1, 1, 12)),
      dateMs: src.dateMs,
      dateKey: src.dateKey,
      monthKey: src.monthKey,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fsDeleteIncomeSource(uid: string, incomeId: string): Promise<void> {
  const path = `users/${uid}/incomeSources/${incomeId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'incomeSources', incomeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---------------- Fixed Commitments ----------------

export async function fsReplaceCommitments(
  uid: string,
  previousIds: string[],
  next: FixedCommitment[],
): Promise<void> {
  const path = `users/${uid}/commitments`;
  try {
    const batch = writeBatch(db);
    const nextIds = new Set(next.map((c) => c.id));
    for (const prevId of previousIds) {
      if (!nextIds.has(prevId)) {
        batch.delete(doc(db, path, prevId));
      }
    }
    const prevSet = new Set(previousIds);
    for (const c of next) {
      const ref = doc(db, path, c.id);
      if (prevSet.has(c.id)) {
        batch.update(ref, {
          name: clampStr(c.name, 80, 'Commitment'),
          amount: clampNum(c.amount, 0, 100000),
          icon: clampStr(c.icon, 40, 'event_repeat'),
          iconColorClass: clampStr(c.iconColorClass, 40, 'text-primary'),
          updatedAt: serverTimestamp(),
        });
      } else {
        batch.set(ref, {
          ownerId: uid,
          name: clampStr(c.name, 80, 'Commitment'),
          amount: clampNum(c.amount, 0, 100000),
          icon: clampStr(c.icon, 40, 'event_repeat'),
          iconColorClass: clampStr(c.iconColorClass, 40, 'text-primary'),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// ---------------- Recurring Transactions ----------------

export async function fsSaveRecurring(
  uid: string,
  item: RecurringTransaction,
  isNew: boolean,
): Promise<void> {
  const path = `users/${uid}/recurring/${item.id}`;
  try {
    const ref = doc(db, 'users', uid, 'recurring', item.id);
    if (isNew) {
      await setDoc(ref, {
        ownerId: uid,
        kind: item.kind,
        title: clampStr(item.title, 80, 'Recurring'),
        amount: clampNum(item.amount, 0.01, 100000),
        category: clampStr(item.category, 50, 'Lain-lain'),
        paymentMethod: item.paymentMethod,
        frequency: item.frequency,
        dayOfMonth: Math.max(1, Math.min(31, Math.round(item.dayOfMonth))),
        dayOfWeek: Math.max(0, Math.min(6, Math.round(item.dayOfWeek))),
        nextDueDateKey: item.nextDueDateKey,
        lastGeneratedDateKey: item.lastGeneratedDateKey || '',
        active: Boolean(item.active),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        kind: item.kind,
        title: clampStr(item.title, 80, 'Recurring'),
        amount: clampNum(item.amount, 0.01, 100000),
        category: clampStr(item.category, 50, 'Lain-lain'),
        paymentMethod: item.paymentMethod,
        frequency: item.frequency,
        dayOfMonth: Math.max(1, Math.min(31, Math.round(item.dayOfMonth))),
        dayOfWeek: Math.max(0, Math.min(6, Math.round(item.dayOfWeek))),
        nextDueDateKey: item.nextDueDateKey,
        lastGeneratedDateKey: item.lastGeneratedDateKey || '',
        active: Boolean(item.active),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function fsDeleteRecurring(uid: string, recurringId: string): Promise<void> {
  const path = `users/${uid}/recurring/${recurringId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'recurring', recurringId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

const recurringRunLock = new Set<string>();

export async function fsProcessDueRecurringTransactions(
  uid: string,
  items: RecurringTransaction[],
  lang: Language,
  todayKey: string,
): Promise<number> {
  const lockKey = `${uid}:${todayKey}`;
  if (recurringRunLock.has(lockKey)) return 0;
  const dueItems = items.filter(
    (item) => item.active && item.nextDueDateKey && item.nextDueDateKey <= todayKey,
  );
  if (dueItems.length === 0) return 0;

  recurringRunLock.add(lockKey);
  try {
    const batch = writeBatch(db);
    let createdCount = 0;

    for (const item of dueItems) {
      let cursor = item.nextDueDateKey;
      let lastGen = item.lastGeneratedDateKey;
      let safety = 0;

      while (cursor <= todayKey && safety < 12) {
        safety += 1;
        if (cursor !== lastGen) {
          const dateMs = dateKeyToMs(cursor);
          const monthKey = cursor.slice(0, 7);
          const label = formatShortDate(cursor, lang);

          if (item.kind === 'expense') {
            const expId = `rec-exp-${item.id}-${cursor}`;
            batch.set(doc(db, 'users', uid, 'expenses', expId), {
              ownerId: uid,
              description: clampStr(item.title, 120, 'Recurring Expense'),
              amount: clampNum(item.amount, 0.01, 100000),
              category: clampStr(item.category, 50, 'Lain-lain'),
              paymentMethod: item.paymentMethod,
              dateLabel: label,
              dateMs,
              dateKey: cursor,
              monthKey,
              isToday: cursor === todayKey,
              isOneOff: false,
              groupTag: '',
              recurringId: item.id,
              createdAtMs: dateMs,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          } else {
            const incId = `rec-inc-${item.id}-${cursor}`;
            batch.set(doc(db, 'users', uid, 'incomeSources', incId), {
              ownerId: uid,
              name: clampStr(item.title, 80, 'Recurring Allowance'),
              monthlyAmount: clampNum(item.amount, 0.01, 100000),
              sourceType: 'allowance',
              icon: 'payments',
              isRecurring: false,
              isSemesterSmoothed: false,
              semesterTotal: 0,
              semesterMonths: 1,
              dateMs,
              dateKey: cursor,
              monthKey,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
          createdCount += 1;
          lastGen = cursor;
        }

        cursor =
          item.frequency === 'weekly'
            ? addDaysToDateKey(cursor, 7)
            : computeNextMonthlyDateKey(cursor, item.dayOfMonth);
      }

      batch.update(doc(db, 'users', uid, 'recurring', item.id), {
        nextDueDateKey: cursor,
        lastGeneratedDateKey: lastGen,
        updatedAt: serverTimestamp(),
      });
    }

    if (createdCount > 0) {
      await batch.commit();
    }
    return createdCount;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}/recurring`);
  } finally {
    recurringRunLock.delete(lockKey);
  }
}

// ---------------- Savings Goals ----------------

export async function fsSaveSavingsGoal(
  uid: string,
  goal: SavingsGoal,
  isNew: boolean,
): Promise<void> {
  const path = `users/${uid}/savingsGoals/${goal.id}`;
  try {
    const ref = doc(db, 'users', uid, 'savingsGoals', goal.id);
    if (isNew) {
      await setDoc(ref, {
        ownerId: uid,
        title: clampStr(goal.title, 80, 'Savings Goal'),
        targetAmount: clampNum(goal.targetAmount, 0.01, 1000000),
        currentAmount: clampNum(goal.currentAmount, 0, 1000000),
        targetDateKey: clampStrAllowEmpty(goal.targetDateKey, 10),
        icon: clampStr(goal.icon, 40, 'target'),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        title: clampStr(goal.title, 80, 'Savings Goal'),
        targetAmount: clampNum(goal.targetAmount, 0.01, 1000000),
        currentAmount: clampNum(goal.currentAmount, 0, 1000000),
        targetDateKey: clampStrAllowEmpty(goal.targetDateKey, 10),
        icon: clampStr(goal.icon, 40, 'target'),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function fsDeleteSavingsGoal(uid: string, goalId: string): Promise<void> {
  const path = `users/${uid}/savingsGoals/${goalId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'savingsGoals', goalId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---------------- Semesters & Academic Reminders ----------------

export async function fsSaveSemester(
  uid: string,
  semester: SemesterPlan,
  isNew: boolean,
): Promise<void> {
  const path = `users/${uid}/semesters/${semester.id}`;
  try {
    const ref = doc(db, 'users', uid, 'semesters', semester.id);
    if (isNew) {
      await setDoc(ref, {
        ownerId: uid,
        name: clampStr(semester.name, 80, 'Semester'),
        startDateKey: semester.startDateKey,
        endDateKey:
          semester.endDateKey >= semester.startDateKey
            ? semester.endDateKey
            : semester.startDateKey,
        budgetAmount: clampNum(semester.budgetAmount, 0, 500000),
        notes: clampStrAllowEmpty(semester.notes, 300),
        isActive: Boolean(semester.isActive),
        createdAtMs: Math.max(1, semester.createdAtMs || Date.now()),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        name: clampStr(semester.name, 80, 'Semester'),
        startDateKey: semester.startDateKey,
        endDateKey:
          semester.endDateKey >= semester.startDateKey
            ? semester.endDateKey
            : semester.startDateKey,
        budgetAmount: clampNum(semester.budgetAmount, 0, 500000),
        notes: clampStrAllowEmpty(semester.notes, 300),
        isActive: Boolean(semester.isActive),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function fsSetActiveSemester(
  uid: string,
  semesterId: string,
  allSemesters: SemesterPlan[],
): Promise<void> {
  const path = `users/${uid}/semesters`;
  try {
    const batch = writeBatch(db);
    allSemesters.forEach((sem) => {
      const shouldBeActive = sem.id === semesterId;
      if (sem.isActive !== shouldBeActive) {
        batch.update(doc(db, 'users', uid, 'semesters', sem.id), {
          isActive: shouldBeActive,
          updatedAt: serverTimestamp(),
        });
      }
    });
    batch.update(doc(db, 'users', uid), {
      activeSemesterId: semesterId,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fsDeleteSemester(
  uid: string,
  semesterId: string,
  wasActive: boolean,
): Promise<void> {
  const path = `users/${uid}/semesters/${semesterId}`;
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'users', uid, 'semesters', semesterId));
    if (wasActive) {
      batch.update(doc(db, 'users', uid), {
        activeSemesterId: '',
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fsSaveAcademicReminder(
  uid: string,
  reminder: AcademicReminder,
  isNew: boolean,
): Promise<void> {
  const path = `users/${uid}/reminders/${reminder.id}`;
  try {
    const ref = doc(db, 'users', uid, 'reminders', reminder.id);
    if (isNew) {
      await setDoc(ref, {
        ownerId: uid,
        title: clampStr(reminder.title, 100, 'Academic Reminder'),
        category: reminder.category,
        amount: clampNum(reminder.amount, 0, 500000),
        dueDateKey: reminder.dueDateKey,
        notes: clampStrAllowEmpty(reminder.notes, 300),
        status: reminder.status,
        linkedDebtId: clampStrAllowEmpty(reminder.linkedDebtId ?? '', 128),
        createdAtMs: Math.max(1, reminder.createdAtMs || Date.now()),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        title: clampStr(reminder.title, 100, 'Academic Reminder'),
        category: reminder.category,
        amount: clampNum(reminder.amount, 0, 500000),
        dueDateKey: reminder.dueDateKey,
        notes: clampStrAllowEmpty(reminder.notes, 300),
        status: reminder.status,
        linkedDebtId: clampStrAllowEmpty(reminder.linkedDebtId ?? '', 128),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function fsDeleteAcademicReminder(uid: string, reminderId: string): Promise<void> {
  const path = `users/${uid}/reminders/${reminderId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'reminders', reminderId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---------------- Split-Bill Groups, Members, Bills & Settlements ----------------

export async function fsCreateGroup(uid: string, group: SplitGroup): Promise<void> {
  const path = `users/${uid}/groups/${group.id}`;
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'users', uid, 'groups', group.id), {
      ownerId: uid,
      name: clampStr(group.name, 80, 'House Group'),
      location: clampStr(group.location, 80, 'Campus'),
      monthlyPool: clampNum(group.monthlyPool, 0, 100000),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    for (const m of group.members) {
      batch.set(doc(db, 'users', uid, 'groups', group.id, 'members', m.id), {
        ownerId: uid,
        groupId: group.id,
        name: clampStr(m.name, 60, 'Member'),
        initials: clampStr(m.initials, 8, 'M'),
        phone: clampStrAllowEmpty(m.phone, 30),
        avatarClass: clampStr(m.avatarClass, 80, 'bg-primary text-on-primary'),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fsAddGroupMember(
  uid: string,
  groupId: string,
  member: Housemate,
): Promise<void> {
  const path = `users/${uid}/groups/${groupId}/members/${member.id}`;
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'users', uid, 'groups', groupId, 'members', member.id), {
      ownerId: uid,
      groupId,
      name: clampStr(member.name, 60, 'Member'),
      initials: clampStr(member.initials, 8, 'M'),
      phone: clampStrAllowEmpty(member.phone, 30),
      avatarClass: clampStr(member.avatarClass, 80, 'bg-primary text-on-primary'),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'users', uid, 'groups', groupId), {
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fsDeleteGroupAndAllData(uid: string, groupId: string): Promise<void> {
  if (!groupId || typeof groupId !== 'string' || !/^[a-zA-Z0-9_-]+$/.test(groupId)) {
    throw new Error('Invalid group ID.');
  }
  const groupPath = `users/${uid}/groups/${groupId}`;
  try {
    const [memberDocs, billDocs, settlementDocs] = await Promise.all([
      collectAllOwnedDocs(`${groupPath}/members`, uid),
      collectAllOwnedDocs(`${groupPath}/bills`, uid),
      collectAllOwnedDocs(`users/${uid}/settlements`, uid),
    ]);

    const refsToDelete: DocumentReference[] = [];
    memberDocs.forEach((d) => refsToDelete.push(d.ref));
    billDocs.forEach((d) => refsToDelete.push(d.ref));
    settlementDocs.forEach((d) => {
      if (d.data().groupId === groupId) {
        refsToDelete.push(d.ref);
      }
    });
    refsToDelete.push(doc(db, 'users', uid, 'groups', groupId));

    await deleteRefsInBatches(refsToDelete);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, groupPath);
  }
}

export async function fsRestoreGroupData(
  uid: string,
  snapshot: {
    group: SplitGroup;
    bills: GroupBill[];
    settlements: GroupSettlement[];
  },
): Promise<void> {
  const { group, bills, settlements } = snapshot;
  const groupPath = `users/${uid}/groups/${group.id}`;
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'users', uid, 'groups', group.id), {
      ownerId: uid,
      name: clampStr(group.name, 80, 'Group'),
      location: clampStr(group.location, 80, 'Campus'),
      monthlyPool: clampNum(group.monthlyPool, 0, 100000),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    for (const m of group.members) {
      batch.set(doc(db, 'users', uid, 'groups', group.id, 'members', m.id), {
        ownerId: uid,
        groupId: group.id,
        name: clampStr(m.name, 60, 'Member'),
        initials: clampStr(m.initials, 8, 'M'),
        phone: clampStrAllowEmpty(m.phone, 30),
        avatarClass: clampStr(m.avatarClass, 80, 'bg-primary text-on-primary'),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    for (const b of bills) {
      batch.set(doc(db, 'users', uid, 'groups', group.id, 'bills', b.id), {
        ownerId: uid,
        groupId: group.id,
        title: clampStr(b.title, 120, 'Shared Bill'),
        subtotal: clampNum(b.subtotal, 0, 100000),
        serviceCharge: clampNum(b.serviceCharge, 0, 50000),
        sst: clampNum(b.sst, 0, 50000),
        total: clampNum(b.total, 0.01, 150000),
        payerMemberId: clampStr(b.payerMemberId, 64, 'member'),
        payerName: clampStr(b.payerName, 60, 'Member'),
        splitMethod: clampStr(b.splitMethod, 30, 'Equal'),
        dateMs: b.dateMs,
        dateKey: b.dateKey,
        monthKey: b.monthKey,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    for (const s of settlements) {
      batch.set(doc(db, 'users', uid, 'settlements', s.id), {
        ownerId: uid,
        groupId: s.groupId,
        billId: clampStrAllowEmpty(s.billId ?? '', 128),
        fromMemberId: clampStr(s.fromMemberId, 64, 'member'),
        fromName: clampStr(s.fromName, 60, 'Member'),
        fromInitials: clampStr(s.fromInitials, 8, 'M'),
        toMemberId: clampStr(s.toMemberId, 64, 'member'),
        toName: clampStr(s.toName, 60, 'Member'),
        toInitials: clampStr(s.toInitials, 8, 'M'),
        description: clampStr(s.description, 120, 'Shared Bill'),
        amount: clampNum(s.amount, 0, 100000),
        duitNowPhone: clampStrAllowEmpty(s.duitNowPhone, 30),
        status: s.status,
        paidVia: clampStrAllowEmpty(s.paidVia ?? '', 60),
        updatedLabel: clampStrAllowEmpty(s.updatedLabel ?? '', 60),
        dateMs: s.dateMs ?? Date.now(),
        dateKey: s.dateKey ?? getMalaysiaDateParts().dateKey,
        monthKey: s.monthKey ?? getMalaysiaDateParts().monthKey,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, groupPath);
  }
}

export async function fsCreateGroupBillAndSettlements(
  uid: string,
  bill: GroupBill,
  settlements: GroupSettlement[],
): Promise<void> {
  const path = `users/${uid}/groups/${bill.groupId}/bills/${bill.id}`;
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'users', uid, 'groups', bill.groupId, 'bills', bill.id), {
      ownerId: uid,
      groupId: bill.groupId,
      title: clampStr(bill.title, 120, 'Shared Bill'),
      subtotal: clampNum(bill.subtotal, 0, 100000),
      serviceCharge: clampNum(bill.serviceCharge, 0, 50000),
      sst: clampNum(bill.sst, 0, 50000),
      total: clampNum(bill.total, 0.01, 150000),
      payerMemberId: clampStr(bill.payerMemberId, 64, 'member'),
      payerName: clampStr(bill.payerName, 60, 'Member'),
      splitMethod: clampStr(bill.splitMethod, 30, 'Equal'),
      dateMs: bill.dateMs,
      dateKey: bill.dateKey,
      monthKey: bill.monthKey,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    for (const s of settlements) {
      batch.set(doc(db, 'users', uid, 'settlements', s.id), {
        ownerId: uid,
        groupId: s.groupId,
        billId: clampStrAllowEmpty(s.billId ?? bill.id, 128),
        fromMemberId: clampStr(s.fromMemberId, 64, 'member'),
        fromName: clampStr(s.fromName, 60, 'Member'),
        fromInitials: clampStr(s.fromInitials, 8, 'M'),
        toMemberId: clampStr(s.toMemberId, 64, 'member'),
        toName: clampStr(s.toName, 60, 'Member'),
        toInitials: clampStr(s.toInitials, 8, 'M'),
        description: clampStr(s.description, 120, 'Shared Bill'),
        amount: clampNum(s.amount, 0, 100000),
        duitNowPhone: clampStrAllowEmpty(s.duitNowPhone, 30),
        status: s.status,
        paidVia: clampStrAllowEmpty(s.paidVia ?? '', 60),
        updatedLabel: clampStrAllowEmpty(s.updatedLabel ?? '', 60),
        dateMs: s.dateMs ?? bill.dateMs,
        dateKey: s.dateKey ?? bill.dateKey,
        monthKey: s.monthKey ?? bill.monthKey,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    batch.update(doc(db, 'users', uid, 'groups', bill.groupId), {
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fsUpdateSettlementStatus(
  uid: string,
  settlementId: string,
  patch:
    | { status: 'pending_confirmation'; paidVia: string }
    | { status: 'settled'; updatedLabel: string },
): Promise<void> {
  const path = `users/${uid}/settlements/${settlementId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'settlements', settlementId), {
      ...patch,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// ---------------- AI Insights ----------------

export async function fsSaveAiInsights(uid: string, tips: AiInsightTip[]): Promise<void> {
  const path = `users/${uid}/aiInsights`;
  try {
    const existingSnap = await getDocs(
      query(collection(db, path), where('ownerId', '==', uid), limit(10)),
    );
    const existingIds = new Set(existingSnap.docs.map((d) => d.id));
    const batch = writeBatch(db);
    tips.slice(0, 3).forEach((tip, index) => {
      const tipId = `tip-${index + 1}`;
      const payload = {
        icon: clampStr(tip.icon, 40, 'auto_awesome'),
        badge: clampStr(tip.badge, 40, 'Insight'),
        badgeTone:
          tip.badgeTone === 'warning' || tip.badgeTone === 'primary' ? tip.badgeTone : 'success',
        title: clampStr(tip.title, 80, 'Campus Tip'),
        description: clampStr(tip.description, 240, ''),
        order: index,
        updatedAt: serverTimestamp(),
      };
      const ref = doc(db, path, tipId);
      if (existingIds.has(tipId)) {
        batch.update(ref, payload);
      } else {
        batch.set(ref, {
          ...payload,
          ownerId: uid,
          createdAt: serverTimestamp(),
        });
      }
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// ---------------- Account Wipe / Delete Account ----------------

export async function fsDeleteAllAccountData(uid: string): Promise<void> {
  const userPath = `users/${uid}`;
  try {
    const refs: DocumentReference[] = [];
    const collections = [
      'categories',
      'expenses',
      'incomeSources',
      'commitments',
      'recurring',
      'savingsGoals',
      'semesters',
      'reminders',
      'settlements',
      'aiInsights',
    ];
    for (const sub of collections) {
      const docs = await collectAllOwnedDocs(`${userPath}/${sub}`, uid);
      docs.forEach((d) => refs.push(d.ref));
    }

    const groupDocs = await collectAllOwnedDocs(`${userPath}/groups`, uid);
    for (const grpDoc of groupDocs) {
      const [memberDocs, billDocs] = await Promise.all([
        collectAllOwnedDocs(`${userPath}/groups/${grpDoc.id}/members`, uid),
        collectAllOwnedDocs(`${userPath}/groups/${grpDoc.id}/bills`, uid),
      ]);
      memberDocs.forEach((d) => refs.push(d.ref));
      billDocs.forEach((d) => refs.push(d.ref));
      refs.push(grpDoc.ref);
    }

    refs.push(doc(db, 'users', uid, 'private', 'info'));
    refs.push(doc(db, 'users', uid));

    await deleteRefsInBatches(refs);
    await deleteAllUserDebts(uid);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, userPath);
  }
}
