"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync } = require("node:child_process");

const INSTALLED = ["mdtopdf", "render.js", "mdtohtml.js", "src", "node_modules"];

const ROOT = path.join(__dirname, "..");

test("the README install layout can render", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "mdtopdf-install-"));
  try {
    for (const entry of INSTALLED) {
      const from = path.join(ROOT, entry);
      const to = path.join(dir, entry);
      if (entry === "node_modules") fs.symlinkSync(from, to, "dir");
      else fs.cpSync(from, to, { recursive: true });
    }
    const input = path.join(dir, "in.md");
    const output = path.join(dir, "out.html");
    fs.writeFileSync(input, "# Installed\n\n$x$\n");

    const result = spawnSync(
      process.execPath,
      [path.join(dir, "render.js"), input, output, "--theme", "github"],
      { encoding: "utf8" },
    );

    assert.equal(result.status, 0, result.stderr);
    const html = fs.readFileSync(output, "utf8");
    assert.match(html, /<h1>Installed<\/h1>/);
    assert.match(html, /class="katex"/);
    assert.match(html, /data:font\/woff2;base64/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
