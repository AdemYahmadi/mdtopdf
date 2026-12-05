import {
  getFontSize,
  setFontSize,
  SIZE_MIN,
  SIZE_MAX,
} from "../preview/render-options.js";
import { renderPreview } from "../preview/preview.js";

const sizeVal = document.getElementById("sizeVal");
const sizeUp = document.getElementById("sizeUp");
const sizeDown = document.getElementById("sizeDown");

function applySize() {
  const size = getFontSize();
  sizeVal.textContent = size;
  sizeDown.disabled = size <= SIZE_MIN;
  sizeUp.disabled = size >= SIZE_MAX;
  setFontSize(size);
}

function changeSize(d) {
  const n = Math.min(SIZE_MAX, Math.max(SIZE_MIN, getFontSize() + d));
  if (n === getFontSize()) return;
  setFontSize(n);
  applySize();
  renderPreview();
}

export function initSizeStepper() {
  sizeUp.addEventListener("click", () => changeSize(1));
  sizeDown.addEventListener("click", () => changeSize(-1));
  applySize();
}
