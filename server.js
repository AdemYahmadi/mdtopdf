"use strict";

const express = require("express");
const path = require("path");
const {
  renderMarkdownToHtml,
  renderPreviewHtml,
  parseRequestOptions,
  needsScriptWait,
} = require("./mdtohtml");
const { findChrome, printWithChrome } = require("./src/node/chrome");
const { createPdfCache } = require("./src/node/pdf-cache");

const PDF_CACHE_ENTRIES = 24;

/**
 * Builds the web app. printPdf(html, needsWait) resolves with PDF bytes;
 * by default it prints with the local Chrome at chromePath, and PDF
 * conversion is unavailable when neither is given.
 */
function createApp({
  chromePath = null,
  printPdf = chromePath &&
    ((html, needsWait) => printWithChrome(chromePath, html, needsWait)),
} = {}) {
  const app = express();
  const pdfCache = createPdfCache(PDF_CACHE_ENTRIES);

  app.use(express.json({ limit: "5mb" }));
  app.use(express.text({ type: "text/markdown", limit: "5mb" }));

  app.use(express.static(path.join(__dirname, "public")));

  app.post("/api/preview", (req, res) => {
    try {
      const { markdown, fontSize, theme } = parseRequestOptions(req.body);
      res.type("html").send(renderPreviewHtml(markdown, { fontSize, theme }));
    } catch (err) {
      res
        .status(500)
        .type("text")
        .send("Preview failed: " + err.message);
    }
  });

  function sendPdf(res, pdf) {
    res.type("application/pdf");
    res.setHeader("Content-Disposition", 'attachment; filename="document.pdf"');
    res.send(pdf);
  }

  app.post("/api/convert", async (req, res) => {
    const opts = parseRequestOptions(req.body);
    const { markdown: md, fontSize, theme } = opts;
    if (!md.trim()) {
      return res.status(400).type("text").send("No markdown provided.");
    }
    if (!printPdf) {
      return res
        .status(500)
        .type("text")
        .send(
          "No Chrome/Chromium found. Install Google Chrome, or set CHROME_PATH " +
            "to your browser binary and restart the server.",
        );
    }

    const cached = pdfCache.get(opts);
    if (cached) return sendPdf(res, cached);

    try {
      const html = renderMarkdownToHtml(md, { fontSize, theme });
      const pdf = await printPdf(html, needsScriptWait(html));
      pdfCache.set(opts, pdf);
      sendPdf(res, pdf);
    } catch (err) {
      console.error("convert failed:", err);
      res
        .status(500)
        .type("text")
        .send("Conversion failed: " + err.message);
    }
  });

  app.get("/healthz", (_req, res) => res.type("text").send("ok"));

  return app;
}

if (require.main === module) {
  const PORT = process.env.PORT || 3000;
  const chromePath = findChrome();
  createApp({ chromePath }).listen(PORT, () => {
    console.log(`mdtopdf web listening on :${PORT}`);
    console.log(
      chromePath ? `chrome: ${chromePath}` : "chrome: NOT FOUND (set CHROME_PATH)",
    );
  });
}

module.exports = { createApp };
