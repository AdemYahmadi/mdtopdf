import { readStored, writeStored } from "../shared/storage.js";
import { onViewChange } from "../preview/pages.js";

const splitter = document.getElementById("splitter");
const splitMain = splitter.parentElement;

const SPLIT_MIN = 20,
  SPLIT_MAX = 80,
  SPLIT_DEFAULT = 50,
  MIN_PANE_PX = 320;
let split = Number(readStored("mdtopdf-split"));
if (!(split >= SPLIT_MIN && split <= SPLIT_MAX)) split = SPLIT_DEFAULT;

function clampSplit(pct) {
  const width = splitMain.clientWidth;
  const min = width
    ? Math.max(SPLIT_MIN, (MIN_PANE_PX / width) * 100)
    : SPLIT_MIN;
  const max = 100 - min;
  const clamped = min > max ? 50 : Math.min(max, Math.max(min, pct));
  return Math.round(clamped * 10) / 10;
}

function showSplit(pct) {
  splitMain.style.setProperty("--split", pct + "%");
  splitter.setAttribute("aria-valuenow", String(Math.round(pct)));
  onViewChange();
}

function setSplit(pct, persist) {
  split = clampSplit(pct);
  showSplit(split);
  if (persist) writeStored("mdtopdf-split", String(split));
}

export function initSplit() {
  showSplit(clampSplit(split));
  window.addEventListener("resize", () => showSplit(clampSplit(split)));

  splitter.addEventListener("pointerdown", (e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    splitter.setPointerCapture(e.pointerId);
    document.body.classList.add("resizing");
  });
  let dragX = null,
    dragFrame = 0;
  function applyDrag() {
    dragFrame = 0;
    const rect = splitMain.getBoundingClientRect();
    setSplit(((dragX - rect.left) / rect.width) * 100, false);
  }
  splitter.addEventListener("pointermove", (e) => {
    if (!splitter.hasPointerCapture(e.pointerId)) return;
    dragX = e.clientX;
    if (!dragFrame) dragFrame = requestAnimationFrame(applyDrag);
  });
  function endDrag(e) {
    if (!splitter.hasPointerCapture(e.pointerId)) return;
    splitter.releasePointerCapture(e.pointerId);
    if (dragFrame) {
      cancelAnimationFrame(dragFrame);
      applyDrag();
    }
    document.body.classList.remove("resizing");
    setSplit(split, true);
  }
  splitter.addEventListener("pointerup", endDrag);
  splitter.addEventListener("pointercancel", endDrag);

  splitter.addEventListener("dblclick", () => setSplit(SPLIT_DEFAULT, true));
  splitter.addEventListener("keydown", (e) => {
    const step = e.shiftKey ? 10 : 2;
    if (e.key === "ArrowLeft") setSplit(split - step, true);
    else if (e.key === "ArrowRight") setSplit(split + step, true);
    else if (e.key === "Home") setSplit(SPLIT_MIN, true);
    else if (e.key === "End") setSplit(SPLIT_MAX, true);
    else return;
    e.preventDefault();
  });
}
