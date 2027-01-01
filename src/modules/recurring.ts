import type { AppState, RecurringFrequency, RecurringPayment } from '../types';
import { store } from '../state/store';
import { addDays, addMonthsISO, daysUntil, formatDateMedium, isValidISODate, todayISO } from '../utils/date';
import { uid } from '../utils/dom';
import { accountById } from './accounts';
import { categoryById } from './categories';
import { normalizeTransactionInput } from './transactions';

export interface RecurringInput {
  name: string;
  amount: number;
  type: 'expense' | 'income';
  categoryId: string;
  accountId: string;
  frequency: RecurringFrequency;
  nextDue: string;
  note: string;
}

export interface RecurringSummary {
  monthlyExpenses: number;
  monthlyIncome: number;
  dueNext30: number;
  activeCount: number;
  pausedCount: number;
}

export const FREQUENCY_META: Record<RecurringFrequency, { label: string; perYear: number }> = {
  weekly: { label: 'Weekly', perYear: 52 },
  monthly: { label: 'Monthly', perYear: 12 },
  yearly: { label: 'Yearly', perYear: 1 },
};

export function monthlyEquivalent(item: Pick<RecurringPayment, 'amount' | 'frequency'>): number {
  return (item.amount * FREQUENCY_META[item.frequency].perYear) / 12;
}

export function advanceDueDate(iso: string, frequency: RecurringFrequency): string {
  if (frequency === 'weekly') return addDays(iso, 7);
  if (frequency === 'yearly') return addMonthsISO(iso, 12);
  return addMonthsISO(iso, 1);
}

function normalizeRecurringInput(input: RecurringInput, state: AppState): RecurringInput {
  const name = input.name.trim();
  if (name.length < 2) throw new Error('Give this recurring payment a name.');
  if (name.length > 60) throw new Error('Keep the name under 60 characters.');
  if (!Number.isFinite(input.amount) || input.amount <= 0) throw new Error('Enter an amount greater than zero.');
  if (input.amount > 1_000_000_000) throw new Error('That amount is too large.');
  if (input.type !== 'expense' && input.type !== 'income') throw new Error('Choose expense or income.');
  const category = categoryById(state, input.categoryId);
  if (!category) throw new Error('Choose a category.');
  if (category.kind !== input.type) throw new Error('Pick a category that matches the payment type.');
  if (!accountById(state, input.accountId)) throw new Error('Choose an account.');
  if (!(input.frequency in FREQUENCY_META)) throw new Error('Choose how often this repeats.');
  if (!isValidISODate(input.nextDue)) throw new Error('Choose a valid next due date.');
  return {
    name,
    amount: Math.round(input.amount * 100) / 100,
    type: input.type,
    categoryId: category.id,
    accountId: input.accountId,
    frequency: input.frequency,
    nextDue: input.nextDue,
    note: input.note.trim().slice(0, 200),
  };
}

export function addRecurring(input: RecurringInput): RecurringPayment {
  const clean = normalizeRecurringInput(input, store.getState());
  const item: RecurringPayment = { ...clean, id: uid('rec'), paused: false, createdAt: new Date().toISOString() };
  store.commit((draft) => {
    draft.recurring.push(item);
  }, `${item.name} scheduled.`);
  return item;
}

export function updateRecurring(id: string, input: RecurringInput): void {
  const state = store.getState();
  const existing = state.recurring.find((item) => item.id === id);
  if (!existing) throw new Error('Recurring payment not found.');
  const clean = normalizeRecurringInput(input, state);
  store.commit((draft) => {
    const index = draft.recurring.findIndex((item) => item.id === id);
    if (index === -1) return;
    draft.recurring[index] = { ...draft.recurring[index], ...clean };
  }, `${clean.name} updated.`);
}

export function deleteRecurring(id: string): void {
  const state = store.getState();
  const existing = state.recurring.find((item) => item.id === id);
  if (!existing) throw new Error('Recurring payment not found.');
  store.commit((draft) => {
    draft.recurring = draft.recurring.filter((item) => item.id !== id);
  }, `${existing.name} removed from recurring.`);
}

export function toggleRecurringPaused(id: string): void {
  const state = store.getState();
  const existing = state.recurring.find((item) => item.id === id);
  if (!existing) throw new Error('Recurring payment not found.');
  const willPause = !existing.paused;
  store.commit((draft) => {
    const found = draft.recurring.find((item) => item.id === id);
    if (found) found.paused = willPause;
  }, willPause ? `${existing.name} paused.` : `${existing.name} resumed.`);
}

/**
 * Log a recurring item as a transaction dated today, then roll its next due
 * date forward until it lands in the future.
 */
export function markRecurringPaid(id: string, paidDate: string = todayISO()): string {
  const state = store.getState();
  const item = state.recurring.find((entry) => entry.id === id);
  if (!item) throw new Error('Recurring payment not found.');
  if (item.paused) throw new Error('Resume this payment before marking it paid.');

  const clean = normalizeTransactionInput(
    {
      date: paidDate,
      merchant: item.name,
      note: item.note ? `Recurring · ${item.note}` : 'Recurring payment',
      amount: item.amount,
      type: item.type,
      categoryId: item.categoryId,
      accountId: item.accountId,
      toAccountId: null,
    },
    state,
  );

  let nextDue = item.nextDue;
  let guard = 0;
  do {
    nextDue = advanceDueDate(nextDue, item.frequency);
    guard += 1;
  } while (nextDue <= paidDate && guard < 600);

  store.commit((draft) => {
    draft.transactions.push({
      ...clean,
      toAccountId: null,
      id: uid('tx'),
      recurringId: item.id,
      createdAt: new Date().toISOString(),
    });
    const found = draft.recurring.find((entry) => entry.id === id);
    if (found) found.nextDue = nextDue;
  }, `${item.name} marked paid — next due ${formatDateMedium(nextDue)}.`);
  return nextDue;
}

export function recurringSummary(state: AppState, today: string = todayISO()): RecurringSummary {
  let monthlyExpenses = 0;
  let monthlyIncome = 0;
  let dueNext30 = 0;
  let activeCount = 0;
  let pausedCount = 0;
  for (const item of state.recurring) {
    if (item.paused) {
      pausedCount += 1;
      continue;
    }
    activeCount += 1;
    if (item.type === 'expense') monthlyExpenses += monthlyEquivalent(item);
    else monthlyIncome += monthlyEquivalent(item);
    const days = daysUntil(item.nextDue, today);
    if (item.type === 'expense' && days <= 30) dueNext30 += item.amount;
  }
  return {
    monthlyExpenses: Math.round(monthlyExpenses * 100) / 100,
    monthlyIncome: Math.round(monthlyIncome * 100) / 100,
    dueNext30: Math.round(dueNext30 * 100) / 100,
    activeCount,
    pausedCount,
  };
}

export function sortedRecurring(state: AppState): RecurringPayment[] {
  return [...state.recurring].sort(
    (a, b) => Number(Boolean(a.paused)) - Number(Boolean(b.paused)) || a.nextDue.localeCompare(b.nextDue),
  );
}

/** Active expense items due within the next 30 days, soonest first. */
export function upcomingBills(state: AppState, limit = 4, today: string = todayISO()): RecurringPayment[] {
  return state.recurring
    .filter((item) => !item.paused && item.type === 'expense' && daysUntil(item.nextDue, today) <= 30)
    .sort((a, b) => a.nextDue.localeCompare(b.nextDue))
    .slice(0, limit);
}

export function recurringItemStatus(item: RecurringPayment, today: string = todayISO()): 'paused' | 'overdue' | 'soon' | 'upcoming' {
  if (item.paused) return 'paused';
  const days = daysUntil(item.nextDue, today);
  if (days < 0) return 'overdue';
  if (days <= 7) return 'soon';
  return 'upcoming';
}
