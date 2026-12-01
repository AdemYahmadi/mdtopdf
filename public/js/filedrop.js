const sourcePane = document.querySelector(".pane.source");
const OPENABLE = /\.(md|markdown|mdown|mkd|txt)$/i;
const MAX_OPEN_BYTES = 5 * 1024 * 1024;
let dragDepth = 0;

function draggingFiles(e) {
  return !!e.dataTransfer && Array.from(e.dataTransfer.types).includes("Files");
}
function endDragOver() {
  dragDepth = 0;
  sourcePane.classList.remove("drop-target");
}

window.addEventListener("dragenter", (e) => {
  if (!draggingFiles(e)) return;
  dragDepth++;
  sourcePane.classList.add("drop-target");
});
window.addEventListener("dragleave", (e) => {
  if (!draggingFiles(e)) return;
  if (--dragDepth <= 0) endDragOver();
});
window.addEventListener("dragover", (e) => {
  if (!draggingFiles(e)) return;
  e.preventDefault();
  e.dataTransfer.dropEffect = "copy";
});
window.addEventListener("drop", (e) => {
  if (!draggingFiles(e)) return;
  e.preventDefault();
  endDragOver();
  const file = e.dataTransfer.files[0];
  if (file) openFile(file);
});

async function openFile(file) {
  if (!OPENABLE.test(file.name) && !file.type.startsWith("text/")) {
    flashStatus("Only Markdown or text files can be opened", "error");
    return;
  }
  if (file.size > MAX_OPEN_BYTES) {
    flashStatus("File is too large (max 5 MB)", "error");
    return;
  }
  let text;
  try {
    text = await file.text();
  } catch (err) {
    console.error(err);
    flashStatus("Couldn't read " + file.name, "error");
    return;
  }
  const load = () => loadOpenedFile(file.name, text);
  if (hasUnsavedWork()) {
    openConfirm({
      title: "Discard unsaved changes?",
      body: `You have unsaved changes. Discard them and open ${file.name}?`,
      actionLabel: "Open file",
      onConfirm: load,
    });
  } else {
    load();
  }
}

function loadOpenedFile(name, text) {
  showEditorView();
  newDocument();
  filename.value = name.replace(/\.[^.]+$/, "");
  editor.value = text;
  editor.setSelectionRange(0, 0);
  editor.scrollTop = 0;
  editor.dispatchEvent(new Event("input"));
  filename.dispatchEvent(new Event("input"));
  flashStatus("Opened " + name);
}
