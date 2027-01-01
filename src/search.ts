import type { Transaction } from './types';
export function searchTransactions(items: Transaction[], query: string): Transaction[] {
  const q = query.trim().toLowerCase();
  if (!q) return items;
  return items.filter(item => [item.name, item.merchant, item.category, item.note ?? ''].some(value => value.toLowerCase().includes(q)));
}
