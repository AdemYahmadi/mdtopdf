import { readStored, writeStored } from "../shared/storage.js";

const THEME_NAMES = Array.from(
  document.querySelectorAll("#themeMenu .theme-option"),
).map((o) => o.dataset.theme);

let theme = readStored("mdtopdf-theme");
if (!THEME_NAMES.includes(theme)) theme = "light";

export const SIZE_MIN = 9,
  SIZE_MAX = 22;
let fontSize = parseInt(readStored("mdtopdf-size"), 10);
if (!fontSize || fontSize < SIZE_MIN || fontSize > SIZE_MAX) fontSize = 14;

export function getTheme() {
  return theme;
}
export function setTheme(name) {
  theme = name;
  writeStored("mdtopdf-theme", theme);
}

export function getFontSize() {
  return fontSize;
}
export function setFontSize(size) {
  fontSize = size;
  writeStored("mdtopdf-size", fontSize);
}
