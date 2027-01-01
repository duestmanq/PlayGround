/**
 * Local-calendar date helpers. Due dates are stored as YYYY-MM-DD strings so
 * that a card due "today" stays due today regardless of timezone.
 */

const DAY_MS = 24 * 60 * 60 * 1000;

const MONTHS_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

const WEEKDAYS_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function toDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function todayKey(now: Date = new Date()): string {
  return toDateKey(now);
}

export function addDaysKey(days: number, from: Date = new Date()): string {
  const next = new Date(from.getFullYear(), from.getMonth(), from.getDate() + days);
  return toDateKey(next);
}

/** Parse a YYYY-MM-DD key as local noon to avoid DST edge cases. */
export function parseDateKey(key: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(year, month - 1, day, 12, 0, 0, 0);
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }
  return date;
}

export function isValidDateKey(value: unknown): value is string {
  return typeof value === 'string' && parseDateKey(value) !== null;
}

/** Whole days from `todayKey` to `dateKey` (negative means in the past). */
export function daysFromToday(dateKey: string, today: string = todayKey()): number {
  const target = parseDateKey(dateKey);
  const base = parseDateKey(today);
  if (!target || !base) return 0;
  return Math.round((target.getTime() - base.getTime()) / DAY_MS);
}

export type DueTone = 'overdue' | 'today' | 'soon' | 'normal' | 'done';

export interface DueDisplay {
  label: string;
  tone: DueTone;
  /** Long, human-friendly date used for tooltips. */
  full: string;
}

export function formatDueDate(
  dateKey: string,
  options: { done?: boolean; today?: string } = {},
): DueDisplay {
  const date = parseDateKey(dateKey);
  if (!date) return { label: dateKey, tone: 'normal', full: dateKey };

  const today = options.today ?? todayKey();
  const base = parseDateKey(today) ?? new Date();
  const diff = daysFromToday(dateKey, today);
  const full = `${WEEKDAYS_SHORT[date.getDay()]}, ${MONTHS_SHORT[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}`;

  if (options.done) {
    return { label: formatShortDate(date, base), tone: 'done', full };
  }
  if (diff < 0) {
    const overdueDays = Math.abs(diff);
    return {
      label: overdueDays === 1 ? '1d overdue' : `${overdueDays}d overdue`,
      tone: 'overdue',
      full,
    };
  }
  if (diff === 0) return { label: 'Today', tone: 'today', full };
  if (diff === 1) return { label: 'Tomorrow', tone: 'soon', full };
  if (diff > 1 && diff <= 7) {
    return { label: WEEKDAYS_SHORT[date.getDay()], tone: 'soon', full };
  }
  return { label: formatShortDate(date, base), tone: 'normal', full };
}

function formatShortDate(date: Date, base: Date): string {
  const month = MONTHS_SHORT[date.getMonth()];
  if (date.getFullYear() !== base.getFullYear()) {
    return `${month} ${date.getDate()}, ${date.getFullYear()}`;
  }
  return `${month} ${date.getDate()}`;
}
