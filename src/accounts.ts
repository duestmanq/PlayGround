import type { Account } from './types';
export const accountTotal = (accounts: Account[]) => accounts.reduce((sum, account) => sum + account.balance, 0);
export const money = (value: number, compact = false) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', notation: compact ? 'compact' : 'standard', maximumFractionDigits: compact ? 1 : 2 }).format(value);
export function renderAccountCards(accounts: Account[]): string {
  return accounts.map(a => `<article class="account-card"><div class="account-card-top"><span class="account-dot" style="--dot:${a.color}"></span><span>${a.type}</span><button class="more-button" aria-label="More account options">···</button></div><strong class="account-balance">${money(a.balance)}</strong><div class="account-card-bottom"><span>${a.name}</span><span>•• ${a.last4}</span></div></article>`).join('');
}
