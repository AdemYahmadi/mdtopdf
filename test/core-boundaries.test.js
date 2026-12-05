"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const core = require("../src/core");

const CORE_DIR = path.join(__dirname, "..", "src", "core");
const NODE_ONLY = /require\(["'](?:node:)?(fs|path|os|child_process|crypto)["']\)/;

test("core modules use no Node-only APIs", () => {
  for (const file of fs.readdirSync(CORE_DIR)) {
    const source = fs.readFileSync(path.join(CORE_DIR, file), "utf8");
    assert.doesNotMatch(source, NODE_ONLY, file);
    assert.doesNotMatch(source, /__dirname/, file);
  }
});

test("rendering without an asset loader fails with a clear error", () => {
  assert.throws(
    () => core.renderMarkdownToHtml("# x"),
    /No asset loader set\. Call setAssetLoader\(\) first\./,
  );
});

test("rendering uses the stylesheets from the supplied loader", () => {
  const requested = [];
  core.setAssetLoader({
    katexCss: () => "/* katex from loader */",
    hljsCss: (file) => {
      requested.push(file);
      return `/* hljs ${file} */`;
    },
  });

  const html = core.renderMarkdownToHtml("x", { theme: "github" });

  assert.match(html, /\/\* katex from loader \*\//);
  assert.match(html, /\/\* hljs github\.css \*\//);
  assert.deepEqual(requested, ["github.css"]);
});

test("needsScriptWait is true only for pages with mermaid diagrams", () => {
  core.setAssetLoader({ katexCss: () => "", hljsCss: () => "" });
  assert.equal(
    core.needsScriptWait(core.renderMarkdownToHtml("```mermaid\ngraph TD; A-->B\n```")),
    true,
  );
  assert.equal(core.needsScriptWait(core.renderMarkdownToHtml("plain")), false);
});

test("the mermaid loader sets the flag printers wait for", () => {
  core.setAssetLoader({ katexCss: () => "", hljsCss: () => "" });
  const html = core.renderMarkdownToHtml("```mermaid\ngraph TD; A-->B\n```");
  assert.match(html, new RegExp(`window\\.${core.MERMAID_DONE_FLAG} = true;`));
});
