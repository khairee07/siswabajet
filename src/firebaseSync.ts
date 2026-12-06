import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import { INITIAL_STATE } from './store';
import type {
  AiInsightTip,
  Expense,
  ExpenseCategory,
  FixedCommitment,
  GroupSettlement,
  Housemate,
  IncomeSource,
  Language,
  PaymentMethod,
  SplitGroup,
  UserProfile,
} from './types';

function clampStr(val: string, maxLen: number, fallback = ''): string {
  const clean = (val || fallback).trim();
  if (!clean) return fallback.slice(0, maxLen);
  return clean.slice(0, maxLen);
}

function clampNum(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.max(min, Math.min(max, val));
}

export async function bootstrapUserFirestore(
  uid: string,
  authUser: { displayName: string | null; email: string | null },
  preferredLang: Language,
): Promise<void> {
  const userDocRef = doc(db, 'users', uid);
  const userPath = `users/${uid}`;
  try {
    const existingSnap = await getDoc(userDocRef);
    if (existingSnap.exists()) {
      return;
    }

    const displayName = clampStr(authUser.displayName || 'Siswa User', 80, 'Siswa User');
    const firstName = clampStr(displayName.split(' ')[0] || 'Siswa', 40, 'Siswa');
    const email = clampStr(authUser.email || 'student@siswabajet.my', 160, 'student@siswabajet.my');

    const batch = writeBatch(db);

    // 1. Clean User Budget Profile (non-PII, starts fresh with RM 0 values)
    batch.set(userDocRef, {
      ownerId: uid,
      displayName,
      firstName,
      campus: 'UiTM Shah Alam',
      lang: preferredLang,
      paydayDay: 1,
      savingsGoal: 0,
      savedThisMonth: 0,
      seeded: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    // 2. Isolated PII Private Info
    batch.set(doc(db, 'users', uid, 'private', 'info'), {
      ownerId: uid,
      email,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }
}

export async function fsLoadSampleBudget(uid: string): Promise<void> {
  const userDocRef = doc(db, 'users', uid);
  const userPath = `users/${uid}`;
  try {
    const batch = writeBatch(db);

    batch.update(userDocRef, {
      savingsGoal: INITIAL_STATE.savingsGoal,
      savedThisMonth: INITIAL_STATE.savedThisMonth,
      updatedAt: serverTimestamp(),
    });

    // Bounded <= 10 expense docs
    const seedExpenses = [...INITIAL_STATE.expenses.slice(0, 10)];
    seedExpenses[8] = {
      ...INITIAL_STATE.expenses[8],
      description: 'Ayam Penyet & Campus Meals',
      amount: Number((INITIAL_STATE.expenses[8].amount + INITIAL_STATE.expenses[10].amount).toFixed(2)),
    };

    for (const exp of seedExpenses) {
      batch.set(doc(db, 'users', uid, 'expenses', exp.id), {
        ownerId: uid,
        description: clampStr(exp.description, 120, 'Expense'),
        amount: clampNum(exp.amount, 0.01, 100000),
        category: exp.category,
        paymentMethod: exp.paymentMethod,
        dateLabel: clampStr(exp.dateLabel, 60, 'Today'),
        isToday: Boolean(exp.isToday),
        isOneOff: Boolean(exp.isOneOff),
        groupTag: clampStr(exp.groupTag ?? '', 60, ''),
        createdAtMs: exp.createdAt,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const src of INITIAL_STATE.incomeSources) {
      batch.set(doc(db, 'users', uid, 'incomeSources', src.id), {
        ownerId: uid,
        name: clampStr(src.name, 80, 'Income'),
        monthlyAmount: clampNum(src.monthlyAmount, 0, 100000),
        icon: clampStr(src.icon, 40, 'payments'),
        isSemesterSmoothed: Boolean(src.isSemesterSmoothed),
        semesterTotal: clampNum(src.semesterTotal ?? 0, 0, 500000),
        semesterMonths: Math.round(clampNum(src.semesterMonths ?? 1, 1, 12)),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const com of INITIAL_STATE.commitments) {
      batch.set(doc(db, 'users', uid, 'commitments', com.id), {
        ownerId: uid,
        name: clampStr(com.name, 80, 'Commitment'),
        amount: clampNum(com.amount, 0, 100000),
        icon: clampStr(com.icon, 40, 'event_repeat'),
        iconColorClass: clampStr(com.iconColorClass, 40, 'text-primary'),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const grp of INITIAL_STATE.groups) {
      batch.set(doc(db, 'users', uid, 'groups', grp.id), {
        ownerId: uid,
        name: clampStr(grp.name, 80, 'Group'),
        location: clampStr(grp.location, 80, 'Campus'),
        monthlyPool: clampNum(grp.monthlyPool, 0, 100000),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      for (const m of grp.members) {
        batch.set(doc(db, 'users', uid, 'groups', grp.id, 'members', m.id), {
          ownerId: uid,
          groupId: grp.id,
          name: clampStr(m.name, 60, 'Member'),
          initials: clampStr(m.initials, 8, 'M'),
          phone: clampStr(m.phone, 30, '012-000 0000'),
          avatarClass: clampStr(m.avatarClass, 80, 'bg-primary text-on-primary'),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    }

    for (const s of INITIAL_STATE.settlements) {
      batch.set(doc(db, 'users', uid, 'settlements', s.id), {
        ownerId: uid,
        groupId: s.groupId,
        fromMemberId: clampStr(s.fromMemberId, 64, 'you'),
        fromName: clampStr(s.fromName, 60, 'You'),
        fromInitials: clampStr(s.fromInitials, 8, 'You'),
        toMemberId: clampStr(s.toMemberId, 64, 'member'),
        toName: clampStr(s.toName, 60, 'Member'),
        toInitials: clampStr(s.toInitials, 8, 'M'),
        description: clampStr(s.description, 120, 'Split bill'),
        amount: clampNum(s.amount, 0, 100000),
        duitNowPhone: clampStr(s.duitNowPhone, 30, '012-345 6789'),
        status: s.status,
        paidVia: clampStr(s.paidVia ?? '', 60, ''),
        updatedLabel: clampStr(s.updatedLabel ?? '', 60, ''),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    INITIAL_STATE.aiTips.forEach((tip, index) => {
      batch.set(doc(db, 'users', uid, 'aiInsights', `tip-${index + 1}`), {
        ownerId: uid,
        icon: clampStr(tip.icon, 40, 'auto_awesome'),
        badge: clampStr(tip.badge, 40, 'Insight'),
        badgeTone: tip.badgeTone,
        title: clampStr(tip.title, 80, 'Campus Tip'),
        description: clampStr(tip.description, 240, ''),
        order: index,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }
}

export async function fsClearAllUserData(uid: string): Promise<void> {
  const userPath = `users/${uid}`;
  try {
    const subCollections = [
      'expenses',
      'incomeSources',
      'commitments',
      'settlements',
      'aiInsights',
    ];

    const batch = writeBatch(db);

    for (const sub of subCollections) {
      const snap = await getDocs(
        query(collection(db, userPath, sub), where('ownerId', '==', uid), limit(100)),
      );
      snap.docs.forEach((d) => batch.delete(d.ref));
    }

    const groupsSnap = await getDocs(
      query(collection(db, userPath, 'groups'), where('ownerId', '==', uid), limit(25)),
    );
    for (const grpDoc of groupsSnap.docs) {
      const membersSnap = await getDocs(
        query(
          collection(db, userPath, 'groups', grpDoc.id, 'members'),
          where('ownerId', '==', uid),
          limit(30),
        ),
      );
      membersSnap.docs.forEach((mDoc) => batch.delete(mDoc.ref));
      batch.delete(grpDoc.ref);
    }

    batch.update(doc(db, 'users', uid), {
      savingsGoal: 0,
      savedThisMonth: 0,
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }
}

export interface FirestoreSyncCallbacks {
  onProfile: (profile: Partial<UserProfile> & { lang: Language; savingsGoal: number; savedThisMonth: number }) => void;
  onPrivateInfo: (email: string) => void;
  onExpenses: (expenses: Expense[]) => void;
  onIncomeSources: (sources: IncomeSource[]) => void;
  onCommitments: (commitments: FixedCommitment[]) => void;
  onGroups: (groups: SplitGroup[]) => void;
  onSettlements: (settlements: GroupSettlement[]) => void;
  onAiInsights: (tips: AiInsightTip[]) => void;
  onFatalError: (err: Error) => void;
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
        callbacks.onProfile({
          name: String(d.displayName ?? 'Siswa User'),
          firstName: String(d.firstName ?? 'Siswa'),
          campus: String(d.campus ?? 'UiTM Shah Alam'),
          paydayDay: Number(d.paydayDay ?? 1),
          lang: (d.lang === 'bm' ? 'bm' : 'en') as Language,
          savingsGoal: Number(d.savingsGoal ?? 0),
          savedThisMonth: Number(d.savedThisMonth ?? 0),
        });
      },
      (err) => safeError(err, OperationType.GET, userPath),
    ),
  );

  // 2. Private info doc (one-time getDoc to conserve real-time listeners)
  void getDoc(doc(db, 'users', uid, 'private', 'info'))
    .then((snap) => {
      if (snap.exists()) {
        callbacks.onPrivateInfo(String(snap.data().email ?? ''));
      }
    })
    .catch((err) => safeError(err, OperationType.GET, `users/${uid}/private/info`));

  // 3. Expenses
  const expensesPath = `users/${uid}/expenses`;
  unsubs.push(
    onSnapshot(
      query(collection(db, expensesPath), where('ownerId', '==', uid), limit(100)),
      (snap) => {
        const list: Expense[] = snap.docs
          .map((docSnap) => {
            const d = docSnap.data();
            return {
              id: docSnap.id,
              description: String(d.description ?? ''),
              amount: Number(d.amount ?? 0),
              category: d.category as ExpenseCategory,
              paymentMethod: d.paymentMethod as PaymentMethod,
              dateLabel: String(d.dateLabel ?? ''),
              isToday: Boolean(d.isToday),
              isOneOff: Boolean(d.isOneOff),
              groupTag: d.groupTag ? String(d.groupTag) : undefined,
              createdAt: Number(d.createdAtMs ?? Date.now()),
            };
          })
          .sort((a, b) => b.createdAt - a.createdAt);
        callbacks.onExpenses(list);
      },
      (err) => safeError(err, OperationType.LIST, expensesPath),
    ),
  );

  // 4. Income Sources
  const incomePath = `users/${uid}/incomeSources`;
  unsubs.push(
    onSnapshot(
      query(collection(db, incomePath), where('ownerId', '==', uid), limit(25)),
      (snap) => {
        const list: IncomeSource[] = snap.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            name: String(d.name ?? ''),
            monthlyAmount: Number(d.monthlyAmount ?? 0),
            icon: String(d.icon ?? 'payments'),
            isSemesterSmoothed: Boolean(d.isSemesterSmoothed),
            semesterTotal: Number(d.semesterTotal ?? 0),
            semesterMonths: Number(d.semesterMonths ?? 1),
          };
        });
        callbacks.onIncomeSources(list);
      },
      (err) => safeError(err, OperationType.LIST, incomePath),
    ),
  );

  // 5. Commitments
  const commitmentsPath = `users/${uid}/commitments`;
  unsubs.push(
    onSnapshot(
      query(collection(db, commitmentsPath), where('ownerId', '==', uid), limit(25)),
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

  // 6. Groups (fetch members via bounded getDocs per group)
  const groupsPath = `users/${uid}/groups`;
  unsubs.push(
    onSnapshot(
      query(collection(db, groupsPath), where('ownerId', '==', uid), limit(10)),
      (snap) => {
        void Promise.all(
          snap.docs.map(async (groupSnap) => {
            const d = groupSnap.data();
            const membersPath = `${groupsPath}/${groupSnap.id}/members`;
            const membersSnap = await getDocs(
              query(collection(db, membersPath), where('ownerId', '==', uid), limit(20)),
            );
            return {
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
            } satisfies SplitGroup;
          }),
        )
          .then((groups) => callbacks.onGroups(groups))
          .catch((err) => safeError(err, OperationType.LIST, groupsPath));
      },
      (err) => safeError(err, OperationType.LIST, groupsPath),
    ),
  );

  // 7. Settlements
  const settlementsPath = `users/${uid}/settlements`;
  unsubs.push(
    onSnapshot(
      query(collection(db, settlementsPath), where('ownerId', '==', uid), limit(50)),
      (snap) => {
        const list: GroupSettlement[] = snap.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            groupId: String(d.groupId ?? ''),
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
          };
        });
        callbacks.onSettlements(list);
      },
      (err) => safeError(err, OperationType.LIST, settlementsPath),
    ),
  );

  // 8. AI Insights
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

export async function fsAddExpense(uid: string, expense: Expense): Promise<void> {
  const path = `users/${uid}/expenses/${expense.id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'expenses', expense.id), {
      ownerId: uid,
      description: clampStr(expense.description, 120, 'Expense'),
      amount: clampNum(expense.amount, 0.01, 100000),
      category: expense.category,
      paymentMethod: expense.paymentMethod,
      dateLabel: clampStr(expense.dateLabel, 60, 'Today'),
      isToday: Boolean(expense.isToday),
      isOneOff: Boolean(expense.isOneOff),
      groupTag: clampStr(expense.groupTag ?? '', 60, ''),
      createdAtMs: expense.createdAt,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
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

export async function fsAddIncomeSource(uid: string, src: IncomeSource): Promise<void> {
  const path = `users/${uid}/incomeSources/${src.id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'incomeSources', src.id), {
      ownerId: uid,
      name: clampStr(src.name, 80, 'Income'),
      monthlyAmount: clampNum(src.monthlyAmount, 0, 100000),
      icon: clampStr(src.icon, 40, 'payments'),
      isSemesterSmoothed: Boolean(src.isSemesterSmoothed),
      semesterTotal: clampNum(src.semesterTotal ?? 0, 0, 500000),
      semesterMonths: Math.round(clampNum(src.semesterMonths ?? 1, 1, 12)),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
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
        phone: clampStr(m.phone, 30, '012-000 0000'),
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
    await setDoc(doc(db, 'users', uid, 'groups', groupId, 'members', member.id), {
      ownerId: uid,
      groupId,
      name: clampStr(member.name, 60, 'Member'),
      initials: clampStr(member.initials, 8, 'M'),
      phone: clampStr(member.phone, 30, '012-000 0000'),
      avatarClass: clampStr(member.avatarClass, 80, 'bg-primary text-on-primary'),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fsCreateSettlements(
  uid: string,
  settlements: GroupSettlement[],
): Promise<void> {
  const path = `users/${uid}/settlements`;
  try {
    const batch = writeBatch(db);
    for (const s of settlements) {
      batch.set(doc(db, path, s.id), {
        ownerId: uid,
        groupId: s.groupId,
        fromMemberId: clampStr(s.fromMemberId, 64, 'member'),
        fromName: clampStr(s.fromName, 60, 'Member'),
        fromInitials: clampStr(s.fromInitials, 8, 'M'),
        toMemberId: clampStr(s.toMemberId, 64, 'member'),
        toName: clampStr(s.toName, 60, 'Member'),
        toInitials: clampStr(s.toInitials, 8, 'M'),
        description: clampStr(s.description, 120, 'Shared Bill'),
        amount: clampNum(s.amount, 0, 100000),
        duitNowPhone: clampStr(s.duitNowPhone, 30, '012-345 6789'),
        status: s.status,
        paidVia: clampStr(s.paidVia ?? '', 60, ''),
        updatedLabel: clampStr(s.updatedLabel ?? '', 60, ''),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fsUpdateSettlementStatus(
  uid: string,
  settlementId: string,
  patch: { status: 'pending_confirmation'; paidVia: string } | { status: 'settled'; updatedLabel: string },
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
