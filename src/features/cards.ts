import type { BoardData, Card, Column, Member } from '../types';
import { formatDueDate, todayKey } from '../core/dates';
import { escapeHtml } from '../ui/dom';
import { icon } from '../ui/icons';
import { findLabel, labelChip } from './labels';
import { priorityPill } from './priorities';
import { highlightText } from './search';

export function findMember(members: Member[], id: string | null): Member | undefined {
  if (!id) return undefined;
  return members.find((member) => member.id === id);
}

/** Coloured initials disc. Sizes: xs (20), sm (24), md (32), lg (40). */
export function avatarHtml(member: Member, size: 'xs' | 'sm' | 'md' | 'lg' = 'sm'): string {
  return `<span class="avatar avatar--${size}" style="--avatar-bg:${escapeHtml(
    member.color,
  )}" title="${escapeHtml(member.name)}" aria-label="${escapeHtml(member.name)}">${escapeHtml(
    member.initials,
  )}</span>`;
}

function cardAriaLabel(card: Card, board: BoardData, done: boolean, today: string): string {
  const parts: string[] = [`Card: ${card.title}`];
  const labels = card.labelIds
    .map((id) => findLabel(board.labels, id)?.name)
    .filter((name): name is string => Boolean(name));
  if (labels.length > 0) parts.push(`labels ${labels.join(', ')}`);
  if (card.priority !== 'none') parts.push(`${card.priority} priority`);
  if (card.dueDate) {
    const due = formatDueDate(card.dueDate, { done, today });
    parts.push(`due ${due.full}`);
  }
  const member = findMember(board.members, card.assigneeId);
  if (member) parts.push(`assigned to ${member.name}`);
  return parts.join(', ');
}

/**
 * Render one card. All user text passes through escapeHtml or highlightText,
 * which escapes before wrapping search matches in <mark>.
 */
export function cardTemplate(
  card: Card,
  board: BoardData,
  options: { column: Column; done: boolean; search: string; today?: string },
): string {
  const today = options.today ?? todayKey();
  const { column, done, search } = options;

  const labels = card.labelIds
    .map((id) => findLabel(board.labels, id))
    .filter((label): label is NonNullable<typeof label> => Boolean(label));
  const labelsHtml = labels.map((label) => labelChip(label)).join('');

  const due = card.dueDate ? formatDueDate(card.dueDate, { done, today }) : null;
  const doneSteps = card.checklist.filter((item) => item.done).length;
  const totalSteps = card.checklist.length;
  const allStepsDone = totalSteps > 0 && doneSteps === totalSteps;

  const metaParts: string[] = [];
  const priority = priorityPill(card.priority);
  if (priority) metaParts.push(priority);
  if (due) {
    metaParts.push(
      `<span class="meta-chip meta-chip--${due.tone}" title="Due ${escapeHtml(due.full)}">${icon(
        'calendar',
        13,
      )}<span>${escapeHtml(due.label)}</span></span>`,
    );
  }
  if (totalSteps > 0) {
    metaParts.push(
      `<span class="meta-chip meta-chip--steps${allStepsDone ? ' is-complete' : ''}" title="${doneSteps} of ${totalSteps} checklist steps done">${icon(
        allStepsDone ? 'checkCircle' : 'listChecks',
        13,
      )}<span>${doneSteps}/${totalSteps}</span></span>`,
    );
  }

  const assignee = findMember(board.members, card.assigneeId);
  const description = card.description.replace(/\s+/g, ' ').trim();

  return `
    <article
      class="card${done ? ' card--done' : ''}"
      data-card-id="${escapeHtml(card.id)}"
      data-column-id="${escapeHtml(column.id)}"
      tabindex="0"
      role="group"
      aria-roledescription="card"
      aria-label="${escapeHtml(cardAriaLabel(card, board, done, today))}"
    >
      <div class="card__top">
        <div class="card__labels">${labelsHtml}</div>
        <button
          type="button"
          class="card__menu-btn"
          data-action="card-menu"
          data-card-id="${escapeHtml(card.id)}"
          aria-haspopup="menu"
          aria-label="Actions for ${escapeHtml(card.title)}"
          title="Card actions"
        >${icon('more', 17)}</button>
      </div>
      <h3 class="card__title">${highlightText(card.title, search)}</h3>
      ${
        description
          ? `<p class="card__desc">${highlightText(description, search)}</p>`
          : ''
      }
      <div class="card__footer">
        <div class="card__meta">${metaParts.join('')}</div>
        ${assignee ? avatarHtml(assignee, 'sm') : ''}
      </div>
    </article>
  `;
}
