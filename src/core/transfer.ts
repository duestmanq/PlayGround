import type { BoardData } from '../types';
import { BOARD_VERSION } from '../data/seed';
import { parseBoardPayload, type ParseResult } from './schema';

/** Shape of the JSON file written by "Export board". */
export interface BoardExportPayload {
  app: 'Tandem';
  version: number;
  exportedAt: string;
  board: BoardData;
}

export const MAX_IMPORT_BYTES = 2_000_000;

export function serializeBoard(board: BoardData, now: Date = new Date()): string {
  const payload: BoardExportPayload = {
    app: 'Tandem',
    version: BOARD_VERSION,
    exportedAt: now.toISOString(),
    board,
  };
  return `${JSON.stringify(payload, null, 2)}\n`;
}

export function exportFilename(board: BoardData, now: Date = new Date()): string {
  const slug =
    board.title
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 40) || 'board';
  const date = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate(),
  ).padStart(2, '0')}`;
  return `tandem-${slug}-${date}.json`;
}

/** Trigger a browser download and return the filename that was used. */
export function exportBoard(board: BoardData, now: Date = new Date()): string {
  const filename = exportFilename(board, now);
  const blob = new Blob([serializeBoard(board, now)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.rel = 'noopener';
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
  return filename;
}

/** Read, parse and validate a user-selected JSON file. Never throws. */
export async function importBoardFile(file: File): Promise<ParseResult> {
  if (file.size > MAX_IMPORT_BYTES) {
    return { ok: false, error: 'That file is larger than 2 MB, which is too big for a board.' };
  }
  let text: string;
  try {
    text = await file.text();
  } catch {
    return { ok: false, error: "The file couldn't be read. Please try again." };
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(text) as unknown;
  } catch {
    return { ok: false, error: "That file isn't valid JSON. Choose a Tandem export (.json)." };
  }
  return parseBoardPayload(parsed);
}
