"use strict";

const fs = require("node:fs");
const path = require("node:path");

const NODE_MODULES = path.join(__dirname, "..", "..", "node_modules");
const PDFJS_CDN = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.4.168/";
const SUPABASE_CDN = "https://esm.sh/@supabase/supabase-js@2";

const readModule = (...parts) =>
  fs.readFileSync(path.join(NODE_MODULES, ...parts), "utf8");

let supabaseModule;
function supabaseModuleSource() {
  supabaseModule ??=
    readModule("@supabase", "supabase-js", "dist", "umd", "supabase.js") +
    "\nexport const createClient = supabase.createClient;\n";
  return supabaseModule;
}

function isLocal(url) {
  const { protocol, hostname } = new URL(url);
  return (
    protocol === "data:" ||
    protocol === "blob:" ||
    hostname === "localhost" ||
    hostname === "127.0.0.1"
  );
}

/**
 * Routes CDN requests to local files. Returns the list of external URLs that
 * were blocked, so tests can assert nothing unexpected left the machine.
 * Routes registered later (e.g. the Supabase API stub) take precedence.
 */
async function serveCdnLocally(context) {
  const blocked = [];

  await context.route(
    (url) => !isLocal(url.href),
    (route) => {
      blocked.push(route.request().url());
      return route.abort("blockedbyclient");
    },
  );

  await context.route(`${PDFJS_CDN}*`, (route) => {
    const file = path.basename(new URL(route.request().url()).pathname);
    return route.fulfill({
      contentType: "text/javascript",
      body: readModule("pdfjs-dist", "build", file),
      headers: { "Access-Control-Allow-Origin": "*" },
    });
  });

  await context.route(SUPABASE_CDN, (route) =>
    route.fulfill({
      contentType: "text/javascript",
      body: supabaseModuleSource(),
      headers: { "Access-Control-Allow-Origin": "*" },
    }),
  );

  return blocked;
}

module.exports = { serveCdnLocally };
