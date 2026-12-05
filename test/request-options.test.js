"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const {
  parseRequestOptions,
  cacheKeyInput,
  normalizeFontSize,
  DEFAULT_THEME,
  MIN_FONT_PX,
  MAX_FONT_PX,
} = require("../mdtohtml");

test("reads a plain text body as markdown", () => {
  assert.deepEqual(parseRequestOptions("hi"), {
    markdown: "hi",
    fontSize: undefined,
    theme: DEFAULT_THEME,
  });
});

test("reads markdown, font size and theme from a JSON body", () => {
  assert.deepEqual(
    parseRequestOptions({ markdown: "m", fontSize: 12, theme: "github" }),
    { markdown: "m", fontSize: 12, theme: "github" },
  );
});

test("falls back to defaults for missing or invalid fields", () => {
  for (const body of [null, undefined, {}, { markdown: 5 }]) {
    assert.deepEqual(parseRequestOptions(body), {
      markdown: "",
      fontSize: undefined,
      theme: DEFAULT_THEME,
    });
  }
  assert.equal(parseRequestOptions({ theme: "nope" }).theme, DEFAULT_THEME);
  assert.equal(parseRequestOptions({ theme: "toString" }).theme, DEFAULT_THEME);
});

test("clamps and rounds font size", () => {
  assert.equal(normalizeFontSize("99"), MAX_FONT_PX);
  assert.equal(normalizeFontSize(3), MIN_FONT_PX);
  assert.equal(normalizeFontSize(13.6), 14);
  assert.equal(normalizeFontSize("abc"), undefined);
  assert.equal(normalizeFontSize(0), undefined);
});

test("cache key changes with every option", () => {
  const base = { markdown: "m", fontSize: 12, theme: "light" };
  const key = cacheKeyInput(base);
  assert.notEqual(cacheKeyInput({ ...base, markdown: "n" }), key);
  assert.notEqual(cacheKeyInput({ ...base, fontSize: 13 }), key);
  assert.notEqual(cacheKeyInput({ ...base, theme: "github" }), key);
  assert.equal(cacheKeyInput({ ...base }), key);
});
