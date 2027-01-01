/** Core domain types shared across Tally. */

export type AccountType = 'checking' | 'savings' | 'credit' | 'cash' | 'investment';

export interface Account {
  id: string;
  name: string;
  institution: string;
  type: AccountType;
  last4: string;
  openingBalance: number;
  color: string;
  /** Optional credit limit, used for credit accounts. */
  creditLimit?: number;
  createdAt: string;
}

export type CategoryKind = 'expense' | 'income';

export interface Category {
  id: string;
  name: string;
  kind: CategoryKind;
  icon: string;
  color: string;
  /** Built-in fallback categories cannot be deleted. */
  locked?: boolean;
  createdAt: string;
}

export type TxType = 'expense' | 'income' | 'transfer';

export interface Transaction {
  id: string;
  /** ISO calendar date, YYYY-MM-DD. */
  date: string;
  merchant: string;
  note: string;
  /** Always a positive magnitude. Direction comes from `type`. */
  amount: number;
  type: TxType;
  /** Null for transfers. */
  categoryId: string | null;
  /** Source account (or the only account for income/expense). */
  accountId: string;
  /** Destination account for transfers. */
  toAccountId?: string | null;
  recurringId?: string | null;
  createdAt?: string;
}

export interface Budget {
  id: string;
  categoryId: string;
  /** Monthly limit, reapplied every month. */
  limit: number;
}

export type RecurringFrequency = 'weekly' | 'monthly' | 'yearly';

export interface RecurringPayment {
  id: string;
  name: string;
  amount: number;
  type: 'expense' | 'income';
  categoryId: string;
  accountId: string;
  frequency: RecurringFrequency;
  /** ISO date of the next occurrence. */
  nextDue: string;
  note?: string;
  paused?: boolean;
  createdAt?: string;
}

export type ThemeMode = 'light' | 'dark' | 'system';
export type AccentTheme = 'persimmon' | 'berry' | 'ocean' | 'gold';
export type CurrencyCode = 'USD' | 'EUR' | 'GBP' | 'CAD' | 'AUD' | 'JPY' | 'INR';

export interface Settings {
  name: string;
  currency: CurrencyCode;
  theme: ThemeMode;
  accent: AccentTheme;
}

export interface AppState {
  version: number;
  accounts: Account[];
  categories: Category[];
  transactions: Transaction[];
  budgets: Budget[];
  recurring: RecurringPayment[];
  settings: Settings;
}

export interface UIState {
  /** The reporting month shown on Overview and Budgets, formatted YYYY-MM. */
  selectedMonth: string;
}

export type RouteId =
  | 'overview'
  | 'transactions'
  | 'budgets'
  | 'recurring'
  | 'accounts'
  | 'categories'
  | 'data'
  | 'settings';

export interface ViewContext {
  navigate: (route: RouteId) => void;
  refresh: () => void;
}
