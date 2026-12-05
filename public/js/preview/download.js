import { editor } from "../editor/editor.js";
import { filename } from "../editor/filename.js";
import { suggestedName } from "../editor/doc-text.js";
import { setStatus, flashStatus } from "../shared/status.js";
import { convertToPdf, currentPdf } from "./pdf-source.js";

const downloadBtn = document.getElementById("download");

function outName() {
  let n = (filename.value || suggestedName(editor.value) || "document")
    .trim()
    .replace(/[\/\\:*?"<>|]+/g, "")
    .replace(/\.pdf$/i, "");
  return (n || "document") + ".pdf";
}

function save(blob) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = outName();
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}

async function download() {
  if (!editor.value.trim()) {
    flashStatus("Nothing to download");
    return;
  }
  if (downloadBtn.disabled) return;
  downloadBtn.disabled = true;
  const ready = currentPdf();
  if (!ready) downloadBtn.classList.add("loading");
  try {
    let blob = ready;
    if (!ready) {
      setStatus("Preparing PDF…", "busy");
      blob = await convertToPdf();
    }
    save(blob);
    flashStatus("Saved " + outName());
    downloadBtn.classList.remove("loading");
    downloadBtn.classList.add("success");
    setTimeout(() => downloadBtn.classList.remove("success"), 1100);
  } catch (err) {
    setStatus("Conversion failed", "error");
    console.error(err);
  } finally {
    downloadBtn.disabled = false;
    downloadBtn.classList.remove("loading");
  }
}

export function initDownload() {
  downloadBtn.addEventListener("click", download);
  window.addEventListener("keydown", (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") {
      e.preventDefault();
      download();
    }
  });
}
