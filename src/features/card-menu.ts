import type { AppState } from '../types';
import { escapeHtml, eventElement } from '../ui/dom';
import { icon } from '../ui/icons';
import { COLUMN_ICONS } from './columns';

export interface CardMenuActions {
  onEdit(cardId: string): void;
  onMove(cardId: string, toColumnId: string): void;
  onDuplicate(cardId: string): void;
  onDelete(cardId: string): void;
}

export interface CardMenuController {
  open(cardId: string, anchor: HTMLElement): void;
  close(restoreFocus?: boolean): void;
  isOpen(): boolean;
  isOpenFor(cardId: string): boolean;
  destroy(): void;
}

/**
 * A single reusable popup menu for card actions. It lives on the overlay host
 * and closes on outside pointerdown, Escape, resize, scroll or Tab.
 */
export function createCardMenu(
  host: HTMLElement,
  getState: () => AppState,
  actions: CardMenuActions,
): CardMenuController {
  let menuEl: HTMLElement | null = null;
  let anchorEl: HTMLElement | null = null;
  let openCardId: string | null = null;

  const close = (restoreFocus = false): void => {
    if (!menuEl) return;
    menuEl.remove();
    menuEl = null;
    openCardId = null;
    window.removeEventListener('resize', handleViewportChange);
    window.removeEventListener('scroll', handleViewportChange, true);
    if (restoreFocus && anchorEl?.isConnected) anchorEl.focus();
    anchorEl = null;
  };

  const handleViewportChange = (): void => close(false);

  const handleDocumentPointerDown = (event: PointerEvent): void => {
    if (!menuEl) return;
    const target = event.target;
    if (target instanceof Node && menuEl.contains(target)) return;
    const menuButton = eventElement(event)?.closest<HTMLElement>('[data-action="card-menu"]');
    // Let the trigger's click handler toggle the menu instead of closing then reopening.
    if (menuButton) return;
    close(false);
  };

  const handleDocumentKeydown = (event: KeyboardEvent): void => {
    if (!menuEl || event.key !== 'Escape') return;
    event.preventDefault();
    event.stopPropagation();
    close(true);
  };

  const handleMenuClick = (event: MouseEvent): void => {
    const item = eventElement(event)?.closest<HTMLElement>('[data-menu-action]');
    if (!item || !menuEl?.contains(item) || item.hasAttribute('disabled')) return;
    const action = item.dataset.menuAction;
    const columnId = item.dataset.columnId;
    const cardId = openCardId;
    if (!cardId) return;
    close(false);
    if (action === 'edit') actions.onEdit(cardId);
    else if (action === 'move' && columnId) actions.onMove(cardId, columnId);
    else if (action === 'duplicate') actions.onDuplicate(cardId);
    else if (action === 'delete') actions.onDelete(cardId);
  };

  const handleMenuKeydown = (event: KeyboardEvent): void => {
    if (!menuEl) return;
    if (event.key === 'Tab') {
      close(false);
      return;
    }
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
    const items = Array.from(
      menuEl.querySelectorAll<HTMLButtonElement>('.menu__item:not([disabled])'),
    );
    if (items.length === 0) return;
    event.preventDefault();
    const currentIndex = items.indexOf(document.activeElement as HTMLButtonElement);
    let nextIndex = 0;
    if (event.key === 'ArrowDown') nextIndex = (currentIndex + 1) % items.length;
    else if (event.key === 'ArrowUp') nextIndex = (currentIndex - 1 + items.length) % items.length;
    else if (event.key === 'End') nextIndex = items.length - 1;
    items[nextIndex].focus();
  };

  document.addEventListener('pointerdown', handleDocumentPointerDown, true);
  document.addEventListener('keydown', handleDocumentKeydown, true);

  const positionMenu = (anchorRect: DOMRect): void => {
    if (!menuEl) return;
    const margin = 8;
    const rect = menuEl.getBoundingClientRect();
    let left = anchorRect.right - rect.width;
    left = Math.max(margin, Math.min(left, window.innerWidth - rect.width - margin));
    let top = anchorRect.bottom + 6;
    if (top + rect.height > window.innerHeight - margin) {
      top = Math.max(margin, anchorRect.top - rect.height - 6);
    }
    menuEl.style.left = `${Math.round(left)}px`;
    menuEl.style.top = `${Math.round(top)}px`;
    menuEl.style.visibility = 'visible';
  };

  const open = (cardId: string, anchor: HTMLElement): void => {
    close(false);
    const state = getState();
    const card = state.data.cards[cardId];
    if (!card) return;

    const currentColumn = state.data.columns.find((column) => column.cardIds.includes(cardId));
    const moveItems = state.data.columns
      .map((column) => {
        const current = column.id === currentColumn?.id;
        return `<button type="button" class="menu__item" role="menuitem" data-menu-action="move" data-column-id="${escapeHtml(
          column.id,
        )}" ${current ? 'disabled' : ''}>
          ${icon(COLUMN_ICONS[column.accent] ?? 'layers', 16)}
          <span class="menu__item-label">${escapeHtml(column.title)}</span>
          ${current ? `<span class="menu__item-check">${icon('check', 14)}</span>` : ''}
        </button>`;
      })
      .join('');

    menuEl = document.createElement('div');
    menuEl.className = 'menu card-menu';
    menuEl.setAttribute('role', 'menu');
    menuEl.setAttribute('aria-label', `Actions for ${card.title}`);
    menuEl.style.visibility = 'hidden';
    menuEl.innerHTML = `
      <div class="menu__caption">${escapeHtml(card.title)}</div>
      <div class="menu__label">Move to</div>
      ${moveItems}
      <div class="menu__divider" role="separator"></div>
      <button type="button" class="menu__item" role="menuitem" data-menu-action="edit">
        ${icon('edit', 16)}<span class="menu__item-label">Edit details</span>
      </button>
      <button type="button" class="menu__item" role="menuitem" data-menu-action="duplicate">
        ${icon('copy', 16)}<span class="menu__item-label">Duplicate card</span>
      </button>
      <div class="menu__divider" role="separator"></div>
      <button type="button" class="menu__item menu__item--danger" role="menuitem" data-menu-action="delete">
        ${icon('trash', 16)}<span class="menu__item-label">Delete card</span>
      </button>
    `;
    menuEl.addEventListener('click', handleMenuClick);
    menuEl.addEventListener('keydown', handleMenuKeydown);

    host.appendChild(menuEl);
    openCardId = cardId;
    anchorEl = anchor;
    window.addEventListener('resize', handleViewportChange);
    window.addEventListener('scroll', handleViewportChange, true);
    positionMenu(anchor.getBoundingClientRect());

    const firstEnabled = menuEl.querySelector<HTMLButtonElement>('.menu__item:not([disabled])');
    (firstEnabled ?? menuEl.querySelector<HTMLButtonElement>('.menu__item'))?.focus();
  };

  return {
    open,
    close,
    isOpen: () => menuEl !== null,
    isOpenFor: (cardId: string) => menuEl !== null && openCardId === cardId,
    destroy(): void {
      close(false);
      document.removeEventListener('pointerdown', handleDocumentPointerDown, true);
      document.removeEventListener('keydown', handleDocumentKeydown, true);
    },
  };
}
