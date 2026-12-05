import { editor } from "../editor/editor.js";
import { getSession } from "../auth/session.js";
import { openAuthModal } from "../auth/auth-modal.js";
import { closeOnDismiss } from "../shared/dialog.js";
import { createDraft, updateDraft } from "./drafts-repo.js";
import { documentsChanged } from "./documents-page.js";
import {
  getCloudState,
  getDocId,
  getDocTitle,
  getGeneration,
  getPendingNewTitle,
  linkDoc,
  setCloudState,
  setPendingNewTitle,
} from "./current-doc.js";

const cloudBtn = document.getElementById("cloudBtn");
const saveDialogOverlay = document.getElementById("saveDialogOverlay");
const saveDialogName = document.getElementById("saveDialogName");
const saveDialogCancelBtn = document.getElementById("saveDialogCancelBtn");
const saveDialogConfirmBtn = document.getElementById("saveDialogConfirmBtn");

let saveInFlight = false;

function proceedSave() {
  if (getDocId()) performSave(getDocTitle());
  else openSaveDialog();
}

function openSaveDialog() {
  saveDialogName.value = getDocTitle() || getPendingNewTitle() || "Untitled";
  saveDialogOverlay.classList.add("show");
  setTimeout(() => {
    saveDialogName.focus();
    saveDialogName.select();
  }, 0);
}

function closeSaveDialog() {
  saveDialogOverlay.classList.remove("show");
}

async function performSave(title) {
  const session = getSession();
  if (!session || saveInFlight) return;
  const docIdAtStart = getDocId();
  const genAtStart = getGeneration();
  const content = editor.value;
  saveInFlight = true;
  setCloudState("saving");
  try {
    let newId = null;
    if (docIdAtStart) {
      await updateDraft(docIdAtStart, { title, content });
    } else {
      newId = await createDraft({ title, content, userId: session.user.id });
    }
    if (genAtStart === getGeneration()) {
      linkDoc({ id: docIdAtStart || newId, title, content });
    }
    documentsChanged();
  } catch (err) {
    console.error(err);
    if (genAtStart === getGeneration()) {
      if (!docIdAtStart) setPendingNewTitle(title);
      setCloudState("error");
    }
  } finally {
    saveInFlight = false;
  }
}

export function initCloudSave() {
  cloudBtn.addEventListener("click", () => {
    if (getCloudState() === "saving") return;
    if (!getSession()) {
      openAuthModal("signin", { afterSignIn: proceedSave });
      return;
    }
    proceedSave();
  });

  saveDialogCancelBtn.addEventListener("click", closeSaveDialog);
  closeOnDismiss(saveDialogOverlay, closeSaveDialog);
  saveDialogName.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      saveDialogConfirmBtn.click();
    }
  });
  saveDialogConfirmBtn.addEventListener("click", () => {
    const name = (saveDialogName.value || "").trim() || "Untitled";
    closeSaveDialog();
    performSave(name);
  });
}
