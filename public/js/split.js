const splitter = document.getElementById("splitter");
const splitMain = splitter.parentElement;

const SPLIT_MIN = 20,
  SPLIT_MAX = 80,
  SPLIT_DEFAULT = 50;
let split = Number(localStorage.getItem("mdtopdf-split"));
if (!(split >= SPLIT_MIN && split <= SPLIT_MAX)) split = SPLIT_DEFAULT;

function setSplit(pct, persist) {
  split = Math.round(Math.min(SPLIT_MAX, Math.max(SPLIT_MIN, pct)) * 10) / 10;
  splitMain.style.setProperty("--split", split + "%");
  splitter.setAttribute("aria-valuenow", String(Math.round(split)));
  if (persist) localStorage.setItem("mdtopdf-split", String(split));
  onViewChange();
}
setSplit(split, false);

splitter.addEventListener("pointerdown", (e) => {
  if (e.button !== 0) return;
  e.preventDefault();
  splitter.setPointerCapture(e.pointerId);
  document.body.classList.add("resizing");
});
// Apply at most one layout per frame; moves arrive faster than that.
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
