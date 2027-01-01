import '@fontsource-variable/manrope';
import '@fontsource/instrument-serif';
import './styles.css';

import type { CardEditorOpenOptions } from './types';
import { loadBoard } from './core/storage';
import { createStore } from './core/store';
import { getInitialTheme } from './core/themes';
import { exportBoard, importBoardFile } from './core/transfer';
import { makeId } from './core/ids';
import { createCardEditor } from './features/card-editor';
import { createCardMenu } from './features/card-menu';
import { renderBoardColumns } from './features/columns';
import { applyQuickView, mountFilterBar, quickViewOf } from './features/filters';
import { mountSearch } from './features/search';
import { isEditableTarget, eventElement } from './ui/dom';
import { icon } from './ui/icons';
import { showToast } from './ui/toast';

const app = document.getElementById('app');
if (!app) throw new Error('App root was not found');

const loaded = loadBoard();
const store = createStore({ board: loaded.board, theme: getInitialTheme() });

app.innerHTML = `
  <div class="app-shell">
    <aside class="sidebar" id="sidebar">
      <div class="brand"><span class="brand__mark">T</span><span>Tandem</span></div>
      <nav class="sidebar__nav" aria-label="Board views">
        <button type="button" class="nav-item" data-view="all">${icon('layers',17)}<span>All cards</span></button>
        <button type="button" class="nav-item" data-view="due">${icon('calendar',17)}<span>Due soon</span></button>
        <button type="button" class="nav-item" data-view="high">${icon('flag',17)}<span>High priority</span></button>
      </nav>
      <div class="sidebar__summary">
        <p class="eyebrow">This board</p>
        <div id="board-summary"></div>
      </div>
      <div class="sidebar__footer">
        <button type="button" class="icon-btn" id="theme-button" aria-label="Switch theme"></button>
        <button type="button" class="icon-btn" id="export-button" aria-label="Export board" title="Export board">${icon('download',18)}</button>
        <button type="button" class="icon-btn" id="import-button" aria-label="Import board" title="Import board">${icon('upload',18)}</button>
      </div>
    </aside>

    <main class="workspace">
      <header class="topbar">
        <button type="button" class="icon-btn sidebar-toggle" id="sidebar-toggle" aria-label="Toggle sidebar">${icon('menu',19)}</button>
        <div class="board-heading">
          <p class="eyebrow">Product launch</p>
          <h1 id="board-title"></h1>
        </div>
        <div class="topbar__actions">
          <div id="search-root" class="search-root"></div>
          <button type="button" class="icon-btn" id="undo-button" aria-label="Undo" title="Undo">${icon('undo',18)}</button>
          <button type="button" class="icon-btn" id="redo-button" aria-label="Redo" title="Redo">${icon('redo',18)}</button>
          <button type="button" class="btn btn--primary" id="add-card-button">${icon('plus',17)}<span>Add card</span></button>
        </div>
      </header>
      <div class="filterbar" id="filterbar"></div>
      <section class="board" id="board" aria-label="Kanban board"></section>
    </main>
  </div>
  <div id="overlay-root"></div>
  <div id="toast-root" aria-live="polite"></div>
  <input type="file" id="import-file" accept="application/json,.json" hidden />
`;

const boardEl = document.getElementById('board') as HTMLElement;
const sidebar = document.getElementById('sidebar') as HTMLElement;
const overlayRoot = document.getElementById('overlay-root') as HTMLElement;

const search = mountSearch(document.getElementById('search-root') as HTMLElement, {
  value: store.getState().ui.search,
  onInput: (value) => store.setUI({ search: value }),
});
const filterBar = mountFilterBar(document.getElementById('filterbar') as HTMLElement, store);
const editor = createCardEditor(overlayRoot, store, {
  onCommitted: (message) => showToast(message, { actionLabel: 'Undo', onAction: () => store.undo() }),
});
const menu = createCardMenu(overlayRoot, store.getState, {
  onEdit: (cardId) => editor.open({ mode: 'edit', cardId }),
  onMove: (cardId, toColumnId) => {
    store.commit('Move card', (draft) => {
      for (const column of draft.columns) {
        const index = column.cardIds.indexOf(cardId);
        if (index >= 0) column.cardIds.splice(index, 1);
      }
      draft.columns.find((column) => column.id === toColumnId)?.cardIds.push(cardId);
    });
    showToast('Card moved', { actionLabel: 'Undo', onAction: () => store.undo() });
  },
  onDuplicate: (cardId) => {
    const state = store.getState();
    const card = state.data.cards[cardId];
    if (!card) return;
    store.commit('Duplicate card', (draft) => {
      const copy = structuredClone(card);
      copy.id = makeId('card');
      copy.title = `${card.title} (copy)`;
      draft.cards[copy.id] = copy;
      for (const column of draft.columns) {
        if (column.cardIds.includes(cardId)) {
          column.cardIds.splice(column.cardIds.indexOf(cardId) + 1, 0, copy.id);
          break;
        }
      }
    });
    showToast('Card duplicated', { actionLabel: 'Undo', onAction: () => store.undo() });
  },
  onDelete: (cardId) => {
    store.commit('Delete card', (draft) => {
      delete draft.cards[cardId];
      for (const column of draft.columns) {
        column.cardIds = column.cardIds.filter((id) => id !== cardId);
      }
    });
    showToast('Card deleted', { actionLabel: 'Undo', onAction: () => store.undo() });
  },
});

function openCreate(columnId?: string): void {
  const options: CardEditorOpenOptions = { mode: 'create', columnId };
  editor.open(options);
}

function render(): void {
  const state = store.getState();
  document.documentElement.dataset.theme = state.theme;
  (document.getElementById('board-title') as HTMLElement).textContent = state.data.title;

  const themeButton = document.getElementById('theme-button') as HTMLButtonElement;
  themeButton.innerHTML = icon(state.theme === 'light' ? 'moon' : 'sun', 18);
  themeButton.title = state.theme === 'light' ? 'Switch to dark theme' : 'Switch to light theme';

  const undoButton = document.getElementById('undo-button') as HTMLButtonElement;
  const redoButton = document.getElementById('redo-button') as HTMLButtonElement;
  undoButton.disabled = !store.nextUndoLabel();
  redoButton.disabled = !store.nextRedoLabel();
  undoButton.title = store.nextUndoLabel() ? `Undo: ${store.nextUndoLabel()}` : 'Nothing to undo';
  redoButton.title = store.nextRedoLabel() ? `Redo: ${store.nextRedoLabel()}` : 'Nothing to redo';

  search.setValue(state.ui.search);
  filterBar.update();
  renderBoardColumns(boardEl, state);

  document.querySelectorAll<HTMLElement>('[data-view]').forEach((button) => {
    button.classList.toggle('is-active', button.dataset.view === quickViewOf(state));
  });

  const totalCards = Object.keys(state.data.cards).length;
  (document.getElementById('board-summary') as HTMLElement).innerHTML = `
    <div class="summary-row"><span>Cards</span><strong>${totalCards}</strong></div>
    <div class="summary-row"><span>Columns</span><strong>${state.data.columns.length}</strong></div>`;

  sidebar.classList.toggle('is-open', state.ui.sidebarOpen);
}

store.subscribe(render);

boardEl.addEventListener('click', (event) => {
  const target = eventElement(event);
  const action = target?.closest<HTMLElement>('[data-action]');
  if (action?.dataset.action === 'clear-criteria') {
    store.setUI({ search: '', filters: { labelIds: [], priorities: [], due: 'any' }, filterOpen: false });
    return;
  }
  const menuButton = target?.closest<HTMLElement>('[data-action="card-menu"]');
  if (menuButton?.dataset.cardId) {
    menu.open(menuButton.dataset.cardId, menuButton);
    return;
  }
  const addButton = target?.closest<HTMLElement>('[data-action="add-card"]');
  if (addButton) {
    openCreate(addButton.dataset.columnId);
    return;
  }
  const card = target?.closest<HTMLElement>('[data-card-id]');
  if (card?.dataset.cardId) editor.open({ mode: 'edit', cardId: card.dataset.cardId });
});

boardEl.addEventListener('dblclick', (event) => {
  const card = eventElement(event)?.closest<HTMLElement>('[data-card-id]');
  if (card?.dataset.cardId) editor.open({ mode: 'edit', cardId: card.dataset.cardId });
});

boardEl.addEventListener('keydown', (event) => {
  const card = eventElement(event)?.closest<HTMLElement>('[data-card-id]');
  if (!card?.dataset.cardId) return;
  if (event.key === 'Enter') {
    event.preventDefault();
    editor.open({ mode: 'edit', cardId: card.dataset.cardId });
  }
});

let draggedCardId: string | null = null;
boardEl.addEventListener('dragstart', (event) => {
  const card = eventElement(event)?.closest<HTMLElement>('[data-card-id]');
  if (!card?.dataset.cardId) return;
  draggedCardId = card.dataset.cardId;
  card.classList.add('is-dragging');
  if (event instanceof DragEvent) event.dataTransfer?.setData('text/plain', draggedCardId);
});
boardEl.addEventListener('dragend', (event) => {
  eventElement(event)?.closest<HTMLElement>('[data-card-id]')?.classList.remove('is-dragging');
  draggedCardId = null;
});
boardEl.addEventListener('dragover', (event) => {
  if (draggedCardId && (event.target as Element).closest('.column')) event.preventDefault();
});
boardEl.addEventListener('drop', (event) => {
  event.preventDefault();
  const column = eventElement(event)?.closest<HTMLElement>('[data-column-id]');
  if (!draggedCardId || !column?.dataset.columnId) return;
  const cardId = draggedCardId;
  const columnId = column.dataset.columnId;
  store.commit('Move card', (draft) => {
    for (const item of draft.columns) {
      const index = item.cardIds.indexOf(cardId);
      if (index >= 0) item.cardIds.splice(index, 1);
    }
    draft.columns.find((item) => item.id === columnId)?.cardIds.push(cardId);
  });
  draggedCardId = null;
  showToast('Card moved', { actionLabel: 'Undo', onAction: () => store.undo() });
});

(document.getElementById('add-card-button') as HTMLButtonElement).addEventListener('click', () => openCreate(store.getState().data.columns[0]?.id));
(document.getElementById('undo-button') as HTMLButtonElement).addEventListener('click', () => {
  const label = store.undo();
  if (label) showToast(`Undid: ${label}`);
});
(document.getElementById('redo-button') as HTMLButtonElement).addEventListener('click', () => {
  const label = store.redo();
  if (label) showToast(`Redid: ${label}`);
});
(document.getElementById('theme-button') as HTMLButtonElement).addEventListener('click', () => store.toggleTheme());
(document.getElementById('sidebar-toggle') as HTMLButtonElement).addEventListener('click', () => store.setUI({ sidebarOpen: !store.getState().ui.sidebarOpen }));

document.querySelectorAll<HTMLElement>('[data-view]').forEach((button) => {
  button.addEventListener('click', () => {
    const view = button.dataset.view;
    if (view === 'all' || view === 'due' || view === 'high') applyQuickView(store, view);
  });
});

(document.getElementById('export-button') as HTMLButtonElement).addEventListener('click', () => {
  const filename = exportBoard(store.getState().data);
  showToast(`Exported ${filename}`);
});
const importFile = document.getElementById('import-file') as HTMLInputElement;
(document.getElementById('import-button') as HTMLButtonElement).addEventListener('click', () => importFile.click());
importFile.addEventListener('change', async () => {
  const file = importFile.files?.[0];
  if (!file) return;
  const result = await importBoardFile(file);
  if (!result.ok) {
    showToast(result.error, { kind: 'error' });
  } else {
    store.commit('Import board', () => result.board);
    showToast('Board imported', { actionLabel: 'Undo', onAction: () => store.undo() });
  }
  importFile.value = '';
});

document.addEventListener('keydown', (event) => {
  if (isEditableTarget(event.target)) return;
  if (event.key === '/') {
    event.preventDefault();
    search.focus();
  } else if (event.key === 'n' || event.key === 'N') {
    event.preventDefault();
    openCreate(store.getState().data.columns[0]?.id);
  } else if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z') {
    event.preventDefault();
    if (event.shiftKey) store.redo(); else store.undo();
  } else if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'y') {
    event.preventDefault();
    store.redo();
  }
});

render();
