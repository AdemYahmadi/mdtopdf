"use strict";

const { resolveTheme } = require("./options");

let assetLoader = null;
function setAssetLoader(loader) {
  assetLoader = loader;
}

function requireLoader() {
  if (!assetLoader)
    throw new Error("No asset loader set. Call setAssetLoader() first.");
  return assetLoader;
}

const hljsCssCache = {};
function loadHljsCss(themeName) {
  const theme = resolveTheme(themeName);
  if (hljsCssCache[theme.file]) return hljsCssCache[theme.file];
  const css = requireLoader().hljsCss(theme.file);
  hljsCssCache[theme.file] = css;
  return css;
}

let cachedKatexCss = null;
function loadKatexCss() {
  if (cachedKatexCss) return cachedKatexCss;
  cachedKatexCss = requireLoader().katexCss();
  return cachedKatexCss;
}

module.exports = { setAssetLoader, loadHljsCss, loadKatexCss };
