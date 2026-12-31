/* Small Wins — a tiny, dependency-free todo app.
   Tasks live in localStorage so the list survives refreshes and reopens. */
(function () {
  'use strict';

  var STORAGE_KEY = 'small-wins.tasks.v1';
  var MAX_LENGTH = 160;
  var FILTERS = ['all', 'active', 'completed'];
  var TOAST_DURATION = 7000;

  var CHECK_ICON =
    '<svg viewBox="0 0 16 16" focusable="false" aria-hidden="true">' +
    '<path d="M3.4 8.4l2.7 2.7 6.5-6.6"/>' +
    '</svg>';

  var TRASH_ICON =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" ' +
    'stroke-linecap="round" stroke-linejoin="round" focusable="false" aria-hidden="true">' +
    '<path d="M4 7h16M9 7V4.8c0-.4.4-.8.8-.8h4.4c.4 0 .8.4.8.8V7"/>' +
    '<path d="M6.5 7l.8 12.1c.05.75.68 1.4 1.44 1.4h6.52c.76 0 1.39-.65 1.44-1.4L17.5 7"/>' +
    '<path d="M10 11v5.4M14 11v5.4"/>' +
    '</svg>';

  var els = {
    brandLink: document.getElementById('brandLink'),
    todayLabel: document.getElementById('todayLabel'),
    progressCard: document.getElementById('progressCard'),
    progressRing: document.getElementById('progressRing'),
    progressPercent: document.getElementById('progressPercent'),
    progressTitle: document.getElementById('progressTitle'),
    progressSub: document.getElementById('progressSub'),
    form: document.getElementById('taskForm'),
    input: document.getElementById('taskInput'),
    taskList: document.getElementById('taskList'),
    listWrap: document.getElementById('listWrap'),
    emptyState: document.getElementById('emptyState'),
    emptyTitle: document.getElementById('emptyTitle'),
    emptyText: document.getElementById('emptyText'),
    taskSummary: document.getElementById('taskSummary'),
    filterButtons: Array.prototype.slice.call(document.querySelectorAll('.filter')),
    countLabels: Array.prototype.slice.call(document.querySelectorAll('[data-count]')),
    saveNote: document.getElementById('saveNote'),
    saveNoteText: document.getElementById('saveNoteText'),
    clearCompleted: document.getElementById('clearCompleted'),
    toast: document.getElementById('toast'),
    toastMessage: document.getElementById('toastMessage'),
    toastUndo: document.getElementById('toastUndo'),
    liveRegion: document.getElementById('liveRegion')
  };

  var tasks = loadTasks();
  var currentFilter = 'all';
  var newTaskId = null;
  var toastTimer = null;
  var announcementTimer = null;
  var undoAction = null;

  /* ---------- Helpers ---------- */

  function createId() {
    if (window.crypto && typeof window.crypto.randomUUID === 'function') {
      return window.crypto.randomUUID();
    }
    return 'task-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
  }

  function prefersReducedMotion() {
    return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  function storageWorks() {
    try {
      var probe = '__small_wins_probe__';
      window.localStorage.setItem(probe, '1');
      window.localStorage.removeItem(probe);
      return true;
    } catch (error) {
      return false;
    }
  }

  function loadTasks() {
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        return [];
      }
      var parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) {
        return [];
      }

      var seenIds = Object.create(null);
      var cleaned = [];

      parsed.forEach(function (item) {
        if (!item || typeof item !== 'object') {
          return;
        }
        var text = typeof item.text === 'string' ? item.text.trim().slice(0, MAX_LENGTH) : '';
        if (!text) {
          return;
        }

        var id = typeof item.id === 'string' && item.id ? item.id : createId();
        if (seenIds[id]) {
          id = createId();
        }
        seenIds[id] = true;

        cleaned.push({
          id: id,
          text: text,
          completed: item.completed === true,
          createdAt: typeof item.createdAt === 'number' && isFinite(item.createdAt) ? item.createdAt : Date.now()
        });
      });

      return cleaned;
    } catch (error) {
      return [];
    }
  }

  function persist() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
      setSaveState(true);
    } catch (error) {
      setSaveState(false);
    }
  }

  function setSaveState(saved) {
    els.saveNote.classList.toggle('is-error', !saved);
    els.saveNoteText.textContent = saved
      ? 'Saved on this device'
      : 'Couldn’t save — browser storage is unavailable';
  }

  function announce(message) {
    window.clearTimeout(announcementTimer);
    els.liveRegion.textContent = '';
    announcementTimer = window.setTimeout(function () {
      els.liveRegion.textContent = message;
    }, 30);
  }

  function taskWord(count) {
    return count === 1 ? 'task' : 'tasks';
  }

  function visibleTasks() {
    if (currentFilter === 'active') {
      return tasks.filter(function (task) { return !task.completed; });
    }
    if (currentFilter === 'completed') {
      return tasks.filter(function (task) { return task.completed; });
    }
    return tasks.slice();
  }

  function findTask(id) {
    for (var i = 0; i < tasks.length; i += 1) {
      if (tasks[i].id === id) {
        return tasks[i];
      }
    }
    return null;
  }

  function findTaskNode(id) {
    var rows = els.taskList.children;
    for (var i = 0; i < rows.length; i += 1) {
      if (rows[i].dataset.id === id) {
        return rows[i];
      }
    }
    return null;
  }

  function rowIndexOf(node) {
    return Array.prototype.indexOf.call(els.taskList.children, node);
  }

  function compactText(value) {
    return value.replace(/\s+/g, ' ').trim();
  }

  /* ---------- Date ---------- */

  function renderDate() {
    var now = new Date();
    try {
      var weekday = now.toLocaleDateString(undefined, { weekday: 'long' });
      var monthDay = now.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
      els.todayLabel.textContent = weekday + ' · ' + monthDay;
      els.todayLabel.setAttribute('title', now.toLocaleDateString(undefined, {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      }));
    } catch (error) {
      els.todayLabel.textContent = 'Today';
    }
  }

  /* ---------- Rendering ---------- */

  function createTaskElement(task) {
    var row = document.createElement('li');
    row.className = 'task' + (task.completed ? ' is-complete' : '') + (task.id === newTaskId ? ' task--new' : '');
    row.dataset.id = task.id;

    var label = document.createElement('label');
    label.className = 'task__check';

    var input = document.createElement('input');
    input.type = 'checkbox';
    input.className = 'task__input';
    input.checked = task.completed;
    input.setAttribute(
      'aria-label',
      (task.completed ? 'Mark as not done: ' : 'Mark as done: ') + task.text
    );

    var mark = document.createElement('span');
    mark.className = 'checkmark';
    mark.setAttribute('aria-hidden', 'true');
    mark.innerHTML = CHECK_ICON;

    var text = document.createElement('span');
    text.className = 'task__text';
    text.textContent = task.text;

    label.appendChild(input);
    label.appendChild(mark);
    label.appendChild(text);

    var deleteButton = document.createElement('button');
    deleteButton.type = 'button';
    deleteButton.className = 'task__delete';
    deleteButton.setAttribute('aria-label', 'Delete task: ' + task.text);
    deleteButton.title = 'Delete task';
    deleteButton.innerHTML = TRASH_ICON;

    row.appendChild(label);
    row.appendChild(deleteButton);
    return row;
  }

  function emptyMessage(total, completed) {
    if (total === 0) {
      return {
        title: 'A clean slate.',
        text: 'Add your first task above — even the smallest win counts.'
      };
    }
    if (currentFilter === 'active') {
      return {
        title: 'Nothing left to do.',
        text: 'Every task is ticked off. Take a moment to enjoy it.'
      };
    }
    if (currentFilter === 'completed') {
      return {
        title: 'No wins ticked off yet.',
        text: 'Finish a task and it will show up here, ready to admire.'
      };
    }
    if (completed === total && total > 0) {
      return {
        title: 'All done for today.',
        text: 'Your list is clear. Add another task whenever you’re ready.'
      };
    }
    return {
      title: 'Nothing here yet.',
      text: 'Add a task above and it will appear on your list.'
    };
  }

  function renderProgress(total, completed) {
    var percent = total > 0 ? Math.round((completed / total) * 100) : 0;
    var remaining = total - completed;
    var allDone = total > 0 && remaining === 0;

    els.progressRing.style.strokeDashoffset = String(100 - percent);
    els.progressRing.style.opacity = percent > 0 ? '1' : '0';
    els.progressPercent.textContent = percent + '%';
    els.progressCard.classList.toggle('is-complete', allDone);

    var title = 'Fresh page';
    var sub = 'Add a task to get started.';

    if (allDone) {
      title = 'All clear!';
      sub = 'Everything on your list is done.';
    } else if (total > 0 && remaining === 1) {
      title = 'Almost there';
      sub = 'Just one task left to do.';
    } else if (total > 0) {
      title = 'Nice momentum';
      sub = remaining + ' ' + taskWord(remaining) + ' left to do.';
    }

    els.progressTitle.textContent = title;
    els.progressSub.textContent = sub;
    els.progressCard.setAttribute(
      'aria-label',
      total === 0
        ? 'Daily progress: no tasks yet'
        : 'Daily progress: ' + completed + ' of ' + total + ' tasks done, ' + percent + ' percent'
    );
  }

  function render() {
    var total = tasks.length;
    var completed = tasks.filter(function (task) { return task.completed; }).length;
    var active = total - completed;
    var visible = visibleTasks();

    // Counts and summary
    var counts = { all: total, active: active, completed: completed };
    els.countLabels.forEach(function (label) {
      label.textContent = String(counts[label.dataset.count] || 0);
    });
    els.taskSummary.textContent = total === 0
      ? 'No tasks yet'
      : completed + ' of ' + total + ' done';

    // Filter buttons
    els.filterButtons.forEach(function (button) {
      var isActive = button.dataset.filter === currentFilter;
      button.classList.toggle('is-active', isActive);
      button.setAttribute('aria-pressed', isActive ? 'true' : 'false');
    });

    // Task rows
    var fragment = document.createDocumentFragment();
    visible.forEach(function (task) {
      fragment.appendChild(createTaskElement(task));
    });
    els.taskList.replaceChildren(fragment);

    // Empty state
    if (visible.length === 0) {
      var message = emptyMessage(total, completed);
      els.emptyTitle.textContent = message.title;
      els.emptyText.textContent = message.text;
      els.emptyState.hidden = false;
      els.taskList.hidden = true;
    } else {
      els.emptyState.hidden = true;
      els.taskList.hidden = false;
    }

    // Sidebar progress + footer
    renderProgress(total, completed);
    els.clearCompleted.disabled = completed === 0;
    els.clearCompleted.setAttribute(
      'aria-label',
      completed === 0
        ? 'Clear completed tasks'
        : 'Clear ' + completed + ' completed ' + taskWord(completed)
    );

    newTaskId = null;
  }

  function setFilter(nextFilter) {
    if (FILTERS.indexOf(nextFilter) === -1 || nextFilter === currentFilter) {
      return;
    }
    currentFilter = nextFilter;
    render();
    els.listWrap.scrollTop = 0;
  }

  /* ---------- Focus management ---------- */

  function focusAfterToggle(id, previousRowIndex) {
    var sameRow = findTaskNode(id);
    if (sameRow) {
      var sameInput = sameRow.querySelector('.task__input');
      if (sameInput) {
        sameInput.focus({ preventScroll: true });
      }
      return;
    }

    // The row left this view (for example, completing a task in "To do").
    var rows = els.taskList.children;
    if (rows.length > 0) {
      var nextRow = rows[Math.min(previousRowIndex, rows.length - 1)];
      var nextInput = nextRow.querySelector('.task__input');
      if (nextInput) {
        nextInput.focus({ preventScroll: true });
      }
      return;
    }

    if (tasks.length === 0) {
      els.input.focus({ preventScroll: true });
    } else {
      focusActiveFilter();
    }
  }

  function focusAfterDelete(rowIndex) {
    var rows = els.taskList.children;
    if (rows.length > 0) {
      var nextRow = rows[Math.min(rowIndex, rows.length - 1)];
      var nextButton = nextRow.querySelector('.task__delete');
      nextRow.scrollIntoView({ block: 'nearest' });
      if (nextButton) {
        nextButton.focus({ preventScroll: true });
      }
      return;
    }

    if (tasks.length === 0) {
      els.input.focus({ preventScroll: true });
    } else {
      focusActiveFilter();
    }
  }

  function focusActiveFilter() {
    for (var i = 0; i < els.filterButtons.length; i += 1) {
      if (els.filterButtons[i].dataset.filter === currentFilter) {
        els.filterButtons[i].focus({ preventScroll: true });
        return;
      }
    }
  }

  /* ---------- Toast + undo ---------- */

  function hideToast() {
    window.clearTimeout(toastTimer);
    toastTimer = null;
    undoAction = null;
    els.toast.classList.remove('is-visible');
  }

  function showToast(message, onUndo) {
    window.clearTimeout(toastTimer);
    undoAction = onUndo;
    els.toastMessage.textContent = message;
    els.toast.classList.add('is-visible');
    toastTimer = window.setTimeout(hideToast, TOAST_DURATION);
  }

  function restoreRemoved(removed) {
    var restoredTasks = [];
    var ordered = removed.slice().sort(function (a, b) { return a.index - b.index; });

    ordered.forEach(function (entry) {
      if (findTask(entry.task.id)) {
        return;
      }
      var position = Math.max(0, Math.min(entry.index, tasks.length));
      tasks.splice(position, 0, entry.task);
      restoredTasks.push(entry.task);
    });

    if (restoredTasks.length === 0) {
      return;
    }

    persist();
    render();
    announce(restoredTasks.length + ' ' + taskWord(restoredTasks.length) + ' restored.');

    var firstNode = findTaskNode(restoredTasks[0].id);
    if (firstNode) {
      firstNode.scrollIntoView({ block: 'nearest' });
      var checkbox = firstNode.querySelector('.task__input');
      if (checkbox) {
        checkbox.focus({ preventScroll: true });
      }
    } else {
      els.input.focus({ preventScroll: true });
    }
  }

  /* ---------- Actions ---------- */

  function addTask(text) {
    var task = {
      id: createId(),
      text: text,
      completed: false,
      createdAt: Date.now()
    };

    if (currentFilter !== 'all') {
      currentFilter = 'all';
    }

    tasks.unshift(task);
    newTaskId = task.id;
    persist();
    render();
    els.input.value = '';
    els.listWrap.scrollTop = 0;
    els.input.focus({ preventScroll: true });
    announce('Added: ' + text);
  }

  function toggleTask(id, completed, previousRowIndex) {
    var task = findTask(id);
    if (!task || task.completed === completed) {
      return;
    }

    task.completed = completed;
    persist();
    render();
    focusAfterToggle(id, previousRowIndex);
    announce(task.text + (completed ? ' — marked as done.' : ' — marked as not done.'));
  }

  function deleteTask(id, rowIndex) {
    var taskIndex = -1;
    for (var i = 0; i < tasks.length; i += 1) {
      if (tasks[i].id === id) {
        taskIndex = i;
        break;
      }
    }
    if (taskIndex === -1) {
      return;
    }

    var removed = { task: tasks[taskIndex], index: taskIndex };
    tasks.splice(taskIndex, 1);
    hideToast();
    persist();
    render();
    focusAfterDelete(rowIndex);
    showToast('Task deleted.', function () {
      restoreRemoved([removed]);
    });
    announce('Deleted: ' + removed.task.text + '. Undo is available.');
  }

  function clearCompleted() {
    var removed = [];
    tasks.forEach(function (task, index) {
      if (task.completed) {
        removed.push({ task: task, index: index });
      }
    });

    if (removed.length === 0) {
      return;
    }

    var removedIds = Object.create(null);
    removed.forEach(function (entry) {
      removedIds[entry.task.id] = true;
    });

    tasks = tasks.filter(function (task) {
      return !removedIds[task.id];
    });

    hideToast();
    persist();
    render();
    els.input.focus({ preventScroll: true });
    showToast(
      removed.length + ' completed ' + taskWord(removed.length) + ' cleared.',
      function () {
        restoreRemoved(removed);
      }
    );
    announce(
      'Cleared ' + removed.length + ' completed ' + taskWord(removed.length) + '. Undo is available.'
    );
  }

  /* ---------- Events ---------- */

  els.form.addEventListener('submit', function (event) {
    event.preventDefault();
    var text = compactText(els.input.value);

    if (!text) {
      els.form.classList.remove('is-shaking');
      // Force a reflow so the shake can replay on repeated empty submits.
      void els.form.offsetWidth;
      els.form.classList.add('is-shaking');
      els.input.focus({ preventScroll: true });
      announce('Type a task first.');
      return;
    }

    addTask(text.slice(0, MAX_LENGTH));
  });

  els.form.addEventListener('animationend', function (event) {
    if (event.animationName === 'form-shake') {
      els.form.classList.remove('is-shaking');
    }
  });

  els.taskList.addEventListener('change', function (event) {
    var target = event.target;
    if (!target.classList.contains('task__input')) {
      return;
    }
    var row = target.closest('.task');
    if (!row) {
      return;
    }
    toggleTask(row.dataset.id, target.checked, rowIndexOf(row));
  });

  els.taskList.addEventListener('click', function (event) {
    var button = event.target.closest('.task__delete');
    if (!button) {
      return;
    }
    var row = button.closest('.task');
    if (!row) {
      return;
    }
    deleteTask(row.dataset.id, rowIndexOf(row));
  });

  els.filterButtons.forEach(function (button) {
    button.addEventListener('click', function () {
      setFilter(button.dataset.filter);
    });
  });

  els.clearCompleted.addEventListener('click', clearCompleted);

  els.toastUndo.addEventListener('click', function () {
    var action = undoAction;
    hideToast();
    if (typeof action === 'function') {
      action();
    }
  });

  els.brandLink.addEventListener('click', function (event) {
    event.preventDefault();
    els.input.scrollIntoView({
      block: 'center',
      behavior: prefersReducedMotion() ? 'auto' : 'smooth'
    });
    els.input.focus({ preventScroll: true });
  });

  document.addEventListener('keydown', function (event) {
    if (event.key !== '/' || event.metaKey || event.ctrlKey || event.altKey) {
      return;
    }
    var target = event.target;
    var tag = target && target.tagName ? target.tagName : '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (target && target.isContentEditable)) {
      return;
    }
    event.preventDefault();
    els.input.focus();
  });

  window.addEventListener('storage', function (event) {
    if (event.key !== STORAGE_KEY && event.key !== null) {
      return;
    }
    tasks = loadTasks();
    hideToast();
    render();
    announce('Task list updated in another tab.');
  });

  /* ---------- Start ---------- */

  renderDate();
  render();

  if (!storageWorks()) {
    setSaveState(false);
  }
})();
