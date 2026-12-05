"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { nodeAssetLoader, THEMES } = require("../mdtohtml");

test("every theme has a highlight.js stylesheet", () => {
  for (const [name, theme] of Object.entries(THEMES)) {
    const css = nodeAssetLoader.hljsCss(theme.file);
    assert.match(css, /\.hljs/, `theme ${name} (${theme.file})`);
  }
});

test("KaTeX CSS has woff2 fonts inlined and no other font files", () => {
  const css = nodeAssetLoader.katexCss();
  assert.match(css, /url\(data:font\/woff2;base64,/);
  assert.doesNotMatch(css, /url\(fonts\//);
});
