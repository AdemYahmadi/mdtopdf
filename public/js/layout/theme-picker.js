import { getTheme, setTheme } from "../preview/render-options.js";
import { renderPreview } from "../preview/preview.js";

const themePicker = document.getElementById("themePicker");
const themeTrigger = document.getElementById("themeTrigger");
const themeMenu = document.getElementById("themeMenu");
const themeCurrent = document.getElementById("themeCurrent");
const themeOptions = Array.from(themeMenu.querySelectorAll(".theme-option"));

function reflectTheme() {
  const opt =
    themeOptions.find((o) => o.dataset.theme === getTheme()) ||
    themeOptions[0];
  themeCurrent.textContent = opt.dataset.label;
  themeOptions.forEach((o) => {
    const on = o.dataset.theme === getTheme();
    o.classList.toggle("selected", on);
    o.setAttribute("aria-selected", on ? "true" : "false");
  });
}

function openThemeMenu() {
  const rect = themeTrigger.getBoundingClientRect();
  themeMenu.style.top = `${rect.bottom + 6}px`;
  themeMenu.style.right = `${window.innerWidth - rect.right}px`;
  themeMenu.hidden = false;
  themePicker.classList.add("open");
  themeTrigger.setAttribute("aria-expanded", "true");
}

function closeThemeMenu() {
  themeMenu.hidden = true;
  themePicker.classList.remove("open");
  themeTrigger.setAttribute("aria-expanded", "false");
}

export function initThemePicker() {
  themeTrigger.addEventListener("click", (e) => {
    e.stopPropagation();
    themeMenu.hidden ? openThemeMenu() : closeThemeMenu();
  });
  themeOptions.forEach((o) => {
    o.addEventListener("click", () => {
      setTheme(o.dataset.theme);
      reflectTheme();
      closeThemeMenu();
      renderPreview();
    });
  });
  document.addEventListener("click", (e) => {
    if (!themePicker.contains(e.target) && !themeMenu.contains(e.target))
      closeThemeMenu();
  });
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !themeMenu.hidden) closeThemeMenu();
  });
  reflectTheme();
}
