"use strict";

const { marked } = require("marked");
const markedKatex = require("marked-katex-extension");
const { markedHighlight } = require("marked-highlight");
const hljs = require("highlight.js");
const { preprocessMath } = require("./math");
const { mermaidCodeBlocks } = require("./mermaid");

let markedConfigured = false;
function configureMarked() {
  if (markedConfigured) return;
  marked.use(mermaidCodeBlocks);
  marked.use(
    markedHighlight({
      langPrefix: "hljs language-",
      highlight(code, lang) {
        const language = lang && hljs.getLanguage(lang) ? lang : null;
        return language
          ? hljs.highlight(code, { language }).value
          : hljs.highlightAuto(code).value;
      },
    }),
  );
  marked.use(
    markedKatex({
      throwOnError: false,
    }),
  );
  markedConfigured = true;
}

function renderBody(rawMd) {
  configureMarked();
  return marked.parse(preprocessMath(rawMd));
}

// Same as renderBody, but tags each top-level block with the source line it
// starts on (data-source-line) so the preview can keep its scroll position.
function renderBodyWithSourceLines(rawMd) {
  configureMarked();
  const tokens = marked.lexer(preprocessMath(rawMd));
  if (marked.defaults.walkTokens)
    marked.walkTokens(tokens, marked.defaults.walkTokens);
  const origLines = topLevelSourceLines(rawMd);
  let body = "";
  let idx = 0;
  for (const tok of tokens) {
    if (tok.type === "space") {
      body += marked.parser([tok]);
      continue;
    }
    const arr = [tok];
    arr.links = tokens.links || {};
    let piece = marked.parser(arr);
    const line = origLines[idx++];
    if (line != null) {
      piece = piece.replace(
        /^(\s*)(<[a-zA-Z][\w-]*)/,
        `$1$2 data-source-line="${line}"`,
      );
    }
    body += piece;
  }
  return body;
}

function topLevelSourceLines(rawMd) {
  configureMarked();
  const tokens = marked.lexer(rawMd);
  const lines = [];
  let line = 1;
  for (const t of tokens) {
    if (t.type !== "space") lines.push(line);
    const raw = t.raw || "";
    line += (raw.match(/\n/g) || []).length;
  }
  return lines;
}

module.exports = { renderBody, renderBodyWithSourceLines, topLevelSourceLines };
