import test from "node:test";
import assert from "node:assert/strict";
import {
  acquireBrowser,
  printToPdf,
  isRateLimited,
} from "../worker/browser.js";

const BINDING = {};
const FAST = { waitMs: 20, pollMs: 5 };

function fakeBrowser(name, page = fakePage()) {
  const calls = [];
  return {
    name,
    calls,
    async newPage() {
      calls.push("newPage");
      return page;
    },
    async disconnect() {
      calls.push("disconnect");
    },
    async close() {
      calls.push("close");
    },
  };
}

function fakePage({ pdf = "PDF", failOn } = {}) {
  const calls = [];
  const step = async (name, result) => {
    calls.push(name);
    if (failOn === name) throw new Error(name + " failed");
    return result;
  };
  return {
    calls,
    setContent: () => step("setContent"),
    waitForFunction: () => step("waitForFunction"),
    pdf: () => step("pdf", pdf),
    close: () => step("close"),
  };
}

function fakePuppeteer({ sessions = () => [], connect, launch }) {
  return {
    sessions: async () => sessions(),
    connect: async (_binding, id) => connect(id),
    launch: async () => launch(),
  };
}

const rateLimit = () => new Error("Unable to create new browser: code: 429");

test("isRateLimited recognises 429 and rate limit messages", () => {
  assert.equal(isRateLimited(rateLimit()), true);
  assert.equal(isRateLimited(new Error("Rate limit exceeded")), true);
  assert.equal(isRateLimited(new Error("boom")), false);
  assert.equal(isRateLimited(null), false);
});

test("reuses an idle session before launching", async () => {
  const idle = fakeBrowser("idle");
  const puppeteer = fakePuppeteer({
    sessions: () => [
      { sessionId: "busy", connectionId: "c1" },
      { sessionId: "free" },
    ],
    connect: (id) => {
      assert.equal(id, "free");
      return idle;
    },
    launch: () => assert.fail("should not launch"),
  });
  assert.equal(await acquireBrowser(puppeteer, BINDING, FAST), idle);
});

test("launches when no session is idle", async () => {
  const fresh = fakeBrowser("fresh");
  const puppeteer = fakePuppeteer({
    sessions: () => [{ sessionId: "busy", connectionId: "c1" }],
    connect: () => assert.fail("should not connect"),
    launch: () => fresh,
  });
  assert.equal(await acquireBrowser(puppeteer, BINDING, FAST), fresh);
});

test("waits for a session to free up when launch is rate limited", async () => {
  const released = fakeBrowser("released");
  let listings = 0;
  const puppeteer = fakePuppeteer({
    sessions: () =>
      ++listings < 3
        ? [{ sessionId: "s", connectionId: "c1" }]
        : [{ sessionId: "s" }],
    connect: () => released,
    launch: () => {
      throw rateLimit();
    },
  });
  assert.equal(await acquireBrowser(puppeteer, BINDING, FAST), released);
});

test("gives up with the launch error after the wait budget", async () => {
  const puppeteer = fakePuppeteer({
    sessions: () => [{ sessionId: "s", connectionId: "c1" }],
    connect: () => assert.fail("should not connect"),
    launch: () => {
      throw rateLimit();
    },
  });
  await assert.rejects(acquireBrowser(puppeteer, BINDING, FAST), /429/);
});

test("does not wait when there are no sessions to wait for", async () => {
  const puppeteer = fakePuppeteer({
    sessions: () => [],
    connect: () => assert.fail("should not connect"),
    launch: () => {
      throw rateLimit();
    },
  });
  await assert.rejects(
    acquireBrowser(puppeteer, BINDING, { waitMs: 10_000, pollMs: 5_000 }),
    /429/,
  );
});

test("printToPdf returns the PDF and keeps a healthy browser alive", async () => {
  const page = fakePage();
  const browser = fakeBrowser("b", page);
  const puppeteer = fakePuppeteer({ launch: () => browser });

  const pdf = await printToPdf(puppeteer, BINDING, "<p>x</p>", false, FAST);

  assert.equal(pdf, "PDF");
  assert.deepEqual(page.calls, ["setContent", "pdf", "close"]);
  assert.deepEqual(browser.calls, ["newPage", "disconnect"]);
});

test("printToPdf waits for mermaid when asked", async () => {
  const page = fakePage();
  const puppeteer = fakePuppeteer({ launch: () => fakeBrowser("b", page) });

  await printToPdf(puppeteer, BINDING, "<p>x</p>", true, FAST);

  assert.deepEqual(page.calls, [
    "setContent",
    "waitForFunction",
    "pdf",
    "close",
  ]);
});

test("printToPdf still prints when the mermaid wait times out", async () => {
  const page = fakePage({ failOn: "waitForFunction" });
  const puppeteer = fakePuppeteer({ launch: () => fakeBrowser("b", page) });

  assert.equal(await printToPdf(puppeteer, BINDING, "x", true, FAST), "PDF");
});

test("printToPdf closes the browser after a failure", async () => {
  const page = fakePage({ failOn: "pdf" });
  const browser = fakeBrowser("b", page);
  const puppeteer = fakePuppeteer({ launch: () => browser });

  await assert.rejects(
    printToPdf(puppeteer, BINDING, "x", false, FAST),
    /pdf failed/,
  );
  assert.deepEqual(browser.calls, ["newPage", "close"]);
});
