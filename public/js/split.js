const splitter = document.getElementById("splitter");
const splitMain = splitter.parentElement;

const SPLIT_MIN = 20,
  SPLIT_MAX = 80,
  SPLIT_DEFAULT = 50,
  MIN_PANE_PX = 320;
let split = Number(localStorage.getItem("mdtopdf-split"));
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
  if (persist) localStorage.setItem("mdtopdf-split", String(split));
}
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

const FOCUS_MODES = ["both", "source", "preview"];
let focusMode = localStorage.getItem("mdtopdf-focus");
if (!FOCUS_MODES.includes(focusMode)) focusMode = "both";

function applyFocusMode() {
  splitMain.classList.toggle("focus-source", focusMode === "source");
  splitMain.classList.toggle("focus-preview", focusMode === "preview");
}
function setFocusMode(mode) {
  if (mode === focusMode) return;
  focusMode = mode;
  localStorage.setItem("mdtopdf-focus", mode);
  applyFocusMode();
  if (mode !== "source") {
    renderPreview();
    onViewChange();
  }
}
applyFocusMode();

window.addEventListener("keydown", (e) => {
  if (!e.altKey || e.metaKey || e.ctrlKey || e.shiftKey) return;
  const mode = { Digit1: "source", Digit2: "both", Digit3: "preview" }[e.code];
  if (!mode) return;
  e.preventDefault();
  setFocusMode(mode);
});
