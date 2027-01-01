import type { AppState, Transaction, TxType } from '../types';
import { monthLabel, monthKeyOf } from '../utils/date';

export type TypeFilter = 'all' | TxType;

export interface TransactionFilters {
  query: string;
  type: TypeFilter;
  accountId: string;
  categoryId: string;
  /** 'all' or YYYY-MM */
  month: string;
  from: string;
  to: string;
  minAmount: string;
  maxAmount: string;
}

export const EMPTY_FILTERS: TransactionFilters = {
  query: '',
  type: 'all',
  accountId: 'all',
  categoryId: 'all',
  month: 'all',
  from: '',
  to: '',
  minAmount: '',
  maxAmount: '',
};

export function createFilters(patch: Partial<TransactionFilters> = {}): TransactionFilters {
  return { ...EMPTY_FILTERS, ...patch };
}

function parseBound(raw: string): number | null {
  const value = Number(raw);
  return raw.trim() !== '' && Number.isFinite(value) ? value : null;
}

/** Filters other than the free-text query (used for the filter badge count). */
export function countActiveFilters(filters: TransactionFilters): number {
  let count = 0;
  if (filters.type !== 'all') count += 1;
  if (filters.accountId !== 'all') count += 1;
  if (filters.categoryId !== 'all') count += 1;
  if (filters.month !== 'all') count += 1;
  if (filters.from) count += 1;
  if (filters.to) count += 1;
  if (filters.minAmount.trim() !== '') count += 1;
  if (filters.maxAmount.trim() !== '') count += 1;
  return count;
}

export function hasActiveFilters(filters: TransactionFilters): boolean {
  return countActiveFilters(filters) > 0 || filters.query.trim() !== '';
}

/** Pure, case-insensitive filter over a transaction list. */
export function filterTransactions(state: AppState, transactions: Transaction[], filters: TransactionFilters): Transaction[] {
  const query = filters.query.trim().toLowerCase();
  const tokens = query.split(/\s+/).filter(Boolean);
  const min = parseBound(filters.minAmount);
  const max = parseBound(filters.maxAmount);
  const categoryNames = new Map(state.categories.map((category) => [category.id, category.name.toLowerCase()]));
  const accountNames = new Map(state.accounts.map((account) => [account.id, account.name.toLowerCase()]));

  return transactions.filter((tx) => {
    if (filters.type !== 'all' && tx.type !== filters.type) return false;
    if (filters.accountId !== 'all' && tx.accountId !== filters.accountId && tx.toAccountId !== filters.accountId) {
      return false;
    }
    if (filters.categoryId !== 'all') {
      if (filters.categoryId === 'uncategorized') {
        if (tx.type !== 'transfer') return false;
      } else if (tx.categoryId !== filters.categoryId) {
        return false;
      }
    }
    if (filters.month !== 'all' && monthKeyOf(tx.date) !== filters.month) return false;
    if (filters.from && tx.date < filters.from) return false;
    if (filters.to && tx.date > filters.to) return false;
    if (min !== null && tx.amount < min) return false;
    if (max !== null && tx.amount > max) return false;
    if (tokens.length > 0) {
      const haystack = [
        tx.merchant,
        tx.note,
        categoryNames.get(tx.categoryId ?? '') ?? '',
        accountNames.get(tx.accountId) ?? '',
        accountNames.get(tx.toAccountId ?? '') ?? '',
        tx.type,
        String(tx.amount),
      ]
        .join(' ')
        .toLowerCase();
      if (!tokens.every((token) => haystack.includes(token))) return false;
    }
    return true;
  });
}

export type TxSort = 'newest' | 'oldest' | 'highest' | 'lowest';

export const TX_SORT_OPTIONS: Array<{ value: TxSort; label: string }> = [
  { value: 'newest', label: 'Newest first' },
  { value: 'oldest', label: 'Oldest first' },
  { value: 'highest', label: 'Amount: high to low' },
  { value: 'lowest', label: 'Amount: low to high' },
];

export function sortFilteredTransactions(transactions: Transaction[], sort: TxSort): Transaction[] {
  const list = [...transactions];
  if (sort === 'oldest') {
    return list.sort(
      (a, b) => a.date.localeCompare(b.date) || (a.createdAt ?? '').localeCompare(b.createdAt ?? '') || a.id.localeCompare(b.id),
    );
  }
  if (sort === 'highest') return list.sort((a, b) => b.amount - a.amount || b.date.localeCompare(a.date));
  if (sort === 'lowest') return list.sort((a, b) => a.amount - b.amount || b.date.localeCompare(a.date));
  return list.sort(
    (a, b) => b.date.localeCompare(a.date) || (b.createdAt ?? '').localeCompare(a.createdAt ?? '') || b.id.localeCompare(a.id),
  );
}

export interface FilterTotals {
  count: number;
  income: number;
  expenses: number;
  transfers: number;
  net: number;
}

export function totalsFor(transactions: Transaction[]): FilterTotals {
  let income = 0;
  let expenses = 0;
  let transfers = 0;
  for (const tx of transactions) {
    if (tx.type === 'income') income += tx.amount;
    else if (tx.type === 'expense') expenses += tx.amount;
    else transfers += tx.amount;
  }
  const round = (value: number): number => Math.round(value * 100) / 100;
  return {
    count: transactions.length,
    income: round(income),
    expenses: round(expenses),
    transfers: round(transfers),
    net: round(income - expenses),
  };
}

/** Months that contain transactions, newest first, plus a label for each. */
export function availableMonths(state: AppState): Array<{ value: string; label: string }> {
  const keys = new Set<string>();
  for (const tx of state.transactions) keys.add(monthKeyOf(tx.date));
  return [...keys].sort((a, b) => b.localeCompare(a)).map((key) => ({ value: key, label: monthLabel(key) }));
}

/** Serialize filters into a compact query string for shareable state. */
export function serializeFilters(filters: TransactionFilters): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value !== '' && value !== 'all') params.set(key, String(value));
  }
  const text = params.toString();
  return text ? `?${text}` : '';
}

export function parseFilters(search: string): TransactionFilters {
  const params = new URLSearchParams(search);
  const type = params.get('type');
  return createFilters({
    query: params.get('query') ?? '',
    type: type === 'expense' || type === 'income' || type === 'transfer' ? type : 'all',
    accountId: params.get('accountId') ?? 'all',
    categoryId: params.get('categoryId') ?? 'all',
    month: params.get('month') ?? 'all',
    from: params.get('from') ?? '',
    to: params.get('to') ?? '',
    minAmount: params.get('minAmount') ?? '',
    maxAmount: params.get('maxAmount') ?? '',
  });
}
