"use strict";

const THEMES = {
  light: {
    file: "atom-one-light.css",
    bg: "#fafafa",
    border: "#e6e8eb",
    dark: false,
  },
  github: { file: "github.css", bg: "#f6f8fa", border: "#e6e8eb", dark: false },
  "github-dark": {
    file: "github-dark.css",
    bg: "#0d1117",
    border: "#30363d",
    dark: true,
  },
  "one-dark": {
    file: "atom-one-dark.css",
    bg: "#282c34",
    border: "#3a3f4b",
    dark: true,
  },
  "tokyo-night": {
    file: "tokyo-night-dark.css",
    bg: "#1a1b26",
    border: "#2a2e42",
    dark: true,
  },
};
const DEFAULT_THEME = "light";

function resolveTheme(name) {
  return THEMES[name] || THEMES[DEFAULT_THEME];
}

function normalizeTheme(name) {
  return name && Object.prototype.hasOwnProperty.call(THEMES, name)
    ? name
    : DEFAULT_THEME;
}

const MIN_FONT_PX = 8;
const MAX_FONT_PX = 28;
const DEFAULT_FONT_PX = 13;

function normalizeFontSize(value) {
  const n = Number(value);
  if (!n || Number.isNaN(n)) return undefined;
  return Math.min(MAX_FONT_PX, Math.max(MIN_FONT_PX, Math.round(n)));
}

module.exports = {
  THEMES,
  DEFAULT_THEME,
  resolveTheme,
  normalizeTheme,
  MIN_FONT_PX,
  MAX_FONT_PX,
  DEFAULT_FONT_PX,
  normalizeFontSize,
};
