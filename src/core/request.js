"use strict";

const { normalizeFontSize, normalizeTheme } = require("./options");

function parseRequestOptions(body) {
  let markdown = "";
  if (typeof body === "string") markdown = body;
  else if (body && typeof body.markdown === "string") markdown = body.markdown;
  return {
    markdown,
    fontSize: normalizeFontSize(body && body.fontSize),
    theme: normalizeTheme(body && body.theme),
  };
}

function cacheKeyInput({ markdown, fontSize, theme }) {
  return (fontSize || "") + "\n" + (theme || "") + "\n" + markdown;
}

module.exports = { parseRequestOptions, cacheKeyInput };
