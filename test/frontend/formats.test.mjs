import test from "node:test";
import assert from "node:assert/strict";
import { formatSize, formatModified } from "../../public/js/documents/format.js";
import { mapAuthError } from "../../public/js/auth/auth-errors.js";
import { describeFailure } from "../../public/js/preview/render-api.js";

test("formatSize uses bytes, KB and MB", () => {
  assert.equal(formatSize(""), "0 B");
  assert.equal(formatSize("x".repeat(1536)), "1.5 KB");
  assert.equal(formatSize("x".repeat(20 * 1024)), "20 KB");
  assert.equal(formatSize("x".repeat(3 * 1024 * 1024)), "3.0 MB");
  assert.equal(formatSize("é"), "2 B");
});

test("formatModified names today and yesterday", () => {
  const now = new Date();
  assert.match(formatModified(now.toISOString()), /^Today, /);
  const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1, 12);
  assert.match(formatModified(yesterday.toISOString()), /^Yesterday, /);
  assert.equal(formatModified(null), "—");
});

test("mapAuthError translates known Supabase errors", () => {
  const map = (message) => mapAuthError(new Error(message));
  assert.equal(map("Invalid login credentials"), "Incorrect email or password.");
  assert.equal(map("User already registered"), "An account with that email already exists.");
  assert.equal(map("Failed to fetch"), "Network error — check your connection and try again.");
  assert.equal(map("something odd"), "Something went wrong. Please try again.");
  assert.equal(mapAuthError(null), "Something went wrong. Please try again.");
});

test("describeFailure explains busy renderers and strips prefixes", () => {
  const busy = Object.assign(new Error("x"), { status: 429 });
  assert.equal(
    describeFailure("Preview unavailable", busy),
    "Preview unavailable — the PDF renderer is busy, wait a few seconds and try again",
  );
  assert.equal(
    describeFailure("Couldn't generate PDF preview", new Error("Conversion failed: boom")),
    "Couldn't generate PDF preview — boom",
  );
  assert.equal(
    describeFailure("T", new Error("<html>error page</html>")),
    "T — try again, or simplify the document if it has large diagrams",
  );
});
