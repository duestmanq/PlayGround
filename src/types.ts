/**
 * Shared domain types for Tandem.
 *
 * Board data is the only thing that gets persisted and stored in undo history.
 * Search, filters, menus and theme are view concerns kept separately.
 */

export type Theme = 'light' | 'dark';

export type Priority = 'none' | 'low' | 'medium' | 'high' | 'urgent';

export type DueFilter = 'any' | 'overdue' | 'today' | 'week' | 'none';

export type LabelColor =
  | 'coral'
  | 'amber'
  | 'lime'
  | 'teal'
  | 'sky'
  | 'violet'
  | 'rose'
  | 'slate';

export type ColumnAccent = 'slate' | 'amber' | 'violet' | 'green';

export type QuickView = 'all' | 'due' | 'high' | 'custom';

export interface Label {
  id: string;
  name: string;
  color: LabelColor;
}

export interface Member {
  id: string;
  name: string;
  role: string;
  color: string;
  initials: string;
}

export interface ChecklistItem {
  id: string;
  text: string;
  done: boolean;
}

export interface Card {
  id: string;
  title: string;
  description: string;
  labelIds: string[];
  priority: Priority;
  /** Local calendar date in YYYY-MM-DD form, or null when no due date is set. */
  dueDate: string | null;
  assigneeId: string | null;
  checklist: ChecklistItem[];
  createdAt: string;
}

export interface Column {
  id: string;
  title: string;
  accent: ColumnAccent;
  cardIds: string[];
}

export interface BoardData {
  title: string;
  description: string;
  columns: Column[];
  cards: Record<string, Card>;
  labels: Label[];
  members: Member[];
}

export interface FilterState {
  /** Match cards carrying at least one of the selected labels. */
  labelIds: string[];
  /** Match cards with at least one of the selected priorities. */
  priorities: Priority[];
  due: DueFilter;
}

export interface UIState {
  search: string;
  filters: FilterState;
  filterOpen: boolean;
  sidebarOpen: boolean;
}

/** Snapshot of an earlier board together with the action that changed it. */
export interface HistoryEntry {
  label: string;
  board: BoardData;
}

export interface HistoryState {
  past: HistoryEntry[];
  future: HistoryEntry[];
}

export interface AppState {
  data: BoardData;
  ui: UIState;
  history: HistoryState;
  theme: Theme;
  /** Timestamp of the last successful local save, or null if saving failed. */
  savedAt: number | null;
}

export interface CardEditorDraft {
  title: string;
  description: string;
  labelIds: string[];
  priority: Priority;
  dueDate: string | null;
  assigneeId: string | null;
  checklist: ChecklistItem[];
  columnId: string;
}

export type ToastKind = 'default' | 'error';

export interface ToastOptions {
  kind?: ToastKind;
  actionLabel?: string;
  onAction?: () => void;
  duration?: number;
}

export interface CardEditorOpenOptions {
  mode: 'create' | 'edit';
  cardId?: string;
  columnId?: string;
}
