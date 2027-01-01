import type {
  BoardData,
  Card,
  ChecklistItem,
  Column,
  ColumnAccent,
  Label,
  LabelColor,
  Member,
  Priority,
} from '../types';
import { isValidDateKey } from './dates';
import { makeId, sanitizeId } from './ids';

export const MAX_COLUMNS = 8;
export const MAX_CARDS = 500;
export const MAX_LABELS = 24;
export const MAX_CHECKLIST_ITEMS = 60;

const LABEL_COLORS: LabelColor[] = [
  'coral',
  'amber',
  'lime',
  'teal',
  'sky',
  'violet',
  'rose',
  'slate',
];
const COLUMN_ACCENTS: ColumnAccent[] = ['slate', 'amber', 'violet', 'green'];
const PRIORITIES: Priority[] = ['none', 'low', 'medium', 'high', 'urgent'];

export type ParseResult =
  | { ok: true; board: BoardData }
  | { ok: false; error: string };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function cleanText(value: unknown, maxLength: number, fallback = ''): string {
  if (typeof value !== 'string') return fallback;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed.slice(0, maxLength) : fallback;
}

function isPriority(value: unknown): value is Priority {
  return typeof value === 'string' && PRIORITIES.includes(value as Priority);
}

function fallbackInitials(name: string): string {
  const words = name.split(/\s+/).filter(Boolean);
  if (words.length === 0) return '?';
  const letters = words.length === 1 ? words[0].slice(0, 2) : `${words[0][0]}${words[words.length - 1][0]}`;
  return letters.toUpperCase();
}

/**
 * Validate and normalise an imported or stored board.
 *
 * Accepts either a bare BoardData object or the wrapped export payload
 * `{ app: 'Tandem', version: 1, exportedAt, board }`. Unknown fields are
 * dropped, orphaned cards are attached to the first column and every ID is
 * sanitised so the result is always safe to persist and render.
 */
export function parseBoardPayload(input: unknown): ParseResult {
  if (!isRecord(input)) {
    return { ok: false, error: "That file doesn't contain a board." };
  }

  const candidate = 'board' in input ? input.board : input;
  if (!isRecord(candidate)) {
    return { ok: false, error: "That file doesn't contain a board." };
  }
  if (!Array.isArray(candidate.columns) || candidate.columns.length === 0) {
    return { ok: false, error: 'A board needs at least one column.' };
  }
  if (!isRecord(candidate.cards)) {
    return { ok: false, error: 'A board needs a cards list.' };
  }
  if (candidate.columns.length > MAX_COLUMNS) {
    return { ok: false, error: `A board can have at most ${MAX_COLUMNS} columns.` };
  }

  const rawCards = Object.entries(candidate.cards);
  if (rawCards.length > MAX_CARDS) {
    return { ok: false, error: `A board can hold at most ${MAX_CARDS} cards.` };
  }

  // --- Labels -------------------------------------------------------------
  const labels: Label[] = [];
  const labelIdMap = new Map<string, string>();
  const usedLabelIds = new Set<string>();
  if (Array.isArray(candidate.labels)) {
    for (const rawLabel of candidate.labels.slice(0, MAX_LABELS)) {
      if (!isRecord(rawLabel)) continue;
      const rawId = typeof rawLabel.id === 'string' ? rawLabel.id : '';
      let id = sanitizeId(rawLabel.id, 'label');
      while (usedLabelIds.has(id) || (rawId && labelIdMap.has(rawId))) id = makeId('label');
      usedLabelIds.add(id);
      if (rawId) labelIdMap.set(rawId, id);
      const color = LABEL_COLORS.includes(rawLabel.color as LabelColor)
        ? (rawLabel.color as LabelColor)
        : 'slate';
      labels.push({
        id,
        name: cleanText(rawLabel.name, 28, 'Untitled'),
        color,
      });
    }
  }

  // --- Members ------------------------------------------------------------
  const members: Member[] = [];
  const memberIdMap = new Map<string, string>();
  const usedMemberIds = new Set<string>();
  if (Array.isArray(candidate.members)) {
    for (const rawMember of candidate.members.slice(0, 50)) {
      if (!isRecord(rawMember)) continue;
      const rawId = typeof rawMember.id === 'string' ? rawMember.id : '';
      let id = sanitizeId(rawMember.id, 'member');
      while (usedMemberIds.has(id) || (rawId && memberIdMap.has(rawId))) id = makeId('member');
      usedMemberIds.add(id);
      if (rawId) memberIdMap.set(rawId, id);
      const name = cleanText(rawMember.name, 48, 'Teammate');
      const color =
        typeof rawMember.color === 'string' && /^#[0-9a-fA-F]{6}$/.test(rawMember.color)
          ? rawMember.color
          : '#5B7A70';
      const initials = cleanText(rawMember.initials, 3, fallbackInitials(name)).toUpperCase();
      members.push({
        id,
        name,
        role: cleanText(rawMember.role, 48, ''),
        color,
        initials,
      });
    }
  }

  // --- Cards --------------------------------------------------------------
  const cards: Record<string, Card> = {};
  const cardIdMap = new Map<string, string>();
  const usedCardIds = new Set<string>();
  const nowIso = new Date().toISOString();

  for (const [rawKey, rawCard] of rawCards) {
    if (!isRecord(rawCard)) continue;
    const rawId = typeof rawCard.id === 'string' && rawCard.id.trim() ? rawCard.id : rawKey;
    let id = sanitizeId(rawId, 'card');
    while (usedCardIds.has(id) || (rawId && cardIdMap.has(rawId))) id = makeId('card');
    usedCardIds.add(id);
    if (rawId) cardIdMap.set(rawId, id);
    if (rawKey && !cardIdMap.has(rawKey)) cardIdMap.set(rawKey, id);

    const title = cleanText(rawCard.title, 160, 'Untitled card');
    const description =
      typeof rawCard.description === 'string' ? rawCard.description.trim().slice(0, 4000) : '';
    const priority = isPriority(rawCard.priority) ? rawCard.priority : 'none';
    const dueDate = isValidDateKey(rawCard.dueDate) ? rawCard.dueDate : null;

    const rawLabelIds = Array.isArray(rawCard.labelIds) ? rawCard.labelIds : [];
    const labelIds: string[] = [];
    for (const rawLabelId of rawLabelIds) {
      if (typeof rawLabelId !== 'string') continue;
      const mapped = labelIdMap.get(rawLabelId);
      if (mapped && !labelIds.includes(mapped)) labelIds.push(mapped);
    }

    let assigneeId: string | null = null;
    if (typeof rawCard.assigneeId === 'string') {
      assigneeId = memberIdMap.get(rawCard.assigneeId) ?? null;
    }

    const checklist: ChecklistItem[] = [];
    const rawChecklist = Array.isArray(rawCard.checklist) ? rawCard.checklist : [];
    const usedChecklistIds = new Set<string>();
    for (const rawItem of rawChecklist.slice(0, MAX_CHECKLIST_ITEMS)) {
      if (!isRecord(rawItem)) continue;
      const text = cleanText(rawItem.text, 140);
      if (!text) continue;
      let itemId = sanitizeId(rawItem.id, 'step');
      while (usedChecklistIds.has(itemId)) itemId = makeId('step');
      usedChecklistIds.add(itemId);
      checklist.push({ id: itemId, text, done: rawItem.done === true });
    }

    cards[id] = {
      id,
      title,
      description,
      labelIds,
      priority,
      dueDate,
      assigneeId,
      checklist,
      createdAt:
        typeof rawCard.createdAt === 'string' && !Number.isNaN(Date.parse(rawCard.createdAt))
          ? rawCard.createdAt
          : nowIso,
    };
  }

  // --- Columns ------------------------------------------------------------
  const columns: Column[] = [];
  const usedColumnIds = new Set<string>();
  const placedCardIds = new Set<string>();

  for (const [index, rawColumn] of candidate.columns.entries()) {
    if (!isRecord(rawColumn)) continue;
    let id = sanitizeId(rawColumn.id, 'column');
    while (usedColumnIds.has(id)) id = makeId('column');
    usedColumnIds.add(id);

    const cardIds: string[] = [];
    const rawCardIds = Array.isArray(rawColumn.cardIds) ? rawColumn.cardIds : [];
    for (const rawCardId of rawCardIds) {
      if (typeof rawCardId !== 'string') continue;
      const mapped = cardIdMap.get(rawCardId);
      if (!mapped || placedCardIds.has(mapped)) continue;
      placedCardIds.add(mapped);
      cardIds.push(mapped);
    }

    columns.push({
      id,
      title: cleanText(rawColumn.title, 32, `Stage ${index + 1}`),
      accent: COLUMN_ACCENTS.includes(rawColumn.accent as ColumnAccent)
        ? (rawColumn.accent as ColumnAccent)
        : COLUMN_ACCENTS[index % COLUMN_ACCENTS.length],
      cardIds,
    });
  }

  if (columns.length === 0) {
    return { ok: false, error: 'A board needs at least one valid column.' };
  }

  // Never silently lose a card that was not referenced by any column.
  for (const cardId of Object.keys(cards)) {
    if (!placedCardIds.has(cardId)) {
      columns[0].cardIds.push(cardId);
      placedCardIds.add(cardId);
    }
  }

  return {
    ok: true,
    board: {
      title: cleanText(candidate.title, 60, 'Untitled board'),
      description: cleanText(candidate.description, 160, ''),
      columns,
      cards,
      labels,
      members,
    },
  };
}
