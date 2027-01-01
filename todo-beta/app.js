(() => {
  'use strict';

  /* ------------------------------------------------------------------------
     Configuration + shared constants
     ------------------------------------------------------------------------ */
  const STORAGE_KEY = 'todo-beta.tasks.v1';
  const MAX_LENGTH = 140;
  const RING_RADIUS = 26;
  const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;
  const TOAST_DURATION = 6000;
  const MINUTE = 60 * 1000;

  const CHECK_SVG = `
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M5 12.5 10 17l9-10"/>
    </svg>`;

  const TRASH_SVG = `
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M4.5 7h15"/>
      <path d="M9.5 7V5.4A1.4 1.4 0 0 1 10.9 4h2.2a1.4 1.4 0 0 1 1.4 1.4V7"/>
      <path d="M6.5 7l.8 11.1a1.6 1.6 0 0 0 1.6 1.5h6.2a1.6 1.6 0 0 0 1.6-1.5L17.5 7"/>
      <path d="M10 11v5M14 11v5"/>
    </svg>`;

  /* ------------------------------------------------------------------------
     Element references
     ------------------------------------------------------------------------ */
  const els = {
    form: document.getElementById('task-form'),
    input: document.getElementById('task-input'),
    formMessage: document.getElementById('form-message'),
    list: document.getElementById('task-list'),
    empty: document.getElementById('empty-state'),
    emptyTitle: document.getElementById('empty-title'),
    emptyText: document.getElementById('empty-text'),
    filterButtons: Array.from(document.querySelectorAll('.filter')),
    countAll: document.querySelector('[data-count="all"]'),
    countActive: document.querySelector('[data-count="active"]'),
    countCompleted: document.querySelector('[data-count="completed"]'),
    clearButton: document.getElementById('clear-completed'),
    openPill: document.getElementById('open-pill'),
    openCount: document.getElementById('open-count'),
    footerSummary: document.getElementById('footer-summary'),
    progressMeter: document.getElementById('ring-meter'),
    progressPercent: document.getElementById('progress-percent'),
    progressTitle: document.getElementById('progress-title'),
    progressNote: document.getElementById('progress-note'),
    todayLabel: document.getElementById('today-label'),
    savePill: document.getElementById('save-pill'),
    saveText: document.getElementById('save-text'),
    toast: document.getElementById('toast'),
    toastText: document.getElementById('toast-text'),
    toastUndo: document.getElementById('toast-undo'),
    liveRegion: document.getElementById('live-region'),
  };

  /* ------------------------------------------------------------------------
     State
     ------------------------------------------------------------------------ */
  let storageWritable = true;
  let filter = 'all';
  let newTaskId = null;
  let errorTimer = 0;
  let toastTimer = 0;
  let toastSnapshot = null;
  let tasks = loadTasks();

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* ------------------------------------------------------------------------
     Helpers
     ------------------------------------------------------------------------ */
  function makeId() {
    if (globalThis.crypto && typeof globalThis.crypto.randomUUID === 'function') {
      return globalThis.crypto.randomUUID();
    }
    return `task-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  }

  function plural(count, singular, pluralWord = `${singular}s`) {
    return count === 1 ? singular : pluralWord;
  }

  function truncate(text, limit) {
    return text.length > limit ? `${text.slice(0, limit - 1).trimEnd()}…` : text;
  }

  function cloneTasks(list) {
    return list.map((task) => ({ ...task }));
  }

  function createStarterTasks() {
    const now = Date.now();
    return [
      {
        id: makeId(),
        text: 'Send the revised timeline to Maya',
        completed: false,
        createdAt: now - 24 * MINUTE,
      },
      {
        id: makeId(),
        text: 'Pick up oat milk and lemons',
        completed: false,
        createdAt: now - 68 * MINUTE,
      },
      {
        id: makeId(),
        text: 'Outline the launch checklist',
        completed: true,
        createdAt: now - 132 * MINUTE,
      },
    ];
  }

  function normalizeTasks(value) {
    if (!Array.isArray(value)) return [];

    const seenIds = new Set();
    const normalized = [];

    for (const item of value) {
      if (!item || typeof item !== 'object' || typeof item.text !== 'string') continue;
      const text = item.text.replace(/\s+/g, ' ').trim().slice(0, MAX_LENGTH);
      if (!text) continue;

      let id = typeof item.id === 'string' && item.id ? item.id : makeId();
      if (seenIds.has(id)) id = makeId();
      seenIds.add(id);

      normalized.push({
        id,
        text,
        completed: Boolean(item.completed),
        createdAt: Number.isFinite(item.createdAt) ? item.createdAt : Date.now(),
      });
    }

    return normalized;
  }

  /* ------------------------------------------------------------------------
     Persistence (localStorage, with graceful failure)
     ------------------------------------------------------------------------ */
  function loadTasks() {
    let raw;

    try {
      raw = window.localStorage.getItem(STORAGE_KEY);
    } catch (error) {
      storageWritable = false;
      return createStarterTasks();
    }

    if (raw === null) {
      // First visit: seed a small starter list so the app feels alive right away.
      const starter = createStarterTasks();
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(starter));
      } catch (error) {
        storageWritable = false;
      }
      return starter;
    }

    try {
      return normalizeTasks(JSON.parse(raw));
    } catch (error) {
      // Corrupted data should not brick the app; start clean and repair storage.
      try {
        window.localStorage.setItem(STORAGE_KEY, '[]');
      } catch (writeError) {
        storageWritable = false;
      }
      return [];
    }
  }

  function persist() {
    if (!storageWritable) {
      renderSaveState();
      return false;
    }

    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
      return true;
    } catch (error) {
      storageWritable = false;
      renderSaveState();
      return false;
    }
  }

  function renderSaveState() {
    const message = storageWritable ? 'Saved to this device' : 'Not saving — storage blocked';
    const tooltip = storageWritable
      ? 'Tasks are saved in this browser'
      : 'Your browser is blocking local storage. Changes will be lost when you reload.';

    if (els.saveText.textContent !== message) els.saveText.textContent = message;
    if (els.savePill.title !== tooltip) els.savePill.title = tooltip;
    els.savePill.classList.toggle('is-error', !storageWritable);
  }

  /* ------------------------------------------------------------------------
     Small announcements
     ------------------------------------------------------------------------ */
  function announce(message) {
    els.liveRegion.textContent = message;
  }

  function setDateLabel() {
    try {
      const now = new Date();
      const weekday = now.toLocaleDateString('en-US', { weekday: 'long' });
      const monthDay = now.toLocaleDateString('en-US', { month: 'long', day: 'numeric' });
      els.todayLabel.textContent = `${weekday} · ${monthDay}`;
    } catch (error) {
      els.todayLabel.textContent = 'Today';
    }
  }

  /* ------------------------------------------------------------------------
     Rendering
     ------------------------------------------------------------------------ */
  function getCounts() {
    const total = tasks.length;
    const completed = tasks.reduce((sum, task) => sum + (task.completed ? 1 : 0), 0);
    return { total, completed, active: total - completed };
  }

  function createTaskElement(task) {
    const item = document.createElement('li');
    item.className = 'task-item';
    item.dataset.id = task.id;
    if (task.completed) item.classList.add('is-completed');
    if (task.id === newTaskId) item.classList.add('is-entering');

    const label = document.createElement('label');
    label.className = 'task-main';

    const toggle = document.createElement('input');
    toggle.type = 'checkbox';
    toggle.className = 'task-toggle';
    toggle.checked = task.completed;
    toggle.setAttribute(
      'aria-label',
      task.completed ? `Mark “${task.text}” as not done` : `Mark “${task.text}” as done`,
    );

    const check = document.createElement('span');
    check.className = 'check-visual';
    check.setAttribute('aria-hidden', 'true');
    check.innerHTML = CHECK_SVG;

    const text = document.createElement('span');
    text.className = 'task-text';
    text.textContent = task.text;

    label.append(toggle, check, text);

    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'delete-button';
    remove.dataset.action = 'delete';
    remove.setAttribute('aria-label', `Delete “${task.text}”`);
    remove.title = 'Delete task';
    remove.innerHTML = TRASH_SVG;

    item.append(label, remove);
    return item;
  }

  function emptyCopyFor(counts) {
    if (counts.total === 0) {
      return {
        title: 'A blank page.',
        text: 'Add your first task above — small steps count.',
      };
    }
    if (filter === 'active' && counts.active === 0) {
      return {
        title: 'Nothing left to do.',
        text: 'Every task is checked off. Take the win.',
      };
    }
    if (filter === 'completed') {
      return {
        title: 'No finished tasks yet.',
        text: 'Check something off and it’ll land here.',
      };
    }
    return {
      title: 'Nothing here right now.',
      text: 'Add a task above or switch to another view.',
    };
  }

  function renderProgress(counts) {
    const { total, completed, active } = counts;
    const percent = total === 0 ? 0 : Math.round((completed / total) * 100);

    els.progressMeter.style.strokeDashoffset = String(RING_CIRCUMFERENCE * (1 - percent / 100));
    els.progressPercent.textContent = `${percent}%`;

    if (total === 0) {
      els.progressTitle.textContent = 'A clear page';
      els.progressNote.textContent = 'Add a task above to get started.';
    } else if (percent === 100) {
      els.progressTitle.textContent = 'All done — nicely played.';
      els.progressNote.textContent = 'Everything is checked off. Enjoy the rest of your day.';
    } else if (completed === 0) {
      els.progressTitle.textContent = `${active} ${plural(active, 'task')} to go`;
      els.progressNote.textContent = 'Pick the easiest one and start there.';
    } else {
      els.progressTitle.textContent = `${completed} of ${total} done`;
      els.progressNote.textContent = percent >= 50
        ? 'More than halfway there. Keep the streak going.'
        : 'A solid start. One thing at a time.';
    }
  }

  // Counts, filters, badges, footer and the progress ring — everything except the rows.
  function updateChrome(counts) {
    els.countAll.textContent = String(counts.total);
    els.countActive.textContent = String(counts.active);
    els.countCompleted.textContent = String(counts.completed);

    for (const button of els.filterButtons) {
      const isActive = button.dataset.filter === filter;
      button.classList.toggle('is-active', isActive);
      button.setAttribute('aria-pressed', String(isActive));
    }

    els.openCount.textContent = counts.total > 0 && counts.active === 0 ? 'All done' : `${counts.active} open`;
    els.openPill.classList.toggle('is-complete', counts.total > 0 && counts.active === 0);
    els.clearButton.hidden = counts.completed === 0;

    if (counts.total === 0) {
      els.footerSummary.textContent = 'No tasks yet';
    } else if (counts.active === 0) {
      els.footerSummary.textContent = `${counts.total} ${plural(counts.total, 'task')} · all done`;
    } else {
      els.footerSummary.textContent = `${counts.total} ${plural(counts.total, 'task')} · ${counts.active} remaining`;
    }

    renderProgress(counts);
  }

  function render() {
    const counts = getCounts();
    updateChrome(counts);

    // Visible tasks
    const visible = tasks.filter((task) => {
      if (filter === 'active') return !task.completed;
      if (filter === 'completed') return task.completed;
      return true;
    });

    const previousScroll = els.list.scrollTop;

    if (visible.length === 0) {
      const copy = emptyCopyFor(counts);
      els.list.replaceChildren();
      els.list.hidden = true;
      els.emptyTitle.textContent = copy.title;
      els.emptyText.textContent = copy.text;
      els.empty.hidden = false;
    } else {
      const fragment = document.createDocumentFragment();
      for (const task of visible) fragment.append(createTaskElement(task));
      els.empty.hidden = true;
      els.list.hidden = false;
      els.list.replaceChildren(fragment);
      els.list.scrollTop = newTaskId ? 0 : previousScroll;
    }

    newTaskId = null;
  }

  /* ------------------------------------------------------------------------
     Actions
     ------------------------------------------------------------------------ */
  function showComposerError(message) {
    els.formMessage.textContent = message;
    els.input.setAttribute('aria-invalid', 'true');

    window.clearTimeout(errorTimer);
    els.form.classList.remove('is-error');
    // Force a reflow so the shake can replay on repeated empty submissions.
    void els.form.offsetWidth;
    els.form.classList.add('is-error');
    els.input.focus();

    errorTimer = window.setTimeout(() => {
      els.form.classList.remove('is-error');
      els.input.removeAttribute('aria-invalid');
    }, 700);
  }

  function clearComposerError() {
    window.clearTimeout(errorTimer);
    els.form.classList.remove('is-error');
    els.input.removeAttribute('aria-invalid');
    els.formMessage.textContent = '';
  }

  function addTask(rawText) {
    const text = rawText.replace(/\s+/g, ' ').trim();
    if (!text) {
      showComposerError('Give your task a name first.');
      return;
    }

    hideToast();

    const task = {
      id: makeId(),
      text: text.slice(0, MAX_LENGTH),
      completed: false,
      createdAt: Date.now(),
    };

    // A brand-new task is always active, so leave the "Done" view to show it.
    if (filter === 'completed') filter = 'all';

    tasks.unshift(task);
    newTaskId = task.id;
    persist();
    render();

    els.input.value = '';
    clearComposerError();
    announce(`Added “${task.text}”.`);
  }

  function findTask(id) {
    return tasks.find((task) => task.id === id);
  }

  function toggleTask(id) {
    const task = findTask(id);
    if (!task) return;

    hideToast();

    task.completed = !task.completed;
    persist();

    const label = task.completed ? `Mark “${task.text}” as not done` : `Mark “${task.text}” as done`;
    const stillVisible = filter === 'all'
      || (filter === 'active' && !task.completed)
      || (filter === 'completed' && task.completed);

    if (!stillVisible) {
      // The row no longer belongs in this view (e.g. completing a task while
      // filtering by Active), so rebuild the list without it.
      render();
    } else {
      const item = Array.from(els.list.children).find((child) => child.dataset.id === id);
      const toggle = item ? item.querySelector('.task-toggle') : null;
      const check = item ? item.querySelector('.check-visual') : null;

      if (item && toggle instanceof HTMLInputElement && check) {
        // Update in place so keyboard focus stays on the checkbox.
        item.classList.toggle('is-completed', task.completed);
        toggle.checked = task.completed;
        toggle.setAttribute('aria-label', label);
        check.classList.remove('is-popping');
        void check.offsetWidth;
        check.classList.add('is-popping');
        updateChrome(getCounts());
      } else {
        render();
      }
    }

    announce(task.completed ? `“${task.text}” marked done.` : `“${task.text}” marked active.`);
  }

  function deleteTask(id, item) {
    if (!findTask(id)) return;

    const finish = () => {
      const index = tasks.findIndex((task) => task.id === id);
      if (index === -1) return;

      const snapshot = cloneTasks(tasks);
      const [removed] = tasks.splice(index, 1);

      persist();
      render();
      showToast(`Deleted “${truncate(removed.text, 34)}”.`, snapshot);
    };

    if (!item || reduceMotion.matches || typeof item.animate !== 'function') {
      finish();
      return;
    }

    item.classList.add('is-leaving');
    const animation = item.animate(
      [
        { opacity: 1, transform: 'translateX(0) scale(1)' },
        { opacity: 0, transform: 'translateX(14px) scale(0.985)' },
      ],
      { duration: 160, easing: 'ease-in', fill: 'forwards' },
    );

    animation.finished.then(finish).catch(finish);
  }

  function clearCompleted() {
    const completedCount = tasks.filter((task) => task.completed).length;
    if (completedCount === 0) return;

    hideToast();

    const snapshot = cloneTasks(tasks);
    tasks = tasks.filter((task) => !task.completed);

    persist();
    render();
    showToast(
      completedCount === 1
        ? 'Cleared 1 completed task.'
        : `Cleared ${completedCount} completed tasks.`,
      snapshot,
    );
  }

  function setFilter(nextFilter) {
    if (!['all', 'active', 'completed'].includes(nextFilter) || nextFilter === filter) return;
    filter = nextFilter;
    els.list.scrollTop = 0;
    render();
  }

  /* ------------------------------------------------------------------------
     Undo toast
     ------------------------------------------------------------------------ */
  function showToast(message, snapshot) {
    toastSnapshot = snapshot;
    els.toastText.textContent = message;
    els.toast.classList.add('is-visible');

    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(hideToast, TOAST_DURATION);
  }

  function hideToast() {
    window.clearTimeout(toastTimer);
    toastTimer = 0;
    toastSnapshot = null;
    els.toast.classList.remove('is-visible');
  }

  function undoLastAction() {
    if (!toastSnapshot) return;

    tasks = toastSnapshot;
    persist();
    render();
    hideToast();
    announce('Action undone.');
  }

  /* ------------------------------------------------------------------------
     Events
     ------------------------------------------------------------------------ */
  els.form.addEventListener('submit', (event) => {
    event.preventDefault();
    addTask(els.input.value);
  });

  els.input.addEventListener('input', () => {
    if (els.form.classList.contains('is-error') || els.input.hasAttribute('aria-invalid')) {
      clearComposerError();
    }
  });

  els.input.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      if (els.input.value) {
        els.input.value = '';
        clearComposerError();
      } else {
        els.input.blur();
      }
    }
  });

  els.list.addEventListener('change', (event) => {
    const target = event.target;
    if (!(target instanceof HTMLInputElement) || !target.classList.contains('task-toggle')) return;
    const item = target.closest('.task-item');
    if (item) toggleTask(item.dataset.id);
  });

  els.list.addEventListener('click', (event) => {
    const button = event.target instanceof Element ? event.target.closest('.delete-button') : null;
    if (!button) return;
    const item = button.closest('.task-item');
    if (item) deleteTask(item.dataset.id, item);
  });

  for (const button of els.filterButtons) {
    button.addEventListener('click', () => setFilter(button.dataset.filter));
  }

  els.clearButton.addEventListener('click', clearCompleted);
  els.toastUndo.addEventListener('click', undoLastAction);

  document.addEventListener('keydown', (event) => {
    if (event.key !== '/' || event.metaKey || event.ctrlKey || event.altKey) return;

    const target = event.target;
    const isEditable = target instanceof HTMLElement
      && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName));
    if (isEditable) return;

    event.preventDefault();
    els.input.focus();
  });

  // Keep multiple open tabs in sync when another tab edits the same list.
  window.addEventListener('storage', (event) => {
    if (event.key !== STORAGE_KEY || event.newValue === null) return;
    try {
      tasks = normalizeTasks(JSON.parse(event.newValue));
      hideToast();
      render();
    } catch (error) {
      // Ignore malformed writes from elsewhere; the local list stays intact.
    }
  });

  /* ------------------------------------------------------------------------
     Boot
     ------------------------------------------------------------------------ */
  setDateLabel();
  els.progressMeter.style.strokeDasharray = `${RING_CIRCUMFERENCE} ${RING_CIRCUMFERENCE}`;
  els.progressMeter.style.strokeDashoffset = String(RING_CIRCUMFERENCE);
  render();
  renderSaveState();
})();
