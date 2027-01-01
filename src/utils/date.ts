/** Calendar-aware date helpers. All ISO dates are YYYY-MM-DD in local time. */

const pad2 = (n: number): string => String(n).padStart(2, '0');

export function toISODate(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function parseISODate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function isValidISODate(iso: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return false;
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

export function todayISO(now: Date = new Date()): string {
  return toISODate(now);
}

function dayNumber(iso: string): number {
  const [y, m, d] = iso.split('-').map(Number);
  return Math.floor(Date.UTC(y, m - 1, d) / 86_400_000);
}

export function diffDays(a: string, b: string): number {
  return dayNumber(a) - dayNumber(b);
}

export function addDays(iso: string, days: number): string {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return `${dt.getUTCFullYear()}-${pad2(dt.getUTCMonth() + 1)}-${pad2(dt.getUTCDate())}`;
}

export function daysInMonth(year: number, monthIndex: number): number {
  return new Date(year, monthIndex + 1, 0).getDate();
}

/** Add months to an ISO date, clamping the day to the target month's length. */
export function addMonthsISO(iso: string, months: number): string {
  const [y, m, d] = iso.split('-').map(Number);
  const target = new Date(y, m - 1 + months, 1);
  const day = Math.min(d, daysInMonth(target.getFullYear(), target.getMonth()));
  return `${target.getFullYear()}-${pad2(target.getMonth() + 1)}-${pad2(day)}`;
}

export function addYearsISO(iso: string, years: number): string {
  return addMonthsISO(iso, years * 12);
}

export function monthKeyOf(value: string | Date): string {
  if (typeof value === 'string') return value.slice(0, 7);
  return `${value.getFullYear()}-${pad2(value.getMonth() + 1)}`;
}

export function monthStartISO(monthKey: string): string {
  return `${monthKey}-01`;
}

export function monthEndISO(monthKey: string): string {
  const [y, m] = monthKey.split('-').map(Number);
  return `${monthKey}-${pad2(daysInMonth(y, m - 1))}`;
}

export function shiftMonthKey(monthKey: string, delta: number): string {
  const [y, m] = monthKey.split('-').map(Number);
  const dt = new Date(y, m - 1 + delta, 1);
  return `${dt.getFullYear()}-${pad2(dt.getMonth() + 1)}`;
}

export function monthLabel(monthKey: string, long = true): string {
  const [y, m] = monthKey.split('-').map(Number);
  return new Intl.DateTimeFormat('en-US', {
    month: long ? 'long' : 'short',
    year: 'numeric',
  }).format(new Date(y, m - 1, 1));
}

export function monthName(monthKey: string, long = true): string {
  const [y, m] = monthKey.split('-').map(Number);
  return new Intl.DateTimeFormat('en-US', { month: long ? 'long' : 'short' }).format(new Date(y, m - 1, 1));
}

/** Reports default to the latest complete month early in a new month. */
export function getDefaultReportMonth(now: Date = new Date()): string {
  const reportDate = new Date(now.getFullYear(), now.getMonth(), 1);
  if (now.getDate() < 10) reportDate.setMonth(reportDate.getMonth() - 1);
  return monthKeyOf(reportDate);
}

export function daysUntil(iso: string, fromISO: string = todayISO()): number {
  return diffDays(iso, fromISO);
}

export function relativeDayLabel(iso: string, fromISO: string = todayISO()): string {
  const days = daysUntil(iso, fromISO);
  if (days < -1) return `Overdue by ${Math.abs(days)} days`;
  if (days === -1) return 'Overdue by 1 day';
  if (days === 0) return 'Due today';
  if (days === 1) return 'Due tomorrow';
  return `Due in ${days} days`;
}

export function formatDateShort(iso: string): string {
  return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' }).format(parseISODate(iso));
}

export function formatDateMedium(iso: string): string {
  return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' }).format(parseISODate(iso));
}

export function formatDateLong(iso: string): string {
  return new Intl.DateTimeFormat('en-US', { weekday: 'short', month: 'long', day: 'numeric', year: 'numeric' }).format(
    parseISODate(iso),
  );
}

export function formatWeekdayLong(date: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'long', day: 'numeric' }).format(date);
}

/** Days left in the reporting month, or 0 if the month is already over. */
export function daysLeftInMonth(monthKey: string, now: Date = new Date()): number {
  const current = monthKeyOf(now);
  if (monthKey < current) return 0;
  if (monthKey > current) return Number(monthEndISO(monthKey).slice(8, 10));
  return Math.max(0, Number(monthEndISO(monthKey).slice(8, 10)) - now.getDate());
}
