import type { Card, Label, Member } from '../types';
import { escapeHtml } from '../ui/dom';
import { icon } from '../ui/icons';

export interface SearchControl {
  /** Sync the input from state without clobbering the caret while typing. */
  setValue(value: string): void;
  focus(): void;
  destroy(): void;
}

export interface SearchOptions {
  value: string;
  onInput: (value: string) => void;
}

/** Mount the search field so it survives board re-renders and keeps focus. */
export function mountSearch(root: HTMLElement, options: SearchOptions): SearchControl {
  root.innerHTML = `
    <div class="search-box" role="search">
      <span class="search-box__icon" aria-hidden="true">${icon('search', 17)}</span>
      <input
        type="search"
        class="search-box__input"
        id="card-search"
        placeholder="Search cards…"
        aria-label="Search cards"
        autocomplete="off"
        autocapitalize="off"
        spellcheck="false"
        enterkeyhint="search"
      />
      <kbd class="search-box__kbd" aria-hidden="true">/</kbd>
      <button type="button" class="search-box__clear" aria-label="Clear search" hidden>${icon('x', 14)}</button>
    </div>
  `;

  const input = root.querySelector<HTMLInputElement>('.search-box__input');
  const clearButton = root.querySelector<HTMLButtonElement>('.search-box__clear');
  const kbd = root.querySelector<HTMLElement>('.search-box__kbd');
  if (!input || !clearButton || !kbd) throw new Error('Search field failed to mount');

  const syncControls = (): void => {
    const hasValue = input.value.length > 0;
    clearButton.hidden = !hasValue;
    kbd.hidden = hasValue;
    root.classList.toggle('has-value', hasValue);
  };

  const emit = (): void => {
    syncControls();
    options.onInput(input.value);
  };

  const handleInput = (): void => emit();
  const handleClear = (): void => {
    input.value = '';
    emit();
    input.focus();
  };
  const handleKeydown = (event: KeyboardEvent): void => {
    if (event.key !== 'Escape') return;
    event.stopPropagation();
    if (input.value.length > 0) {
      event.preventDefault();
      input.value = '';
      emit();
    } else {
      input.blur();
    }
  };

  input.addEventListener('input', handleInput);
  input.addEventListener('keydown', handleKeydown);
  clearButton.addEventListener('click', handleClear);

  input.value = options.value;
  syncControls();

  return {
    setValue(value: string): void {
      if (input.value !== value) input.value = value;
      syncControls();
    },
    focus(): void {
      input.focus();
      input.select();
    },
    destroy(): void {
      input.removeEventListener('input', handleInput);
      input.removeEventListener('keydown', handleKeydown);
      clearButton.removeEventListener('click', handleClear);
    },
  };
}

/** Lower-case search tokens; multiple words must all match. */
export function tokenizeQuery(query: string): string[] {
  const seen = new Set<string>();
  for (const token of query.toLowerCase().split(/\s+/)) {
    const cleaned = token.trim();
    if (cleaned) seen.add(cleaned);
  }
  return [...seen];
}

/**
 * A card matches when every search token appears in its title, description,
 * label names or assignee name.
 */
export function matchesSearch(
  card: Card,
  query: string,
  labels: Label[],
  members: Member[],
): boolean {
  const tokens = tokenizeQuery(query);
  if (tokens.length === 0) return true;

  const labelNames = card.labelIds
    .map((id) => labels.find((label) => label.id === id)?.name ?? '')
    .join(' ');
  const memberName = members.find((member) => member.id === card.assigneeId)?.name ?? '';
  const haystack = `${card.title} ${card.description} ${labelNames} ${memberName}`.toLowerCase();
  return tokens.every((token) => haystack.includes(token));
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Escape text and wrap search-token matches in <mark>. Matching happens on
 * the raw string before escaping, so queries like "amp" never match entities.
 */
export function highlightText(text: string, query: string): string {
  const tokens = tokenizeQuery(query).sort((a, b) => b.length - a.length);
  if (tokens.length === 0) return escapeHtml(text);

  const pattern = new RegExp(`(${tokens.map(escapeRegExp).join('|')})`, 'gi');
  return text
    .split(pattern)
    .map((part, index) => (index % 2 === 1 ? `<mark>${escapeHtml(part)}</mark>` : escapeHtml(part)))
    .join('');
}
