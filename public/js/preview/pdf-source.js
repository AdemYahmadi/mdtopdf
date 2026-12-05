import { editor } from "../editor/editor.js";
import { getFontSize, getTheme } from "./render-options.js";
import { fetchPdf } from "./render-api.js";

/** Identifies the PDF the current content and options would produce. */
export const pdfKey = () => getFontSize() + "\n" + getTheme() + "\n" + editor.value;

let inflight = null;
let requestSeq = 0,
  latestSeq = 0;
let latestPdf = null,
  latestKey = null;

/** Converts the current content, or joins an identical conversion in flight. */
export function convertToPdf() {
  const key = pdfKey();
  if (inflight && inflight.key === key) return inflight.promise;
  const seq = ++requestSeq;
  const promise = fetchPdf({
    markdown: editor.value,
    fontSize: getFontSize(),
    theme: getTheme(),
  });
  const entry = { key, promise };
  inflight = entry;
  promise.then(
    (blob) => {
      if (inflight === entry) inflight = null;
      if (seq > latestSeq) {
        latestSeq = seq;
        latestPdf = blob;
        latestKey = key;
      }
    },
    () => {
      if (inflight === entry) inflight = null;
    },
  );
  return promise;
}

/** The newest PDF if it matches the current content and options, else null. */
export function currentPdf() {
  return latestPdf && latestKey === pdfKey() ? latestPdf : null;
}
