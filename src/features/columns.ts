import type { AppState, ColumnAccent } from '../types';
import type { IconName } from '../ui/icons';
import { escapeHtml } from '../ui/dom';
import { icon } from '../ui/icons';
import { todayKey } from '../core/dates';
import {
  buildColumnViews,
  countActiveFilters,
  hasActiveCriteria,
  type ColumnView,
} from './filters';
import { cardTemplate } from './cards';

export const COLUMN_ICONS: Record<ColumnAccent, IconName> = {
  slate: 'inbox',
  amber: 'loader',
  violet: 'eye',
  green: 'checkCircle',
};

function emptyColumnMarkup(filtering: boolean): string {
  if (filtering) {
    return `<div class="column__empty">
      <span class="column__empty-icon">${icon('search', 18)}</span>
      <p class="column__empty-title">No matches here</p>
      <p class="column__empty-text">Try another filter or drop a card in.</p>
    </div>`;
  }
  return `<div class="column__empty">
    <span class="column__empty-icon">${icon('inbox', 18)}</span>
    <p class="column__empty-title">Nothing here yet</p>
    <p class="column__empty-text">Add a card or drag one into this stage.</p>
  </div>`;
}

function columnTemplate(view: ColumnView, state: AppState, filtering: boolean, today: string): string {
  const { column, cards, total, done } = view;
  const iconName = COLUMN_ICONS[column.accent] ?? 'layers';
  const countLabel = filtering
    ? `${cards.length} of ${total} cards shown`
    : `${total} ${total === 1 ? 'card' : 'cards'}`;
  const countText = filtering && cards.length !== total ? `${cards.length}/${total}` : String(total);

  const cardsHtml = cards
    .map((card) => cardTemplate(card, state.data, { column, done, search: state.ui.search, today }))
    .join('');

  return `
    <section
      class="column"
      data-column-id="${escapeHtml(column.id)}"
      data-accent="${column.accent}"
      aria-labelledby="column-title-${escapeHtml(column.id)}"
    >
      <header class="column__head">
        <div class="column__heading">
          <span class="column__icon" aria-hidden="true">${icon(iconName, 15)}</span>
          <h2 class="column__title" id="column-title-${escapeHtml(column.id)}">${escapeHtml(
            column.title,
          )}</h2>
          <span class="column__count" aria-label="${escapeHtml(countLabel)}">${escapeHtml(
            countText,
          )}</span>
        </div>
        <button
          type="button"
          class="column__quick-add"
          data-action="add-card"
          data-column-id="${escapeHtml(column.id)}"
          aria-label="Add card to ${escapeHtml(column.title)}"
          title="Add card to ${escapeHtml(column.title)}"
        >${icon('plus', 17)}</button>
      </header>
      <div class="column__cards" data-cards-container>
        ${cards.length > 0 ? cardsHtml : emptyColumnMarkup(filtering)}
      </div>
      <button
        type="button"
        class="column__add"
        data-action="add-card"
        data-column-id="${escapeHtml(column.id)}"
      >${icon('plus', 15)}<span>Add a card</span></button>
    </section>
  `;
}

function noResultsTemplate(state: AppState, total: number): string {
  const hasSearch = state.ui.search.trim().length > 0;
  const activeFilters = countActiveFilters(state.ui.filters);
  const title = hasSearch ? 'No cards match your search.' : 'No cards match these filters.';
  const detail = hasSearch
    ? `Try a shorter keyword or clear the view to see all ${total} cards again.`
    : `None of your ${total} cards fit this combination. Loosen a filter to bring work back into view.`;

  return `
    <div class="board-empty">
      <div class="board-empty__art" aria-hidden="true">
        ${icon('search', 30)}
        <span class="board-empty__spark">${icon('sparkle', 18)}</span>
      </div>
      <p class="eyebrow">Nothing in this view${activeFilters > 0 ? ` · ${activeFilters} active` : ''}</p>
      <h2 class="board-empty__title">${title}</h2>
      <p class="board-empty__text">${detail}</p>
      <button type="button" class="btn btn--primary" data-action="clear-criteria">${icon(
        'refresh',
        16,
      )}<span>Clear search &amp; filters</span></button>
    </div>
  `;
}

/**
 * Render every column (or the shared empty state) into the board container.
 * Drag and drop, card opening and menus are handled by delegated listeners
 * on the persistent board element in board.ts.
 */
export function renderBoardColumns(boardEl: HTMLElement, state: AppState, today: string = todayKey()): void {
  const views = buildColumnViews(state, today);
  const filtering = hasActiveCriteria(state.ui.filters, state.ui.search);
  const visible = views.reduce((sum, view) => sum + view.cards.length, 0);
  const total = Object.keys(state.data.cards).length;

  if (filtering && visible === 0) {
    boardEl.innerHTML = noResultsTemplate(state, total);
    boardEl.classList.add('board--empty');
    return;
  }

  boardEl.classList.remove('board--empty');
  boardEl.innerHTML = views.map((view) => columnTemplate(view, state, filtering, today)).join('');
}
