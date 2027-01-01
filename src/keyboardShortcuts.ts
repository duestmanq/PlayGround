export function registerShortcuts(actions: { add: () => void; search: () => void; help: () => void }) {
  const handler = (event: KeyboardEvent) => {
    const target = event.target as HTMLElement | null;
    if (target?.matches('input, textarea, select')) { if (event.key === 'Escape') target.blur(); return; }
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') { event.preventDefault(); actions.search(); }
    else if (event.key.toLowerCase() === 'n' && !event.metaKey && !event.ctrlKey) { event.preventDefault(); actions.add(); }
    else if (event.key === '?') actions.help();
  };
  window.addEventListener('keydown', handler);
  return () => window.removeEventListener('keydown', handler);
}
