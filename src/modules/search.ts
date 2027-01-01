import type { AppState, Transaction } from '../types';
import { escapeHtml, escapeRegExp } from '../utils/dom';
import { formatDateMedium } from '../utils/date';
import { formatMoney } from '../utils/format';
import { accountById } from './accounts';
import { categoryById } from './categories';

export interface TransactionMatch {
  tx: Transaction;
  score: number;
  merchantHtml: string;
  noteHtml: string;
}

/** Escape text and wrap every occurrence of a query token in <mark>. */
export function highlightText(text: string, query: string): string {
  const tokens = query
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .sort((a, b) => b.length - a.length);
  if (tokens.length === 0 || text.trim() === '') return escapeHtml(text);
  const pattern = new RegExp(`(${tokens.map(escapeRegExp).join('|')})`, 'gi');
  return text
    .split(pattern)
    .map((part, index) => (index % 2 === 1 ? `<mark class="hl">${escapeHtml(part)}</mark>` : escapeHtml(part)))
    .join('');
}

interface RankedMatch {
  score: number;
  merchant: number;
  note: number;
  category: number;
  account: number;
}

function rank(tx: Transaction, state: AppState, tokens: string[]): RankedMatch | null {
  const merchant = tx.merchant.toLowerCase();
  const note = tx.note.toLowerCase();
  const category = (categoryById(state, tx.categoryId)?.name ?? 'transfer').toLowerCase();
  const account = `${accountById(state, tx.accountId)?.name ?? ''} ${accountById(state, tx.toAccountId)?.name ?? ''}`.toLowerCase();
  const amount = String(tx.amount);
  const typeLabel = tx.type;
  const haystack = `${merchant} ${note} ${category} ${account} ${amount} ${typeLabel}`;

  let score = 0;
  let merchantHits = 0;
  let noteHits = 0;
  let categoryHits = 0;
  let accountHits = 0;
  for (const token of tokens) {
    if (!haystack.includes(token)) return null;
    if (merchant.includes(token)) {
      merchantHits += 1;
      score += merchant.startsWith(token) ? 42 : 30;
      if (merchant === token) score += 18;
    } else if (category.includes(token)) {
      categoryHits += 1;
      score += 16;
    } else if (account.includes(token)) {
      accountHits += 1;
      score += 12;
    } else if (note.includes(token)) {
      noteHits += 1;
      score += 18;
    } else if (amount.includes(token) || typeLabel.includes(token)) {
      score += 6;
    } else {
      score += 2;
    }
  }
  if (tokens.length > 1 && merchant.includes(tokens.join(' '))) score += 24;
  return {
    score,
    merchant: merchantHits + score / 1000,
    note: noteHits,
    category: categoryHits,
    account: accountHits,
  };
}

/** Rank transactions against a free-text query. Newer wins ties. */
export function searchTransactions(state: AppState, query: string, limit = 12): TransactionMatch[] {
  const tokens = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const matches: Array<{ tx: Transaction; score: number }> = [];
  for (const tx of state.transactions) {
    const result = rank(tx, state, tokens);
    if (result) matches.push({ tx, score: result.score });
  }
  matches.sort((a, b) => b.score - a.score || b.tx.date.localeCompare(a.tx.date) || b.tx.id.localeCompare(a.tx.id));
  return matches.slice(0, limit).map(({ tx, score }) => ({
    tx,
    score,
    merchantHtml: highlightText(tx.merchant, query),
    noteHtml: highlightText(tx.note, query),
  }));
}

export interface PaletteTransactionRow {
  tx: Transaction;
  titleHtml: string;
  subtitle: string;
  meta: string;
  amountText: string;
  tone: 'income' | 'expense' | 'transfer';
}

/** Compact, display-ready rows for the command palette. */
export function searchResultRows(state: AppState, query: string, limit = 6): PaletteTransactionRow[] {
  return searchTransactions(state, query, limit).map(({ tx, merchantHtml, noteHtml }) => {
    const category = categoryById(state, tx.categoryId);
    const account = accountById(state, tx.accountId);
    const destination = accountById(state, tx.toAccountId);
    const subtitleParts = [category?.name ?? (tx.type === 'transfer' ? 'Transfer' : 'Uncategorized'), account?.name ?? 'Account'];
    if (tx.type === 'transfer' && destination) subtitleParts.push(`→ ${destination.name}`);
    return {
      tx,
      titleHtml: merchantHtml,
      subtitle: `${formatDateMedium(tx.date)} · ${subtitleParts.join(' · ')}`,
      meta: noteHtml,
      amountText: `${tx.type === 'income' ? '+' : tx.type === 'expense' ? '−' : ''}${formatMoney(tx.amount)}`,
      tone: tx.type === 'income' ? 'income' : tx.type === 'expense' ? 'expense' : 'transfer',
    };
  });
}

export function searchMatchCount(state: AppState, query: string): number {
  if (query.trim() === '') return 0;
  return searchTransactions(state, query, Number.MAX_SAFE_INTEGER).length;
}
