import type { BoardData } from '../types';
import { createSeedBoard } from '../data/seed';
import { parseBoardPayload } from './schema';

export const BOARD_STORAGE_KEY = 'tandem.board.v1';
export const THEME_STORAGE_KEY = 'tandem.theme';

export interface LoadedBoard {
  board: BoardData;
  /** True when the data came from a valid saved board rather than the seed. */
  persisted: boolean;
}

/** Load the saved board, falling back to a fresh sample board if absent/corrupt. */
export function loadBoard(): LoadedBoard {
  try {
    const raw = window.localStorage.getItem(BOARD_STORAGE_KEY);
    if (raw) {
      const parsed = parseBoardPayload(JSON.parse(raw) as unknown);
      if (parsed.ok) return { board: parsed.board, persisted: true };
    }
  } catch {
    // Storage can be blocked (private mode, sandboxed iframe) or hold bad JSON.
  }
  return { board: createSeedBoard(), persisted: false };
}

/** Persist the board. Returns false if storage is unavailable or full. */
export function saveBoard(board: BoardData): boolean {
  try {
    window.localStorage.setItem(BOARD_STORAGE_KEY, JSON.stringify(board));
    return true;
  } catch {
    return false;
  }
}

export function clearSavedBoard(): void {
  try {
    window.localStorage.removeItem(BOARD_STORAGE_KEY);
  } catch {
    // Nothing to do when storage is blocked.
  }
}

/** True when localStorage can be written in this browsing context. */
export function canUseStorage(): boolean {
  try {
    const probe = '__tandem_probe__';
    window.localStorage.setItem(probe, '1');
    window.localStorage.removeItem(probe);
    return true;
  } catch {
    return false;
  }
}
