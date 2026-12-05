"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { createApp } = require("../server");
const { findChrome } = require("../src/node/chrome");

async function withServer(options, fn) {
  const server = createApp(options).listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    return await fn(base);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

const postJson = (url, body) =>
  fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

function fakePrinter() {
  const calls = [];
  const printPdf = async (html, needsWait) => {
    calls.push({ html, needsWait });
    return Buffer.from("%PDF-fake " + calls.length);
  };
  return { calls, printPdf };
}

test("GET /healthz answers ok", async () => {
  await withServer({}, async (base) => {
    const res = await fetch(base + "/healthz");
    assert.equal(res.status, 200);
    assert.equal(await res.text(), "ok");
  });
});

test("serves the web app", async () => {
  await withServer({}, async (base) => {
    const res = await fetch(base + "/");
    assert.equal(res.status, 200);
    assert.match(await res.text(), /<title>mdtopdf<\/title>/);
  });
});

test("POST /api/preview renders JSON bodies with source lines", async () => {
  await withServer({}, async (base) => {
    const res = await postJson(base + "/api/preview", {
      markdown: "# Hi",
      theme: "github-dark",
    });
    assert.equal(res.status, 200);
    assert.match(res.headers.get("content-type"), /^text\/html/);
    const html = await res.text();
    assert.match(html, /<h1 data-source-line="1">Hi<\/h1>/);
    assert.match(html, /background-color: #0d1117/);
  });
});

test("POST /api/preview accepts text/markdown bodies", async () => {
  await withServer({}, async (base) => {
    const res = await fetch(base + "/api/preview", {
      method: "POST",
      headers: { "Content-Type": "text/markdown" },
      body: "**bold**",
    });
    assert.match(await res.text(), /<strong>bold<\/strong>/);
  });
});

test("POST /api/convert rejects empty markdown", async () => {
  await withServer({ printPdf: fakePrinter().printPdf }, async (base) => {
    const res = await postJson(base + "/api/convert", { markdown: "  " });
    assert.equal(res.status, 400);
    assert.equal(await res.text(), "No markdown provided.");
  });
});

test("POST /api/convert explains when no Chrome is available", async () => {
  await withServer({}, async (base) => {
    const res = await postJson(base + "/api/convert", { markdown: "# x" });
    assert.equal(res.status, 500);
    assert.match(await res.text(), /^No Chrome\/Chromium found\./);
  });
});

test("POST /api/convert returns the PDF and caches it per options", async () => {
  const printer = fakePrinter();
  await withServer({ printPdf: printer.printPdf }, async (base) => {
    const first = await postJson(base + "/api/convert", { markdown: "# x" });
    assert.equal(first.status, 200);
    assert.equal(first.headers.get("content-type"), "application/pdf");
    assert.equal(
      first.headers.get("content-disposition"),
      'attachment; filename="document.pdf"',
    );
    assert.equal(await first.text(), "%PDF-fake 1");

    const again = await postJson(base + "/api/convert", { markdown: "# x" });
    assert.equal(await again.text(), "%PDF-fake 1");

    const bigger = await postJson(base + "/api/convert", {
      markdown: "# x",
      fontSize: 16,
    });
    assert.equal(await bigger.text(), "%PDF-fake 2");
    assert.equal(printer.calls.length, 2);
    assert.match(printer.calls[1].html, /font-size: 16px/);
  });
});

test("POST /api/convert waits for scripts only with mermaid", async () => {
  const printer = fakePrinter();
  await withServer({ printPdf: printer.printPdf }, async (base) => {
    await postJson(base + "/api/convert", { markdown: "plain" });
    await postJson(base + "/api/convert", {
      markdown: "```mermaid\ngraph TD; A-->B\n```",
    });
  });
  assert.deepEqual(
    printer.calls.map((c) => c.needsWait),
    [false, true],
  );
});

test("POST /api/convert reports printer failures", async () => {
  const printPdf = async () => {
    throw new Error("chrome exited");
  };
  await withServer({ printPdf }, async (base) => {
    const original = console.error;
    console.error = () => {};
    try {
      const res = await postJson(base + "/api/convert", { markdown: "# x" });
      assert.equal(res.status, 500);
      assert.equal(await res.text(), "Conversion failed: chrome exited");
    } finally {
      console.error = original;
    }
  });
});

const chromePath = findChrome();
test(
  "POST /api/convert prints a real PDF with Chrome",
  { skip: !chromePath && "no Chrome found (set CHROME_PATH)", timeout: 60_000 },
  async () => {
    await withServer({ chromePath }, async (base) => {
      const res = await postJson(base + "/api/convert", {
        markdown: "# Real\n\n$x^2$",
      });
      assert.equal(res.status, 200, await res.clone().text());
      const pdf = Buffer.from(await res.arrayBuffer());
      assert.equal(pdf.subarray(0, 5).toString(), "%PDF-");
    });
  },
);
