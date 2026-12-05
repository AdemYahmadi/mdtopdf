const documentsNotice = document.getElementById("documentsNotice");
const documentsNoticeText = document.getElementById("documentsNoticeText");
const documentsNoticeDismiss = document.getElementById("documentsNoticeDismiss");

let hideTimer = null;

export function mapDocError() {
  return "Something went wrong. Check your connection and try again.";
}

/** Shows a message for five seconds. */
export function showDocumentsNotice(msg) {
  documentsNoticeText.textContent = msg;
  documentsNotice.hidden = false;
  clearTimeout(hideTimer);
  hideTimer = setTimeout(() => {
    documentsNotice.hidden = true;
  }, 5000);
}

export function initDocumentsNotice() {
  documentsNoticeDismiss.addEventListener("click", () => {
    documentsNotice.hidden = true;
    clearTimeout(hideTimer);
  });
}
