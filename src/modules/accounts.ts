import type { Account, AccountType, AppState, Transaction } from '../types';
import { accountColorForIndex } from '../data/seed';
import { store } from '../state/store';
import { monthEndISO, monthName, shiftMonthKey } from '../utils/date';
import { uid } from '../utils/dom';

export interface AccountInput {
  name: string;
  institution: string;
  type: AccountType;
  last4: string;
  openingBalance: number;
  color: string;
  creditLimit?: number;
}

export const ACCOUNT_TYPE_META: Record<AccountType, { label: string; icon: string; plural: string }> = {
  checking: { label: 'Checking', icon: 'landmark', plural: 'Checking accounts' },
  savings: { label: 'Savings', icon: 'piggy-bank', plural: 'Savings accounts' },
  credit: { label: 'Credit card', icon: 'credit-card', plural: 'Credit cards' },
  cash: { label: 'Cash', icon: 'banknote', plural: 'Cash accounts' },
  investment: { label: 'Investment', icon: 'trending-up', plural: 'Investments' },
};

export const ACCOUNT_COLOR_CHOICES = ['#2f6f5e', '#3e7ca6', '#c05f3c', '#b4862f', '#7a5fa6', '#b24a6e', '#4d7f8b'];

export function accountById(state: AppState, id: string | null | undefined): Account | undefined {
  if (!id) return undefined;
  return state.accounts.find((account) => account.id === id);
}

/** Signed balance impact of a single transaction on a single account. */
export function balanceDelta(accountId: string, tx: Transaction): number {
  if (tx.type === 'income') return tx.accountId === accountId ? tx.amount : 0;
  if (tx.type === 'expense') return tx.accountId === accountId ? -tx.amount : 0;
  let delta = 0;
  if (tx.accountId === accountId) delta -= tx.amount;
  if (tx.toAccountId === accountId) delta += tx.amount;
  return delta;
}

export function accountBalance(account: Account, transactions: Transaction[]): number {
  let balance = account.openingBalance;
  for (const tx of transactions) balance += balanceDelta(account.id, tx);
  return Math.round(balance * 100) / 100;
}

/** All account balances keyed by account id. */
export function accountBalances(state: AppState): Record<string, number> {
  const balances: Record<string, number> = {};
  for (const account of state.accounts) balances[account.id] = account.openingBalance;
  for (const tx of state.transactions) {
    if (tx.type === 'income') {
      balances[tx.accountId] = (balances[tx.accountId] ?? 0) + tx.amount;
    } else if (tx.type === 'expense') {
      balances[tx.accountId] = (balances[tx.accountId] ?? 0) - tx.amount;
    } else {
      balances[tx.accountId] = (balances[tx.accountId] ?? 0) - tx.amount;
      if (tx.toAccountId) balances[tx.toAccountId] = (balances[tx.toAccountId] ?? 0) + tx.amount;
    }
  }
  for (const id of Object.keys(balances)) balances[id] = Math.round(balances[id] * 100) / 100;
  return balances;
}

export function totalAssetsAndLiabilities(state: AppState): { assets: number; liabilities: number; netWorth: number } {
  const balances = accountBalances(state);
  let assets = 0;
  let liabilities = 0;
  for (const account of state.accounts) {
    const balance = balances[account.id] ?? 0;
    if (account.type === 'credit') {
      // Credit balances are normally negative (money owed).
      if (balance >= 0) assets += balance;
      else liabilities += -balance;
    } else if (balance >= 0) {
      assets += balance;
    } else {
      liabilities += -balance;
    }
  }
  return {
    assets: Math.round(assets * 100) / 100,
    liabilities: Math.round(liabilities * 100) / 100,
    netWorth: Math.round((assets - liabilities) * 100) / 100,
  };
}

export function totalNetWorth(state: AppState): number {
  return totalAssetsAndLiabilities(state).netWorth;
}

/** Number of transactions and recurring items that reference an account. */
export function accountUsage(state: AppState, accountId: string): { transactions: number; recurring: number } {
  return {
    transactions: state.transactions.filter((tx) => tx.accountId === accountId || tx.toAccountId === accountId).length,
    recurring: state.recurring.filter((item) => item.accountId === accountId).length,
  };
}

/** Month-end balances for the months ending at `endMonth` (oldest first). */
export function accountHistory(
  state: AppState,
  accountId: string,
  endMonth: string,
  months = 6,
): Array<{ month: string; label: string; value: number }> {
  const account = accountById(state, accountId);
  if (!account) return [];
  const points: Array<{ month: string; label: string; value: number }> = [];
  for (let offset = months - 1; offset >= 0; offset -= 1) {
    const month = shiftMonthKey(endMonth, -offset);
    const end = monthEndISO(month);
    let balance = account.openingBalance;
    for (const tx of state.transactions) {
      if (tx.date <= end) balance += balanceDelta(accountId, tx);
    }
    points.push({ month, label: monthName(month, false), value: Math.round(balance * 100) / 100 });
  }
  return points;
}

export function normalizeAccountInput(input: AccountInput, state: AppState, editingId?: string): AccountInput {
  const name = input.name.trim();
  if (name.length < 2) throw new Error('Give the account a name with at least 2 characters.');
  if (name.length > 40) throw new Error('Account names should be 40 characters or fewer.');
  const duplicate = state.accounts.some(
    (account) => account.id !== editingId && account.name.toLowerCase() === name.toLowerCase(),
  );
  if (duplicate) throw new Error('You already have an account with that name.');
  if (!Number.isFinite(input.openingBalance)) throw new Error('Enter a valid opening balance.');
  if (Math.abs(input.openingBalance) > 1_000_000_000) throw new Error('That opening balance is too large.');

  const cleaned: AccountInput = {
    name,
    institution: input.institution.trim().slice(0, 40) || 'Personal',
    type: input.type,
    last4: input.last4.replace(/\D/g, '').slice(0, 4) || '—',
    openingBalance: Math.round(input.openingBalance * 100) / 100,
    color: /^#[0-9a-f]{6}$/i.test(input.color) ? input.color : ACCOUNT_COLOR_CHOICES[0],
  };
  if (input.type === 'credit') {
    const limit = input.creditLimit ?? 0;
    if (!Number.isFinite(limit) || limit < 0) throw new Error('Enter a valid credit limit.');
    if (limit > 0) cleaned.creditLimit = Math.round(limit * 100) / 100;
  }
  return cleaned;
}

export function defaultAccountColor(state: AppState): string {
  return accountColorForIndex(state.accounts.length);
}

export function addAccount(input: AccountInput): Account {
  const clean = normalizeAccountInput(input, store.getState());
  const account: Account = {
    ...clean,
    id: uid('acc'),
    createdAt: new Date().toISOString(),
  };
  store.commit((draft) => {
    draft.accounts.push(account);
  }, `${account.name} added.`);
  return account;
}

export function updateAccount(id: string, input: AccountInput): void {
  const clean = normalizeAccountInput(input, store.getState(), id);
  store.commit((draft) => {
    const index = draft.accounts.findIndex((account) => account.id === id);
    if (index === -1) throw new Error('Account not found.');
    const next: Account = { ...draft.accounts[index], ...clean };
    if (clean.creditLimit === undefined) delete next.creditLimit;
    draft.accounts[index] = next;
  }, 'Account updated.');
}

export function deleteAccount(id: string): void {
  const state = store.getState();
  const account = accountById(state, id);
  if (!account) throw new Error('Account not found.');
  if (state.accounts.length <= 1) throw new Error('Keep at least one account — edit this one instead.');
  store.commit((draft) => {
    draft.accounts = draft.accounts.filter((item) => item.id !== id);
    draft.transactions = draft.transactions.filter((tx) => tx.accountId !== id && tx.toAccountId !== id);
    draft.recurring = draft.recurring.filter((item) => item.accountId !== id);
  }, `${account.name} removed.`);
}
