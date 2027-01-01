import type { Transaction } from './types';
export type Period = 'This month' | 'Last month' | 'All time';
export function filterTransactions(items: Transaction[], period: Period, category = 'All categories', account = 'All accounts'): Transaction[] {
  const now = new Date();
  return items.filter(item => {
    const date = new Date(`${item.date}T12:00:00`);
    const inPeriod = period === 'All time' || (period === 'This month' ? date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear() : date.getMonth() === (now.getMonth() + 11) % 12 && date.getFullYear() === (now.getMonth() === 0 ? now.getFullYear() - 1 : now.getFullYear()));
    return inPeriod && (category === 'All categories' || item.category === category) && (account === 'All accounts' || item.accountId === account);
  });
}
export function monthLabel(date = new Date()) { return date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }); }
