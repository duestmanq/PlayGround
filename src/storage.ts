import type { FinanceState } from './types';

const KEY = 'pennywise-state-v1';
const seed: FinanceState = {
  accounts: [
    { id: 'checking', name: 'Everyday checking', type: 'Checking account', balance: 8420.55, last4: '4829', color: '#255e4b' },
    { id: 'savings', name: 'Rainy day savings', type: 'Savings account', balance: 12500, last4: '1092', color: '#d8a66a' },
    { id: 'visa', name: 'Visa credit card', type: 'Credit card', balance: -1248.35, last4: '8831', color: '#7185a3' }
  ],
  transactions: [
    { id: 't1', name: 'Whole Foods Market', merchant: 'Whole Foods Market', category: 'Groceries', date: '2025-05-24', amount: 86.42, kind: 'expense', accountId: 'checking', icon: '🥑' },
    { id: 't2', name: 'Monthly salary', merchant: 'Northstar Studio', category: 'Income', date: '2025-05-23', amount: 4250, kind: 'income', accountId: 'checking', icon: '↗' },
    { id: 't3', name: 'Blue Bottle Coffee', merchant: 'Blue Bottle Coffee', category: 'Dining', date: '2025-05-22', amount: 8.75, kind: 'expense', accountId: 'visa', icon: '☕' },
    { id: 't4', name: 'Spotify Premium', merchant: 'Spotify', category: 'Subscriptions', date: '2025-05-21', amount: 10.99, kind: 'expense', accountId: 'visa', icon: '♫' },
    { id: 't5', name: 'Uber ride', merchant: 'Uber', category: 'Transport', date: '2025-05-20', amount: 18.5, kind: 'expense', accountId: 'visa', icon: '↗' },
    { id: 't6', name: 'Sunday farmers market', merchant: 'Farmers market', category: 'Groceries', date: '2025-05-18', amount: 42.8, kind: 'expense', accountId: 'checking', icon: '🥕' },
    { id: 't7', name: 'Dinner at Lilia', merchant: 'Lilia', category: 'Dining', date: '2025-05-17', amount: 72.16, kind: 'expense', accountId: 'visa', icon: '🍝' },
    { id: 't8', name: 'Electricity bill', merchant: 'Con Edison', category: 'Bills', date: '2025-05-16', amount: 64.2, kind: 'expense', accountId: 'checking', icon: '⚡' },
    { id: 't9', name: 'Freelance project', merchant: 'Acme Co.', category: 'Income', date: '2025-05-14', amount: 850, kind: 'income', accountId: 'checking', icon: '↗' },
    { id: 't10', name: 'Bookshop', merchant: 'McNally Jackson', category: 'Shopping', date: '2025-05-12', amount: 31.95, kind: 'expense', accountId: 'visa', icon: '📚' }
  ],
  budgets: [
    { category: 'Groceries', limit: 600, spent: 384, color: '#426c59', icon: '🥑' },
    { category: 'Dining out', limit: 300, spent: 218, color: '#d59b60', icon: '🍽️' },
    { category: 'Transport', limit: 180, spent: 96, color: '#7487a2', icon: '🚇' },
    { category: 'Shopping', limit: 250, spent: 172, color: '#c98277', icon: '✳️' }
  ],
  recurring: [
    { id: 'r1', name: 'Rent', category: 'Home', amount: 1850, cadence: 'Monthly', nextDate: '2025-06-01', icon: '⌂' },
    { id: 'r2', name: 'Spotify Premium', category: 'Subscription', amount: 10.99, cadence: 'Monthly', nextDate: '2025-06-03', icon: '♫' },
    { id: 'r3', name: 'Internet', category: 'Utilities', amount: 65, cadence: 'Monthly', nextDate: '2025-06-08', icon: '⌁' }
  ]
};

function freshSeed(): FinanceState {
  const value = structuredClone(seed);
  const today = new Date();
  value.transactions.forEach((transaction, index) => {
    const date = new Date(today);
    date.setDate(Math.max(1, today.getDate() - index));
    transaction.date = date.toISOString().slice(0, 10);
  });
  value.recurring.forEach((payment, index) => {
    const date = new Date(today);
    date.setDate(today.getDate() + 1 + index * 4);
    payment.nextDate = date.toISOString().slice(0, 10);
  });
  return value;
}

export function loadState(): FinanceState {
  try {
    const saved = localStorage.getItem(KEY);
    if (!saved) return freshSeed();
    const parsed = JSON.parse(saved) as FinanceState;
    if (!parsed.accounts || !parsed.transactions || !parsed.budgets || !parsed.recurring) return freshSeed();
    return parsed;
  } catch { return freshSeed(); }
}
export function saveState(state: FinanceState): void { localStorage.setItem(KEY, JSON.stringify(state)); }
export function resetState(): FinanceState { localStorage.removeItem(KEY); return freshSeed(); }
