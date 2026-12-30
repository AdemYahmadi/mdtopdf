import { editor } from "../editor/editor.js";
import { isSample } from "../editor/sample.js";
import { getSession, isSessionLoading } from "../auth/session.js";
import { restoredDraft, saveDraftSoon } from "./local-draft.js";

const docTitleLabel = document.getElementById("docTitleLabel");
const docTitleName = document.getElementById("docTitleName");
const docTitleDivider = document.getElementById("docTitleDivider");
const newDocBtn = document.getElementById("newDocBtn");
const cloudBtn = document.getElementById("cloudBtn");
const cloudBtnLabel = document.getElementById("cloudBtnLabel");

let currentDocId = null;
let currentDocTitle = "";
let lastSavedSnapshot = "";
let cloudState = "unsaved";
let docGeneration = 0;
let pendingNewTitle = "";

const CLOUD_LABELS = {
  saving: "Saving…",
  error: "Couldn't save — Retry",
  saved: "Saved to Documents",
};

export const getDocId = () => currentDocId;
export const getDocTitle = () => currentDocTitle;
export const getCloudState = () => cloudState;
export const getGeneration = () => docGeneration;
export const getPendingNewTitle = () => pendingNewTitle;

export function setPendingNewTitle(title) {
  pendingNewTitle = title;
}

export function nextGeneration() {
  return ++docGeneration;
}

/** What the local draft records about the open document. */
export function docLink() {
  return {
    docId: currentDocId,
    title: currentDocTitle,
    snapshot: lastSavedSnapshot,
  };
}

export function setDocTitle(title) {
  currentDocTitle = title;
  docTitleName.textContent = title || "Untitled";
  const saved = !!currentDocId;
  docTitleLabel.hidden = !saved;
  docTitleDivider.hidden = !saved;
  newDocBtn.hidden = !saved;
}

export function syncCloudBtnDisabled() {
  cloudBtn.disabled =
    isSessionLoading() || cloudState === "saving" || cloudState === "saved";
}

export function setCloudState(state) {
  cloudState = state;
  cloudBtn.className = "cloud-btn " + state;
  syncCloudBtnDisabled();
  saveDraftSoon();
  cloudBtnLabel.textContent = CLOUD_LABELS[state] || "Save to mdtopdf";
}

export function refreshCloudState() {
  if (cloudState === "saving") return;
  if (!currentDocId) setCloudState("unsaved");
  else if (editor.value !== lastSavedSnapshot) setCloudState("dirty");
  else setCloudState("saved");
}

/** True when replacing the editor content would lose work. */
export function hasUnsavedWork() {
  return (
    cloudState === "dirty" ||
    cloudState === "error" ||
    (cloudState === "unsaved" &&
      editor.value.trim() !== "" &&
      !isSample(editor.value))
  );
}

/** Marks `content` as the saved state of document `id`. */
export function linkDoc({ id, title, content }) {
  currentDocId = id;
  setDocTitle(title);
  pendingNewTitle = "";
  lastSavedSnapshot = content;
  setCloudState("saved");
}

/** Forgets the open document but keeps the editor content. */
export function detachCurrentDoc() {
  currentDocId = null;
  setDocTitle("");
  docGeneration++;
  refreshCloudState();
}

/** Forgets the open document before the editor is cleared. */
export function resetCurrentDoc() {
  currentDocId = null;
  setDocTitle("");
  pendingNewTitle = "";
  docGeneration++;
  lastSavedSnapshot = "";
}

/** Re-links the restored local draft to its saved document, same user only. */
export function relinkDraftDoc() {
  const d = restoredDraft;
  const session = getSession();
  if (!d || !d.docId || currentDocId) return;
  if (!session || session.user.id !== d.userId) return;
  currentDocId = d.docId;
  setDocTitle(d.title || "Untitled");
  lastSavedSnapshot = d.snapshot || "";
  refreshCloudState();
}

export function initCurrentDoc() {
  window.addEventListener("beforeunload", (e) => {
    if (
      cloudState === "dirty" ||
      cloudState === "error" ||
      cloudState === "saving"
    )
      e.preventDefault();
  });
}
