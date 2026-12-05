"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { sanitizeHtml } = require("../mdtohtml");

test("strips script tags and their body", () => {
  assert.equal(sanitizeHtml("<script>alert(1)</script>ok"), "ok");
});

test("strips style tags and their body", () => {
  assert.equal(sanitizeHtml("<style>body{}</style>t"), "t");
});

test("removes event handler attributes", () => {
  assert.doesNotMatch(sanitizeHtml("<img src=x onerror=alert(1)>"), /onerror/);
  assert.doesNotMatch(
    sanitizeHtml('<svg onload=alert(1)><path d="M0"/></svg>'),
    /onload/,
  );
});

test("removes javascript: URLs", () => {
  assert.doesNotMatch(
    sanitizeHtml('<a href="javascript:alert(1)">x</a>'),
    /javascript/,
  );
});

test("escapes tags outside the allowlist", () => {
  assert.equal(
    sanitizeHtml("<iframe src=x></iframe>"),
    "&lt;iframe src=x&gt;&lt;/iframe&gt;",
  );
});

test("keeps numeric data-source-line only", () => {
  assert.equal(
    sanitizeHtml('<p data-source-line="3">a</p>'),
    '<p data-source-line="3">a</p>',
  );
  assert.equal(sanitizeHtml('<p data-source-line="3x">a</p>'), "<p>a</p>");
});

test("allows checkbox inputs only", () => {
  assert.equal(
    sanitizeHtml('<input type="checkbox" checked disabled>'),
    '<input type="checkbox" checked disabled>',
  );
  assert.doesNotMatch(sanitizeHtml('<input type="text">'), /type=/);
});

test("allows relative and absolute position but not fixed", () => {
  assert.doesNotMatch(
    sanitizeHtml('<span style="position:fixed;top:0">x</span>'),
    /position/,
  );
  assert.match(
    sanitizeHtml('<span style="position:relative;top:1px">x</span>'),
    /position:relative/,
  );
});

test("keeps KaTeX MathML", () => {
  const html = '<math><mi mathvariant="normal">x</mi></math>';
  assert.equal(sanitizeHtml(html), html);
});
