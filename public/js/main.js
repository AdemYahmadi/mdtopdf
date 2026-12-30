import { initConfirmDialog } from "./shared/confirm-dialog.js";
import { editor, initEditor, renderHighlight } from "./editor/editor.js";
import { SAMPLE } from "./editor/sample.js";
import { initDocStats, updateDocInfo } from "./editor/doc-stats.js";
import {
  getViewMode,
  initPreview,
  renderPreview,
  schedulePreview,
  setViewMode,
} from "./preview/preview.js";
import { currentPageCount, initPages, onViewChange } from "./preview/pages.js";
import { initDownload } from "./preview/download.js";
import { initSplit } from "./layout/split.js";
import { initFocusMode } from "./layout/focus-mode.js";
import { initThemePicker } from "./layout/theme-picker.js";
import { initInsertMenu } from "./layout/insert-menu.js";
import { initSizeStepper } from "./layout/size-stepper.js";
import { initGuide } from "./layout/guide.js";
import { initAppearance } from "./layout/appearance.js";
import { getCurrentView, initNavigation } from "./layout/navigation.js";
import { watchSession } from "./auth/session.js";
import {
  completeSignIn,
  initAuthModal,
  openAuthModal,
  setAuthMode,
} from "./auth/auth-modal.js";
import {
  closeAccountMenu,
  initAccountMenu,
  renderAccountUI,
} from "./auth/account-menu.js";
import {
  initLocalDraft,
  restoreLocalDraft,
  saveDraftSoon,
} from "./documents/local-draft.js";
import {
  docLink,
  initCurrentDoc,
  refreshCloudState,
  relinkDraftDoc,
  syncCloudBtnDisabled,
} from "./documents/current-doc.js";
import {
  clearEditorForSignOut,
  initOpenDocument,
} from "./documents/open-document.js";
import { initCloudSave } from "./documents/cloud-save.js";
import {
  initDocumentsPage,
  loadDocumentsIfNeeded,
  renderDocumentsPage,
  resetDocumentsList,
} from "./documents/documents-page.js";
import { closeRowMenu } from "./documents/row-menu.js";
import { initDocumentsNotice } from "./documents/notice.js";
import { initFileDrop } from "./documents/file-drop.js";

editor.value = SAMPLE;
restoreLocalDraft();

initConfirmDialog();
initEditor({
  onInput() {
    schedulePreview();
    refreshCloudState();
    saveDraftSoon();
  },
});
initLocalDraft({ docLink });

initPreview();
initPages();
initDownload();
initDocStats({
  pageCount: () => (getViewMode() === "pages" ? currentPageCount() : 0),
});
updateDocInfo();
initSplit();
initFocusMode({
  onPreviewVisible() {
    renderPreview();
    onViewChange();
  },
});
initThemePicker();
initInsertMenu();
initSizeStepper();
initGuide();
initNavigation({
  onShowEditor: closeRowMenu,
  onShowDocuments() {
    closeAccountMenu();
    loadDocumentsIfNeeded(false);
    renderDocumentsPage();
  },
  onRefreshDocuments: () => loadDocumentsIfNeeded(true),
});
renderHighlight();
setViewMode(getViewMode());
initAppearance();

initCurrentDoc();
initCloudSave();
initOpenDocument();
initDocumentsNotice();
initDocumentsPage();
initAuthModal();
initAccountMenu();

function refreshAccount() {
  renderAccountUI();
  syncCloudBtnDisabled();
  if (getCurrentView() === "documents") renderDocumentsPage();
}

watchSession({
  onLoaded() {
    relinkDraftDoc();
    refreshAccount();
  },
  onRecovery() {
    setAuthMode("recovery");
    refreshAccount();
    openAuthModal("recovery");
  },
  onChanged({ signedIn, signedOut }) {
    refreshAccount();
    if (signedIn) completeSignIn();
    else if (signedOut) {
      clearEditorForSignOut();
      resetDocumentsList();
    }
  },
});

initFileDrop();
