import { readStored, writeStored } from "../shared/storage.js";
import { setStatus } from "../shared/status.js";
import { scheduleDocInfo, updateDocInfo } from "../editor/doc-stats.js";
import { getFocusMode } from "../layout/focus-mode.js";
import { createRenderLoop } from "./render-loop.js";
import { continuousView } from "./continuous.js";
import { pagesView, onViewChange } from "./pages.js";

const viewPagesBtn = document.getElementById("viewPages");
const viewContinuousBtn = document.getElementById("viewContinuous");
const sizeStepper = document.getElementById("sizeStepper");
const sizeDivider = document.getElementById("sizeDivider");
const proof = document.getElementById("proof");
const proofContinuous = document.getElementById("proofContinuous");

const VIEW_MODES = ["pages", "continuous"];
let viewMode = readStored("mdtopdf-view");
if (!VIEW_MODES.includes(viewMode)) viewMode = "continuous";

let previewTimer = null;
const runRender = createRenderLoop({ rerender: renderPreview, setStatus });

export function getViewMode() {
  return viewMode;
}

export function renderPreview() {
  if (getFocusMode() === "source") return;
  runRender(viewMode === "continuous" ? continuousView : pagesView);
}

/** Re-renders shortly after the last edit. */
export function schedulePreview() {
  clearTimeout(previewTimer);
  previewTimer = setTimeout(renderPreview, 300);
  scheduleDocInfo();
}

export function setViewMode(mode) {
  viewMode = mode;
  writeStored("mdtopdf-view", mode);
  viewPagesBtn.classList.toggle("active", mode === "pages");
  viewContinuousBtn.classList.toggle("active", mode === "continuous");
  viewPagesBtn.setAttribute("aria-pressed", String(mode === "pages"));
  viewContinuousBtn.setAttribute("aria-pressed", String(mode === "continuous"));
  proof.hidden = mode !== "pages";
  proofContinuous.hidden = mode !== "continuous";
  sizeStepper.hidden = mode !== "pages";
  sizeDivider.hidden = mode !== "pages";
  if (mode === "pages") onViewChange();
  renderPreview();
  updateDocInfo();
}

export function initPreview() {
  viewPagesBtn.addEventListener("click", () => {
    if (viewMode !== "pages") setViewMode("pages");
  });
  viewContinuousBtn.addEventListener("click", () => {
    if (viewMode !== "continuous") setViewMode("continuous");
  });
}
