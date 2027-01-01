import type { AppState, BoardData, Theme, UIState } from '../types';
import {
  createHistory,
  nextRedoLabel,
  nextUndoLabel,
  pushPast,
  redoHistory,
  undoHistory,
} from './history';
import { saveBoard } from './storage';
import { applyTheme, nextTheme, persistTheme } from './themes';

export interface Store {
  getState(): AppState;
  subscribe(listener: (state: AppState) => void): () => void;
  /** Apply a board change as one undoable action. Returns the action label. */
  commit(label: string, mutator: (draft: BoardData) => BoardData | void): string;
  undo(): string | null;
  redo(): string | null;
  setUI(patch: Partial<UIState>): void;
  toggleTheme(): void;
  nextUndoLabel(): string | null;
  nextRedoLabel(): string | null;
}

export interface StoreInit {
  board: BoardData;
  theme: Theme;
  savedAt?: number | null;
}

function initialState(init: StoreInit): AppState {
  return {
    data: init.board,
    ui: {
      search: '',
      filters: { labelIds: [], priorities: [], due: 'any' },
      filterOpen: false,
      sidebarOpen: false,
    },
    history: createHistory(),
    theme: init.theme,
    savedAt: init.savedAt ?? null,
  };
}

/**
 * A tiny observable store. All mutations flow through `commit`, which
 * snapshots the previous board for undo, persists the new board and notifies
 * views. UI-only changes go through `setUI` and never pollute undo history.
 */
export function createStore(init: StoreInit): Store {
  let state = initialState(init);
  const listeners = new Set<(state: AppState) => void>();

  const notify = (): void => {
    for (const listener of listeners) listener(state);
  };

  const getState = (): AppState => state;

  const subscribe = (listener: (state: AppState) => void): (() => void) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  };

  const commit = (
    label: string,
    mutator: (draft: BoardData) => BoardData | void,
  ): string => {
    const draft = structuredClone(state.data);
    const returned = mutator(draft);
    const nextBoard = returned ?? draft;
    const history = pushPast(state.history, state.data, label);
    const saved = saveBoard(nextBoard);
    state = {
      ...state,
      data: nextBoard,
      history,
      savedAt: saved ? Date.now() : null,
    };
    notify();
    return label;
  };

  const undo = (): string | null => {
    const step = undoHistory(state.history, state.data);
    if (!step) return null;
    const saved = saveBoard(step.board);
    state = {
      ...state,
      data: step.board,
      history: step.history,
      savedAt: saved ? Date.now() : null,
    };
    notify();
    return step.label;
  };

  const redo = (): string | null => {
    const step = redoHistory(state.history, state.data);
    if (!step) return null;
    const saved = saveBoard(step.board);
    state = {
      ...state,
      data: step.board,
      history: step.history,
      savedAt: saved ? Date.now() : null,
    };
    notify();
    return step.label;
  };

  const setUI = (patch: Partial<UIState>): void => {
    const nextUI: UIState = { ...state.ui, ...patch };
    if (
      nextUI.search === state.ui.search &&
      nextUI.filterOpen === state.ui.filterOpen &&
      nextUI.sidebarOpen === state.ui.sidebarOpen &&
      nextUI.filters === state.ui.filters
    ) {
      return;
    }
    state = { ...state, ui: nextUI };
    notify();
  };

  const toggleTheme = (): void => {
    const theme = nextTheme(state.theme);
    applyTheme(theme);
    persistTheme(theme);
    state = { ...state, theme };
    notify();
  };

  return {
    getState,
    subscribe,
    commit,
    undo,
    redo,
    setUI,
    toggleTheme,
    nextUndoLabel: () => nextUndoLabel(state.history),
    nextRedoLabel: () => nextRedoLabel(state.history),
  };
}
