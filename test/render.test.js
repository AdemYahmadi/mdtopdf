"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const {
  renderMarkdownToHtml,
  renderPreviewHtml,
  topLevelSourceLines,
} = require("../mdtohtml");

const sourceLines = (html) =>
  [...html.matchAll(/data-source-line="(\d+)"/g)].map((m) => Number(m[1]));

test("renders math with KaTeX", () => {
  assert.match(renderMarkdownToHtml("$x^2$"), /class="katex"/);
});

test("highlights fenced code", () => {
  assert.match(renderMarkdownToHtml("```js\nconst a = 1\n```"), /hljs-keyword/);
});

test("strips raw script tags from markdown", () => {
  assert.doesNotMatch(
    renderMarkdownToHtml("<script>alert(1)</script>\n"),
    /alert\(1\)/,
  );
});

test("turns mermaid blocks into escaped diagram source plus loader", () => {
  const html = renderMarkdownToHtml("```mermaid\ngraph TD; A-->B<C\n```");
  assert.match(html, /<pre class="mermaid">graph TD; A--&gt;B&lt;C/);
  assert.match(html, /mermaid\.run/);
  assert.match(html, /theme: 'default'/);
});

test("uses the dark mermaid theme with a dark code theme", () => {
  const html = renderMarkdownToHtml("```mermaid\ngraph TD; A-->B\n```", {
    theme: "github-dark",
  });
  assert.match(html, /theme: 'dark'/);
});

test("adds no scripts without mermaid", () => {
  assert.doesNotMatch(renderMarkdownToHtml("plain"), /<script/);
});

test("applies the code theme background", () => {
  assert.match(renderMarkdownToHtml("x"), /background-color: #fafafa/);
  assert.match(
    renderMarkdownToHtml("x", { theme: "github-dark" }),
    /background-color: #0d1117/,
  );
});

test("overrides font size only when it differs from the default", () => {
  assert.doesNotMatch(renderMarkdownToHtml("x"), /\.markdown-body \{ font-size:/);
  assert.doesNotMatch(
    renderMarkdownToHtml("x", { fontSize: 13 }),
    /\.markdown-body \{ font-size:/,
  );
  assert.match(
    renderMarkdownToHtml("x", { fontSize: 16 }),
    /\.markdown-body \{ font-size: 16px; \}/,
  );
});

test("inlines KaTeX fonts so the page needs no file access", () => {
  const html = renderMarkdownToHtml("$x$");
  assert.match(html, /data:font\/woff2;base64/);
  assert.doesNotMatch(html, /url\(fonts\//);
});

test("topLevelSourceLines returns the start line of each block", () => {
  const md = "# a\n\npara\nline2\n\n```\nx\n```\n- l";
  assert.deepEqual(topLevelSourceLines(md), [1, 3, 6, 9]);
});

test("preview tags each top-level block with its source line", () => {
  const html = renderPreviewHtml("# A\n\ntext\n\n- x\n- y\n");
  assert.match(html, /<h1 data-source-line="1"/);
  assert.match(html, /<p data-source-line="3"/);
  assert.match(html, /<ul data-source-line="5"/);
});

test("preview line numbers stay aligned after math and link definitions", () => {
  const html = renderPreviewHtml(
    "$$\na\n$$\n\n[r]: http://e.com\n\n[link][r]\n",
  );
  assert.deepEqual(sourceLines(html), [1, 7]);
  assert.match(html, /href="http:\/\/e\.com"/);
});

test("preview and export produce the same body for plain content", () => {
  const md = "# T\n\nSome *text* and $x$.\n";
  const strip = (html) =>
    html
      .match(/<article class="markdown-body">([\s\S]*)<\/article>/)[1]
      .replace(/ data-source-line="\d+"/g, "");
  assert.equal(strip(renderPreviewHtml(md)), strip(renderMarkdownToHtml(md)));
});
