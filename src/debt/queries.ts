import { getMalaysiaDateParts } from '../store';
import { computeDebtDueStatus, fromSen, toSen } from './calculations';
import type {
  DebtCounterpartyGroup,
  DebtDirection,
  DebtListFilterStatus,
  DebtListSortBy,
  DebtRecord,
} from './types';

export interface DebtQueryCriteria {
  search?: string;
  direction?: 'all' | DebtDirection;
  statusFilter?: DebtListFilterStatus;
  counterpartyKey?: string;
  sortBy?: DebtListSortBy;
  todayDateKey?: string;
}

export function normalizeCounterpartyKey(name: string): string {
  return name.trim().replace(/\s+/g, ' ').toLowerCase();
}

/**
 * Filter and sort debt records cleanly without extra Firestore reads.
 */
export function filterAndSortDebts(
  debts: ReadonlyArray<DebtRecord>,
  criteria: DebtQueryCriteria = {},
): DebtRecord[] {
  const todayKey = criteria.todayDateKey ?? getMalaysiaDateParts().dateKey;
  const searchTerm = (criteria.search ?? '').trim().toLowerCase();
  const direction = criteria.direction ?? 'all';
  const statusFilter = criteria.statusFilter ?? 'open';
  const counterpartyKey = (criteria.counterpartyKey ?? '').trim().toLowerCase();
  const sortBy = criteria.sortBy ?? 'newest';

  const filtered = debts.filter((d) => {
    if (direction !== 'all' && d.direction !== direction) return false;

    if (counterpartyKey && normalizeCounterpartyKey(d.counterpartyName) !== counterpartyKey) {
      return false;
    }

    if (statusFilter === 'open') {
      if (d.status !== 'active' && d.status !== 'partially_paid') return false;
    } else if (statusFilter === 'overdue') {
      const due = computeDebtDueStatus(d, todayKey);
      if (!due.isOverdue) return false;
    } else if (statusFilter === 'settled') {
      if (d.status !== 'settled' || d.archived) return false;
    } else if (statusFilter === 'archived') {
      if (!d.archived) return false;
    } else if (statusFilter === 'cancelled') {
      if (d.status !== 'cancelled') return false;
    }

    if (searchTerm) {
      const haystack = `${d.counterpartyName} ${d.counterpartyPhone} ${d.title} ${d.notes}`.toLowerCase();
      if (!haystack.includes(searchTerm)) return false;
    }

    return true;
  });

  return filtered.slice().sort((a, b) => {
    if (sortBy === 'due_soon') {
      const aHasDue = Boolean(a.dueDateKey);
      const bHasDue = Boolean(b.dueDateKey);
      if (aHasDue !== bHasDue) return aHasDue ? -1 : 1;
      if (aHasDue && bHasDue && a.dueDateKey !== b.dueDateKey) {
        return a.dueDateKey.localeCompare(b.dueDateKey);
      }
      return b.updatedAtMs - a.updatedAtMs;
    }

    if (sortBy === 'highest_balance') {
      const diff = toSen(b.remainingAmount) - toSen(a.remainingAmount);
      if (diff !== 0) return diff;
      return b.updatedAtMs - a.updatedAtMs;
    }

    if (sortBy === 'counterparty_asc') {
      const cmp = a.counterpartyName.localeCompare(b.counterpartyName, undefined, {
        sensitivity: 'base',
      });
      if (cmp !== 0) return cmp;
      return b.updatedAtMs - a.updatedAtMs;
    }

    // Default: 'newest'
    if (a.createdDateKey !== b.createdDateKey) {
      return b.createdDateKey.localeCompare(a.createdDateKey);
    }
    return b.updatedAtMs - a.updatedAtMs;
  });
}

/**
 * Group debt records by counterparty so students can see multiple debts
 * per person and net balance with each person at a glance.
 */
export function groupDebtsByCounterparty(
  debts: ReadonlyArray<DebtRecord>,
): DebtCounterpartyGroup[] {
  const map = new Map<
    string,
    {
      key: string;
      name: string;
      phone: string;
      owedSen: number;
      lentSen: number;
      openCount: number;
      debts: DebtRecord[];
    }
  >();

  for (const debt of debts) {
    const key = normalizeCounterpartyKey(debt.counterpartyName);
    let bucket = map.get(key);
    if (!bucket) {
      bucket = {
        key,
        name: debt.counterpartyName,
        phone: debt.counterpartyPhone,
        owedSen: 0,
        lentSen: 0,
        openCount: 0,
        debts: [],
      };
      map.set(key, bucket);
    }
    if (!bucket.phone && debt.counterpartyPhone) {
      bucket.phone = debt.counterpartyPhone;
    }
    bucket.debts.push(debt);

    if (debt.status !== 'cancelled' && debt.status !== 'settled') {
      const remSen = toSen(debt.remainingAmount);
      if (remSen > 0) {
        bucket.openCount += 1;
        if (debt.direction === 'owed') {
          bucket.owedSen += remSen;
        } else {
          bucket.lentSen += remSen;
        }
      }
    }
  }

  return Array.from(map.values())
    .map((b) => ({
      key: b.key,
      name: b.name,
      phone: b.phone,
      totalOwedRemaining: fromSen(b.owedSen),
      totalLentRemaining: fromSen(b.lentSen),
      netBalance: fromSen(b.lentSen - b.owedSen),
      openCount: b.openCount,
      totalCount: b.debts.length,
      debts: b.debts,
    }))
    .sort((a, b) => {
      const aActivity = Math.abs(toSen(a.totalLentRemaining) + toSen(a.totalOwedRemaining));
      const bActivity = Math.abs(toSen(b.totalLentRemaining) + toSen(b.totalOwedRemaining));
      if (bActivity !== aActivity) return bActivity - aActivity;
      return a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });
    });
}
