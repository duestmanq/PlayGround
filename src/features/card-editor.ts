import type {
  CardEditorDraft,
  CardEditorOpenOptions,
  Priority,
} from '../types';
import type { Store } from '../core/store';
import { formatDueDate } from '../core/dates';
import { makeId } from '../core/ids';
import { MAX_CHECKLIST_ITEMS } from '../core/schema';
import { escapeHtml, eventElement, trapFocus } from '../ui/dom';
import { icon } from '../ui/icons';
import { avatarHtml } from './cards';
import { labelPicker } from './labels';
import { isPriority, prioritySelectOptions } from './priorities';

export interface CardEditorCallbacks {
  /** Called after a save or delete commits, so the board can show an undo toast. */
  onCommitted(message: string): void;
}

export interface CardEditorController {
  open(options: CardEditorOpenOptions): void;
  close(restoreFocus?: boolean): void;
  isOpen(): boolean;
  destroy(): void;
}

function columnIdForCard(state: ReturnType<Store['getState']>, cardId: string): string | null {
  return state.data.columns.find((column) => column.cardIds.includes(cardId))?.id ?? null;
}

/**
 * The card editor drawer. It owns a local draft and only writes to the store
 * when the user saves, so cancelling or pressing Escape never touches history.
 */
export function createCardEditor(
  host: HTMLElement,
  store: Store,
  callbacks: CardEditorCallbacks,
): CardEditorController {
  let root: HTMLElement | null = null;
  let previousFocus: HTMLElement | null = null;
  let mode: 'create' | 'edit' = 'create';
  let editingCardId: string | null = null;
  let draft: CardEditorDraft | null = null;

  let formEl: HTMLFormElement | null = null;
  let titleInput: HTMLInputElement | null = null;
  let titleField: HTMLElement | null = null;
  let titleError: HTMLElement | null = null;
  let dueInput: HTMLInputElement | null = null;
  let dueClearButton: HTMLButtonElement | null = null;
  let dueHint: HTMLElement | null = null;
  let checklistEl: HTMLElement | null = null;
  let checklistSummary: HTMLElement | null = null;
  let checklistProgress: HTMLElement | null = null;
  let checklistBar: HTMLElement | null = null;
  let checklistInput: HTMLInputElement | null = null;

  const close = (restoreFocus = true): void => {
    if (!root) return;
    root.remove();
    root = null;
    draft = null;
    editingCardId = null;
    document.body.classList.remove('has-overlay');
    if (restoreFocus && previousFocus?.isConnected) previousFocus.focus();
    previousFocus = null;
  };

  const setTitleError = (show: boolean): void => {
    if (!titleField || !titleError || !titleInput) return;
    titleField.classList.toggle('has-error', show);
    titleError.hidden = !show;
    if (show) titleInput.setAttribute('aria-invalid', 'true');
    else titleInput.removeAttribute('aria-invalid');
  };

  const updateDueUi = (): void => {
    if (!draft) return;
    if (dueClearButton) dueClearButton.hidden = draft.dueDate === null;
    if (!dueHint) return;
    dueHint.classList.remove('is-overdue', 'is-today');
    if (!draft.dueDate) {
      dueHint.textContent = 'Optional';
      return;
    }
    const due = formatDueDate(draft.dueDate);
    if (due.tone === 'overdue') {
      dueHint.textContent = due.label;
      dueHint.classList.add('is-overdue');
    } else if (due.tone === 'today') {
      dueHint.textContent = 'Due today';
      dueHint.classList.add('is-today');
    } else if (due.tone === 'soon' && (due.label === 'Tomorrow' || due.label.length <= 3)) {
      dueHint.textContent = `Due ${due.label.toLowerCase()}`;
    } else {
      dueHint.textContent = `Due ${due.label}`;
    }
  };

  const updateChecklistSummary = (): void => {
    if (!draft || !checklistSummary || !checklistProgress || !checklistBar) return;
    const total = draft.checklist.length;
    const done = draft.checklist.filter((item) => item.done).length;
    checklistSummary.textContent = total === 0 ? 'No steps yet' : `${done} of ${total} done`;
    checklistProgress.hidden = total === 0;
    checklistBar.style.width = total === 0 ? '0%' : `${Math.round((done / total) * 100)}%`;
  };

  const renderChecklist = (): void => {
    if (!draft || !checklistEl) return;
    if (draft.checklist.length === 0) {
      checklistEl.innerHTML = '<p class="checklist__empty">Break this card into small, checkable steps.</p>';
    } else {
      checklistEl.innerHTML = draft.checklist
        .map(
          (item) => `<div class="check-row${item.done ? ' is-done' : ''}" data-step-id="${escapeHtml(
            item.id,
          )}">
            <label class="check-row__label">
              <input type="checkbox" class="check-row__box" data-step-toggle="${escapeHtml(
                item.id,
              )}" ${item.done ? 'checked' : ''} />
              <span class="check-row__text">${escapeHtml(item.text)}</span>
            </label>
            <button type="button" class="check-row__remove" data-action="remove-step" data-step-id="${escapeHtml(
              item.id,
            )}" aria-label="Remove step: ${escapeHtml(item.text)}" title="Remove step">${icon('x', 14)}</button>
          </div>`,
        )
        .join('');
    }
    updateChecklistSummary();
  };

  const addStep = (): void => {
    if (!draft || !checklistInput) return;
    const text = checklistInput.value.trim();
    if (!text) {
      checklistInput.focus();
      return;
    }
    if (draft.checklist.length >= MAX_CHECKLIST_ITEMS) {
      checklistInput.value = '';
      checklistInput.placeholder = 'Checklist is full';
      return;
    }
    draft.checklist.push({ id: makeId('step'), text, done: false });
    checklistInput.value = '';
    renderChecklist();
    checklistEl?.lastElementChild?.scrollIntoView({ block: 'nearest' });
    checklistInput.focus();
  };

  const removeStep = (stepId: string): void => {
    if (!draft) return;
    draft.checklist = draft.checklist.filter((item) => item.id !== stepId);
    renderChecklist();
    checklistInput?.focus();
  };

  const save = (): void => {
    if (!draft || !titleInput) return;
    const title = draft.title.trim();
    if (!title) {
      setTitleError(true);
      titleInput.focus();
      return;
    }

    const normalized = {
      title,
      description: draft.description.trim(),
      priority: draft.priority,
      dueDate: draft.dueDate,
      assigneeId: draft.assigneeId,
      labelIds: [...draft.labelIds],
      checklist: draft.checklist
        .map((item) => ({ ...item, text: item.text.trim() }))
        .filter((item) => item.text.length > 0),
      columnId: draft.columnId,
    };

    if (mode === 'create') {
      const newId = makeId('card');
      store.commit('Create card', (data) => {
        const target =
          data.columns.find((column) => column.id === normalized.columnId) ?? data.columns[0];
        data.cards[newId] = {
          id: newId,
          title: normalized.title,
          description: normalized.description,
          labelIds: normalized.labelIds.filter((id) => data.labels.some((label) => label.id === id)),
          priority: normalized.priority,
          dueDate: normalized.dueDate,
          assigneeId:
            normalized.assigneeId && data.members.some((member) => member.id === normalized.assigneeId)
              ? normalized.assigneeId
              : null,
          checklist: normalized.checklist.map((item) => ({ ...item })),
          createdAt: new Date().toISOString(),
        };
        target.cardIds.push(newId);
      });
      close(false);
      callbacks.onCommitted('Card created');
      return;
    }

    const cardId = editingCardId;
    if (!cardId) return;
    const state = store.getState();
    const existing = state.data.cards[cardId];
    if (!existing) {
      close(true);
      return;
    }

    const currentColumnId = columnIdForCard(state, cardId);
    const targetColumnId =
      state.data.columns.find((column) => column.id === normalized.columnId)?.id ??
      currentColumnId ??
      state.data.columns[0].id;
    const columnChanged = targetColumnId !== currentColumnId;

    const fieldChanged =
      existing.title !== normalized.title ||
      existing.description !== normalized.description ||
      existing.priority !== normalized.priority ||
      existing.dueDate !== normalized.dueDate ||
      existing.assigneeId !== normalized.assigneeId ||
      existing.labelIds.length !== normalized.labelIds.length ||
      existing.labelIds.some((id, index) => id !== normalized.labelIds[index]) ||
      JSON.stringify(existing.checklist) !== JSON.stringify(normalized.checklist);

    if (!fieldChanged && !columnChanged) {
      close(true);
      return;
    }

    store.commit('Update card', (data) => {
      const card = data.cards[cardId];
      if (!card) return;
      card.title = normalized.title;
      card.description = normalized.description;
      card.priority = normalized.priority;
      card.dueDate = normalized.dueDate;
      card.assigneeId =
        normalized.assigneeId && data.members.some((member) => member.id === normalized.assigneeId)
          ? normalized.assigneeId
          : null;
      card.labelIds = normalized.labelIds.filter((id) => data.labels.some((label) => label.id === id));
      card.checklist = normalized.checklist.map((item) => ({ ...item }));

      if (columnChanged) {
        for (const column of data.columns) {
          column.cardIds = column.cardIds.filter((id) => id !== cardId);
        }
        const target =
          data.columns.find((column) => column.id === targetColumnId) ?? data.columns[0];
        target.cardIds.push(cardId);
      }
    });
    close(false);
    callbacks.onCommitted('Card updated');
  };

  const handleAction = (actionEl: HTMLElement): void => {
    const action = actionEl.dataset.action;
    if (!draft) return;

    if (action === 'close-editor' || action === 'cancel') {
      close(true);
      return;
    }
    if (action === 'clear-due') {
      draft.dueDate = null;
      if (dueInput) dueInput.value = '';
      updateDueUi();
      dueInput?.focus();
      return;
    }
    if (action === 'set-assignee') {
      const memberId = actionEl.dataset.memberId || null;
      draft.assigneeId = memberId;
      root?.querySelectorAll<HTMLButtonElement>('.member-option').forEach((button) => {
        const active = (button.dataset.memberId || null) === memberId;
        button.classList.toggle('is-active', active);
        button.setAttribute('aria-pressed', String(active));
      });
      return;
    }
    if (action === 'toggle-label') {
      const labelId = actionEl.dataset.labelId;
      if (!labelId) return;
      const index = draft.labelIds.indexOf(labelId);
      const active = index === -1;
      if (active) draft.labelIds.push(labelId);
      else draft.labelIds.splice(index, 1);
      actionEl.classList.toggle('is-active', active);
      actionEl.setAttribute('aria-pressed', String(active));
      return;
    }
    if (action === 'add-step') {
      addStep();
      return;
    }
    if (action === 'remove-step') {
      const stepId = actionEl.dataset.stepId;
      if (stepId) removeStep(stepId);
      return;
    }
    if (action === 'delete-card') {
      const cardId = editingCardId;
      if (!cardId) return;
      store.commit('Delete card', (data) => {
        delete data.cards[cardId];
        for (const column of data.columns) {
          column.cardIds = column.cardIds.filter((id) => id !== cardId);
        }
      });
      close(false);
      callbacks.onCommitted('Card deleted');
    }
  };

  const handleRootClick = (event: MouseEvent): void => {
    const actionEl = eventElement(event)?.closest<HTMLElement>('[data-action]');
    if (!actionEl || !root?.contains(actionEl)) return;
    handleAction(actionEl);
  };

  const handleRootPointerDown = (event: PointerEvent): void => {
    if (event.target === root) close(true);
  };

  const handleFieldChange = (event: Event): void => {
    if (!draft) return;
    const target = event.target;
    if (
      !(
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement
      )
    ) {
      return;
    }
    const field = target.dataset.field;
    if (!field) return;
    if (field === 'title' && target instanceof HTMLInputElement) {
      draft.title = target.value;
      if (target.value.trim()) setTitleError(false);
    } else if (field === 'description' && target instanceof HTMLTextAreaElement) {
      draft.description = target.value;
    } else if (field === 'column' && target instanceof HTMLSelectElement) {
      draft.columnId = target.value;
    } else if (field === 'priority' && target instanceof HTMLSelectElement) {
      if (isPriority(target.value)) draft.priority = target.value as Priority;
    } else if (field === 'due' && target instanceof HTMLInputElement) {
      draft.dueDate = target.value || null;
      updateDueUi();
    }
  };

  const handleChecklistChange = (event: Event): void => {
    if (!draft) return;
    const target = event.target;
    if (!(target instanceof HTMLInputElement) || !target.dataset.stepToggle) return;
    const item = draft.checklist.find((step) => step.id === target.dataset.stepToggle);
    if (!item) return;
    item.done = target.checked;
    target.closest('.check-row')?.classList.toggle('is-done', item.done);
    updateChecklistSummary();
  };

  const handleRootKeydown = (event: KeyboardEvent): void => {
    if (!root) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      close(true);
      return;
    }
    if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
      event.preventDefault();
      save();
      return;
    }
    const panel = root.querySelector<HTMLElement>('.editor-panel');
    if (panel) trapFocus(event, panel);
  };

  const handleSubmit = (event: SubmitEvent): void => {
    event.preventDefault();
    save();
  };

  const open = (options: CardEditorOpenOptions): void => {
    close(false);
    const state = store.getState();
    const data = state.data;
    if (data.columns.length === 0) return;

    let base: CardEditorDraft;
    const isEdit = options.mode === 'edit';

    if (isEdit) {
      const card = options.cardId ? data.cards[options.cardId] : undefined;
      if (!card) return;
      mode = 'edit';
      editingCardId = card.id;
      base = {
        title: card.title,
        description: card.description,
        labelIds: [...card.labelIds],
        priority: card.priority,
        dueDate: card.dueDate,
        assigneeId: card.assigneeId,
        checklist: card.checklist.map((item) => ({ ...item })),
        columnId: columnIdForCard(state, card.id) ?? data.columns[0].id,
      };
    } else {
      mode = 'create';
      editingCardId = null;
      const requested = options.columnId
        ? data.columns.find((column) => column.id === options.columnId)
        : undefined;
      base = {
        title: '',
        description: '',
        labelIds: [],
        priority: 'none',
        dueDate: null,
        assigneeId: null,
        checklist: [],
        columnId: requested?.id ?? data.columns[0].id,
      };
    }

    draft = base;
    previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;

    const columnOptions = data.columns
      .map(
        (column) =>
          `<option value="${escapeHtml(column.id)}" ${
            column.id === base.columnId ? 'selected' : ''
          }>${escapeHtml(column.title)}</option>`,
      )
      .join('');

    const memberOptions = data.members
      .map((member) => {
        const active = base.assigneeId === member.id;
        return `<button type="button" class="member-option${active ? ' is-active' : ''}" data-action="set-assignee" data-member-id="${escapeHtml(
          member.id,
        )}" aria-pressed="${active}">${avatarHtml(member, 'xs')}<span>${escapeHtml(member.name)}</span></button>`;
      })
      .join('');

    const el = document.createElement('div');
    el.className = 'editor-overlay';
    el.innerHTML = `
      <aside class="editor-panel" role="dialog" aria-modal="true" aria-labelledby="editor-title" tabindex="-1">
        <header class="editor-head">
          <div>
            <p class="eyebrow">${isEdit ? 'Edit card' : 'New card'}</p>
            <h2 class="editor-title" id="editor-title">${isEdit ? 'Card details' : 'Add a card'}</h2>
          </div>
          <button type="button" class="icon-btn" data-action="close-editor" aria-label="Close editor" title="Close (Esc)">${icon(
            'x',
            18,
          )}</button>
        </header>
        <form class="editor-form" id="editor-form" novalidate>
          <div class="editor-body">
            <div class="field field--title">
              <label class="field-label" for="editor-title-input">Title <span class="field-required" aria-hidden="true">*</span></label>
              <input
                type="text"
                id="editor-title-input"
                class="input input--title"
                data-field="title"
                maxlength="160"
                placeholder="What needs to get done?"
                autocomplete="off"
                value="${escapeHtml(base.title)}"
                aria-describedby="editor-title-error"
              />
              <p class="field-error" id="editor-title-error" hidden>Give this card a short, clear title.</p>
            </div>

            <div class="field">
              <label class="field-label" for="editor-description">Description</label>
              <textarea
                id="editor-description"
                class="input textarea"
                data-field="description"
                rows="3"
                maxlength="2000"
                placeholder="Add context, links or acceptance notes…"
              >${escapeHtml(base.description)}</textarea>
            </div>

            <div class="field-grid">
              <div class="field">
                <label class="field-label" for="editor-column">Column</label>
                <div class="select-wrap">
                  <select id="editor-column" class="input select" data-field="column">${columnOptions}</select>
                  <span class="select-wrap__icon" aria-hidden="true">${icon('chevronDown', 15)}</span>
                </div>
              </div>
              <div class="field">
                <label class="field-label" for="editor-priority">Priority</label>
                <div class="select-wrap">
                  <select id="editor-priority" class="input select" data-field="priority">${prioritySelectOptions(
                    base.priority,
                  )}</select>
                  <span class="select-wrap__icon" aria-hidden="true">${icon('chevronDown', 15)}</span>
                </div>
              </div>
            </div>

            <div class="field">
              <div class="field__label-row">
                <label class="field-label" for="editor-due">Due date</label>
                <button type="button" class="link-btn" data-action="clear-due" ${
                  base.dueDate === null ? 'hidden' : ''
                }>Clear date</button>
              </div>
              <input
                type="date"
                id="editor-due"
                class="input input--date"
                data-field="due"
                value="${escapeHtml(base.dueDate ?? '')}"
              />
              <p class="field-hint" id="editor-due-hint">Optional</p>
            </div>

            <div class="field">
              <div class="field__label-row">
                <span class="field-label">Assignee</span>
                <span class="field-hint">One person</span>
              </div>
              <div class="member-picker" role="group" aria-label="Assignee">
                <button type="button" class="member-option${
                  base.assigneeId === null ? ' is-active' : ''
                }" data-action="set-assignee" data-member-id="" aria-pressed="${
                  base.assigneeId === null
                }"><span class="member-option__empty">${icon('user', 14)}</span><span>Unassigned</span></button>
                ${memberOptions}
              </div>
            </div>

            <div class="field">
              <div class="field__label-row">
                <span class="field-label">Labels</span>
                <span class="field-hint">Pick any that apply</span>
              </div>
              <div class="label-picker" role="group" aria-label="Labels">${labelPicker(
                data.labels,
                base.labelIds,
              )}</div>
            </div>

            <div class="field">
              <div class="field__label-row">
                <span class="field-label">Checklist</span>
                <span class="field-hint" id="editor-checklist-summary">No steps yet</span>
              </div>
              <div class="checklist-progress" id="editor-checklist-progress" hidden><span class="checklist-progress__bar"></span></div>
              <div class="checklist" id="editor-checklist"></div>
              <div class="check-add">
                <input
                  type="text"
                  id="editor-checklist-input"
                  class="input input--sm"
                  maxlength="140"
                  placeholder="Add a step and press Enter…"
                  aria-label="New checklist step"
                  autocomplete="off"
                />
                <button type="button" class="btn btn--soft btn--sm" data-action="add-step">Add</button>
              </div>
            </div>
          </div>

          <footer class="editor-foot">
            ${
              isEdit
                ? `<button type="button" class="btn btn--danger-ghost" data-action="delete-card">${icon(
                    'trash',
                    16,
                  )}<span>Delete</span></button>`
                : '<span class="editor-foot__note">Fields marked * are required</span>'
            }
            <div class="editor-foot__actions">
              <button type="button" class="btn btn--ghost" data-action="cancel">Cancel</button>
              <button type="submit" class="btn btn--primary" id="editor-save">${isEdit ? 'Save changes' : 'Create card'}</button>
            </div>
          </footer>
        </form>
      </aside>
    `;

    host.appendChild(el);
    root = el;
    document.body.classList.add('has-overlay');

    formEl = el.querySelector<HTMLFormElement>('#editor-form');
    titleInput = el.querySelector<HTMLInputElement>('#editor-title-input');
    titleField = el.querySelector<HTMLElement>('.field--title');
    titleError = el.querySelector<HTMLElement>('#editor-title-error');
    dueInput = el.querySelector<HTMLInputElement>('#editor-due');
    dueClearButton = el.querySelector<HTMLButtonElement>('[data-action="clear-due"]');
    dueHint = el.querySelector<HTMLElement>('#editor-due-hint');
    checklistEl = el.querySelector<HTMLElement>('#editor-checklist');
    checklistSummary = el.querySelector<HTMLElement>('#editor-checklist-summary');
    checklistProgress = el.querySelector<HTMLElement>('#editor-checklist-progress');
    checklistBar = el.querySelector<HTMLElement>('.checklist-progress__bar');
    checklistInput = el.querySelector<HTMLInputElement>('#editor-checklist-input');

    el.addEventListener('click', handleRootClick);
    el.addEventListener('pointerdown', handleRootPointerDown);
    el.addEventListener('input', handleFieldChange);
    el.addEventListener('change', handleFieldChange);
    el.addEventListener('keydown', handleRootKeydown);
    formEl?.addEventListener('submit', handleSubmit);
    checklistEl?.addEventListener('change', handleChecklistChange);
    checklistInput?.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' && !event.isComposing) {
        event.preventDefault();
        addStep();
      }
    });

    updateDueUi();
    renderChecklist();

    titleInput?.focus({ preventScroll: true });
  };

  return {
    open,
    close,
    isOpen: () => root !== null,
    destroy(): void {
      close(false);
    },
  };
}
