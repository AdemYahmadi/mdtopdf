const OPEN_ICON =
  '<svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" width="12" height="12"><path d="M2 6h6.5M5.5 3 8.5 6l-3 3"/></svg>';
const RENAME_ICON =
  '<svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" width="12" height="12"><path d="M7.5 2 10 4.5 4 10.5H1.5V8Z"/></svg>';
const DELETE_ICON =
  '<svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" width="12" height="12"><path d="M3 3l6 6M9 3l-6 6"/></svg>';

export const KEBAB_ICON =
  '<svg viewBox="0 0 16 16" fill="currentColor"><circle cx="8" cy="3.4" r="1.3"/><circle cx="8" cy="8" r="1.3"/><circle cx="8" cy="12.6" r="1.3"/></svg>';

let closeRowMenuImpl = () => {};

export function closeRowMenu() {
  closeRowMenuImpl();
}

/** Opens the menu under kebabBtn, or closes it if it is already open. */
export function toggleRowMenu(kebabBtn, { onOpen, onRename, onDelete }) {
  const wasThis = kebabBtn.classList.contains("open");
  closeRowMenu();
  if (wasThis) return;
  kebabBtn.classList.add("open");
  const menu = document.createElement("div");
  menu.className = "documents-row-menu";
  menu.setAttribute("role", "menu");
  menu.innerHTML =
    '<button type="button" data-act="open">' +
    OPEN_ICON +
    "Open</button>" +
    '<button type="button" data-act="rename">' +
    RENAME_ICON +
    "Rename</button>" +
    '<button type="button" class="danger" data-act="delete">' +
    DELETE_ICON +
    "Delete</button>";
  document.body.appendChild(menu);
  const rect = kebabBtn.getBoundingClientRect();
  menu.style.top = `${rect.bottom + 4}px`;
  menu.style.right = `${window.innerWidth - rect.right}px`;
  const actions = { open: onOpen, rename: onRename, delete: onDelete };
  for (const [act, run] of Object.entries(actions)) {
    menu.querySelector(`[data-act="${act}"]`).addEventListener("click", (e) => {
      e.stopPropagation();
      closeRowMenu();
      run();
    });
  }
  function onDocClick(e) {
    if (!menu.contains(e.target) && e.target !== kebabBtn) closeRowMenu();
  }
  document.addEventListener("click", onDocClick);
  closeRowMenuImpl = () => {
    kebabBtn.classList.remove("open");
    menu.remove();
    document.removeEventListener("click", onDocClick);
    closeRowMenuImpl = () => {};
  };
}
