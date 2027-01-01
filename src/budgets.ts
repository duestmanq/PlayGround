import type { Budget } from './types';
import { money } from './accounts';
export function renderBudgets(items: Budget[]): string {
  return items.map(b => { const pct = Math.min(100, Math.round(b.spent / b.limit * 100)); return `<div class="budget-row"><div class="budget-heading"><div class="budget-label"><span class="budget-icon">${b.icon}</span><strong>${b.category}</strong></div><span class="budget-amount">${money(b.spent)} <span class="muted">/ ${money(b.limit)}</span></span></div><div class="progress-track"><span style="width:${pct}%;--progress:${b.color}"></span></div><div class="budget-foot"><span>${pct}% used</span><span>${money(Math.max(0, b.limit - b.spent))} left</span></div></div>`; }).join('');
}
