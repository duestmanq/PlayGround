import type { AppState, Budget, Category } from '../types';
import { store } from '../state/store';
import { monthKeyOf } from '../utils/date';
import { uid } from '../utils/dom';
import { categoryById } from './categories';

export interface BudgetProgressItem {
  category: Category;
  limit: number;
  spent: number;
  remaining: number;
  /** 0–∞; can exceed 100 when over budget. */
  percent: number;
  over: boolean;
  budgetId: string;
  transactionCount: number;
}

export interface BudgetSummary {
  items: BudgetProgressItem[];
  unbudgeted: BudgetProgressItem[];
  totalBudget: number;
  totalSpent: number;
  totalRemaining: number;
  percent: number;
  overCount: number;
}

export function budgetForCategory(state: AppState, categoryId: string): Budget | undefined {
  return state.budgets.find((budget) => budget.categoryId === categoryId);
}

/** Budget limits repeat monthly; this returns the limits currently configured. */
export function monthlyBudgetTotal(state: AppState): number {
  return Math.round(state.budgets.reduce((sum, budget) => sum + budget.limit, 0) * 100) / 100;
}

export function budgetSummary(state: AppState, monthKey: string): BudgetSummary {
  const spentByCategory = new Map<string, { amount: number; count: number }>();
  for (const tx of state.transactions) {
    if (tx.type !== 'expense' || !tx.categoryId || monthKeyOf(tx.date) !== monthKey) continue;
    const entry = spentByCategory.get(tx.categoryId) ?? { amount: 0, count: 0 };
    entry.amount = Math.round((entry.amount + tx.amount) * 100) / 100;
    entry.count += 1;
    spentByCategory.set(tx.categoryId, entry);
  }

  const items: BudgetProgressItem[] = [];
  const unbudgeted: BudgetProgressItem[] = [];
  const budgetedCategoryIds = new Set(state.budgets.map((budget) => budget.categoryId));

  for (const budget of state.budgets) {
    const category = categoryById(state, budget.categoryId);
    if (!category || category.kind !== 'expense' || budget.limit <= 0) continue;
    const spend = spentByCategory.get(category.id) ?? { amount: 0, count: 0 };
    const remaining = Math.round((budget.limit - spend.amount) * 100) / 100;
    items.push({
      category,
      limit: budget.limit,
      spent: spend.amount,
      remaining,
      percent: (spend.amount / budget.limit) * 100,
      over: spend.amount > budget.limit + 0.004,
      budgetId: budget.id,
      transactionCount: spend.count,
    });
  }

  for (const category of state.categories) {
    if (category.kind !== 'expense' || budgetedCategoryIds.has(category.id)) continue;
    const spend = spentByCategory.get(category.id);
    if (!spend || spend.amount <= 0) continue;
    unbudgeted.push({
      category,
      limit: 0,
      spent: spend.amount,
      remaining: 0,
      percent: 100,
      over: false,
      budgetId: '',
      transactionCount: spend.count,
    });
  }

  items.sort((a, b) => Number(b.over) - Number(a.over) || b.percent - a.percent || b.limit - a.limit);
  unbudgeted.sort((a, b) => b.spent - a.spent);

  const totalBudget = Math.round(items.reduce((sum, item) => sum + item.limit, 0) * 100) / 100;
  const totalSpent = Math.round(items.reduce((sum, item) => sum + item.spent, 0) * 100) / 100;
  return {
    items,
    unbudgeted,
    totalBudget,
    totalSpent,
    totalRemaining: Math.round((totalBudget - totalSpent) * 100) / 100,
    percent: totalBudget > 0 ? (totalSpent / totalBudget) * 100 : 0,
    overCount: items.filter((item) => item.over).length,
  };
}

export function setBudget(categoryId: string, limit: number): void {
  const state = store.getState();
  const category = categoryById(state, categoryId);
  if (!category) throw new Error('Choose a category for this budget.');
  if (category.kind !== 'expense') throw new Error('Budgets can only be set for expense categories.');
  if (!Number.isFinite(limit) || limit <= 0) throw new Error('Enter a monthly limit greater than zero.');
  if (limit > 1_000_000_000) throw new Error('That budget limit is too large.');
  const rounded = Math.round(limit * 100) / 100;
  const existing = budgetForCategory(state, categoryId);
  store.commit(
    (draft) => {
      const found = draft.budgets.find((budget) => budget.categoryId === categoryId);
      if (found) {
        found.limit = rounded;
      } else {
        draft.budgets.push({ id: uid('budget'), categoryId, limit: rounded });
      }
    },
    existing ? `Budget for ${category.name} updated.` : `Budget for ${category.name} added.`,
  );
}

export function removeBudget(categoryId: string): void {
  const state = store.getState();
  const category = categoryById(state, categoryId);
  if (!category) throw new Error('Budget not found.');
  if (!budgetForCategory(state, categoryId)) throw new Error('That category has no budget.');
  store.commit((draft) => {
    draft.budgets = draft.budgets.filter((budget) => budget.categoryId !== categoryId);
  }, `Budget for ${category.name} removed.`);
}

/** Categories without a budget that can be picked when adding one. */
export function availableBudgetCategories(state: AppState): Category[] {
  const budgeted = new Set(state.budgets.map((budget) => budget.categoryId));
  return state.categories.filter((category) => category.kind === 'expense' && !budgeted.has(category.id));
}
