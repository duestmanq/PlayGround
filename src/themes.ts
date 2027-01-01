const KEY = 'pennywise-theme';
export function applyTheme(theme: 'light' | 'dark') { document.documentElement.dataset.theme = theme; localStorage.setItem(KEY, theme); }
export function toggleTheme() { const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'; applyTheme(next); return next; }
export function initTheme() { const saved = localStorage.getItem(KEY); applyTheme(saved === 'dark' ? 'dark' : 'light'); }
