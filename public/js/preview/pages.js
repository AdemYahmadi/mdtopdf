import { editor } from "../editor/editor.js";
import { updateDocInfo } from "../editor/doc-stats.js";
import { setEmptyState } from "../shared/empty-state.js";
import { convertToPdf, pdfKey } from "./pdf-source.js";
import { describeFailure } from "./render-api.js";

const proof = document.getElementById("proof");
const emptyMsg = document.getElementById("empty");

let renderedKey = null;
let converted = false;

let shownBlob = null,
  shownPageCount = 0;
function clearPages() {
  shownBlob = null;
  shownPageCount = 0;
  proof.querySelectorAll(".page img").forEach((img) => {
    if (img.src.startsWith("blob:")) URL.revokeObjectURL(img.src);
  });
  proof.querySelectorAll(".page").forEach((p) => p.remove());
}

let displaySeq = 0;
let resizeTimer = null,
  lastWidth = 0,
  lastRenderDpr = 0,
  renderedWidth = 0,
  pageZoom = 1;

function setPageZoom(z) {
  if (z === pageZoom) return;
  const scrollTop = proof.scrollTop;
  proof.style.setProperty("--page-zoom", String(z));
  proof.scrollTop = scrollTop * (z / pageZoom);
  pageZoom = z;
}

async function displayPdf(blob) {
  const seq = ++displaySeq;
  const containerWidth = proof.clientWidth;
  if (!containerWidth) {
    shownBlob = blob;
    lastWidth = 0;
    return;
  }
  const targetCssWidth = containerWidth * 0.86;
  const outputScale = window.devicePixelRatio || 1;
  lastWidth = containerWidth;
  lastRenderDpr = outputScale;

  const buf = await blob.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: buf }).promise;
  const pageCount = pdf.numPages;
  const fragment = document.createDocumentFragment();
  const urls = [];

  try {
    for (let i = 1; i <= pdf.numPages; i++) {
      if (seq !== displaySeq) break;
      const page = await pdf.getPage(i);
      const unscaledVp = page.getViewport({ scale: 1 });
      const baseScale = targetCssWidth / unscaledVp.width;
      const physW = Math.round(unscaledVp.width * baseScale * outputScale);
      const physH = Math.round(unscaledVp.height * baseScale * outputScale);
      const cssW = physW / outputScale;
      const cssH = physH / outputScale;

      const offscreen = document.createElement("canvas");
      offscreen.width = physW;
      offscreen.height = physH;

      const exactScale = physW / unscaledVp.width;
      const viewport = page.getViewport({ scale: exactScale });

      await page.render({
        canvasContext: offscreen.getContext("2d", { alpha: false }),
        viewport,
      }).promise;
      page.cleanup();

      const pageBlob = await new Promise((res) =>
        offscreen.toBlob(res, "image/png"),
      );
      offscreen.width = offscreen.height = 0;
      if (!pageBlob)
        throw new Error(`Couldn't rasterize page ${i} (${physW}×${physH}px)`);

      const img = document.createElement("img");
      img.style.width = cssW + "px";
      img.style.height = cssH + "px";
      img.style.display = "block";
      img.addEventListener("load", () => img.classList.add("loaded"), {
        once: true,
      });
      img.src = URL.createObjectURL(pageBlob);
      urls.push(img.src);

      const wrapper = document.createElement("div");
      wrapper.className = "page";
      wrapper.appendChild(img);
      fragment.appendChild(wrapper);
    }
  } catch (err) {
    urls.forEach((u) => URL.revokeObjectURL(u));
    throw err;
  } finally {
    pdf.destroy();
  }

  if (seq !== displaySeq) {
    urls.forEach((u) => URL.revokeObjectURL(u));
    return;
  }
  const scrollTop = proof.scrollTop;
  clearPages();
  shownBlob = blob;
  shownPageCount = pageCount;
  renderedWidth = containerWidth;
  pageZoom = proof.clientWidth / containerWidth;
  proof.style.setProperty("--page-zoom", String(pageZoom));
  proof.insertBefore(fragment, emptyMsg);
  proof.scrollTop = scrollTop;
}

/** Re-fits or re-rasterizes the pages after the pane or pixel ratio changed. */
export function onViewChange() {
  if (!shownBlob || proof.hidden) return;
  const w = proof.clientWidth;
  if (!w) return;
  if (renderedWidth) setPageZoom(w / renderedWidth);
  if (document.body.classList.contains("resizing")) {
    clearTimeout(resizeTimer);
    lastWidth = 0;
    return;
  }
  const d = window.devicePixelRatio || 1;
  if (w === lastWidth && d === lastRenderDpr) return;
  lastWidth = w;
  lastRenderDpr = d;
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(
    () => displayPdf(shownBlob).catch((err) => console.error(err)),
    250,
  );
}

/** Page count of the PDF on screen if it is for the current content, else 0. */
export function currentPageCount() {
  return renderedKey === pdfKey() ? shownPageCount : 0;
}

export const pagesView = {
  isEmpty: () => !editor.value.trim(),
  showEmpty() {
    displaySeq++;
    renderedKey = null;
    clearPages();
    setEmptyState(emptyMsg, "Empty document — start typing");
  },
  currentKey: pdfKey,
  isCurrent: () => pdfKey() === renderedKey,
  async render(key) {
    converted = false;
    const blob = await convertToPdf();
    converted = true;
    renderedKey = key;
    setEmptyState(emptyMsg, null);
    await displayPdf(blob);
    updateDocInfo();
  },
  forget() {
    renderedKey = null;
  },
  showError(err) {
    displaySeq++;
    clearPages();
    setEmptyState(
      emptyMsg,
      converted
        ? describeFailure("Couldn't display PDF preview", err)
        : describeFailure("Couldn't generate PDF preview", err),
    );
  },
};

export function initPages() {
  pdfjsLib.GlobalWorkerOptions.workerSrc =
    "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.4.168/pdf.worker.min.mjs";
  window.addEventListener("resize", onViewChange);
  (function watchDpr() {
    const mq = matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`);
    mq.addEventListener("change", function once() {
      mq.removeEventListener("change", once);
      onViewChange();
      watchDpr();
    });
  })();
}
