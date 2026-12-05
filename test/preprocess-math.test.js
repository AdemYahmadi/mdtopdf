"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { preprocessMath } = require("../mdtohtml");

test("converts \\[ \\] to display math", () => {
  assert.equal(preprocessMath("\\[x\\]"), "$$x$$");
});

test("converts \\( \\) to inline math", () => {
  assert.equal(preprocessMath("a \\(y\\) b"), "a $y$ b");
});

test("puts multi-line $$ blocks on their own lines", () => {
  assert.equal(preprocessMath("$$a\nb$$"), "$$\na\nb\n$$");
});

test("leaves single-line $$ untouched", () => {
  assert.equal(preprocessMath("$$a$$"), "$$a$$");
});

test("indents a line starting with $ so it is not a block", () => {
  assert.equal(preprocessMath("line\n$x$ start"), "line\n $x$ start");
});

test("does not touch math delimiters inside inline code", () => {
  assert.equal(preprocessMath("`\\(no\\)`"), "`\\(no\\)`");
});

test("does not touch math delimiters inside fenced code", () => {
  const src = "```\n\\[no\\]\n```\n";
  assert.equal(preprocessMath(src), src);
});

test("leaves plain dollar amounts alone", () => {
  assert.equal(preprocessMath("price $5"), "price $5");
});
