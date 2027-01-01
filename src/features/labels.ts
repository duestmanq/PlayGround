import type { BoardData, Label, LabelColor } from '../types';
import { escapeHtml } from '../ui/dom';
import { icon } from '../ui/icons';

export const LABEL_COLORS: LabelColor[] = [
  'coral',
  'amber',
  'lime',
  'teal',
  'sky',
  'violet',
  'rose',
  'slate',
];

export const LABEL_COLOR_LABELS: Record<LabelColor, string> = {
  coral: 'Coral',
  amber: 'Amber',
  lime: 'Lime',
  teal: 'Teal',
  sky: 'Sky',
  violet: 'Violet',
  rose: 'Rose',
  slate: 'Slate',
};

const COLOR_SET = new Set<string>(LABEL_COLORS);

export function isLabelColor(value: unknown): value is LabelColor {
  return typeof value === 'string' && COLOR_SET.has(value);
}

export function findLabel(labels: Label[], id: string): Label | undefined {
  return labels.find((label) => label.id === id);
}

/** Read-only coloured pill shown on cards. */
export function labelChip(label: Label, className = ''): string {
  return `<span class="label-pill label-pill--${label.color}${className ? ` ${className}` : ''}">${escapeHtml(
    label.name,
  )}</span>`;
}

/** Toggle chip in the filter bar. */
export function labelFilterChip(label: Label, active: boolean): string {
  return `<button type="button" class="label-filter label-filter--${label.color}${
    active ? ' is-active' : ''
  }" data-action="toggle-label-filter" data-label-id="${escapeHtml(label.id)}" aria-pressed="${active}" title="${
    active ? 'Remove label filter: ' : 'Filter by label: '
  }${escapeHtml(label.name)}"><span class="label-filter__dot" aria-hidden="true"></span><span>${escapeHtml(
    label.name,
  )}</span>${active ? icon('check', 12, 'label-filter__check') : ''}</button>`;
}

/** Multi-select label picker used inside the card editor. */
export function labelPicker(labels: Label[], selectedIds: string[]): string {
  if (labels.length === 0) {
    return '<p class="field-hint">No labels exist on this board yet.</p>';
  }
  const selected = new Set(selectedIds);
  return labels
    .map((label) => {
      const active = selected.has(label.id);
      return `<button type="button" class="label-option label-option--${label.color}${
        active ? ' is-active' : ''
      }" data-action="toggle-label" data-label-id="${escapeHtml(label.id)}" aria-pressed="${active}">
        <span class="label-option__dot" aria-hidden="true"></span>
        <span class="label-option__name">${escapeHtml(label.name)}</span>
        <span class="label-option__check" aria-hidden="true">${icon('check', 12)}</span>
      </button>`;
    })
    .join('');
}

/** How many cards carry each label, used by the sidebar label list. */
export function labelCounts(board: BoardData): Array<{ label: Label; count: number }> {
  const counts = new Map<string, number>();
  for (const card of Object.values(board.cards)) {
    for (const labelId of card.labelIds) {
      counts.set(labelId, (counts.get(labelId) ?? 0) + 1);
    }
  }
  return board.labels.map((label) => ({ label, count: counts.get(label.id) ?? 0 }));
}
