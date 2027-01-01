import type { AccentTheme, Settings, ThemeMode } from '../types';

export interface ThemeOption {
  value: ThemeMode;
  label: string;
  description: string;
  icon: string;
}

export interface AccentOption {
  value: AccentTheme;
  label: string;
  color: string;
  hint: string;
}

export const THEME_OPTIONS: ThemeOption[] = [
  { value: 'light', label: 'Light', description: 'Warm paper & ink', icon: 'sun' },
  { value: 'dark', label: 'Dark', description: 'Deep forest evenings', icon: 'moon' },
  { value: 'system', label: 'System', description: 'Follows your device', icon: 'monitor' },
];

export const ACCENT_OPTIONS: AccentOption[] = [
  { value: 'persimmon', label: 'Persimmon', color: '#e27147', hint: 'Warm and editorial' },
  { value: 'berry', label: 'Berry', color: '#b2517a', hint: 'Rich and expressive' },
  { value: 'ocean', label: 'Ocean', color: '#3f88a8', hint: 'Calm and clear' },
  { value: 'gold', label: 'Goldenrod', color: '#c9972f', hint: 'Sunlit and classic' },
];

const DARK_QUERY = '(prefers-color-scheme: dark)';

function systemPrefersDark(): boolean {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia(DARK_QUERY).matches
    : false;
}

export function resolveTheme(mode: ThemeMode): 'light' | 'dark' {
  if (mode === 'system') return systemPrefersDark() ? 'dark' : 'light';
  return mode;
}

/** Apply the resolved theme and accent to the document root. */
export function applyTheme(settings: Pick<Settings, 'theme' | 'accent'>): void {
  const root = document.documentElement;
  const resolved = resolveTheme(settings.theme);
  root.dataset.theme = resolved;
  root.dataset.themeMode = settings.theme;
  root.dataset.accent = settings.accent;
  root.style.colorScheme = resolved;
  const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (meta) meta.content = resolved === 'dark' ? '#111a17' : '#f3efe4';
}

/** Re-apply when the OS colour scheme changes while "system" is selected. */
export function watchSystemTheme(onChange: (resolved: 'light' | 'dark') => void): () => void {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return () => undefined;
  const media = window.matchMedia(DARK_QUERY);
  const listener = (event: MediaQueryListEvent): void => onChange(event.matches ? 'dark' : 'light');
  media.addEventListener('change', listener);
  return () => media.removeEventListener('change', listener);
}

/** Cycle Light → Dark → System, used by the sidebar theme button. */
export function nextThemeMode(current: ThemeMode): ThemeMode {
  if (current === 'light') return 'dark';
  if (current === 'dark') return 'system';
  return 'light';
}
