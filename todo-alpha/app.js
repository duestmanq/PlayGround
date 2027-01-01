/* Sola — a calm to-do list. Plain JavaScript, no dependencies. */
(function () {
  "use strict";

  const STORAGE_KEY = "sola.todos.v1";
  const MAX_LENGTH = 120;
  const RING_RADIUS = 25;
  const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;
  const VALID_FILTERS = ["all", "active", "done"];
  const SAVE_NOTE = "Saved on this device";
  const SAVE_ERROR_NOTE = "Saving unavailable — changes last only for this visit";

  const state = {
    tasks: [],
    filter: "all",
    justAddedId: null,
    editingId: null,
    storageOk: true,
  };

  const els = {
    date: document.getElementById("sidebar-date"),
    form: document.getElementById("task-form"),
    input: document.getElementById("task-input"),
    formError: document.getElementById("form-error"),
    filterButtons: Array.from(document.querySelectorAll(".filter-btn")),
    filterCounts: {
      all: document.querySelector('[data-count="all"]'),
      active: document.querySelector('[data-count="active"]'),
      done: document.querySelector('[data-count="done"]'),
    },
    clearCompleted: document.getElementById("clear-completed"),
    listArea: document.getElementById("list-area"),
    taskList: document.getElementById("task-list"),
    taskTemplate: document.getElementById("task-template"),
    emptyState: document.getElementById("empty-state"),
    emptyTitle: document.getElementById("empty-title"),
    emptyCopy: document.getElementById("empty-copy"),
    itemsLeft: document.getElementById("items-left"),
    badge: document.getElementById("header-badge"),
    badgeText: document.getElementById("header-badge-text"),
    progressRing: document.getElementById("progress-ring"),
    progressFill: document.getElementById("progress-fill"),
    progressPercent: document.getElementById("progress-percent"),
    progressTitle: document.getElementById("progress-title"),
    progressNote: document.getElementById("progress-note"),
    saveStatus: document.getElementById("save-status"),
    saveStatusText: document.getElementById("save-status-text"),
    liveRegion: document.getElementById("live-region"),
  };

  /* ------------------------------------------------------------------------
     Helpers
     ------------------------------------------------------------------------ */

  function makeId() {
    if (window.crypto && typeof window.crypto.randomUUID === "function") {
      return window.crypto.randomUUID();
    }
    return "task-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 10);
  }

  function normalizeText(value) {
    return String(value).replace(/\s+/g, " ").trim();
  }

  function getCounts(tasks) {
    const total = tasks.length;
    const done = tasks.reduce(function (sum, task) {
      return sum + (task.completed ? 1 : 0);
    }, 0);
    return { total: total, done: done, active: total - done };
  }

  function getActiveFilterButton() {
    return els.filterButtons.find(function (button) {
      return button.dataset.filter === state.filter;
    }) || null;
  }

  let announceTimeout = null;

  function announce(message) {
    window.clearTimeout(announceTimeout);
    els.liveRegion.textContent = "";
    announceTimeout = window.setTimeout(function () {
      els.liveRegion.textContent = message;
    }, 40);
  }

  /* ------------------------------------------------------------------------
     Storage
     ------------------------------------------------------------------------ */

  function createDemoTasks() {
    const now = Date.now();
    return [
      {
        id: makeId(),
        text: "Reply to Maya about weekend plans",
        completed: true,
        createdAt: now - 5 * 60 * 1000,
      },
      {
        id: makeId(),
        text: "Pick up oat milk on the way home",
        completed: false,
        createdAt: now - 4 * 60 * 1000,
      },
      {
        id: makeId(),
        text: "Book a dentist appointment",
        completed: false,
        createdAt: now - 3 * 60 * 1000,
      },
      {
        id: makeId(),
        text: "Water the plants",
        completed: true,
        createdAt: now - 2 * 60 * 1000,
      },
      {
        id: makeId(),
        text: "Read ten pages before bed",
        completed: false,
        createdAt: now - 1 * 60 * 1000,
      },
    ];
  }

  function parseTasks(raw) {
    if (typeof raw !== "string" || raw.trim() === "") return [];

    let parsed;
    try {
      parsed = JSON.parse(raw);
    } catch (error) {
      return [];
    }

    if (!Array.isArray(parsed)) return [];

    const seenIds = new Set();
    const tasks = [];

    parsed.forEach(function (entry) {
      if (!entry || typeof entry !== "object") return;

      const text = typeof entry.text === "string"
        ? normalizeText(entry.text).slice(0, MAX_LENGTH)
        : "";
      if (!text) return;

      let id = typeof entry.id === "string" && entry.id.trim() ? entry.id.trim() : makeId();
      if (seenIds.has(id)) id = makeId();
      seenIds.add(id);

      tasks.push({
        id: id,
        text: text,
        completed: entry.completed === true,
        createdAt: Number.isFinite(entry.createdAt) ? entry.createdAt : Date.now(),
      });
    });

    return tasks;
  }

  function loadTasks() {
    let raw = null;

    try {
      raw = window.localStorage.getItem(STORAGE_KEY);
    } catch (error) {
      state.storageOk = false;
      return createDemoTasks();
    }

    if (raw === null) {
      const demo = createDemoTasks();
      state.tasks = demo;
      saveTasks();
      return demo;
    }

    return parseTasks(raw);
  }

  function saveTasks() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state.tasks));
      if (!state.storageOk) {
        state.storageOk = true;
        updateSaveStatus();
      }
      return true;
    } catch (error) {
      if (state.storageOk) {
        state.storageOk = false;
        updateSaveStatus();
      }
      return false;
    }
  }

  function updateSaveStatus() {
    els.saveStatus.classList.toggle("is-error", !state.storageOk);
    els.saveStatusText.textContent = state.storageOk ? SAVE_NOTE : SAVE_ERROR_NOTE;
  }

  /* ------------------------------------------------------------------------
     Rendering
     ------------------------------------------------------------------------ */

  function renderDate() {
    const now = new Date();
    const weekday = new Intl.DateTimeFormat("en-GB", { weekday: "long" }).format(now);
    const month = new Intl.DateTimeFormat("en-GB", { month: "long" }).format(now);
    els.date.textContent = weekday + " · " + now.getDate() + " " + month;
  }

  function renderProgress(counts) {
    const total = counts.total;
    const done = counts.done;
    const percent = total === 0 ? 0 : Math.round((done / total) * 100);
    const offset = RING_CIRCUMFERENCE * (1 - percent / 100);

    els.progressFill.style.strokeDashoffset = String(offset);
    els.progressFill.style.opacity = percent === 0 ? "0" : "1";
    els.progressPercent.textContent = percent + "%";
    els.progressRing.setAttribute(
      "aria-label",
      total === 0
        ? "No tasks yet"
        : done + " of " + total + " task" + (total === 1 ? "" : "s") + " completed"
    );

    let title;
    let note;

    if (total === 0) {
      title = "A fresh page";
      note = "Add your first task when you’re ready.";
    } else if (done === total) {
      title = done + " of " + total + " done";
      note = total === 1
        ? "One small win in the bag. Lovely."
        : "Everything’s checked off. Lovely work.";
    } else if (done === 0) {
      title = "0 of " + total + " done";
      note = "A gentle start — pick one small thing.";
    } else if (done / total < 0.5) {
      title = done + " of " + total + " done";
      note = "A good start. One thing at a time.";
    } else if (done / total < 0.8) {
      title = done + " of " + total + " done";
      note = "Halfway there. Keep it light.";
    } else {
      title = done + " of " + total + " done";
      note = "Nearly there — you’re doing great.";
    }

    els.progressTitle.textContent = title;
    els.progressNote.textContent = note;
  }

  function renderBadge(counts) {
    els.badge.classList.remove("is-empty", "is-complete");

    let text;
    if (counts.total === 0) {
      text = "Nothing yet";
      els.badge.classList.add("is-empty");
    } else if (counts.active === 0) {
      text = "All done";
      els.badge.classList.add("is-complete");
    } else {
      text = counts.active + " to go";
    }

    els.badgeText.textContent = text;
  }

  function renderControls(counts) {
    els.filterButtons.forEach(function (button) {
      const isActive = button.dataset.filter === state.filter;
      button.classList.toggle("is-active", isActive);
      button.setAttribute("aria-pressed", String(isActive));
    });

    els.filterCounts.all.textContent = String(counts.total);
    els.filterCounts.active.textContent = String(counts.active);
    els.filterCounts.done.textContent = String(counts.done);
    els.clearCompleted.disabled = counts.done === 0;
  }

  function getVisibleTasks() {
    if (state.filter === "active") {
      return state.tasks.filter(function (task) { return !task.completed; });
    }
    if (state.filter === "done") {
      return state.tasks.filter(function (task) { return task.completed; });
    }
    return state.tasks.slice();
  }

  function getEmptyCopy(counts) {
    if (state.filter === "done") {
      return {
        title: "No wins checked off yet.",
        copy: "Tick a task when it’s done and it will land here, ready to look back on.",
      };
    }

    if (counts.total === 0) {
      return {
        title: "A clear page.",
        copy: "Add your first task above and take it one small step at a time.",
      };
    }

    return {
      title: "All done. Lovely.",
      copy: "Every task is checked off. Go enjoy the little pause — or add something new above.",
    };
  }

  function buildTaskItem(task) {
    const fragment = els.taskTemplate.content.cloneNode(true);
    const item = fragment.querySelector(".task-item");
    const checkbox = fragment.querySelector(".task-checkbox");
    const text = fragment.querySelector(".task-text");
    const deleteButton = fragment.querySelector(".delete-btn");

    item.dataset.id = task.id;
    item.classList.toggle("is-done", task.completed);
    if (task.id === state.justAddedId) item.classList.add("is-new");

    checkbox.dataset.id = task.id;
    checkbox.checked = task.completed;
    checkbox.setAttribute(
      "aria-label",
      (task.completed ? "Mark as not complete: " : "Mark as complete: ") + task.text
    );

    text.dataset.id = task.id;
    text.textContent = task.text;

    deleteButton.dataset.id = task.id;
    deleteButton.setAttribute("aria-label", "Delete task: " + task.text);

    return fragment;
  }

  function renderList(counts) {
    const visibleTasks = getVisibleTasks();
    els.taskList.replaceChildren();

    if (visibleTasks.length === 0) {
      const content = getEmptyCopy(counts);
      els.emptyTitle.textContent = content.title;
      els.emptyCopy.textContent = content.copy;
      els.emptyState.hidden = false;
      els.taskList.hidden = true;
      els.listArea.classList.add("is-empty");
      return;
    }

    els.emptyState.hidden = true;
    els.taskList.hidden = false;
    els.listArea.classList.remove("is-empty");

    const fragment = document.createDocumentFragment();
    visibleTasks.forEach(function (task) {
      fragment.appendChild(buildTaskItem(task));
    });
    els.taskList.appendChild(fragment);
  }

  function renderFooter(counts) {
    let text;

    if (counts.total === 0) {
      text = "No tasks yet";
    } else if (counts.active === 0) {
      text = "0 tasks left";
    } else {
      text = counts.active + " task" + (counts.active === 1 ? "" : "s") + " left";
    }

    els.itemsLeft.textContent = text;
  }

  function render() {
    const counts = getCounts(state.tasks);
    renderProgress(counts);
    renderBadge(counts);
    renderControls(counts);
    renderList(counts);
    renderFooter(counts);
    updateSaveStatus();
  }

  /* ------------------------------------------------------------------------
     Actions
     ------------------------------------------------------------------------ */

  function showFormError(message) {
    els.formError.textContent = message;
    els.form.classList.remove("has-error");
    // Force a reflow so the gentle shake replays on repeated empty submits.
    void els.form.offsetWidth;
    els.form.classList.add("has-error");
  }

  function clearFormError() {
    els.form.classList.remove("has-error");
    els.formError.textContent = "";
  }

  function handleSubmit(event) {
    event.preventDefault();

    const text = normalizeText(els.input.value).slice(0, MAX_LENGTH);
    if (!text) {
      showFormError("Give your task a name first.");
      els.input.focus();
      return;
    }

    const task = {
      id: makeId(),
      text: text,
      completed: false,
      createdAt: Date.now(),
    };

    state.tasks.unshift(task);
    state.filter = "all";
    state.justAddedId = task.id;
    state.editingId = null;

    clearFormError();
    els.input.value = "";
    saveTasks();
    render();
    els.input.focus({ preventScroll: true });
    announce("Added task: " + task.text);
  }

  function handleToggle(event) {
    const checkbox = event.target.closest(".task-checkbox");
    if (!checkbox) return;

    const task = state.tasks.find(function (entry) {
      return entry.id === checkbox.dataset.id;
    });
    if (!task) return;

    const checkboxesBefore = Array.from(els.taskList.querySelectorAll(".task-checkbox"));
    const previousIndex = Math.max(
      0,
      checkboxesBefore.findIndex(function (box) { return box.dataset.id === task.id; })
    );

    task.completed = checkbox.checked;
    state.justAddedId = null;
    state.editingId = null;
    saveTasks();
    render();

    const checkboxesAfter = Array.from(els.taskList.querySelectorAll(".task-checkbox"));
    let focusTarget = null;
    if (checkboxesAfter.length > 0) {
      focusTarget = checkboxesAfter[Math.min(previousIndex, checkboxesAfter.length - 1)];
    } else {
      focusTarget = getActiveFilterButton() || els.input;
    }
    if (focusTarget) focusTarget.focus({ preventScroll: true });

    announce(
      task.completed
        ? "Completed: " + task.text
        : "Moved back to to-do: " + task.text
    );
  }

  function handleDeleteClick(event) {
    const button = event.target.closest(".delete-btn");
    if (!button) return;

    const id = button.dataset.id;
    const index = state.tasks.findIndex(function (task) { return task.id === id; });
    if (index === -1) return;

    const removed = state.tasks.splice(index, 1)[0];
    if (state.justAddedId === id) state.justAddedId = null;
    if (state.editingId === id) state.editingId = null;

    saveTasks();
    render();
    announce("Deleted task: " + removed.text);

    // Keyboard activation loses its button when the row is removed.
    if (event.detail === 0) {
      const next = els.taskList.querySelector(".delete-btn") || getActiveFilterButton() || els.input;
      next.focus({ preventScroll: true });
    }
  }

  function handleClearCompleted() {
    const completed = state.tasks.filter(function (task) { return task.completed; });
    if (completed.length === 0) return;

    state.tasks = state.tasks.filter(function (task) { return !task.completed; });
    state.justAddedId = null;
    state.editingId = null;

    saveTasks();
    render();
    announce("Cleared " + completed.length + " completed task" + (completed.length === 1 ? "" : "s") + ".");

    const activeFilter = getActiveFilterButton();
    if (activeFilter) activeFilter.focus({ preventScroll: true });
  }

  function startEditing(textElement) {
    if (state.editingId) return;

    const id = textElement.dataset.id;
    const task = state.tasks.find(function (entry) { return entry.id === id; });
    if (!task) return;

    state.editingId = id;

    const input = document.createElement("input");
    input.type = "text";
    input.className = "edit-input";
    input.value = task.text;
    input.maxLength = MAX_LENGTH;
    input.setAttribute("autocomplete", "off");
    input.setAttribute("spellcheck", "false");
    input.setAttribute("aria-label", "Edit task text");

    textElement.replaceWith(input);
    input.focus();
    input.select();

    let finished = false;

    function finish(save) {
      if (finished) return;
      finished = true;

      const nextText = normalizeText(input.value).slice(0, MAX_LENGTH);
      if (save && nextText && nextText !== task.text) {
        task.text = nextText;
        saveTasks();
        announce("Updated task: " + nextText);
      }

      state.editingId = null;
      render();
    }

    input.addEventListener("keydown", function (event) {
      if (event.key === "Enter") {
        event.preventDefault();
        finish(true);
      } else if (event.key === "Escape") {
        event.preventDefault();
        finish(false);
      }
    });

    input.addEventListener("blur", function () {
      finish(true);
    });
  }

  function handleDoubleClick(event) {
    const textElement = event.target.closest(".task-text");
    if (!textElement) return;
    startEditing(textElement);
  }

  function handleStorageSync(event) {
    if (event.key !== STORAGE_KEY) return;

    state.tasks = event.newValue === null ? [] : parseTasks(event.newValue);
    state.justAddedId = null;
    state.editingId = null;
    if (!VALID_FILTERS.includes(state.filter)) state.filter = "all";
    render();
  }

  /* ------------------------------------------------------------------------
     Wiring & start
     ------------------------------------------------------------------------ */

  function bindEvents() {
    els.form.addEventListener("submit", handleSubmit);

    els.input.addEventListener("input", function () {
      if (els.form.classList.contains("has-error")) clearFormError();
    });

    els.filterButtons.forEach(function (button) {
      button.addEventListener("click", function () {
        const nextFilter = button.dataset.filter;
        if (!VALID_FILTERS.includes(nextFilter) || nextFilter === state.filter) return;
        state.filter = nextFilter;
        state.justAddedId = null;
        render();
      });
    });

    els.clearCompleted.addEventListener("click", handleClearCompleted);
    els.taskList.addEventListener("change", handleToggle);
    els.taskList.addEventListener("click", handleDeleteClick);
    els.taskList.addEventListener("dblclick", handleDoubleClick);
    window.addEventListener("storage", handleStorageSync);
  }

  function init() {
    renderDate();
    state.tasks = loadTasks();
    bindEvents();
    render();
  }

  init();
})();
