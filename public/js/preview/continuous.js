import { editor } from "../editor/editor.js";
import { setEmptyState } from "../shared/empty-state.js";
import { getTheme } from "./render-options.js";
import { fetchPreviewHtml, describeFailure } from "./render-api.js";

const emptyContinuous = document.getElementById("emptyContinuous");
let activeFrame = document.getElementById("continuousFrameA");
let bufferFrame = document.getElementById("continuousFrameB");

let renderedContinuousKey = null;
const CONTINUOUS_FONT_PX = 16;
const continuousKeyOf = () =>
  CONTINUOUS_FONT_PX + "\n" + getTheme() + "\n" + editor.value;

const CONTINUOUS_STYLE = `<style>
    body { padding: 40px clamp(14px, 5vw, 28px); }
    .markdown-body { max-width: 760px; margin: 0 auto; }
    .markdown-body .katex-display { overflow-x: auto; overflow-y: hidden; }
    .markdown-body pre { overflow-x: auto; }
  </style>`;

function captureContinuousAnchor(win) {
  if (!win) return null;
  let els;
  try {
    els = win.document.querySelectorAll("[data-source-line]");
  } catch (_) {
    return null;
  }
  let best = null,
    bestTop = 0;
  for (const el of els) {
    const top = el.getBoundingClientRect().top;
    if (top <= 1) {
      best = el;
      bestTop = top;
    } else break;
  }
  return best
    ? { line: best.getAttribute("data-source-line"), top: bestTop }
    : null;
}
function restoreContinuousAnchor(win, anchor) {
  if (!anchor || !win) return;
  const el = win.document.querySelector(`[data-source-line="${anchor.line}"]`);
  if (!el) return;
  const rect = el.getBoundingClientRect();
  const docTop = rect.top + win.scrollY;
  win.scrollTo(0, docTop - anchor.top);
}
function watchAnchorSettle(win, anchor) {
  if (!win || !win.document || !win.document.body) return;
  let raf = null;
  const observer = new MutationObserver(() => {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => restoreContinuousAnchor(win, anchor));
  });
  observer.observe(win.document.body, {
    childList: true,
    subtree: true,
    attributes: true,
  });
  setTimeout(() => {
    cancelAnimationFrame(raf);
    observer.disconnect();
  }, 3000);
}

function loadIntoFrame(frame, html) {
  return new Promise((resolve) => {
    frame.addEventListener("load", function onLoad() {
      frame.removeEventListener("load", onLoad);
      resolve();
    });
    frame.srcdoc = html;
  });
}

export const continuousView = {
  isEmpty: () => !editor.value.trim(),
  showEmpty() {
    renderedContinuousKey = null;
    activeFrame.removeAttribute("srcdoc");
    bufferFrame.removeAttribute("srcdoc");
    setEmptyState(emptyContinuous, "Empty document — start typing");
  },
  currentKey: continuousKeyOf,
  isCurrent: () => continuousKeyOf() === renderedContinuousKey,
  async render(key) {
    let html = await fetchPreviewHtml({
      markdown: editor.value,
      fontSize: CONTINUOUS_FONT_PX,
      theme: getTheme(),
    });
    html = html.replace("</head>", CONTINUOUS_STYLE + "</head>");
    renderedContinuousKey = key;
    setEmptyState(emptyContinuous, null);

    const anchor = captureContinuousAnchor(activeFrame.contentWindow);
    const target = bufferFrame;
    await loadIntoFrame(target, html);
    restoreContinuousAnchor(target.contentWindow, anchor);

    activeFrame.classList.remove("active");
    target.classList.add("active");
    bufferFrame = activeFrame;
    activeFrame = target;

    target.style.display = "none";
    void target.offsetHeight;
    target.style.display = "";

    watchAnchorSettle(activeFrame.contentWindow, anchor);
  },
  forget() {
    renderedContinuousKey = null;
  },
  showError(err) {
    bufferFrame.removeAttribute("srcdoc");
    setEmptyState(emptyContinuous, describeFailure("Preview unavailable", err));
  },
};
