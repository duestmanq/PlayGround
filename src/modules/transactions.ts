import type { AppState, Transaction, TxType } from '../types';
import { store } from '../state/store';
import { isValidISODate } from '../utils/date';
import { uid } from '../utils/dom';
import { accountById } from './accounts';
import { categoryById } from './categories';

export interface TransactionInput {
  date: string;
  merchant: string;
  note: string;
  amount: number;
  type: TxType;
  categoryId: string | null;
  accountId: string;
  toAccountId?: string | null;
}

export const TX_TYPE_LABEL: Record<TxType, string> = {
  expense: 'Expense',
  income: 'Income',
  transfer: 'Transfer',
};

export function normalizeTransactionInput(
  input: TransactionInput,
  state: AppState,
  _editingId?: string,
): TransactionInput {
  const date = input.date.trim();
  if (!isValidISODate(date)) throw new Error('Choose a valid date.');
  const merchant = input.merchant.trim();
  if (merchant.length < 2) throw new Error('Add a name or merchant for this transaction.');
  if (merchant.length > 80) throw new Error('Keep the name under 80 characters.');
  if (!Number.isFinite(input.amount) || input.amount <= 0) throw new Error('Enter an amount greater than zero.');
  if (input.amount > 1_000_000_000) throw new Error('That amount is too large.');
  if (!['expense', 'income', 'transfer'].includes(input.type)) throw new Error('Choose a transaction type.');
  if (!accountById(state, input.accountId)) throw new Error('Choose an account.');

  const base = {
    date,
    merchant,
    note: input.note.trim().slice(0, 240),
    amount: Math.round(input.amount * 100) / 100,
    type: input.type,
    accountId: input.accountId,
  };

  if (input.type === 'transfer') {
    const toAccountId = input.toAccountId ?? '';
    if (!toAccountId) throw new Error('Choose a destination account for the transfer.');
    if (!accountById(state, toAccountId)) throw new Error('The destination account could not be found.');
    if (toAccountId === input.accountId) throw new Error('Choose two different accounts for a transfer.');
    return { ...base, categoryId: null, toAccountId };
  }

  const category = categoryById(state, input.categoryId);
  if (!category) throw new Error('Choose a category.');
  if (category.kind !== input.type) {
    throw new Error(`${input.type === 'expense' ? 'Expense' : 'Income'} transactions need a matching category.`);
  }
  return { ...base, categoryId: category.id, toAccountId: null };
}

export function addTransaction(
  input: TransactionInput,
  options: { recurringId?: string; message?: string } = {},
): Transaction {
  const clean = normalizeTransactionInput(input, store.getState());
  const tx: Transaction = {
    ...clean,
    toAccountId: clean.toAccountId ?? null,
    id: uid('tx'),
    recurringId: options.recurringId ?? null,
    createdAt: new Date().toISOString(),
  };
  store.commit((draft) => {
    draft.transactions.push(tx);
  }, options.message ?? 'Transaction added.');
  return tx;
}

export function updateTransaction(id: string, input: TransactionInput): void {
  const state = store.getState();
  const existing = state.transactions.find((tx) => tx.id === id);
  if (!existing) throw new Error('Transaction not found.');
  const clean = normalizeTransactionInput(input, state, id);
  store.commit((draft) => {
    const index = draft.transactions.findIndex((tx) => tx.id === id);
    if (index === -1) return;
    draft.transactions[index] = {
      ...draft.transactions[index],
      ...clean,
      toAccountId: clean.toAccountId ?? null,
    };
  }, 'Transaction updated.');
}

export function deleteTransaction(id: string): void {
  const state = store.getState();
  const existing = state.transactions.find((tx) => tx.id === id);
  if (!existing) throw new Error('Transaction not found.');
  store.commit((draft) => {
    draft.transactions = draft.transactions.filter((tx) => tx.id !== id);
  }, 'Transaction deleted.');
}

/** Newest first, with a stable tie-breaker. */
export function sortTransactionsByDate(transactions: Transaction[]): Transaction[] {
  return [...transactions].sort(
    (a, b) => b.date.localeCompare(a.date) || (b.createdAt ?? '').localeCompare(a.createdAt ?? '') || b.id.localeCompare(a.id),
  );
}

export function transactionTypeLabel(type: TxType): string {
  return TX_TYPE_LABEL[type];
}
