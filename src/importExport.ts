import type { FinanceState, Transaction } from './types';
export function exportData(state: FinanceState) {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a'); link.href = url; link.download = `pennywise-backup-${new Date().toISOString().slice(0, 10)}.json`; link.click(); URL.revokeObjectURL(url);
}
export function downloadCsv(items: Transaction[]) {
  const rows = [['Date', 'Name', 'Merchant', 'Category', 'Type', 'Amount', 'Account'], ...items.map(t => [t.date, t.name, t.merchant, t.category, t.kind, String(t.amount), t.accountId])];
  const csv = rows.map(row => row.map(cell => `"${cell.replaceAll('"', '""')}"`).join(',')).join('\n');
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); const link = document.createElement('a'); link.href = url; link.download = 'pennywise-transactions.csv'; link.click(); URL.revokeObjectURL(url);
}
export async function importData(file: File): Promise<FinanceState> {
  const parsed = JSON.parse(await file.text()) as FinanceState;
  if (!Array.isArray(parsed.accounts) || !Array.isArray(parsed.transactions) || !Array.isArray(parsed.budgets) || !Array.isArray(parsed.recurring)) throw new Error('That file is not a Pennywise backup.');
  return parsed;
}
