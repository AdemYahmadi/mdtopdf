import { editor } from "../editor/editor.js";
import { filename } from "../editor/filename.js";
import { SAMPLE, isSample } from "../editor/sample.js";
import { getSession, isSessionLoading } from "../auth/session.js";
import { readStored, writeStored, removeStored } from "../shared/storage.js";

const DRAFT_KEY = "mdtopdf-draft";

function readDraft() {
  try {
    const d = JSON.parse(readStored(DRAFT_KEY));
    return d && typeof d.content === "string" ? d : null;
  } catch (_) {
    return null;
  }
}

export const restoredDraft = readDraft();

let getDocLink = () => ({ docId: null, title: "", snapshot: "" });

let draftTimer = null;
export function saveDraft() {
  clearTimeout(draftTimer);
  draftTimer = null;
  const doc = getDocLink();
  const session = getSession();
  const link =
    isSessionLoading() && restoredDraft && !doc.docId
      ? restoredDraft
      : { ...doc, userId: session ? session.user.id : null };
  if (!link.docId && isSample(editor.value) && !filename.value) {
    removeStored(DRAFT_KEY);
    return;
  }
  const stored = writeStored(
    DRAFT_KEY,
    JSON.stringify({
      content: editor.value,
      filename: filename.value,
      docId: link.docId,
      title: link.title,
      snapshot: link.snapshot,
      userId: link.userId,
    }),
  );
  if (!stored) console.warn("couldn't save draft");
}

export function saveDraftSoon() {
  clearTimeout(draftTimer);
  draftTimer = setTimeout(saveDraft, 800);
}

/** Puts the restored draft into the editor. */
export function restoreLocalDraft() {
  if (!restoredDraft) return;
  const untouchedSample =
    !restoredDraft.docId && isSample(restoredDraft.content);
  editor.value = untouchedSample ? SAMPLE : restoredDraft.content;
  filename.value = restoredDraft.filename || "";
}

/**
 * docLink() returns { docId, title, snapshot } of the open saved document
 * (docId null when there is none).
 */
export function initLocalDraft({ docLink }) {
  getDocLink = docLink;
  filename.addEventListener("input", saveDraftSoon);
  window.addEventListener("pagehide", saveDraft);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") saveDraft();
  });
}
