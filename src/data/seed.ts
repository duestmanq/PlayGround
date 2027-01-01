import type {
  Account,
  AppState,
  Budget,
  Category,
  RecurringPayment,
  Transaction,
} from '../types';
import { addDays, getDefaultReportMonth, monthKeyOf, todayISO, toISODate } from '../utils/date';

export const FALLBACK_EXPENSE_CATEGORY_ID = 'cat-other';
export const FALLBACK_INCOME_CATEGORY_ID = 'cat-other-income';

const ACCOUNT_COLORS = ['#2f6f5e', '#3e7ca6', '#c05f3c', '#b4862f', '#7a5fa6'];

const EXPENSE_CATEGORIES: Array<[string, string, string, string]> = [
  ['cat-housing', 'Housing', 'home', '#3f6f5f'],
  ['cat-groceries', 'Groceries', 'cart', '#6f9b5f'],
  ['cat-dining', 'Dining out', 'utensils', '#e27147'],
  ['cat-transport', 'Transport', 'car', '#5c83a2'],
  ['cat-shopping', 'Shopping', 'shopping-bag', '#b26686'],
  ['cat-bills', 'Bills & utilities', 'zap', '#d3a13c'],
  ['cat-subscriptions', 'Subscriptions', 'repeat', '#8d7bb5'],
  ['cat-entertainment', 'Entertainment', 'film', '#cf6b72'],
  ['cat-health', 'Health', 'heart-pulse', '#3f9a8a'],
  ['cat-travel', 'Travel', 'plane', '#62a6bf'],
  ['cat-other', 'Other', 'more-horizontal', '#8f968d'],
];

const INCOME_CATEGORIES: Array<[string, string, string, string]> = [
  ['cat-salary', 'Salary', 'briefcase', '#2f7d61'],
  ['cat-freelance', 'Freelance', 'laptop', '#4b8b9e'],
  ['cat-interest', 'Interest', 'coins', '#c49a3d'],
  ['cat-other-income', 'Other income', 'circle-plus', '#8f968d'],
];

const BUDGET_LIMITS: Array<[string, number]> = [
  ['cat-housing', 1900],
  ['cat-groceries', 600],
  ['cat-dining', 300],
  ['cat-transport', 180],
  ['cat-shopping', 250],
  ['cat-bills', 280],
  ['cat-subscriptions', 50],
  ['cat-entertainment', 120],
  ['cat-health', 100],
];

/** Small deterministic PRNG so demo data is stable across reloads. */
function mulberry32(seed: number): () => number {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function accountColorForIndex(index: number): string {
  return ACCOUNT_COLORS[index % ACCOUNT_COLORS.length];
}

export function createSeedState(now: Date = new Date()): AppState {
  const today = todayISO(now);
  const baseMonth = getDefaultReportMonth(now);
  const [baseYear, baseMonthNumber] = baseMonth.split('-').map(Number);
  const baseDate = new Date(baseYear, baseMonthNumber - 1, 1);
  const currentMonth = monthKeyOf(now);
  const isPartialBase = baseMonth === currentMonth;
  // On a brand-new month we report on the last complete month. If the report
  // month is the current one, keep every sample transaction on or before today.
  const maxDayFor = (monthsAgo: number): number =>
    isPartialBase && monthsAgo === 0 ? Math.max(1, now.getDate()) : 28;
  const nowISO = now.toISOString();

  const accounts: Account[] = [
    {
      id: 'acc-checking',
      name: 'Everyday Checking',
      institution: 'Northbank',
      type: 'checking',
      last4: '4821',
      openingBalance: 6400,
      color: '#2f6f5e',
      createdAt: nowISO,
    },
    {
      id: 'acc-savings',
      name: 'High-Yield Savings',
      institution: 'Northbank',
      type: 'savings',
      last4: '9017',
      openingBalance: 24000,
      color: '#3e7ca6',
      createdAt: nowISO,
    },
    {
      id: 'acc-credit',
      name: 'Travel Rewards Card',
      institution: 'Vela',
      type: 'credit',
      last4: '3306',
      openingBalance: -240,
      color: '#c05f3c',
      creditLimit: 6000,
      createdAt: nowISO,
    },
    {
      id: 'acc-cash',
      name: 'Cash Wallet',
      institution: 'On hand',
      type: 'cash',
      last4: '—',
      openingBalance: 180,
      color: '#b4862f',
      createdAt: nowISO,
    },
  ];

  const categories: Category[] = [
    ...EXPENSE_CATEGORIES.map(([id, name, icon, color]) => ({
      id,
      name,
      kind: 'expense' as const,
      icon,
      color,
      locked: id === FALLBACK_EXPENSE_CATEGORY_ID || undefined,
      createdAt: nowISO,
    })),
    ...INCOME_CATEGORIES.map(([id, name, icon, color]) => ({
      id,
      name,
      kind: 'income' as const,
      icon,
      color,
      locked: id === FALLBACK_INCOME_CATEGORY_ID || undefined,
      createdAt: nowISO,
    })),
  ];

  const budgets: Budget[] = BUDGET_LIMITS.map(([categoryId, limit]) => ({
    id: `budget-${categoryId}`,
    categoryId,
    limit,
  }));

  const transactions: Transaction[] = [];
  const rng = mulberry32(20260107);

  for (let monthsAgo = 5; monthsAgo >= 0; monthsAgo -= 1) {
    const monthDate = new Date(baseDate.getFullYear(), baseDate.getMonth() - monthsAgo, 1);
    const monthKey = toISODate(monthDate).slice(0, 7);
    const maxDay = maxDayFor(monthsAgo);
    let sequence = 0;

    const round = (value: number): number => Math.round(value * 100) / 100;
    const jitter = (base: number, pct = 0.06): number => round(base * (1 + (rng() * 2 - 1) * pct));
    const dayOf = (day: number): number => Math.min(day, maxDay);

    const add = (
      day: number,
      merchant: string,
      amount: number,
      type: Transaction['type'],
      categoryId: string | null,
      accountId: string,
      options: { note?: string; toAccountId?: string; exact?: boolean } = {},
    ): void => {
      sequence += 1;
      const date = `${monthKey}-${String(dayOf(day)).padStart(2, '0')}`;
      transactions.push({
        id: `seed-${monthKey}-${String(sequence).padStart(2, '0')}`,
        date,
        merchant,
        note: options.note ?? '',
        amount: options.exact ? amount : round(amount),
        type,
        categoryId,
        accountId,
        toAccountId: options.toAccountId ?? null,
        createdAt: `${date}T12:00:00.000Z`,
      });
    };

    // Income
    add(1, 'Monthly salary', 6200, 'income', 'cat-salary', 'acc-checking', { note: 'Direct deposit' });
    add(16, 'Freelance — Lumen Studio', jitter(880, 0.16), 'income', 'cat-freelance', 'acc-checking', {
      note: 'Design retainer',
    });
    add(27, 'Savings interest', jitter(48 + (5 - monthsAgo) * 5, 0.04), 'income', 'cat-interest', 'acc-savings');
    if (monthsAgo === 4) {
      add(15, 'Performance bonus', 1200, 'income', 'cat-other-income', 'acc-checking', { note: 'Annual bonus' });
    }

    // Housing & bills
    add(2, 'Maple Court Apartments', 1850, 'expense', 'cat-housing', 'acc-checking', { note: 'Monthly rent' });
    add(8, 'City Power & Light', jitter(126.4, 0.06), 'expense', 'cat-bills', 'acc-checking');
    add(10, 'Fiber Internet', 65, 'expense', 'cat-bills', 'acc-checking', { exact: true });
    add(13, 'Pulse Mobile', 45, 'expense', 'cat-bills', 'acc-checking', { exact: true });

    // Groceries — mostly checking, a little cash
    add(4, 'Whole Foods Market', jitter(128.4, 0.07), 'expense', 'cat-groceries', 'acc-checking');
    add(9, "Trader Joe's", jitter(96.75, 0.07), 'expense', 'cat-groceries', 'acc-checking');
    add(17, 'Whole Foods Market', jitter(142.3, 0.07), 'expense', 'cat-groceries', 'acc-checking');
    add(24, "Trader Joe's", jitter(88.2, 0.07), 'expense', 'cat-groceries', 'acc-checking');
    add(12, 'Local Market', jitter(78.6, 0.08), 'expense', 'cat-groceries', 'acc-cash');
    add(21, 'Farmers Market', jitter(37.4, 0.08), 'expense', 'cat-groceries', 'acc-cash');

    // Dining out — credit card
    add(5, 'Saffron Table', jitter(86.5, 0.07), 'expense', 'cat-dining', 'acc-credit');
    add(8, 'Blue Bottle Coffee', 18.75, 'expense', 'cat-dining', 'acc-credit');
    add(12, 'Taqueria Nopal', jitter(42.3, 0.08), 'expense', 'cat-dining', 'acc-credit');
    add(19, 'Osteria Nova', jitter(124, 0.07), 'expense', 'cat-dining', 'acc-credit', { note: 'Dinner with friends' });
    add(23, 'Sweetgreen', 34.2, 'expense', 'cat-dining', 'acc-credit');
    add(27, 'Ramen Lab', 27.5, 'expense', 'cat-dining', 'acc-credit');

    // Transport
    add(6, 'Shell Station', jitter(48.2, 0.06), 'expense', 'cat-transport', 'acc-checking');
    add(11, 'City Transit', 32, 'expense', 'cat-transport', 'acc-checking');
    add(20, 'Shell Station', jitter(44.1, 0.06), 'expense', 'cat-transport', 'acc-checking');
    add(26, 'ParkMobile', 16.75, 'expense', 'cat-transport', 'acc-checking');
    add(14, 'Uber', jitter(27.6, 0.08), 'expense', 'cat-transport', 'acc-credit');

    // Subscriptions
    add(4, 'Netflix', 15.99, 'expense', 'cat-subscriptions', 'acc-credit', { exact: true });
    add(9, 'Spotify', 11.99, 'expense', 'cat-subscriptions', 'acc-credit', { exact: true });
    add(14, 'iCloud+', 2.99, 'expense', 'cat-subscriptions', 'acc-credit', { exact: true });
    add(18, 'Notion', 10, 'expense', 'cat-subscriptions', 'acc-credit', { exact: true });

    // Shopping
    add(7, 'Amazon', jitter(84.3, 0.09), 'expense', 'cat-shopping', 'acc-credit');
    add(15, 'Uniqlo', jitter(79.9, 0.07), 'expense', 'cat-shopping', 'acc-credit');
    add(22, 'Bookshop.org', 38.5, 'expense', 'cat-shopping', 'acc-credit');
    add(25, 'Target', jitter(72.4, 0.08), 'expense', 'cat-shopping', 'acc-credit');

    // Entertainment
    add(11, 'AMC Theatres', 32, 'expense', 'cat-entertainment', 'acc-credit');
    add(16, 'Steam', jitter(24.99, 0.05), 'expense', 'cat-entertainment', 'acc-credit');
    add(28, 'Live Nation', jitter(46, 0.08), 'expense', 'cat-entertainment', 'acc-credit');

    // Health
    add(6, 'CVS Pharmacy', jitter(24.8, 0.08), 'expense', 'cat-health', 'acc-credit');
    add(20, 'Bright Dental', 48, 'expense', 'cat-health', 'acc-credit');
    add(26, 'Optum Labs', 15.4, 'expense', 'cat-health', 'acc-credit');

    // Occasional travel — intentionally unbudgeted
    if (monthsAgo === 2) {
      add(14, 'Delta Air Lines', 248.6, 'expense', 'cat-travel', 'acc-credit', { note: 'Flight to Austin' });
    }
    if (monthsAgo === 4) {
      add(18, 'Airbnb', 184, 'expense', 'cat-travel', 'acc-credit', { note: 'Weekend cabin' });
    }

    // Transfers — move money without counting it as income or spending
    add(3, 'Auto-save transfer', 600, 'transfer', null, 'acc-checking', {
      toAccountId: 'acc-savings',
      note: 'Monthly savings transfer',
    });
    add(6, 'Cash top-up', 110, 'transfer', null, 'acc-checking', {
      toAccountId: 'acc-cash',
      note: 'ATM withdrawal',
    });
    add(20, 'Credit card payment', 760, 'transfer', null, 'acc-checking', {
      toAccountId: 'acc-credit',
      note: 'Statement payment',
    });
  }

  const recurring: RecurringPayment[] = [
    {
      id: 'rec-rent',
      name: 'Maple Court rent',
      amount: 1850,
      type: 'expense',
      categoryId: 'cat-housing',
      accountId: 'acc-checking',
      frequency: 'monthly',
      nextDue: addDays(today, 3),
      note: 'Due on the 1st',
    },
    {
      id: 'rec-netflix',
      name: 'Netflix',
      amount: 15.99,
      type: 'expense',
      categoryId: 'cat-subscriptions',
      accountId: 'acc-credit',
      frequency: 'monthly',
      nextDue: addDays(today, 5),
    },
    {
      id: 'rec-gym',
      name: 'MoveWell Gym',
      amount: 64,
      type: 'expense',
      categoryId: 'cat-health',
      accountId: 'acc-credit',
      frequency: 'monthly',
      nextDue: addDays(today, 8),
    },
    {
      id: 'rec-internet',
      name: 'Fiber Internet',
      amount: 65,
      type: 'expense',
      categoryId: 'cat-bills',
      accountId: 'acc-checking',
      frequency: 'monthly',
      nextDue: addDays(today, 11),
    },
    {
      id: 'rec-salary',
      name: 'Monthly salary',
      amount: 6200,
      type: 'income',
      categoryId: 'cat-salary',
      accountId: 'acc-checking',
      frequency: 'monthly',
      nextDue: addDays(today, 13),
      note: 'Direct deposit',
    },
    {
      id: 'rec-spotify',
      name: 'Spotify',
      amount: 11.99,
      type: 'expense',
      categoryId: 'cat-subscriptions',
      accountId: 'acc-credit',
      frequency: 'monthly',
      nextDue: addDays(today, 16),
    },
    {
      id: 'rec-insurance',
      name: 'Car insurance',
      amount: 128,
      type: 'expense',
      categoryId: 'cat-transport',
      accountId: 'acc-checking',
      frequency: 'monthly',
      nextDue: addDays(today, 22),
    },
    {
      id: 'rec-adobe',
      name: 'Adobe Creative Cloud',
      amount: 22.99,
      type: 'expense',
      categoryId: 'cat-subscriptions',
      accountId: 'acc-credit',
      frequency: 'monthly',
      nextDue: addDays(today, 9),
      paused: true,
      note: 'Paused until spring',
    },
  ];

  return {
    version: 1,
    accounts,
    categories,
    transactions,
    budgets,
    recurring,
    settings: {
      name: 'Alex Morgan',
      currency: 'USD',
      theme: 'light',
      accent: 'persimmon',
    },
  };
}
