const DRAFT_KEY = "mdtopdf-draft";

function readDraft() {
  try {
    const d = JSON.parse(localStorage.getItem(DRAFT_KEY));
    return d && typeof d.content === "string" ? d : null;
  } catch (_) {
    return null;
  }
}

let draftTimer = null;
function saveDraft() {
  clearTimeout(draftTimer);
  draftTimer = null;
  const link =
    sessionLoading && restoredDraft && !currentDocId
      ? restoredDraft
      : {
          docId: currentDocId,
          title: currentDocTitle,
          snapshot: lastSavedSnapshot,
          userId: session ? session.user.id : null,
        };
  try {
    if (!link.docId && editor.value === sample && !filename.value) {
      localStorage.removeItem(DRAFT_KEY);
      return;
    }
    localStorage.setItem(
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
  } catch (err) {
    console.warn("couldn't save draft:", err);
  }
}
function saveDraftSoon() {
  clearTimeout(draftTimer);
  draftTimer = setTimeout(saveDraft, 800);
}

const restoredDraft = readDraft();
if (restoredDraft) {
  editor.value = restoredDraft.content;
  filename.value = restoredDraft.filename || "";
}

function relinkDraftDoc() {
  const d = restoredDraft;
  if (!d || !d.docId || currentDocId) return;
  if (!session || session.user.id !== d.userId) return;
  currentDocId = d.docId;
  setDocTitle(d.title || "Untitled");
  lastSavedSnapshot = d.snapshot || "";
  refreshCloudState();
}

filename.addEventListener("input", saveDraftSoon);
window.addEventListener("pagehide", saveDraft);
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "hidden") saveDraft();
});
