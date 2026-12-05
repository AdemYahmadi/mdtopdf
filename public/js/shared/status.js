const statusEl = document.getElementById("status");
let statusTimer = null;

export function setStatus(text, kind) {
  clearTimeout(statusTimer);
  statusEl.textContent = text;
  statusEl.className = "status" + (kind ? " " + kind : "");
}

/** Shows a message briefly, then returns to "Ready". */
export function flashStatus(text, kind) {
  setStatus(text, kind);
  statusTimer = setTimeout(() => setStatus("Ready"), 1800);
}
