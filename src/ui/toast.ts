import type { ToastOptions } from '../types';
import { escapeHtml } from './dom';
import { icon } from './icons';

interface ActiveToast {
  element: HTMLElement;
  timer: number;
  dismissTimer: number | null;
}

let active: ActiveToast | null = null;

function removeActive(): void {
  if (!active) return;
  window.clearTimeout(active.timer);
  if (active.dismissTimer !== null) window.clearTimeout(active.dismissTimer);
  active.element.remove();
  active = null;
}

/**
 * Show a single transient status message. A new toast replaces the current
 * one so rapid actions never stack up over the board.
 */
export function showToast(message: string, options: ToastOptions = {}): void {
  const root = document.getElementById('toast-root');
  if (!root) return;
  removeActive();

  const kind = options.kind ?? 'default';
  const element = document.createElement('div');
  element.className = `toast toast--${kind}`;
  element.setAttribute('role', kind === 'error' ? 'alert' : 'status');

  const actionMarkup =
    options.actionLabel && options.onAction
      ? `<button type="button" class="toast__action">${escapeHtml(options.actionLabel)}</button>`
      : '';

  element.innerHTML = `
    <span class="toast__icon">${icon(kind === 'error' ? 'alert' : 'check', 16)}</span>
    <span class="toast__message">${escapeHtml(message)}</span>
    ${actionMarkup}
    <button type="button" class="toast__close" aria-label="Dismiss notification">${icon('x', 14)}</button>
  `;

  const dismiss = (): void => {
    if (!active || active.element !== element) return;
    window.clearTimeout(active.timer);
    element.classList.remove('is-visible');
    active.dismissTimer = window.setTimeout(() => {
      if (active?.element === element) removeActive();
    }, 180);
  };

  const actionButton = element.querySelector<HTMLButtonElement>('.toast__action');
  actionButton?.addEventListener('click', () => {
    const callback = options.onAction;
    removeActive();
    callback?.();
  });
  element.querySelector<HTMLButtonElement>('.toast__close')?.addEventListener('click', dismiss);

  root.appendChild(element);
  // Start off-screen for the entrance transition, then slide in next frame.
  requestAnimationFrame(() => element.classList.add('is-visible'));

  const duration = options.duration ?? (options.onAction ? 6500 : 3600);
  const timer = window.setTimeout(dismiss, duration);
  active = { element, timer, dismissTimer: null };
}
