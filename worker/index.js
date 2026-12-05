import puppeteer from "@cloudflare/puppeteer";
import { setAssetLoader } from "../src/core/index.js";
import { katexCss, hljsCss } from "./assets.generated.js";
import { handleRequest } from "./handlers.js";

setAssetLoader({
  katexCss: () => katexCss,
  hljsCss: (file) => hljsCss[file],
});

export default {
  async fetch(request, env, ctx) {
    return handleRequest(request, env, ctx, {
      puppeteer,
      cache: caches.default,
    });
  },
};
