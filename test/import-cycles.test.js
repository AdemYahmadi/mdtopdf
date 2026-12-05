"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.join(__dirname, "..");
const SOURCE_DIRS = ["public/js", "src", "worker"];
const IMPORT =
  /\bimport\s+(?:[^'"]*?\s+from\s+)?["'](\.[^"']+)["']|\brequire\(\s*["'](\.[^"']+)["']\s*\)/g;

function listModules(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return listModules(full);
    return /\.m?js$/.test(entry.name) ? [full] : [];
  });
}

function resolveImport(from, spec) {
  const base = path.resolve(path.dirname(from), spec);
  for (const candidate of [base, base + ".js", path.join(base, "index.js")]) {
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile())
      return candidate;
  }
  throw new Error(`${path.relative(ROOT, from)}: cannot resolve "${spec}"`);
}

function importGraph() {
  const graph = new Map();
  for (const dir of SOURCE_DIRS) {
    for (const file of listModules(path.join(ROOT, dir))) {
      const source = fs.readFileSync(file, "utf8");
      const deps = [...source.matchAll(IMPORT)]
        .map((m) => m[1] || m[2])
        .filter((spec) => !spec.endsWith(".generated.js"))
        .map((spec) => resolveImport(file, spec));
      graph.set(file, deps);
    }
  }
  return graph;
}

function findCycle(graph) {
  const state = new Map();
  const stack = [];
  function visit(node) {
    state.set(node, 1);
    stack.push(node);
    for (const dep of graph.get(node) || []) {
      if (state.get(dep) === 1) return [...stack.slice(stack.indexOf(dep)), dep];
      if (!state.has(dep)) {
        const cycle = visit(dep);
        if (cycle) return cycle;
      }
    }
    stack.pop();
    state.set(node, 2);
    return null;
  }
  for (const node of graph.keys()) {
    if (!state.has(node)) {
      const cycle = visit(node);
      if (cycle) return cycle;
    }
  }
  return null;
}

test("there are no import cycles", () => {
  const cycle = findCycle(importGraph());
  assert.equal(
    cycle && cycle.map((f) => path.relative(ROOT, f)).join(" -> "),
    null,
  );
});

test("the cycle check detects a cycle", () => {
  const graph = new Map([
    ["a", ["b"]],
    ["b", ["c"]],
    ["c", ["a"]],
  ]);
  assert.deepEqual(findCycle(graph), ["a", "b", "c", "a"]);
});
