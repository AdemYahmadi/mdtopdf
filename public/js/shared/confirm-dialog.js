import { closeOnDismiss } from "./dialog.js";

const confirmOverlay = document.getElementById("confirmOverlay");
const confirmTitle = document.getElementById("confirmTitle");
const confirmBody = document.getElementById("confirmBody");
const confirmCancelBtn = document.getElementById("confirmCancelBtn");
const confirmActionBtn = document.getElementById("confirmActionBtn");
let confirmPendingAction = null;

/**
 * Asks for confirmation. onConfirm may return a promise: the dialog stays
 * open until it settles, and stays open if it rejects.
 */
export function openConfirm({
  title,
  body,
  actionLabel,
  danger = true,
  onConfirm,
}) {
  confirmTitle.textContent = title;
  confirmBody.textContent = body;
  confirmActionBtn.textContent = actionLabel;
  confirmActionBtn.className =
    "confirm-btn" + (danger ? " danger" : " primary");
  confirmPendingAction = onConfirm;
  confirmOverlay.classList.add("show");
}

function closeConfirmModal() {
  confirmOverlay.classList.remove("show");
  confirmPendingAction = null;
}

export function initConfirmDialog() {
  confirmCancelBtn.addEventListener("click", closeConfirmModal);
  closeOnDismiss(confirmOverlay, closeConfirmModal);
  confirmActionBtn.addEventListener("click", async () => {
    const action = confirmPendingAction;
    if (!action) return;
    confirmActionBtn.disabled = true;
    try {
      await action();
      closeConfirmModal();
    } catch (_) {
    } finally {
      confirmActionBtn.disabled = false;
    }
  });
}
