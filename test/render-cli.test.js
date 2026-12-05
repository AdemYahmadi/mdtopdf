"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync } = require("node:child_process");

const RENDER_JS = path.join(__dirname, "..", "render.js");

function withTempDir(fn) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "mdtopdf-test-"));
  try {
    return fn(dir);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

function runRender(args) {
  return spawnSync(process.execPath, [RENDER_JS, ...args], { encoding: "utf8" });
}

test("writes rendered HTML with theme and size", () => {
  withTempDir((dir) => {
    const input = path.join(dir, "in.md");
    const output = path.join(dir, "out.html");
    fs.writeFileSync(input, "# Hello\n\n$x$\n");

    const result = runRender([input, output, "--theme", "github-dark", "--size", "16"]);

    assert.equal(result.status, 0, result.stderr);
    const html = fs.readFileSync(output, "utf8");
    assert.match(html, /<h1>Hello<\/h1>/);
    assert.match(html, /class="katex"/);
    assert.match(html, /background-color: #0d1117/);
    assert.match(html, /\.markdown-body \{ font-size: 16px; \}/);
  });
});

test("exits with usage when arguments are missing", () => {
  const result = runRender([]);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /Usage:/);
});

test("rejects an unknown theme and lists the available ones", () => {
  const result = runRender(["in.md", "out.html", "--theme", "nope"]);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /Unknown theme "nope"\. Available: .*github-dark/);
});

test("rejects a size outside the allowed range", () => {
  for (const size of ["7", "29", "12.5", "abc"]) {
    const result = runRender(["in.md", "out.html", "--size", size]);
    assert.equal(result.status, 1, `size ${size}`);
    assert.match(result.stderr, /Size must be a whole number from 8 to 28/);
  }
});
