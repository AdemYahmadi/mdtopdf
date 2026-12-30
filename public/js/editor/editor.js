import { highlightMd } from "./highlight.js";

export const editor = document.getElementById("editor");
const highlight = document.getElementById("highlight");

function syncGutter() {
  const gutter = editor.offsetWidth - editor.clientWidth;
  highlight.style.paddingRight = 22 + gutter + "px";
}

export function renderHighlight() {
  highlight.innerHTML = highlightMd(editor.value);
  syncGutter();
  highlight.scrollTop = editor.scrollTop;
  highlight.scrollLeft = editor.scrollLeft;
}

const INDENT = "  ";
const MODIFIER_KEYS = ["Shift", "Meta", "Control", "Alt"];
let tabLeavesEditor = false;

export function replaceRange(start, end, text) {
  editor.focus();
  editor.setSelectionRange(start, end);
  if (!document.execCommand("insertText", false, text)) {
    editor.setRangeText(text, start, end, "end");
    editor.dispatchEvent(new Event("input"));
  }
}

function indentSelection(outdent) {
  const { value, selectionStart: start, selectionEnd: end } = editor;
  if (!outdent && start === end) {
    replaceRange(start, end, INDENT);
    return;
  }
  const lineStart = value.lastIndexOf("\n", start - 1) + 1;
  const lastChar = end > start && value[end - 1] === "\n" ? end - 1 : end;
  const nextBreak = value.indexOf("\n", lastChar);
  const lineEnd = nextBreak === -1 ? value.length : nextBreak;
  let firstDelta = 0,
    totalDelta = 0;
  const lines = value
    .slice(lineStart, lineEnd)
    .split("\n")
    .map((line, i) => {
      let delta = INDENT.length;
      if (outdent) {
        const lead = line.match(/^(\t| {1,2})/);
        delta = lead ? -lead[0].length : 0;
        line = line.slice(-delta);
      } else {
        line = INDENT + line;
      }
      if (i === 0) firstDelta = delta;
      totalDelta += delta;
      return line;
    });
  if (!totalDelta) return;
  replaceRange(lineStart, lineEnd, lines.join("\n"));
  editor.setSelectionRange(
    Math.max(lineStart, start + firstDelta),
    Math.max(lineStart, end + totalDelta),
  );
}

/** onInput runs after every edit, once the overlay is updated. */
export function initEditor({ onInput }) {
  if (typeof ResizeObserver !== "undefined") {
    new ResizeObserver(syncGutter).observe(editor);
  }

  editor.addEventListener("scroll", () => {
    highlight.scrollTop = editor.scrollTop;
    highlight.scrollLeft = editor.scrollLeft;
  });

  editor.addEventListener("input", () => {
    renderHighlight();
    onInput();
  });

  editor.addEventListener("keydown", (e) => {
    if (MODIFIER_KEYS.includes(e.key)) return;
    if (e.key === "Escape") {
      tabLeavesEditor = true;
      return;
    }
    const leave = tabLeavesEditor;
    tabLeavesEditor = false;
    if (e.key !== "Tab" || leave || e.metaKey || e.ctrlKey || e.altKey) return;
    e.preventDefault();
    indentSelection(e.shiftKey);
  });
  editor.addEventListener("blur", () => {
    tabLeavesEditor = false;
  });
}
