import puppeteer from "@cloudflare/puppeteer";
import { printToPdf, isRateLimited } from "./browser.js";
import {
  renderMarkdownToHtml,
  renderPreviewHtml,
  setAssetLoader,
  parseRequestOptions,
  cacheKeyInput,
  needsScriptWait,
} from "../src/core/index.js";
import { katexCss, hljsCss } from "./assets.generated.js";

setAssetLoader({
  katexCss: () => katexCss,
  hljsCss: (file) => hljsCss[file],
});

const MAX_BODY = 5 * 1024 * 1024;

function text(body, status = 200) {
  return new Response(body, {
    status,
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}

async function readBody(request) {
  const buf = await request.arrayBuffer();
  if (buf.byteLength > MAX_BODY) throw new RangeError("Request body too large.");
  const raw = new TextDecoder().decode(buf);
  const type = request.headers.get("Content-Type") || "";
  if (type.startsWith("text/markdown")) return raw;
  if (type.startsWith("application/json")) return raw ? JSON.parse(raw) : {};
  return {};
}

async function cacheKey(opts) {
  const data = new TextEncoder().encode(cacheKeyInput(opts));
  const hash = await crypto.subtle.digest("SHA-1", data);
  const hex = [...new Uint8Array(hash)]
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
  // Cache API needs a URL key; it is never fetched.
  return new Request(`https://pdf-cache.internal/${hex}`);
}

function pdfResponse(pdf) {
  return new Response(pdf, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": 'attachment; filename="document.pdf"',
      "Cache-Control": "public, max-age=86400",
    },
  });
}

async function handlePreview(request) {
  try {
    const { markdown, fontSize, theme } = parseRequestOptions(
      await readBody(request),
    );
    const html = renderPreviewHtml(markdown, { fontSize, theme });
    return new Response(html, {
      headers: { "Content-Type": "text/html; charset=utf-8" },
    });
  } catch (err) {
    return text("Preview failed: " + err.message, 500);
  }
}

async function handleConvert(request, env, ctx) {
  let body;
  try {
    body = await readBody(request);
  } catch (err) {
    return text("Conversion failed: " + err.message, 400);
  }
  const opts = parseRequestOptions(body);
  const { markdown: md, fontSize, theme } = opts;
  if (!md.trim()) return text("No markdown provided.", 400);

  const key = await cacheKey(opts);
  const cache = caches.default;

  const cached = await cache.match(key);
  if (cached) return cached;

  try {
    const html = renderMarkdownToHtml(md, { fontSize, theme });
    const pdf = await printToPdf(
      puppeteer,
      env.BROWSER,
      html,
      needsScriptWait(html),
    );
    const res = pdfResponse(pdf);
    ctx.waitUntil(cache.put(key, res.clone()));
    return res;
  } catch (err) {
    console.error("convert failed:", err);
    if (isRateLimited(err)) {
      const res = text(
        "Conversion failed: the PDF renderer is busy. Wait a few seconds and try again. (" +
          err.message +
          ")",
        429,
      );
      res.headers.set("Retry-After", "10");
      return res;
    }
    return text("Conversion failed: " + err.message, 500);
  }
}

export default {
  async fetch(request, env, ctx) {
    const { pathname } = new URL(request.url);

    if (pathname === "/healthz") return text("ok");
    if (request.method === "POST" && pathname === "/api/preview")
      return handlePreview(request);
    if (request.method === "POST" && pathname === "/api/convert")
      return handleConvert(request, env, ctx);

    return env.ASSETS.fetch(request);
  },
};
