import type { CurrencyCode, Settings } from '../types';
import { store } from '../state/store';

export const CURRENCY_OPTIONS: Array<{ code: CurrencyCode; label: string; symbol: string }> = [
  { code: 'USD', label: 'US Dollar', symbol: '$' },
  { code: 'EUR', label: 'Euro', symbol: '€' },
  { code: 'GBP', label: 'British Pound', symbol: '£' },
  { code: 'CAD', label: 'Canadian Dollar', symbol: 'C$' },
  { code: 'AUD', label: 'Australian Dollar', symbol: 'A$' },
  { code: 'JPY', label: 'Japanese Yen', symbol: '¥' },
  { code: 'INR', label: 'Indian Rupee', symbol: '₹' },
];

export function normalizeDisplayName(value: string): string {
  const name = value.trim().replace(/\s+/g, ' ').slice(0, 50);
  return name.length >= 1 ? name : 'Friend';
}

/** Merge a partial settings change, persist, and toast. */
export function updateSettings(patch: Partial<Settings>, message?: string): void {
  store.commit((draft) => {
    draft.settings = {
      ...draft.settings,
      ...patch,
      name: patch.name !== undefined ? normalizeDisplayName(patch.name) : draft.settings.name,
    };
  }, message);
}
