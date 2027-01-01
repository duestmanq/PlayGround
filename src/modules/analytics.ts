import type { AppState, Category, Transaction } from '../types';
import { monthEndISO, monthKeyOf, monthName, shiftMonthKey } from '../utils/date';
import { balanceDelta } from './accounts';
import { categoryById } from './categories';

export interface MonthSummary {
  month: string;
  income: number;
  expenses: number;
  net: number;
  savingsRate: number;
  transactionCount: number;
}

export interface CashflowPoint {
  month: string;
  label: string;
  income: number;
  expenses: number;
  net: number;
}

export interface NetWorthPoint {
  month: string;
  label: string;
  value: number;
}

export interface CategorySlice {
  category: Category;
  amount: number;
  percent: number;
  count: number;
}

function round(value: number): number {
  return Math.round(value * 100) / 100;
}

export function monthlySummary(state: AppState, monthKey: string): MonthSummary {
  let income = 0;
  let expenses = 0;
  let transactionCount = 0;
  for (const tx of state.transactions) {
    if (monthKeyOf(tx.date) !== monthKey) continue;
    transactionCount += 1;
    if (tx.type === 'income') income += tx.amount;
    else if (tx.type === 'expense') expenses += tx.amount;
  }
  income = round(income);
  expenses = round(expenses);
  const net = round(income - expenses);
  return {
    month: monthKey,
    income,
    expenses,
    net,
    savingsRate: income > 0 ? (net / income) * 100 : 0,
    transactionCount,
  };
}

/** Income and spending for the `months` months ending at `endMonth` (oldest first). */
export function cashflowSeries(state: AppState, endMonth: string, months = 6): CashflowPoint[] {
  const points: CashflowPoint[] = [];
  for (let offset = months - 1; offset >= 0; offset -= 1) {
    const month = shiftMonthKey(endMonth, -offset);
    const summary = monthlySummary(state, month);
    points.push({
      month,
      label: monthName(month, false),
      income: summary.income,
      expenses: summary.expenses,
      net: summary.net,
    });
  }
  return points;
}

/** Net worth at each month end, oldest first. */
export function netWorthSeries(state: AppState, endMonth: string, months = 6): NetWorthPoint[] {
  const points: NetWorthPoint[] = [];
  for (let offset = months - 1; offset >= 0; offset -= 1) {
    const month = shiftMonthKey(endMonth, -offset);
    const cutoff = monthEndISO(month);
    let total = 0;
    for (const account of state.accounts) {
      let balance = account.openingBalance;
      for (const tx of state.transactions) {
        if (tx.date <= cutoff) balance += balanceDelta(account.id, tx);
      }
      total += balance;
    }
    points.push({ month, label: monthName(month, false), value: round(total) });
  }
  return points;
}

export function netWorthSnapshot(state: AppState, monthKey: string): { value: number; previous: number; change: number; changePercent: number } {
  const cutoff = monthEndISO(monthKey);
  const prevCutoff = monthEndISO(shiftMonthKey(monthKey, -1));
  let value = 0;
  let previous = 0;
  for (const account of state.accounts) {
    let current = account.openingBalance;
    let prev = account.openingBalance;
    for (const tx of state.transactions) {
      if (tx.date <= cutoff) current += balanceDelta(account.id, tx);
      if (tx.date <= prevCutoff) prev += balanceDelta(account.id, tx);
    }
    value += current;
    previous += prev;
  }
  value = round(value);
  previous = round(previous);
  const change = round(value - previous);
  return {
    value,
    previous,
    change,
    changePercent: previous !== 0 ? (change / Math.abs(previous)) * 100 : 0,
  };
}

/**
 * Spending by category for a month, largest first. When `maxSlices` is set,
 * smaller categories are grouped into an "All other categories" slice.
 */
export function categoryBreakdown(state: AppState, monthKey: string, maxSlices = 0): CategorySlice[] {
  const entries = new Map<string, { amount: number; count: number }>();
  let totalExpenses = 0;
  for (const tx of state.transactions) {
    if (tx.type !== 'expense' || !tx.categoryId || monthKeyOf(tx.date) !== monthKey) continue;
    const entry = entries.get(tx.categoryId) ?? { amount: 0, count: 0 };
    entry.amount += tx.amount;
    entry.count += 1;
    entries.set(tx.categoryId, entry);
    if (categoryById(state, tx.categoryId)) totalExpenses += tx.amount;
  }

  const slices: CategorySlice[] = [];
  for (const [categoryId, entry] of entries) {
    const category = categoryById(state, categoryId);
    if (!category) continue;
    slices.push({
      category,
      amount: round(entry.amount),
      percent: totalExpenses > 0 ? (entry.amount / totalExpenses) * 100 : 0,
      count: entry.count,
    });
  }
  slices.sort((a, b) => b.amount - a.amount || a.category.name.localeCompare(b.category.name));

  if (maxSlices > 0 && slices.length > maxSlices) {
    const kept = slices.slice(0, maxSlices - 1);
    const rest = slices.slice(maxSlices - 1);
    const restAmount = round(rest.reduce((sum, slice) => sum + slice.amount, 0));
    const restCount = rest.reduce((sum, slice) => sum + slice.count, 0);
    const placeholder: Category = {
      id: 'slice-other',
      name: 'All other categories',
      kind: 'expense',
      icon: 'more-horizontal',
      color: '#b3ac9d',
      createdAt: '',
    };
    kept.push({
      category: placeholder,
      amount: restAmount,
      percent: totalExpenses > 0 ? (restAmount / totalExpenses) * 100 : 0,
      count: restCount,
    });
    return kept;
  }
  return slices;
}

/** Expense transactions that have no matching budget category in a month. */
export function unbudgetedSpending(state: AppState, monthKey: string): Transaction[] {
  const budgeted = new Set(state.budgets.map((budget) => budget.categoryId));
  return state.transactions.filter(
    (tx) => tx.type === 'expense' && monthKeyOf(tx.date) === monthKey && tx.categoryId && !budgeted.has(tx.categoryId),
  );
}

export function percentChange(current: number, previous: number): number {
  if (!previous) return current === 0 ? 0 : 100;
  return ((current - previous) / Math.abs(previous)) * 100;
}
