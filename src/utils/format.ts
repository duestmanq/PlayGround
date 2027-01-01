import type { CurrencyCode } from '../types';

/** Module-level active currency, configured by preferences on init and on change. */
let activeCurrency: CurrencyCode = 'USD';
const formatterCache = new Map<string, Intl.NumberFormat>();

export function configureCurrency(currency: CurrencyCode): void {
  activeCurrency = currency;
}

export function getActiveCurrency(): CurrencyCode {
  return activeCurrency;
}

function getFormatter(options: Intl.NumberFormatOptions, currency: CurrencyCode = activeCurrency): Intl.NumberFormat {
  const key = `${currency}:${JSON.stringify(options)}`;
  let formatter = formatterCache.get(key);
  if (!formatter) {
    formatter = new Intl.NumberFormat('en-US', { style: 'currency', currency, ...options });
    formatterCache.set(key, formatter);
  }
  return formatter;
}

export interface MoneyOptions {
  /** Show an explicit plus sign for positive values. */
  sign?: boolean;
  /** Use compact notation for chart axes and tight spaces. */
  compact?: boolean;
  /** Drop cents. Useful for large headline figures. */
  whole?: boolean;
}

export function formatMoney(value: number, options: MoneyOptions = {}): string {
  const safe = Number.isFinite(value) ? value : 0;
  let text: string;
  if (options.compact) {
    const abs = Math.abs(safe);
    const sign = safe < 0 ? '-' : '';
    const currency = getActiveCurrency();
    if (abs >= 10_000) {
      text = `${sign}${getFormatter({ notation: 'compact', maximumFractionDigits: 1 }, currency).format(abs)}`;
    } else if (abs >= 1_000) {
      text = `${sign}${getFormatter({ notation: 'compact', maximumFractionDigits: 1 }, currency).format(abs)}`;
    } else {
      text = `${sign}${getFormatter({ maximumFractionDigits: 0 }, currency).format(abs)}`;
    }
    if (options.sign && safe > 0) text = `+${text}`;
    return text;
  }
  const frac = options.whole ? 0 : 2;
  text = getFormatter({ minimumFractionDigits: frac, maximumFractionDigits: frac }).format(safe);
  if (options.sign && safe > 0) text = `+${text}`;
  return text;
}

/** Format an ISO date's day number without importing date utilities. */
export function formatPercent(value: number, decimals = 0): string {
  if (!Number.isFinite(value)) return '0%';
  return `${value.toFixed(decimals)}%`;
}

export function currencySymbol(): string {
  const part = getFormatter({ maximumFractionDigits: 0 })
    .formatToParts(0)
    .find((p) => p.type === 'currency');
  return part?.value ?? '$';
}

export function pluralize(count: number, singular: string, plural = `${singular}s`): string {
  return `${count} ${count === 1 ? singular : plural}`;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'T';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

/** Convert arbitrary text into a URL/file-safe slug. */
export function slugify(value: string): string {
  return (
    value
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'item'
  );
}
