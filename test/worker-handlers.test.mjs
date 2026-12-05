import test from "node:test";
import assert from "node:assert/strict";
import { setAssetLoader } from "../src/core/index.js";
import { handleRequest } from "../worker/handlers.js";
import { fakeBrowser, fakePage, fakePuppeteer } from "./support/fake-puppeteer.mjs";

setAssetLoader({ katexCss: () => "", hljsCss: () => "" });

const ORIGIN = "https://mdtopdf.test";

/** Minimal Cache API stand-in keyed by request URL. */
function fakeCache() {
  const entries = new Map();
  return {
    entries,
    async match(request) {
      const res = entries.get(request.url);
      return res && res.clone();
    },
    async put(request, response) {
      entries.set(request.url, response);
    },
  };
}

function worker({ launch = () => fakeBrowser("b") } = {}) {
  const pending = [];
  const assetRequests = [];
  const env = {
    BROWSER: {},
    ASSETS: {
      fetch: async (request) => {
        assetRequests.push(new URL(request.url).pathname);
        return new Response("asset");
      },
    },
  };
  const ctx = { waitUntil: (promise) => pending.push(promise) };
  const deps = { puppeteer: fakePuppeteer({ launch }), cache: fakeCache() };
  return {
    deps,
    assetRequests,
    async fetch(path, init) {
      const res = await handleRequest(new Request(ORIGIN + path, init), env, ctx, deps);
      await Promise.all(pending);
      return res;
    },
  };
}

const json = (body) => ({
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});

function quietly(fn) {
  return async () => {
    const original = console.error;
    console.error = () => {};
    try {
      await fn();
    } finally {
      console.error = original;
    }
  };
}

test("GET /healthz answers ok", async () => {
  const res = await worker().fetch("/healthz");
  assert.equal(res.status, 200);
  assert.equal(res.headers.get("content-type"), "text/plain; charset=utf-8");
  assert.equal(await res.text(), "ok");
});

test("other requests are served from static assets", async () => {
  const w = worker();
  assert.equal(await (await w.fetch("/index.html")).text(), "asset");
  await w.fetch("/api/convert");
  assert.deepEqual(w.assetRequests, ["/index.html", "/api/convert"]);
});

test("POST /api/preview renders JSON and Markdown bodies", async () => {
  const w = worker();
  const fromJson = await w.fetch("/api/preview", json({ markdown: "# Hi" }));
  assert.equal(fromJson.headers.get("content-type"), "text/html; charset=utf-8");
  assert.match(await fromJson.text(), /<h1 data-source-line="1">Hi<\/h1>/);

  const fromText = await w.fetch("/api/preview", {
    method: "POST",
    headers: { "Content-Type": "text/markdown" },
    body: "**bold**",
  });
  assert.match(await fromText.text(), /<strong>bold<\/strong>/);
});

test("POST /api/preview reports invalid JSON", async () => {
  const res = await worker().fetch("/api/preview", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: "{",
  });
  assert.equal(res.status, 500);
  assert.match(await res.text(), /^Preview failed: /);
});

test("POST /api/convert rejects empty markdown", async () => {
  const res = await worker().fetch("/api/convert", json({ markdown: " " }));
  assert.equal(res.status, 400);
  assert.equal(await res.text(), "No markdown provided.");
});

test("POST /api/convert rejects bodies over 5 MB", async () => {
  const res = await worker().fetch(
    "/api/convert",
    json({ markdown: "x".repeat(5 * 1024 * 1024) }),
  );
  assert.equal(res.status, 400);
  assert.equal(await res.text(), "Conversion failed: Request body too large.");
});

test("POST /api/convert returns the PDF and caches it", async () => {
  let launches = 0;
  const w = worker({
    launch: () => {
      launches++;
      return fakeBrowser("b", fakePage({ pdf: new Uint8Array([37, 80, 68, 70]) }));
    },
  });

  const first = await w.fetch("/api/convert", json({ markdown: "# x" }));
  assert.equal(first.status, 200);
  assert.equal(first.headers.get("content-type"), "application/pdf");
  assert.equal(
    first.headers.get("content-disposition"),
    'attachment; filename="document.pdf"',
  );
  assert.equal(first.headers.get("cache-control"), "public, max-age=86400");
  assert.equal(await first.text(), "%PDF");
  assert.equal(w.deps.cache.entries.size, 1);

  const again = await w.fetch("/api/convert", json({ markdown: "# x" }));
  assert.equal(await again.text(), "%PDF");
  assert.equal(launches, 1);

  await w.fetch("/api/convert", json({ markdown: "# x", theme: "github" }));
  assert.equal(launches, 2);
});

test("POST /api/convert waits for mermaid diagrams", async () => {
  const page = fakePage();
  const w = worker({ launch: () => fakeBrowser("b", page) });

  await w.fetch("/api/convert", json({ markdown: "```mermaid\ngraph TD; A-->B\n```" }));

  assert.ok(page.calls.includes("waitForFunction"));
});

test(
  "POST /api/convert answers 429 with Retry-After when rate limited",
  quietly(async () => {
    const w = worker({
      launch: () => {
        throw new Error("Unable to create new browser: code: 429");
      },
    });

    const res = await w.fetch("/api/convert", json({ markdown: "# x" }));

    assert.equal(res.status, 429);
    assert.equal(res.headers.get("retry-after"), "10");
    assert.match(
      await res.text(),
      /^Conversion failed: the PDF renderer is busy\. .*\(Unable to create new browser: code: 429\)$/,
    );
    assert.equal(w.deps.cache.entries.size, 0);
  }),
);

test(
  "POST /api/convert reports other failures as 500",
  quietly(async () => {
    const w = worker({ launch: () => fakeBrowser("b", fakePage({ failOn: "pdf" })) });

    const res = await w.fetch("/api/convert", json({ markdown: "# x" }));

    assert.equal(res.status, 500);
    assert.equal(await res.text(), "Conversion failed: pdf failed");
  }),
);
