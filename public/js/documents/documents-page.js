import { getSession, isSessionLoading, isSignedIn } from "../auth/session.js";
import { openAuthModal } from "../auth/auth-modal.js";
import { getCurrentView } from "../layout/navigation.js";
import { openConfirm } from "../shared/confirm-dialog.js";
import { esc } from "../shared/html.js";
import { listDrafts, renameDraft, deleteDrafts } from "./drafts-repo.js";
import { showDocumentsNotice, mapDocError } from "./notice.js";
import { toggleRowMenu, KEBAB_ICON } from "./row-menu.js";
import { formatModified, formatSize } from "./format.js";
import { loadDocument } from "./open-document.js";
import { getDocId, setDocTitle, detachCurrentDoc } from "./current-doc.js";

const documentsSearchWrap = document.getElementById("documentsSearchWrap");
const documentsSearchInput = document.getElementById("documentsSearchInput");
const documentsBulkBar = document.getElementById("documentsBulkBar");
const documentsBulkCount = document.getElementById("documentsBulkCount");
const documentsBulkClearBtn = document.getElementById("documentsBulkClearBtn");
const documentsBulkDeleteBtn = document.getElementById(
  "documentsBulkDeleteBtn",
);
const documentsBody = document.getElementById("documentsBody");

let documents = [];
let documentsLoaded = false;
let documentsLoading = false;
let docSearch = "";
let selectedDocIds = new Set();

const onDocumentsPage = () => getCurrentView() === "documents";

export async function loadDocumentsIfNeeded(force) {
  if (!getSession()) return;
  if (documentsLoaded && !force) return;
  documentsLoading = true;
  if (onDocumentsPage()) renderDocumentsPage();
  let data;
  try {
    data = await listDrafts();
  } catch (err) {
    documentsLoading = false;
    console.error(err);
    showDocumentsNotice(mapDocError());
    if (onDocumentsPage()) renderDocumentsPage();
    return;
  }
  documentsLoading = false;
  documents = data;
  documentsLoaded = true;
  const liveIds = new Set(documents.map((d) => d.id));
  selectedDocIds.forEach((id) => {
    if (!liveIds.has(id)) selectedDocIds.delete(id);
  });
  if (onDocumentsPage()) renderDocumentsPage();
}

/** Call after a save: the list is stale, reload it if it is on screen. */
export function documentsChanged() {
  documentsLoaded = false;
  if (onDocumentsPage()) loadDocumentsIfNeeded(true);
}

/** Forgets the list after sign-out. */
export function resetDocumentsList() {
  documents = [];
  documentsLoaded = false;
  selectedDocIds.clear();
  docSearch = "";
  documentsSearchInput.value = "";
  if (onDocumentsPage()) renderDocumentsPage();
}

function renderDocumentsSkeleton() {
  documentsBody.innerHTML = "";
  const table = document.createElement("div");
  table.className = "documents-table";
  for (let i = 0; i < 5; i++) {
    const row = document.createElement("div");
    row.className = "documents-skeleton-row";
    row.innerHTML = '<span class="sk title"></span>';
    table.appendChild(row);
  }
  documentsBody.appendChild(table);
}

function renderDocumentsEmpty() {
  documentsBody.innerHTML =
    '<div class="documents-empty"><h2>No documents yet</h2>' +
    "<p>Save your first Markdown document to access it from anywhere.</p></div>";
}

function renderDocumentsNoMatch() {
  documentsBody.innerHTML =
    '<div class="documents-empty"><h2>No matches</h2><p>No documents match “' +
    esc(docSearch.trim()) +
    "”.</p></div>";
}

function renderDocumentsSignedOut() {
  documentsBody.innerHTML =
    '<div class="documents-signedout"><h2>Your documents</h2>' +
    "<p>Sign in to save and access your Markdown documents across sessions.</p>" +
    '<button type="button" class="documents-empty-btn" id="documentsSignInBtn">Sign in</button></div>';
  document
    .getElementById("documentsSignInBtn")
    .addEventListener("click", () => openAuthModal("signin"));
}

function startRowRename(doc, titleEl) {
  const input = document.createElement("input");
  input.type = "text";
  input.className = "documents-name-edit";
  input.value = doc.title || "";
  titleEl.replaceWith(input);
  input.focus();
  input.select();

  let done = false;
  async function commit() {
    if (done) return;
    done = true;
    const newTitle = (input.value || "Untitled").trim() || "Untitled";
    input.replaceWith(titleEl);
    titleEl.textContent = newTitle;
    if (newTitle === doc.title) return;
    const prevTitle = doc.title;
    doc.title = newTitle;
    if (doc.id === getDocId()) setDocTitle(newTitle);
    try {
      await renameDraft(doc.id, newTitle);
    } catch (err) {
      console.error(err);
      doc.title = prevTitle;
      titleEl.textContent = prevTitle || "Untitled";
      if (doc.id === getDocId()) setDocTitle(prevTitle);
      showDocumentsNotice(mapDocError());
      return;
    }
    doc.updated_at = new Date().toISOString();
    renderDocumentsPage();
  }
  input.addEventListener("click", (e) => e.stopPropagation());
  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      input.blur();
    }
    if (e.key === "Escape") {
      done = true;
      input.replaceWith(titleEl);
    }
  });
  input.addEventListener("blur", commit);
}

function requestDeleteDocument(id) {
  openConfirm({
    title: "Delete document?",
    body: "This action cannot be undone.",
    actionLabel: "Delete",
    onConfirm: () => deleteDocuments([id], { single: true }),
  });
}

function requestBulkDelete() {
  const ids = Array.from(selectedDocIds);
  if (!ids.length) return;
  openConfirm({
    title: `Delete ${ids.length} document${ids.length === 1 ? "" : "s"}?`,
    body: "This action cannot be undone.",
    actionLabel: "Delete",
    onConfirm: () => deleteDocuments(ids),
  });
}

/**
 * Rejects on failure, which keeps the confirm dialog open. A single delete
 * that removed nothing counts as a failure; a bulk delete reports partial
 * success instead.
 */
async function deleteDocuments(ids, { single = false } = {}) {
  let deletedIds;
  try {
    deletedIds = new Set(await deleteDrafts(ids));
  } catch (err) {
    console.error(err);
    showDocumentsNotice(mapDocError());
    throw err;
  }
  if (single && !deletedIds.size) {
    console.error("delete affected 0 rows for id " + ids[0]);
    showDocumentsNotice("Couldn't delete — you may not have permission.");
    throw new Error("delete affected 0 rows");
  }
  documents = documents.filter((d) => !deletedIds.has(d.id));
  ids.forEach((id) => selectedDocIds.delete(id));
  if (deletedIds.has(getDocId())) detachCurrentDoc();
  if (deletedIds.size < ids.length) {
    showDocumentsNotice(
      "Some documents couldn't be deleted — you may not have permission.",
    );
  }
  renderDocumentsPage();
}

function renderDocumentsTable(list) {
  documentsBody.innerHTML = "";
  const table = document.createElement("div");
  table.className = "documents-table";

  const head = document.createElement("div");
  head.className = "documents-table-head";
  head.innerHTML =
    '<span class="documents-col-check"><input type="checkbox" id="documentsSelectAll" aria-label="Select all"></span>' +
    "<span>Name</span><span>Date</span>" +
    '<span class="documents-col-size">Size</span><span></span>';
  table.appendChild(head);
  const selectAllCb = head.querySelector("#documentsSelectAll");
  const allSelected =
    list.length > 0 && list.every((d) => selectedDocIds.has(d.id));
  selectAllCb.checked = allSelected;
  selectAllCb.indeterminate =
    !allSelected && list.some((d) => selectedDocIds.has(d.id));
  selectAllCb.addEventListener("change", () => {
    if (selectAllCb.checked) list.forEach((d) => selectedDocIds.add(d.id));
    else list.forEach((d) => selectedDocIds.delete(d.id));
    renderDocumentsPage();
  });

  for (const d of list) {
    const row = document.createElement("div");
    row.className = "documents-row";
    row.addEventListener("click", () => loadDocument(d.id));

    const checkWrap = document.createElement("div");
    checkWrap.className = "documents-col-check";
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = selectedDocIds.has(d.id);
    checkbox.setAttribute("aria-label", "Select " + (d.title || "Untitled"));
    checkbox.addEventListener("click", (e) => e.stopPropagation());
    checkbox.addEventListener("change", () => {
      if (checkbox.checked) selectedDocIds.add(d.id);
      else selectedDocIds.delete(d.id);
      renderDocumentsPage();
    });
    checkWrap.appendChild(checkbox);

    const nameWrap = document.createElement("div");
    nameWrap.className = "documents-name";
    const title = document.createElement("div");
    title.className = "documents-name-title";
    title.textContent = d.title || "Untitled";
    nameWrap.appendChild(title);

    const modified = document.createElement("div");
    modified.className = "documents-col-modified";
    modified.textContent = formatModified(d.updated_at);

    const size = document.createElement("div");
    size.className = "documents-col-size";
    size.textContent = formatSize(d.content);

    const menuWrap = document.createElement("div");
    menuWrap.className = "documents-row-menu-wrap";
    const kebab = document.createElement("button");
    kebab.type = "button";
    kebab.className = "documents-kebab";
    kebab.setAttribute("aria-label", "Document actions");
    kebab.innerHTML = KEBAB_ICON;
    kebab.addEventListener("click", (e) => {
      e.stopPropagation();
      toggleRowMenu(kebab, {
        onOpen: () => loadDocument(d.id),
        onRename: () => startRowRename(d, title),
        onDelete: () => requestDeleteDocument(d.id),
      });
    });
    menuWrap.appendChild(kebab);

    row.appendChild(checkWrap);
    row.appendChild(nameWrap);
    row.appendChild(modified);
    row.appendChild(size);
    row.appendChild(menuWrap);
    table.appendChild(row);
  }
  documentsBody.appendChild(table);
}

function updateBulkBar() {
  const count = selectedDocIds.size;
  documentsBulkBar.hidden = count === 0;
  documentsBulkCount.textContent =
    count + (count === 1 ? " document selected" : " documents selected");
}

export function renderDocumentsPage() {
  const signedIn = isSignedIn();
  documentsSearchWrap.hidden = !(
    signedIn &&
    documentsLoaded &&
    documents.length > 0
  );
  if (isSessionLoading()) {
    renderDocumentsSkeleton();
    return;
  }
  if (!signedIn) {
    selectedDocIds.clear();
    updateBulkBar();
    renderDocumentsSignedOut();
    return;
  }
  if (documentsLoading && !documentsLoaded) {
    renderDocumentsSkeleton();
    return;
  }
  if (!documents.length) {
    selectedDocIds.clear();
    updateBulkBar();
    renderDocumentsEmpty();
    return;
  }
  const q = docSearch.trim().toLowerCase();
  const visible = q
    ? documents.filter((d) => (d.title || "Untitled").toLowerCase().includes(q))
    : documents;
  updateBulkBar();
  if (!visible.length) {
    renderDocumentsNoMatch();
    return;
  }
  renderDocumentsTable(visible);
}

export function initDocumentsPage() {
  documentsBulkClearBtn.addEventListener("click", () => {
    selectedDocIds.clear();
    renderDocumentsPage();
  });
  documentsBulkDeleteBtn.addEventListener("click", requestBulkDelete);
  documentsSearchInput.addEventListener("input", () => {
    docSearch = documentsSearchInput.value;
    renderDocumentsPage();
  });
}
