import type { Transaction } from './types';
import { money } from './accounts';
export function renderCashflowChart(items: Transaction[]): string {
  const values = [1920, 2480, 2110, 2860, 2430, 3200, 2780, 3520, 3080, 3790, 3310, 4250];
  const expenses = [1420, 1560, 1880, 1730, 2110, 1940, 2250, 2010, 2460, 2240, 2610, 2370];
  const income = items.filter(t => t.kind === 'income').reduce((n, t) => n + t.amount, 0);
  const expense = items.filter(t => t.kind === 'expense').reduce((n, t) => n + t.amount, 0);
  const points = (data: number[]) => data.map((v, i) => `${26 + i * 58},${160 - v / 30}`).join(' ');
  const last = items.length ? Math.max(0, income - expense) : 0;
  return `<div class="chart-summary"><div><span class="legend-dot income-dot"></span>Income <strong>${money(income)}</strong></div><div><span class="legend-dot expense-dot"></span>Expenses <strong>${money(expense)}</strong></div><span class="chart-period">Net ${money(last)}</span></div><div class="chart-wrap"><svg viewBox="0 0 720 190" role="img" aria-label="Income and expenses over the past twelve months"><defs><linearGradient id="income-fill" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#4c8b70" stop-opacity=".18"/><stop offset="1" stop-color="#4c8b70" stop-opacity="0"/></linearGradient></defs><line x1="24" y1="42" x2="696" y2="42" class="grid-line"/><line x1="24" y1="92" x2="696" y2="92" class="grid-line"/><line x1="24" y1="142" x2="696" y2="142" class="grid-line"/><polygon points="${points(values)} 664,170 26,170" fill="url(#income-fill)"/><polyline points="${points(values)}" class="chart-line income-line"/><polyline points="${points(expenses)}" class="chart-line expense-line"/>${values.map((v, i) => `<circle cx="${26 + i * 58}" cy="${160 - v / 30}" r="3" class="chart-point"/>`).join('')}</svg><div class="chart-months"><span>Jan</span><span>Feb</span><span>Mar</span><span>Apr</span><span>May</span><span>Jun</span><span>Jul</span><span>Aug</span><span>Sep</span><span>Oct</span><span>Nov</span><span>Dec</span></div></div>`;
}
