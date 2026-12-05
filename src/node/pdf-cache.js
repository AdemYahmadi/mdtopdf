"use strict";

const crypto = require("crypto");
const { cacheKeyInput } = require("../core");

function createPdfCache(maxEntries) {
  const entries = new Map();
  const keyOf = (opts) =>
    crypto.createHash("sha1").update(cacheKeyInput(opts)).digest("hex");

  return {
    get(opts) {
      const key = keyOf(opts);
      const value = entries.get(key);
      if (value) {
        entries.delete(key);
        entries.set(key, value);
      }
      return value;
    },
    set(opts, pdf) {
      entries.set(keyOf(opts), pdf);
      while (entries.size > maxEntries)
        entries.delete(entries.keys().next().value);
    },
  };
}

module.exports = { createPdfCache };
