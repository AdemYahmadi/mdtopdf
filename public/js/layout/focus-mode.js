import { readStored, writeStored } from "../shared/storage.js";

const splitMain = document.getElementById("splitter").parentElement;

const FOCUS_MODES = ["both", "source", "preview"];
let focusMode = readStored("mdtopdf-focus");
if (!FOCUS_MODES.includes(focusMode)) focusMode = "both";

let onPreviewVisible = () => {};

export function getFocusMode() {
  return focusMode;
}

function applyFocusMode() {
  splitMain.classList.toggle("focus-source", focusMode === "source");
  splitMain.classList.toggle("focus-preview", focusMode === "preview");
}

function setFocusMode(mode) {
  if (mode === focusMode) return;
  focusMode = mode;
  writeStored("mdtopdf-focus", mode);
  applyFocusMode();
  if (mode !== "source") onPreviewVisible();
}

/**
 * onPreviewVisible runs when the preview pane comes back, so it can catch up
 * with edits made while it was hidden.
 */
export function initFocusMode(options) {
  onPreviewVisible = options.onPreviewVisible;
  applyFocusMode();
  window.addEventListener("keydown", (e) => {
    if (!e.altKey || e.metaKey || e.ctrlKey || e.shiftKey) return;
    const mode = { Digit1: "source", Digit2: "both", Digit3: "preview" }[e.code];
    if (!mode) return;
    e.preventDefault();
    setFocusMode(mode);
  });
}
