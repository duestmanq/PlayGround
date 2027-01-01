export type TransactionKind = 'income' | 'expense';
export interface Account { id: string; name: string; type: string; balance: number; last4: string; color: string; }
export interface Transaction { id: string; name: string; merchant: string; category: string; date: string; amount: number; kind: TransactionKind; accountId: string; icon: string; note?: string; }
export interface Budget { category: string; limit: number; spent: number; color: string; icon: string; }
export interface RecurringPayment { id: string; name: string; category: string; amount: number; cadence: string; nextDate: string; icon: string; }
export interface FinanceState { accounts: Account[]; transactions: Transaction[]; budgets: Budget[]; recurring: RecurringPayment[]; }
