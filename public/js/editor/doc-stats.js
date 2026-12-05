import { editor } from "./editor.js";
import { filename } from "./filename.js";
import { countWords, suggestedName } from "./doc-text.js";

const docStats = document.getElementById("docStats");
let getPageCount = () => 0;

export function updateDocInfo() {
  const words = countWords(editor.value);
  let text = words.toLocaleString() + (words === 1 ? " word" : " words");
  const pages = getPageCount();
  if (pages) text += " · " + pages + (pages === 1 ? " page" : " pages");
  docStats.textContent = words ? text : "";
  filename.placeholder = suggestedName(editor.value) || "document";
}

let docInfoTimer = null;
export function scheduleDocInfo() {
  clearTimeout(docInfoTimer);
  docInfoTimer = setTimeout(updateDocInfo, 250);
}

/**
 * pageCount() returns the page count of the PDF currently shown for this
 * exact content, or 0 when there is none.
 */
export function initDocStats({ pageCount }) {
  getPageCount = pageCount;
  filename.addEventListener("input", scheduleDocInfo);
}
