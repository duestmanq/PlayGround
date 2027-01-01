import type { Account, Transaction } from './types';
import { money } from './accounts';
import { categoryIcon } from './categories';
export function renderTransactions(items: Transaction[], accounts: Account[]): string {
  if (!items.length) return `<div class="empty-state"><span>⌕</span><strong>No transactions found</strong><p>Try changing your filters or search terms.</p></div>`;
  return `<div class="transaction-table-wrap"><table class="transaction-table"><thead><tr><th>Transaction</th><th>Category</th><th>Date</th><th>Account</th><th class="amount-head">Amount</th><th></th></tr></thead><tbody>${items.map(t => {
    const account = accounts.find(a => a.id === t.accountId);
    const date = new Date(`${t.date}T12:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    return `<tr><td><div class="transaction-name"><span class="transaction-icon">${t.icon || categoryIcon(t.category)}</span><span><strong>${escapeHtml(t.name)}</strong><small>${escapeHtml(t.merchant)}</small></span></div></td><td><span class="category-pill">${escapeHtml(t.category)}</span></td><td class="date-cell">${date}</td><td class="account-cell">${account?.name ?? 'Account'}</td><td class="amount-cell ${t.kind}">${t.kind === 'income' ? '+' : '−'}${money(t.amount)}</td><td><button class="row-more" data-delete="${t.id}" title="Delete transaction" aria-label="Delete ${escapeHtml(t.name)}">···</button></td></tr>`;
  }).join('')}</tbody></table></div>`;
}
function escapeHtml(value: string) { return value.replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char] ?? char)); }
