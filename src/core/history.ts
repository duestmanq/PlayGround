import type { BoardData, HistoryEntry, HistoryState } from '../types';

export const HISTORY_LIMIT = 60;

export function createHistory(): HistoryState {
  return { past: [], future: [] };
}

/** Deep copy so history snapshots never share references with live state. */
export function cloneBoard(board: BoardData): BoardData {
  return typeof structuredClone === 'function'
    ? structuredClone(board)
    : (JSON.parse(JSON.stringify(board)) as BoardData);
}

/**
 * Record a mutation: snapshot `current` as the state to return to, and drop
 * any redo branch because a new action has branched the timeline.
 */
export function pushPast(
  history: HistoryState,
  current: BoardData,
  label: string,
  limit: number = HISTORY_LIMIT,
): HistoryState {
  const past: HistoryEntry[] = [...history.past, { label, board: cloneBoard(current) }];
  if (past.length > limit) past.splice(0, past.length - limit);
  return { past, future: [] };
}

export interface HistoryStep {
  history: HistoryState;
  board: BoardData;
  label: string;
}

/** Step backwards one action, moving the current board onto the redo stack. */
export function undoHistory(
  history: HistoryState,
  current: BoardData,
  limit: number = HISTORY_LIMIT,
): HistoryStep | null {
  const entry = history.past[history.past.length - 1];
  if (!entry) return null;
  const past = history.past.slice(0, -1);
  const future: HistoryEntry[] = [
    { label: entry.label, board: cloneBoard(current) },
    ...history.future,
  ].slice(0, limit);
  return {
    history: { past, future },
    board: cloneBoard(entry.board),
    label: entry.label,
  };
}

/** Step forwards one action, moving the current board back onto the undo stack. */
export function redoHistory(
  history: HistoryState,
  current: BoardData,
  limit: number = HISTORY_LIMIT,
): HistoryStep | null {
  const entry = history.future[0];
  if (!entry) return null;
  const future = history.future.slice(1);
  const past: HistoryEntry[] = [...history.past, { label: entry.label, board: cloneBoard(current) }];
  if (past.length > limit) past.splice(0, past.length - limit);
  return {
    history: { past, future },
    board: cloneBoard(entry.board),
    label: entry.label,
  };
}

export function nextUndoLabel(history: HistoryState): string | null {
  return history.past[history.past.length - 1]?.label ?? null;
}

export function nextRedoLabel(history: HistoryState): string | null {
  return history.future[0]?.label ?? null;
}
