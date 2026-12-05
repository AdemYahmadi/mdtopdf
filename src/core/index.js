"use strict";

const { renderMarkdownToHtml, renderPreviewHtml } = require("./document");
const { sanitizeHtml } = require("./sanitize");
const { preprocessMath } = require("./math");
const { topLevelSourceLines } = require("./markdown");
const { setAssetLoader } = require("./assets");
const { parseRequestOptions, cacheKeyInput } = require("./request");
const { MERMAID_DONE_FLAG, needsScriptWait } = require("./mermaid");
const {
  normalizeFontSize,
  THEMES,
  DEFAULT_THEME,
  MIN_FONT_PX,
  MAX_FONT_PX,
} = require("./options");

module.exports = {
  renderMarkdownToHtml,
  renderPreviewHtml,
  sanitizeHtml,
  preprocessMath,
  topLevelSourceLines,
  setAssetLoader,
  parseRequestOptions,
  cacheKeyInput,
  normalizeFontSize,
  needsScriptWait,
  MERMAID_DONE_FLAG,
  THEMES,
  DEFAULT_THEME,
  MIN_FONT_PX,
  MAX_FONT_PX,
};
