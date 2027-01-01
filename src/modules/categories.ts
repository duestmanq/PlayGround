import type { AppState, Category, CategoryKind } from '../types';
import { FALLBACK_EXPENSE_CATEGORY_ID, FALLBACK_INCOME_CATEGORY_ID } from '../data/seed';
import { store } from '../state/store';
import { uid } from '../utils/dom';
import { CATEGORY_ICON_CHOICES, isIconName } from './icons';

export interface CategoryInput {
  name: string;
  kind: CategoryKind;
  icon: string;
  color: string;
}

export const CATEGORY_COLOR_CHOICES = [
  '#3f6f5f',
  '#6f9b5f',
  '#e27147',
  '#5c83a2',
  '#b26686',
  '#d3a13c',
  '#8d7bb5',
  '#cf6b72',
  '#3f9a8a',
  '#62a6bf',
  '#2f7d61',
  '#8f968d',
];

export function categoryById(state: AppState, id: string | null | undefined): Category | undefined {
  if (!id) return undefined;
  return state.categories.find((category) => category.id === id);
}

export function categoriesByKind(state: AppState, kind: CategoryKind): Category[] {
  return state.categories.filter((category) => category.kind === kind);
}

export function fallbackCategoryId(kind: CategoryKind): string {
  return kind === 'income' ? FALLBACK_INCOME_CATEGORY_ID : FALLBACK_EXPENSE_CATEGORY_ID;
}

export function fallbackCategory(state: AppState, kind: CategoryKind): Category | undefined {
  const preferred = categoryById(state, fallbackCategoryId(kind));
  if (preferred && preferred.kind === kind) return preferred;
  return state.categories.find((category) => category.kind === kind && category.locked);
}

/** How many transactions and recurring payments use a category. */
export function categoryUsage(state: AppState, categoryId: string): { transactions: number; recurring: number } {
  return {
    transactions: state.transactions.filter((tx) => tx.categoryId === categoryId).length,
    recurring: state.recurring.filter((item) => item.categoryId === categoryId).length,
  };
}

function normalizeCategoryInput(input: CategoryInput, state: AppState, editingId?: string): CategoryInput {
  const name = input.name.trim();
  if (name.length < 2) throw new Error('Category names need at least 2 characters.');
  if (name.length > 30) throw new Error('Keep category names under 30 characters.');
  const duplicate = state.categories.some(
    (category) =>
      category.id !== editingId &&
      category.kind === input.kind &&
      category.name.toLowerCase() === name.toLowerCase(),
  );
  if (duplicate) throw new Error(`You already have a ${input.kind} category called “${name}”.`);
  if (input.kind !== 'expense' && input.kind !== 'income') throw new Error('Choose expense or income.');
  return {
    name,
    kind: input.kind,
    icon: isIconName(input.icon) && CATEGORY_ICON_CHOICES.includes(input.icon) ? input.icon : 'more-horizontal',
    color: /^#[0-9a-f]{6}$/i.test(input.color) ? input.color : CATEGORY_COLOR_CHOICES[0],
  };
}

export function addCategory(input: CategoryInput): Category {
  const clean = normalizeCategoryInput(input, store.getState());
  const category: Category = {
    ...clean,
    id: uid('cat'),
    createdAt: new Date().toISOString(),
  };
  store.commit((draft) => {
    draft.categories.push(category);
  }, `${category.name} category added.`);
  return category;
}

export function updateCategory(id: string, input: CategoryInput): void {
  const state = store.getState();
  const existing = categoryById(state, id);
  if (!existing) throw new Error('Category not found.');
  const clean = normalizeCategoryInput(input, state, id);
  const usage = categoryUsage(state, id);
  if (existing.kind !== clean.kind && usage.transactions + usage.recurring > 0) {
    throw new Error('This category is in use. Move its transactions before changing its type.');
  }
  store.commit((draft) => {
    const index = draft.categories.findIndex((category) => category.id === id);
    if (index === -1) return;
    draft.categories[index] = { ...draft.categories[index], ...clean };
  }, 'Category updated.');
}

/**
 * Delete a custom category. Its transactions and recurring payments move to
 * the built-in fallback of the same kind, and its budget is removed.
 */
export function deleteCategory(id: string): void {
  const state = store.getState();
  const existing = categoryById(state, id);
  if (!existing) throw new Error('Category not found.');
  if (existing.locked) throw new Error('Built-in fallback categories cannot be deleted.');
  const fallback = fallbackCategory(state, existing.kind);
  if (!fallback || fallback.id === id) throw new Error('No fallback category is available.');
  store.commit((draft) => {
    draft.categories = draft.categories.filter((category) => category.id !== id);
    draft.budgets = draft.budgets.filter((budget) => budget.categoryId !== id);
    draft.transactions = draft.transactions.map((tx) =>
      tx.categoryId === id ? { ...tx, categoryId: fallback.id } : tx,
    );
    draft.recurring = draft.recurring.map((item) =>
      item.categoryId === id ? { ...item, categoryId: fallback.id } : item,
    );
  }, `${existing.name} removed. Its activity moved to ${fallback.name}.`);
}
