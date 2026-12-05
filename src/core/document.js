"use strict";

const { renderBody, renderBodyWithSourceLines } = require("./markdown");
const { sanitizeHtml } = require("./sanitize");
const { loadKatexCss, loadHljsCss } = require("./assets");
const { GITHUB_CSS, codeBlockCss, sizeOverrideCss } = require("./styles");
const { mermaidAssets } = require("./mermaid");

function documentShell(bodyHtml, fontSize, theme) {
  return `<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8">
<style>
${loadKatexCss()}
${loadHljsCss(theme)}
${GITHUB_CSS}${sizeOverrideCss(fontSize)}${codeBlockCss(theme)}
@page { size: A4; margin: 10mm 9mm; }
body { background: #fff; }
.markdown-body { max-width: 100%; margin: 0; padding: 0; box-sizing: border-box; }
</style>
</head>
<body>
<article class="markdown-body">
${bodyHtml}
</article>
${mermaidAssets(bodyHtml, theme)}
</body>
</html>`;
}

function renderMarkdownToHtml(rawMd, opts = {}) {
  const body = sanitizeHtml(renderBody(rawMd));
  return documentShell(body, opts.fontSize, opts.theme);
}

function renderPreviewHtml(rawMd, opts = {}) {
  const body = sanitizeHtml(renderBodyWithSourceLines(rawMd));
  return documentShell(body, opts.fontSize, opts.theme);
}

module.exports = { renderMarkdownToHtml, renderPreviewHtml };
