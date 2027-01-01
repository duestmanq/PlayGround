import type {
  AppState,
  BoardData,
  Card,
  Column,
  DueFilter,
  FilterState,
  Priority,
  QuickView,
} from '../types';
import type { Store } from '../core/store';
import { daysFromToday, todayKey } from '../core/dates';
import { escapeHtml, eventElement } from '../ui/dom';
import { icon } from '../ui/icons';
import { findLabel, labelFilterChip } from './labels';
import {
  FILTERABLE_PRIORITIES,
  PRIORITY_LABELS,
  priorityDot,
} from './priorities';
import { matchesSearch } from './search';

export interface DueOption {
  value: DueFilter;
  label: string;
  hint: string;
}

export const DUE_OPTIONS: DueOption[] = [
  { value: 'any', label: 'Any time', hint: 'No due-date filter' },
  { value: 'overdue', label: 'Overdue', hint: 'Past due and not in the final column' },
  { value: 'today', label: 'Today', hint: 'Due today' },
  { value: 'week', label: 'Next 7 days', hint: 'Due today through the next seven days' },
  { value: 'none', label: 'No due date', hint: 'Cards without a due date' },
];

export interface ColumnView {
  column: Column;
  cards: Card[];
  total: number;
  done: boolean;
}

export function createEmptyFilters(): FilterState {
  return { labelIds: [], priorities: [], due: 'any' };
}

/** The final column is treated as the archive: completed work is never overdue. */
export function isDoneColumn(column: Column, board: BoardData): boolean {
  return board.columns.length > 0 && board.columns[board.columns.length - 1].id === column.id;
}

function matchesDue(
  card: Card,
  due: DueFilter,
  done: boolean,
  today: string,
): boolean {
  if (due === 'any') return true;
  if (due === 'none') return card.dueDate === null;
  if (done || card.dueDate === null) return false;
  const diff = daysFromToday(card.dueDate, today);
  if (due === 'overdue') return diff < 0;
  if (due === 'today') return diff === 0;
  return diff >= 0 && diff <= 7;
}

/** Facet rules: OR inside labels and priorities, AND between facets. */
export function matchesFilters(
  card: Card,
  options: { done: boolean; filters: FilterState; today: string },
): boolean {
  const { done, filters, today } = options;
  if (
    filters.labelIds.length > 0 &&
    !filters.labelIds.some((labelId) => card.labelIds.includes(labelId))
  ) {
    return false;
  }
  if (filters.priorities.length > 0 && !filters.priorities.includes(card.priority)) {
    return false;
  }
  return matchesDue(card, filters.due, done, today);
}

/** Build the visible card list for every column under the current UI state. */
export function buildColumnViews(state: AppState, today: string = todayKey()): ColumnView[] {
  const { data, ui } = state;
  return data.columns.map((column) => {
    const done = isDoneColumn(column, data);
    const existing = column.cardIds
      .map((cardId) => data.cards[cardId])
      .filter((card): card is Card => Boolean(card));
    const cards = existing.filter(
      (card) =>
        matchesSearch(card, ui.search, data.labels, data.members) &&
        matchesFilters(card, { done, filters: ui.filters, today }),
    );
    return { column, cards, total: existing.length, done };
  });
}

export function countVisibleCards(state: AppState, today: string = todayKey()): number {
  return buildColumnViews(state, today).reduce((sum, view) => sum + view.cards.length, 0);
}

export function totalCards(board: BoardData): number {
  return Object.keys(board.cards).length;
}

/** Active, unfinished cards due today or within seven days. */
export function countDueSoon(board: BoardData, today: string = todayKey()): number {
  let count = 0;
  for (const column of board.columns) {
    if (isDoneColumn(column, board)) continue;
    for (const cardId of column.cardIds) {
      const card = board.cards[cardId];
      if (!card?.dueDate) continue;
      const diff = daysFromToday(card.dueDate, today);
      if (diff >= 0 && diff <= 7) count += 1;
    }
  }
  return count;
}

export function countHighPriority(board: BoardData): number {
  return Object.values(board.cards).filter(
    (card) => card.priority === 'urgent' || card.priority === 'high',
  ).length;
}

/** Number shown on the Filters button (labels + priorities + due date). */
export function countActiveFilters(filters: FilterState): number {
  return (
    filters.labelIds.length +
    filters.priorities.length +
    (filters.due === 'any' ? 0 : 1)
  );
}

export function hasActiveCriteria(filters: FilterState, search: string): boolean {
  return countActiveFilters(filters) > 0 || search.trim().length > 0;
}

/** Which sidebar quick view, if any, matches the current criteria. */
export function quickViewOf(state: AppState): QuickView {
  const { filters, search } = state.ui;
  const noSearch = search.trim() === '';
  const noLabels = filters.labelIds.length === 0;
  const noPriorities = filters.priorities.length === 0;
  if (noSearch && noLabels && noPriorities && filters.due === 'any') return 'all';
  if (noSearch && noLabels && noPriorities && filters.due === 'week') return 'due';
  if (
    noSearch &&
    noLabels &&
    filters.due === 'any' &&
    filters.priorities.length === 2 &&
    filters.priorities.includes('urgent') &&
    filters.priorities.includes('high')
  ) {
    return 'high';
  }
  return 'custom';
}

// ---------------------------------------------------------------------------
// Store actions used by the filter bar, sidebar and shortcuts
// ---------------------------------------------------------------------------

export function toggleLabelFilter(store: Store, labelId: string): void {
  const current = store.getState().ui.filters;
  const exists = current.labelIds.includes(labelId);
  const labelIds = exists
    ? current.labelIds.filter((id) => id !== labelId)
    : [...current.labelIds, labelId];
  store.setUI({ filters: { ...current, labelIds } });
}

export function togglePriorityFilter(store: Store, priority: Priority): void {
  const current = store.getState().ui.filters;
  const exists = current.priorities.includes(priority);
  const priorities = exists
    ? current.priorities.filter((item) => item !== priority)
    : [...current.priorities, priority];
  store.setUI({ filters: { ...current, priorities } });
}

export function setDueFilter(store: Store, due: DueFilter): void {
  const current = store.getState().ui.filters;
  store.setUI({ filters: { ...current, due } });
}

/** Reset label, priority and due filters while keeping the search query. */
export function resetFilters(store: Store): void {
  store.setUI({ filters: createEmptyFilters() });
}

/** Clear everything, including the search query. */
export function clearSearchAndFilters(store: Store): void {
  store.setUI({ search: '', filters: createEmptyFilters(), filterOpen: false });
}

export function applyQuickView(store: Store, view: Exclude<QuickView, 'custom'>): void {
  if (view === 'all') {
    store.setUI({
      search: '',
      filters: createEmptyFilters(),
      filterOpen: false,
      sidebarOpen: false,
    });
    return;
  }
  if (view === 'due') {
    store.setUI({
      search: '',
      filters: { labelIds: [], priorities: [], due: 'week' },
      filterOpen: false,
      sidebarOpen: false,
    });
    return;
  }
  store.setUI({
    search: '',
    filters: { labelIds: [], priorities: ['urgent', 'high'], due: 'any' },
    filterOpen: false,
    sidebarOpen: false,
  });
}

// ---------------------------------------------------------------------------
// Filter bar component
// ---------------------------------------------------------------------------

export interface FilterBarControl {
  update(): void;
  destroy(): void;
}

function popoverTemplate(state: AppState): string {
  const { filters } = state.ui;
  const activeCount = countActiveFilters(filters);
  const visible = countVisibleCards(state);
  const activeLabels = filters.labelIds
    .map((id) => findLabel(state.data.labels, id))
    .filter((label): label is NonNullable<typeof label> => Boolean(label));

  const labelsMarkup =
    activeLabels.length > 0
      ? `<div class="filter-group">
          <div class="filter-group__title"><span>Labels</span><span class="filter-group__hint">any of</span></div>
          <div class="filter-popover__active-labels">
            ${activeLabels
              .map(
                (label) =>
                  `<span class="label-pill label-pill--${label.color}">${escapeHtml(label.name)}</span>`,
              )
              .join('')}
          </div>
        </div>`
      : '';

  const priorityOptions = FILTERABLE_PRIORITIES.map((priority) => {
    const active = filters.priorities.includes(priority);
    return `<button type="button" class="filter-option${
      active ? ' is-active' : ''
    }" data-action="toggle-priority" data-priority="${priority}" aria-pressed="${active}">
      ${priorityDot(priority)}<span>${escapeHtml(PRIORITY_LABELS[priority])}</span>
      <span class="filter-option__check" aria-hidden="true">${icon('check', 12)}</span>
    </button>`;
  }).join('');

  const dueOptions = DUE_OPTIONS.map((option) => {
    const active = filters.due === option.value;
    return `<button type="button" class="filter-option${
      active ? ' is-active' : ''
    }" data-action="set-due" data-due="${option.value}" aria-pressed="${active}" title="${escapeHtml(
      option.hint,
    )}">
      <span>${escapeHtml(option.label)}</span>
      <span class="filter-option__check" aria-hidden="true">${icon('check', 12)}</span>
    </button>`;
  }).join('');

  const resultLabel = visible === 0 ? 'No matches' : `Show ${visible} ${visible === 1 ? 'card' : 'cards'}`;

  return `
    <div class="filter-popover__head">
      <div>
        <p class="eyebrow">Refine your view</p>
        <h3 class="filter-popover__title">Filter cards</h3>
      </div>
      <button type="button" class="icon-btn icon-btn--tiny" data-action="close-filters" aria-label="Close filters">${icon(
        'x',
        16,
      )}</button>
    </div>
    ${labelsMarkup}
    <div class="filter-group">
      <div class="filter-group__title"><span>Priority</span><span class="filter-group__hint">any of</span></div>
      <div class="filter-options">${priorityOptions}</div>
    </div>
    <div class="filter-group">
      <div class="filter-group__title"><span>Due date</span><span class="filter-group__hint">one</span></div>
      <div class="filter-options">${dueOptions}</div>
    </div>
    <div class="filter-popover__foot">
      <button type="button" class="btn btn--text btn--sm" data-action="reset-filters" ${
        activeCount === 0 ? 'disabled' : ''
      }>Reset filters</button>
      <button type="button" class="btn btn--primary btn--sm" data-action="close-filters">${escapeHtml(
        resultLabel,
      )}</button>
    </div>
  `;
}

export function mountFilterBar(root: HTMLElement, store: Store): FilterBarControl {
  root.innerHTML = `
    <div class="filterbar__labels" id="label-filter-list" role="group" aria-label="Filter by label"></div>
    <div class="filterbar__actions">
      <button type="button" class="filter-toggle" data-action="toggle-filters" aria-haspopup="dialog" aria-expanded="false" aria-controls="filter-popover">
        ${icon('sliders', 16)}
        <span>Filters</span>
        <span class="filter-toggle__badge" hidden>0</span>
      </button>
      <button type="button" class="filterbar__clear" data-action="clear-all" hidden>Clear all</button>
      <div class="filter-popover" id="filter-popover" role="dialog" aria-label="Filter cards" hidden></div>
    </div>
  `;

  const labelsEl = root.querySelector<HTMLElement>('#label-filter-list');
  const toggleButton = root.querySelector<HTMLButtonElement>('.filter-toggle');
  const badgeEl = root.querySelector<HTMLElement>('.filter-toggle__badge');
  const clearButton = root.querySelector<HTMLButtonElement>('.filterbar__clear');
  const popover = root.querySelector<HTMLElement>('#filter-popover');
  if (!labelsEl || !toggleButton || !badgeEl || !clearButton || !popover) {
    throw new Error('Filter bar failed to mount');
  }

  const update = (): void => {
    const state = store.getState();
    const { filters, search, filterOpen } = state.ui;
    const activeLabels = new Set(filters.labelIds);

    labelsEl.innerHTML =
      state.data.labels.length === 0
        ? '<span class="filterbar__hint">No labels on this board yet.</span>'
        : state.data.labels
            .map((label) => labelFilterChip(label, activeLabels.has(label.id)))
            .join('');

    const count = countActiveFilters(filters);
    badgeEl.textContent = String(count);
    badgeEl.hidden = count === 0;
    toggleButton.classList.toggle('is-active', count > 0 || filterOpen);
    toggleButton.setAttribute('aria-expanded', String(filterOpen));
    toggleButton.title = filterOpen ? 'Close filters' : 'Filter by priority or due date';

    clearButton.hidden = !hasActiveCriteria(filters, search);
    popover.hidden = !filterOpen;
    if (filterOpen) popover.innerHTML = popoverTemplate(state);
  };

  const handleClick = (event: MouseEvent): void => {
    const actionEl = eventElement(event)?.closest<HTMLElement>('[data-action]');
    if (!actionEl || !root.contains(actionEl)) return;
    const action = actionEl.dataset.action;

    switch (action) {
      case 'toggle-filters':
        store.setUI({ filterOpen: !store.getState().ui.filterOpen });
        break;
      case 'clear-all':
        clearSearchAndFilters(store);
        break;
      case 'reset-filters':
        resetFilters(store);
        break;
      case 'close-filters':
        store.setUI({ filterOpen: false });
        toggleButton.focus();
        break;
      case 'toggle-label-filter': {
        const labelId = actionEl.dataset.labelId;
        if (labelId) toggleLabelFilter(store, labelId);
        break;
      }
      case 'toggle-priority': {
        const priority = actionEl.dataset.priority as Priority | undefined;
        if (priority) togglePriorityFilter(store, priority);
        break;
      }
      case 'set-due': {
        const due = actionEl.dataset.due as DueFilter | undefined;
        if (due) setDueFilter(store, due);
        break;
      }
      default:
        break;
    }
  };

  const handleDocumentPointerDown = (event: PointerEvent): void => {
    if (!store.getState().ui.filterOpen) return;
    const target = event.target;
    if (target instanceof Node && root.contains(target)) return;
    store.setUI({ filterOpen: false });
  };

  root.addEventListener('click', handleClick);
  document.addEventListener('pointerdown', handleDocumentPointerDown);

  update();

  return {
    update,
    destroy(): void {
      root.removeEventListener('click', handleClick);
      document.removeEventListener('pointerdown', handleDocumentPointerDown);
    },
  };
}
