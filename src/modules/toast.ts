import { escapeHtml } from '../utils/dom';
import { icon } from './icons';

export type ToastKind = 'success' | 'error' | 'info';

const ICONS: Record<ToastKind, string> = {
  success: 'circle-check',
  error: 'alert',
  info: 'info',
};

function getRoot(): HTMLElement {
  let root = document.getElementById('toast-root');
  if (!root) {
    root = document.createElement('div');
    root.id = 'toast-root';
    root.className = 'toast-root';
    root.setAttribute('aria-live', 'polite');
    root.setAttribute('aria-atomic', 'false');
    document.body.appendChild(root);
  }
  return root;
}

export function toast(message: string, kind: ToastKind = 'success', duration = 3600): void {
  const root = getRoot();
  const el = document.createElement('div');
  el.className = `toast toast-${kind}`;
  el.setAttribute('role', kind === 'error' ? 'alert' : 'status');
  el.innerHTML = `<span class="toast-icon">${icon(ICONS[kind], 17)}</span><span class="toast-text">${escapeHtml(message)}</span>`;
  root.appendChild(el);
  while (root.children.length > 4) root.firstElementChild?.remove();
  window.setTimeout(() => {
    el.classList.add('toast-leaving');
    window.setTimeout(() => el.remove(), 220);
  }, duration);
}
