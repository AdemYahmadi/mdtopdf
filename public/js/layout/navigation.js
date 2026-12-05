const documentsPage = document.getElementById("documentsPage");
const appBody = document.querySelector(".app-body");
const wordmarkHome = document.getElementById("wordmarkHome");
const backToEditorBtn = document.getElementById("backToEditorBtn");
const docsNavBtn = document.getElementById("docsNavBtn");

let currentView = "editor";
let hooks = {
  onShowEditor() {},
  onShowDocuments() {},
  onRefreshDocuments() {},
};

/** "editor" or "documents". */
export function getCurrentView() {
  return currentView;
}

export function showEditorView() {
  currentView = "editor";
  documentsPage.hidden = true;
  appBody.hidden = false;
  backToEditorBtn.hidden = true;
  docsNavBtn.classList.remove("active");
  hooks.onShowEditor();
}

function showDocumentsView() {
  currentView = "documents";
  appBody.hidden = true;
  documentsPage.hidden = false;
  backToEditorBtn.hidden = false;
  docsNavBtn.classList.add("active");
  hooks.onShowDocuments();
}

/**
 * The documents page lives above this module, so it hooks in here:
 * onShowEditor / onShowDocuments run after switching, onRefreshDocuments
 * when the Documents button is pressed while already on that page.
 */
export function initNavigation(options) {
  hooks = options;
  backToEditorBtn.addEventListener("click", () => {
    if (currentView !== "editor") showEditorView();
  });
  wordmarkHome.addEventListener("click", () => {
    if (currentView !== "editor") showEditorView();
  });
  wordmarkHome.addEventListener("keydown", (e) => {
    if ((e.key === "Enter" || e.key === " ") && currentView !== "editor") {
      e.preventDefault();
      showEditorView();
    }
  });
  docsNavBtn.addEventListener("click", () => {
    if (currentView !== "documents") showDocumentsView();
    else hooks.onRefreshDocuments();
  });
}
