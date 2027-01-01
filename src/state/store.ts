import type { AppState, UIState } from '../types';
import {
  demoState,
  loadStateFromStorage,
  normalizeState,
  saveStateToStorage,
} from '../modules/storage';
import { toast } from '../modules/toast';
import { getDefaultReportMonth, monthKeyOf } from '../utils/date';

type Listener = () => void;

/**
 * Tiny observable store. State is cloned before each mutation so views always
 * receive a fresh object, then persisted to localStorage.
 */
class Store {
  private state: AppState | null = null;
  private ui: UIState = { selectedMonth: getDefaultReportMonth() };
  private listeners = new Set<Listener>();

  init(): void {
    const result = loadStateFromStorage();
    this.state = result.state;
    this.ui.selectedMonth = getDefaultReportMonth();
    if (!result.loadedFromStorage) {
      saveStateToStorage(this.state);
    }
  }

  getState(): AppState {
    if (!this.state) throw new Error('Store has not been initialized.');
    return this.state;
  }

  getUI(): UIState {
    return this.ui;
  }

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private emit(): void {
    for (const listener of this.listeners) listener();
  }

  /** Apply a mutation, persist it and notify every subscriber. */
  commit(mutator: (draft: AppState) => void, successMessage?: string): void {
    const draft = structuredClone(this.getState());
    mutator(draft);
    this.state = draft;
    const saved = saveStateToStorage(this.state);
    this.emit();
    if (!saved) {
      toast('Changes are live, but this browser could not save them locally.', 'error');
    } else if (successMessage) {
      toast(successMessage, 'success');
    }
  }

  /** Replace the whole data set (used when restoring a JSON backup). */
  replaceState(next: AppState, successMessage?: string): void {
    this.state = normalizeState(next);
    const saved = saveStateToStorage(this.state);
    this.emit();
    if (!saved) {
      toast('Changes are live, but this browser could not save them locally.', 'error');
    } else if (successMessage) {
      toast(successMessage, 'success');
    }
  }

  resetToDemo(): void {
    this.ui.selectedMonth = getDefaultReportMonth();
    this.replaceState(demoState(), 'Demo data restored.');
  }

  setMonth(monthKey: string): void {
    if (!/^\d{4}-\d{2}$/.test(monthKey)) return;
    this.ui.selectedMonth = monthKeyOf(`${monthKey}-01`);
    this.emit();
  }

  shiftMonth(delta: number): void {
    const [y, m] = this.ui.selectedMonth.split('-').map(Number);
    const dt = new Date(y, m - 1 + delta, 1);
    this.ui.selectedMonth = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
    this.emit();
  }
}

export const store = new Store();
