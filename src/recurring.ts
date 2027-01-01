import type { RecurringPayment } from './types';
import { money } from './accounts';
export function monthlyRecurringTotal(items: RecurringPayment[]) { return items.reduce((sum, item) => sum + item.amount * (item.cadence === 'Weekly' ? 4.33 : item.cadence === 'Yearly' ? 1 / 12 : 1), 0); }
export function renderRecurring(items: RecurringPayment[]): string {
  return items.map(item => `<div class="recurring-item"><div class="recurring-icon">${item.icon}</div><div class="recurring-info"><strong>${item.name}</strong><span>${item.cadence} · ${new Date(`${item.nextDate}T12:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</span></div><strong class="recurring-amount">${money(item.amount)}</strong></div>`).join('');
}
