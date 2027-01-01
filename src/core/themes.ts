import type { Theme } from '../types';
import { THEME_STORAGE_KEY } from './storage';

const THEME_COLORS: Record<Theme, string> = {
  light: '#F2ECDF',
  dark: '#0F1715',
};

function isTheme(value: unknown): value is Theme {
  return value === 'light' || value === 'dark';
}

/**
 * Resolve the starting theme. The inline script in index.html already set
 * data-theme before paint; this mirrors that decision for application state.
 */
export function getInitialTheme(): Theme {
  const fromDom = document.documentElement.dataset.theme;
  if (isTheme(fromDom)) return fromDom;
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (isTheme(stored)) return stored;
  } catch {
    // Ignore blocked storage and fall through to the media query.
  }
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function nextTheme(theme: Theme): Theme {
  return theme === 'light' ? 'dark' : 'light';
}

export function themeLabel(theme: Theme): string {
  return theme === 'light' ? 'Daylight' : 'Midnight';
}

/** Apply theme tokens to the document and keep the browser chrome in sync. */
export function applyTheme(theme: Theme): void {
  document.documentElement.dataset.theme = theme;
  document.documentElement.style.colorScheme = theme;
  const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (meta) meta.content = THEME_COLORS[theme];
}

export function persistTheme(theme: Theme): void {
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Theme still applies for this session even if storage is unavailable.
  }
}
