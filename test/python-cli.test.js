"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync } = require("node:child_process");

const MDTOPDF = path.join(__dirname, "..", "mdtopdf");

const hasPython = spawnSync("python3", ["--version"]).status === 0;

// The Python CLI looks for Chrome itself (no CHROME_PATH override), so the
// full conversion test only runs where it can find one.
function pythonFindsChrome() {
  if (!hasPython) return false;
  const script = `
import importlib.machinery, importlib.util, sys
loader = importlib.machinery.SourceFileLoader("mdtopdf", sys.argv[1])
spec = importlib.util.spec_from_loader("mdtopdf", loader)
module = importlib.util.module_from_spec(spec)
loader.exec_module(module)
sys.exit(0 if module.find_chrome() else 1)
`;
  return spawnSync("python3", ["-B", "-c", script, MDTOPDF]).status === 0;
}

function runCli(args, options = {}) {
  return spawnSync("python3", ["-B", MDTOPDF, ...args], {
    encoding: "utf8",
    timeout: 60_000,
    ...options,
  });
}

function withTempDir(fn) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "mdtopdf-py-"));
  try {
    return fn(dir);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

test("Python CLI", { skip: !hasPython && "python3 not installed" }, async (t) => {
  await t.test("prints usage with --help", () => {
    const result = runCli(["--help"]);
    assert.equal(result.status, 0);
    assert.match(result.stdout, /usage: mdtopdf/);
    assert.match(result.stdout, /--theme NAME/);
    assert.match(result.stdout, /--size PX/);
  });

  await t.test("fails for a missing input file", () => {
    const result = runCli(["does-not-exist.md"]);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /Error: file not found: does-not-exist\.md/);
  });

  await t.test("rejects a non-integer size", () => {
    const result = runCli(["in.md", "--size", "abc"]);
    assert.equal(result.status, 2);
    assert.match(result.stderr, /argument -s\/--size: invalid int value/);
  });

  await t.test("reports render errors for an unknown theme or bad size", () => {
    withTempDir((dir) => {
      const input = path.join(dir, "in.md");
      fs.writeFileSync(input, "# Hi\n");

      const theme = runCli([input, "--theme", "nope"]);
      assert.equal(theme.status, 1);
      assert.match(theme.stderr, /Error: Unknown theme "nope"\. Available:/);

      const size = runCli([input, "--size", "40"]);
      assert.equal(size.status, 1);
      assert.match(size.stderr, /Error: Size must be a whole number from 8 to 28/);
    });
  });

  await t.test(
    "converts Markdown to a PDF next to the input",
    { skip: !pythonFindsChrome() && "no Chrome found by the Python CLI" },
    () => {
      withTempDir((dir) => {
        const input = path.join(dir, "notes.md");
        fs.writeFileSync(input, "# Notes\n\n$x^2$\n");

        const result = runCli([input, "--theme", "github", "--size", "14"]);

        assert.equal(result.status, 0, result.stderr);
        const output = path.join(dir, "notes.pdf");
        assert.equal(result.stdout.trim(), `✓ ${output}`);
        assert.equal(fs.readFileSync(output).subarray(0, 5).toString(), "%PDF-");
      });
    },
  );
});
