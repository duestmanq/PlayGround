import type { Priority } from '../types';
import { escapeHtml } from '../ui/dom';
import { icon } from '../ui/icons';

/** Display order, highest urgency first. */
export const PRIORITY_ORDER: Priority[] = ['urgent', 'high', 'medium', 'low', 'none'];

export const PRIORITY_LABELS: Record<Priority, string> = {
  urgent: 'Urgent',
  high: 'High',
  medium: 'Medium',
  low: 'Low',
  none: 'No priority',
};

export const FILTERABLE_PRIORITIES: Priority[] = ['urgent', 'high', 'medium', 'low', 'none'];

export function isPriority(value: unknown): value is Priority {
  return typeof value === 'string' && value in PRIORITY_LABELS;
}

/** Flag icon coloured by priority. */
export function priorityFlag(priority: Priority, size = 14): string {
  return `<span class="priority-flag priority-flag--${priority}">${icon('flag', size)}</span>`;
}

/** Small coloured dot used in filter menus. */
export function priorityDot(priority: Priority): string {
  return `<span class="priority-dot priority-dot--${priority}" aria-hidden="true"></span>`;
}

/** Pill used on cards for high/urgent items. */
export function priorityPill(priority: Priority): string {
  if (priority !== 'high' && priority !== 'urgent') return '';
  return `<span class="priority-pill priority-pill--${priority}">${icon('flag', 12)}<span>${escapeHtml(
    PRIORITY_LABELS[priority],
  )}</span></span>`;
}

export function prioritySelectOptions(selected: Priority): string {
  return PRIORITY_ORDER.map(
    (priority) =>
      `<option value="${priority}" ${priority === selected ? 'selected' : ''}>${escapeHtml(
        PRIORITY_LABELS[priority],
      )}</option>`,
  ).join('');
}
