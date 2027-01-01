# Sola — a calmer to-do list

A small, complete todo list built with plain HTML, CSS and JavaScript. No frameworks, no build step, no runtime dependencies.

## Run it

Serve the repository root (or this folder) with any static file server, then open `todo-alpha/` in a browser. For example:

```bash
python3 -m http.server 3000
# http://localhost:3000/todo-alpha/
```

The repository root's `index.html` simply forwards to `todo-alpha/`.

## What it does

- **Add tasks** — type in the field and press Enter or click **Add task**. Empty and whitespace-only entries are rejected with a friendly message; text is capped at 120 characters.
- **Complete tasks** — tick the round checkbox. Completed tasks get a strike-through and are counted in the progress ring, the header badge, and the filters.
- **Delete tasks** — use the trash button on a task row, or remove every finished task at once with **Clear completed**.
- **Filter** — switch between **All**, **To do**, and **Done**. Each filter shows a live count.
- **Edit** — double-click a task's text to rename it; press Enter or click away to save, Escape to cancel.
- **Persistence** — tasks are saved to `localStorage` under the key `sola.todos.v1` on every change. Reload or come back later and the list is still there. If storage is blocked, the app keeps working in memory and says so in the footer.

A first visit starts with five example tasks so the list feels alive. Deleting them (or clearing storage) leaves a clean slate; the examples are not re-created once a saved list exists.

## Files

```text
todo-alpha/
├── index.html              # semantic markup and the task-row template
├── styles.css              # responsive "sunlit desk" styling
├── app.js                  # state, rendering, events, localStorage
├── assets/
│   ├── favicon.svg
│   └── fonts/              # self-hosted Fraunces + Manrope (SIL OFL)
└── README.md
```

## Notes

- Keyboard-friendly: every control is reachable by Tab, checkboxes and buttons have accessible names, focus is restored sensibly after rows change, and updates are announced through a polite live region.
- Responsive from small phones (320 px) to wide desktops, including touch-friendly target sizes and reduced-motion support.
- User-entered text is rendered with `textContent`, never injected as HTML.
- Fraunces and Manrope are self-hosted under the SIL Open Font License; no network requests are made at runtime.
