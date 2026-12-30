import { editor, replaceRange } from "../editor/editor.js";
import { buildInsertion } from "../editor/snippets.js";

const VIEWPORT_MARGIN = 8;
const MIN_TITLE_PX = 80;

const picker = document.getElementById("insertPicker");
const trigger = document.getElementById("insertTrigger");
const menu = document.getElementById("insertMenu");
const paneHead = picker.parentElement;
const cloudGroup = document.getElementById("toolbarCloudGroup");
const docsNavBtn = document.getElementById("docsNavBtn");
const docTitleName = document.getElementById("docTitleName");
const items = Array.from(menu.querySelectorAll('[role="menuitem"]'));

function isHeaderCrowded() {
  const titleWidth = docTitleName.clientWidth;
  const titleSqueezed =
    titleWidth < MIN_TITLE_PX && docTitleName.scrollWidth > titleWidth;
  const head = paneHead.getBoundingClientRect();
  const scale = head.width / paneHead.offsetWidth || 1;
  const padding = parseFloat(getComputedStyle(paneHead).paddingRight);
  const contentRight = head.right + (1 - padding - paneHead.scrollLeft) * scale;
  const lastButtonRight = docsNavBtn.getBoundingClientRect().right;
  return titleSqueezed || lastButtonRight > contentRight;
}

function fitLabel() {
  picker.classList.remove("compact");
  picker.classList.toggle("compact", isHeaderCrowded());
}

function placeMenu() {
  const rect = trigger.getBoundingClientRect();
  const top = rect.bottom + 6;
  const maxLeft = window.innerWidth - menu.offsetWidth - VIEWPORT_MARGIN;
  menu.style.top = `${top}px`;
  menu.style.left = `${Math.max(VIEWPORT_MARGIN, Math.min(rect.left, maxLeft))}px`;
  menu.style.maxHeight = `${window.innerHeight - top - VIEWPORT_MARGIN}px`;
}

function openMenu(focusIndex = 0) {
  menu.hidden = false;
  placeMenu();
  picker.classList.add("open");
  trigger.setAttribute("aria-expanded", "true");
  items.at(focusIndex).focus();
}

function closeMenu() {
  menu.hidden = true;
  picker.classList.remove("open");
  trigger.setAttribute("aria-expanded", "false");
}

function insert(kind) {
  const { start, end, text, selectFrom, selectTo } = buildInsertion(
    kind,
    editor.value,
    editor.selectionStart,
    editor.selectionEnd,
  );
  replaceRange(start, end, text);
  editor.setSelectionRange(selectFrom, selectTo);
}

function onMenuKeydown(e) {
  const index = items.indexOf(document.activeElement);
  if (e.key === "ArrowDown") items[(index + 1) % items.length].focus();
  else if (e.key === "ArrowUp") items.at(index <= 0 ? -1 : index - 1).focus();
  else if (e.key === "Home") items[0].focus();
  else if (e.key === "End") items.at(-1).focus();
  else if (e.key === " " && index >= 0) items[index].click();
  else if (e.key === "Tab") {
    trigger.focus();
    closeMenu();
    return;
  } else return;
  e.preventDefault();
}

export function initInsertMenu() {
  fitLabel();
  new ResizeObserver(fitLabel).observe(paneHead);
  new MutationObserver(fitLabel).observe(cloudGroup, {
    attributes: true,
    characterData: true,
    childList: true,
    subtree: true,
  });
  trigger.addEventListener("click", () => {
    menu.hidden ? openMenu() : closeMenu();
  });
  trigger.addEventListener("keydown", (e) => {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    e.preventDefault();
    openMenu(e.key === "ArrowDown" ? 0 : -1);
  });
  menu.addEventListener("keydown", onMenuKeydown);
  menu.addEventListener("click", (e) => {
    const item = e.target.closest('[role="menuitem"]');
    if (!item) return;
    closeMenu();
    if (item.dataset.insert) insert(item.dataset.insert);
  });
  window.addEventListener("keydown", (e) => {
    if (e.key !== "Escape" || menu.hidden) return;
    closeMenu();
    trigger.focus();
  });
  document.addEventListener(
    "pointerdown",
    (e) => {
      if (!picker.contains(e.target) && !menu.contains(e.target)) closeMenu();
    },
    true,
  );
  window.addEventListener("blur", closeMenu);
  window.addEventListener("resize", () => {
    if (!menu.hidden) placeMenu();
  });
}
