"use strict";

const fs = require("node:fs");

/**
 * Reads a downloaded PDF and returns its page count and text. Chrome splits
 * kerned words into separate text runs, so whitespace is removed: compare
 * against compact(expected).
 */
async function readPdf(filePath) {
  const { getDocument } = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const data = new Uint8Array(fs.readFileSync(filePath));
  const pdf = await getDocument({ data, verbosity: 0 }).promise;
  try {
    let text = "";
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const content = await page.getTextContent();
      text += content.items.map((item) => item.str).join("");
    }
    return { pageCount: pdf.numPages, text: compact(text) };
  } finally {
    await pdf.destroy();
  }
}

const compact = (text) => text.replace(/\s+/g, "");

module.exports = { readPdf, compact };
