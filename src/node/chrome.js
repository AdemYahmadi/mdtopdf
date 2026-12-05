"use strict";

const fs = require("fs");
const os = require("os");
const path = require("path");
const crypto = require("crypto");
const { execFile } = require("child_process");

const CHROME_CANDIDATES = [
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/Applications/Chromium.app/Contents/MacOS/Chromium",
  "/Applications/Brave Browser.app/Contents/MacOS/Brave Browser",
  "google-chrome",
  "google-chrome-stable",
  "chromium",
  "chromium-browser",
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
];

function which(cmd) {
  const dirs = (process.env.PATH || "").split(path.delimiter);
  const exts =
    process.platform === "win32"
      ? (process.env.PATHEXT || ".EXE").split(";")
      : [""];
  for (const dir of dirs) {
    for (const ext of exts) {
      const full = path.join(dir, cmd + ext);
      try {
        if (fs.statSync(full).isFile()) return full;
      } catch (_) {}
    }
  }
  return null;
}

function findChrome() {
  if (process.env.CHROME_PATH) return process.env.CHROME_PATH;
  if (process.env.CHROMIUM_PATH) return process.env.CHROMIUM_PATH;
  for (const c of CHROME_CANDIDATES) {
    try {
      if (path.isAbsolute(c) && fs.statSync(c).isFile()) return c;
    } catch (_) {}
    const found = which(c);
    if (found) return found;
  }
  return null;
}

const CHROME_FLAGS = [
  "--headless=new",
  "--no-sandbox",
  "--disable-gpu",
  "--disable-dev-shm-usage",
  "--run-all-compositor-stages-before-draw",
  "--print-to-pdf-no-header",
  "--no-pdf-header-footer",
];

function runChrome(chromePath, htmlPath, pdfPath, needsWait) {
  const args = [...CHROME_FLAGS];

  if (needsWait) args.push("--virtual-time-budget=10000");
  args.push(`--print-to-pdf=${pdfPath}`, "file://" + htmlPath);
  return new Promise((resolve, reject) => {
    execFile(chromePath, args, { timeout: 30000 }, (err) =>
      err ? reject(err) : resolve(),
    );
  });
}

let queue = Promise.resolve();
function enqueue(job) {
  queue = queue.then(job, job);
  return queue;
}

/** Prints the HTML page with Chrome and resolves with the PDF bytes. */
async function printWithChrome(chromePath, html, needsWait) {
  const id = crypto.randomBytes(8).toString("hex");
  const htmlPath = path.join(os.tmpdir(), `mdtopdf-${id}.html`);
  const pdfPath = path.join(os.tmpdir(), `mdtopdf-${id}.pdf`);
  try {
    fs.writeFileSync(htmlPath, html, "utf8");
    await enqueue(() => runChrome(chromePath, htmlPath, pdfPath, needsWait));
    return fs.readFileSync(pdfPath);
  } finally {
    fs.rm(htmlPath, { force: true }, () => {});
    fs.rm(pdfPath, { force: true }, () => {});
  }
}

module.exports = { findChrome, printWithChrome };
