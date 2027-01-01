import type {
  Account,
  AccountType,
  AccentTheme,
  AppState,
  Budget,
  Category,
  CurrencyCode,
  RecurringFrequency,
  RecurringPayment,
  Settings,
  ThemeMode,
  Transaction,
  TxType,
} from '../types';
import { createSeedState, FALLBACK_EXPENSE_CATEGORY_ID, FALLBACK_INCOME_CATEGORY_ID } from '../data/seed';
import { isValidISODate } from '../utils/date';

export const STORAGE_KEY = 'tally.finance.state.v1';
export const STATE_VERSION = 1;

const ACCOUNT_TYPES: AccountType[] = ['checking', 'savings', 'credit', 'cash', 'investment'];
const TX_TYPES: TxType[] = ['expense', 'income', 'transfer'];
const FREQUENCIES: RecurringFrequency[] = ['weekly', 'monthly', 'yearly'];
const THEMES: ThemeMode[] = ['light', 'dark', 'system'];
const ACCENTS: AccentTheme[] = ['persimmon', 'berry', 'ocean', 'gold'];
const CURRENCIES: CurrencyCode[] = ['USD', 'EUR', 'GBP', 'CAD', 'AUD', 'JPY', 'INR'];

let lastSavedAt: number | null = null;
let storageOkay = true;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function text(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

function numeric(value: unknown, fallback = 0): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function hexColor(value: unknown, fallback: string): string {
  return typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value) ? value : fallback;
}

function oneOf<T extends string>(value: unknown, options: readonly T[], fallback: T): T {
  return typeof value === 'string' && (options as readonly string[]).includes(value) ? (value as T) : fallback;
}

/**
 * Validate and normalize untrusted data (localStorage or an imported backup).
 * Throws a friendly Error when the shape is fundamentally wrong.
 */
export function normalizeState(raw: unknown): AppState {
  if (!isRecord(raw)) throw new Error('This file does not contain Tally data.');
  const required = ['accounts', 'categories', 'transactions', 'budgets', 'recurring'] as const;
  for (const key of required) {
    if (!Array.isArray(raw[key])) throw new Error(`This file is missing its "${key}" list.`);
  }
  if (!isRecord(raw.settings)) throw new Error('This file is missing its settings.');

  const accounts: Account[] = (raw.accounts as unknown[]).map((entry, index) => {
    if (!isRecord(entry) || typeof entry.id !== 'string' || typeof entry.name !== 'string') {
      throw new Error(`Account #${index + 1} is invalid.`);
    }
    const type = oneOf(entry.type, ACCOUNT_TYPES, 'checking');
    const account: Account = {
      id: entry.id,
      name: entry.name.slice(0, 60),
      institution: text(entry.institution, 'Personal').slice(0, 60),
      type,
      last4: text(entry.last4, '—').slice(0, 4) || '—',
      openingBalance: numeric(entry.openingBalance, 0),
      color: hexColor(entry.color, '#2f6f5e'),
      createdAt: text(entry.createdAt, new Date().toISOString()),
    };
    if (type === 'credit') {
      const limit = numeric(entry.creditLimit, 0);
      if (limit > 0) account.creditLimit = limit;
    }
    return account;
  });
  if (accounts.length === 0) throw new Error('A backup needs at least one account.');

  const categories: Category[] = (raw.categories as unknown[]).map((entry, index) => {
    if (!isRecord(entry) || typeof entry.id !== 'string' || typeof entry.name !== 'string') {
      throw new Error(`Category #${index + 1} is invalid.`);
    }
    const category: Category = {
      id: entry.id,
      name: entry.name.slice(0, 40),
      kind: entry.kind === 'income' ? 'income' : 'expense',
      icon: text(entry.icon, 'tag'),
      color: hexColor(entry.color, '#8f968d'),
      createdAt: text(entry.createdAt, new Date().toISOString()),
    };
    if (entry.locked === true || category.id === FALLBACK_EXPENSE_CATEGORY_ID || category.id === FALLBACK_INCOME_CATEGORY_ID) {
      category.locked = true;
    }
    return category;
  });
  if (!categories.some((c) => c.kind === 'expense') || !categories.some((c) => c.kind === 'income')) {
    throw new Error('A backup needs at least one expense and one income category.');
  }

  const transactions: Transaction[] = (raw.transactions as unknown[]).map((entry, index) => {
    if (!isRecord(entry)) throw new Error(`Transaction #${index + 1} is invalid.`);
    const date = text(entry.date);
    const type = oneOf(entry.type, TX_TYPES, 'expense');
    const amount = numeric(entry.amount, NaN);
    if (!isValidISODate(date) || typeof entry.merchant !== 'string' || !Number.isFinite(amount) || amount < 0) {
      throw new Error(`Transaction #${index + 1} has invalid details.`);
    }
    const tx: Transaction = {
      id: text(entry.id, `tx-${index}`),
      date,
      merchant: entry.merchant.slice(0, 100),
      note: text(entry.note).slice(0, 240),
      amount: Math.round(amount * 100) / 100,
      type,
      categoryId: typeof entry.categoryId === 'string' && entry.categoryId ? entry.categoryId : null,
      accountId: text(entry.accountId, accounts[0].id),
      toAccountId: typeof entry.toAccountId === 'string' && entry.toAccountId ? entry.toAccountId : null,
      createdAt: text(entry.createdAt, new Date().toISOString()),
    };
    if (typeof entry.recurringId === 'string' && entry.recurringId) tx.recurringId = entry.recurringId;
    return tx;
  });

  const budgets: Budget[] = (raw.budgets as unknown[]).map((entry, index) => {
    if (!isRecord(entry) || typeof entry.categoryId !== 'string') {
      throw new Error(`Budget #${index + 1} is invalid.`);
    }
    const limit = numeric(entry.limit, NaN);
    if (!Number.isFinite(limit) || limit <= 0) throw new Error(`Budget #${index + 1} needs a positive limit.`);
    return {
      id: text(entry.id, `budget-${entry.categoryId}`),
      categoryId: entry.categoryId,
      limit: Math.round(limit * 100) / 100,
    };
  });

  const recurring: RecurringPayment[] = (raw.recurring as unknown[]).map((entry, index) => {
    if (!isRecord(entry) || typeof entry.id !== 'string' || typeof entry.name !== 'string') {
      throw new Error(`Recurring payment #${index + 1} is invalid.`);
    }
    const amount = numeric(entry.amount, NaN);
    const nextDue = text(entry.nextDue);
    if (!Number.isFinite(amount) || amount <= 0 || !isValidISODate(nextDue)) {
      throw new Error(`Recurring payment #${index + 1} has invalid details.`);
    }
    return {
      id: entry.id,
      name: entry.name.slice(0, 80),
      amount,
      type: entry.type === 'income' ? 'income' : 'expense',
      categoryId: text(entry.categoryId),
      accountId: text(entry.accountId, accounts[0].id),
      frequency: oneOf(entry.frequency, FREQUENCIES, 'monthly'),
      nextDue,
      note: text(entry.note).slice(0, 200),
      paused: entry.paused === true,
      createdAt: text(entry.createdAt, new Date().toISOString()),
    };
  });

  const rawSettings = raw.settings;
  const settings: Settings = {
    name: text(rawSettings.name, 'Alex Morgan').trim().slice(0, 50) || 'Alex Morgan',
    currency: oneOf(rawSettings.currency, CURRENCIES, 'USD'),
    theme: oneOf(rawSettings.theme, THEMES, 'light'),
    accent: oneOf(rawSettings.accent, ACCENTS, 'persimmon'),
  };

  return { version: STATE_VERSION, accounts, categories, transactions, budgets, recurring, settings };
}

export interface LoadResult {
  state: AppState;
  loadedFromStorage: boolean;
}

export function loadStateFromStorage(): LoadResult {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      const state = normalizeState(parsed);
      lastSavedAt = Date.now();
      storageOkay = true;
      return { state, loadedFromStorage: true };
    }
  } catch (error) {
    console.warn('Could not read saved Tally data; starting from demo data.', error);
  }
  return { state: createSeedState(), loadedFromStorage: false };
}

export function saveStateToStorage(state: AppState): boolean {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    lastSavedAt = Date.now();
    storageOkay = true;
    return true;
  } catch (error) {
    console.warn('Could not save Tally data to localStorage.', error);
    storageOkay = false;
    return false;
  }
}

export function getLastSavedAt(): number | null {
  return lastSavedAt;
}

export function isStorageAvailable(): boolean {
  return storageOkay;
}

export function demoState(): AppState {
  return createSeedState();
}
