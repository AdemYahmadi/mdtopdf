import { writeStored } from "../shared/storage.js";

const appearanceBtn = document.getElementById("appearanceBtn");
const darkQuery = matchMedia("(prefers-color-scheme: dark)");

function isDark() {
  const forced = document.documentElement.dataset.appearance;
  return forced ? forced === "dark" : darkQuery.matches;
}

function reflectAppearance() {
  const dark = isDark();
  appearanceBtn.querySelector(".icon-moon").toggleAttribute("hidden", dark);
  appearanceBtn.querySelector(".icon-sun").toggleAttribute("hidden", !dark);
  const label = dark ? "Switch to light mode" : "Switch to dark mode";
  appearanceBtn.title = label;
  appearanceBtn.setAttribute("aria-label", label);
}

export function initAppearance() {
  appearanceBtn.addEventListener("click", () => {
    const next = isDark() ? "light" : "dark";
    document.documentElement.dataset.appearance = next;
    writeStored("mdtopdf-appearance", next);
    reflectAppearance();
  });
  darkQuery.addEventListener("change", reflectAppearance);
  reflectAppearance();
}
