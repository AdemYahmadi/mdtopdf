import { editor, renderHighlight } from "../editor/editor.js";
import { filename } from "../editor/filename.js";
import { schedulePreview } from "../preview/preview.js";
import { showEditorView } from "../layout/navigation.js";
import { openConfirm } from "../shared/confirm-dialog.js";
import { getDraft } from "./drafts-repo.js";
import { showDocumentsNotice, mapDocError } from "./notice.js";
import {
  getDocId,
  hasUnsavedWork,
  linkDoc,
  nextGeneration,
  resetCurrentDoc,
  setCloudState,
} from "./current-doc.js";

const newDocBtn = document.getElementById("newDocBtn");
const pane = document.querySelector(".pane.source .editor");
let loadToken = 0;

/** Runs action now, or after confirmation if there is unsaved work. */
export function discardUnsavedThen({ body, actionLabel }, action) {
  if (!hasUnsavedWork()) {
    action();
    return;
  }
  openConfirm({
    title: "Discard unsaved changes?",
    body,
    actionLabel,
    onConfirm: () => {
      action();
    },
  });
}

function clearEditor() {
  filename.value = "";
  editor.value = "";
  renderHighlight();
  schedulePreview();
}

export function newDocument() {
  resetCurrentDoc();
  clearEditor();
  setCloudState("unsaved");
  editor.focus();
}

/** Empties the editor after sign-out so the next user sees nothing. */
export function clearEditorForSignOut() {
  resetCurrentDoc();
  clearEditor();
  setCloudState("unsaved");
}

function triggerNewDocument() {
  discardUnsavedThen(
    {
      body: "You have unsaved changes. Discard and create a new document?",
      actionLabel: "Create new document",
    },
    () => {
      newDocument();
      showEditorView();
    },
  );
}

async function openDocument(id) {
  showEditorView();
  if (id === getDocId()) return;
  const token = ++loadToken;
  nextGeneration();
  pane.classList.add("doc-switching");
  let data;
  try {
    data = await getDraft(id);
  } catch (err) {
    if (token !== loadToken) return;
    pane.classList.remove("doc-switching");
    console.error(err);
    showDocumentsNotice(mapDocError());
    return;
  }
  if (token !== loadToken) return;
  pane.classList.remove("doc-switching");
  editor.value = data.content || "";
  renderHighlight();
  schedulePreview();
  linkDoc({ id: data.id, title: data.title || "Untitled", content: editor.value });
}

/** Opens a saved document in the editor (switching to the editor view). */
export function loadDocument(id) {
  if (id === getDocId()) return openDocument(id);
  discardUnsavedThen(
    {
      body: "You have unsaved changes. Discard them and open this document?",
      actionLabel: "Open document",
    },
    () => openDocument(id),
  );
}

export function initOpenDocument() {
  newDocBtn.addEventListener("click", triggerNewDocument);
}
