import { readStored, writeStored } from "../shared/storage.js";
import { closeOnDismiss } from "../shared/dialog.js";

const guide = document.getElementById("guide");
const dismissBtn = document.getElementById("guideDismiss");
const helpBtn = document.getElementById("helpBtn");

function open() {
  guide.classList.remove("fade");
  guide.classList.add("show");
  dismissBtn.focus();
}

function close() {
  if (!guide.classList.contains("show") || guide.classList.contains("fade"))
    return;
  writeStored("mdtopdf-guide-seen", "1");
  guide.classList.add("fade");
  setTimeout(() => guide.classList.remove("show", "fade"), 250);
}

export function initGuide() {
  const seen = readStored("mdtopdf-guide-seen") === "1";
  if (!seen && matchMedia("(pointer: fine)").matches) open();
  helpBtn.addEventListener("click", open);
  dismissBtn.addEventListener("click", close);
  closeOnDismiss(guide, close);
}
