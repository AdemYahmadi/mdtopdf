"use strict";

const { resolveTheme } = require("./options");

const MERMAID_DONE_FLAG = "__mermaidDone";

const mermaidCodeBlocks = {
  walkTokens(token) {
    if (
      token.type === "code" &&
      (token.lang || "").trim().split(/\s+/)[0] === "mermaid"
    ) {
      let src = token.raw
        .replace(/^[^\n]*\n/, "")
        .replace(/\n[`~]{3,}\s*$/, "");
      src = src.replace(/&/g, "&amp;").replace(/</g, "&lt;");
      token.type = "html";
      token.text = `<pre class="mermaid">${src}</pre>\n`;
      token.block = true;
    }
  },
};

/** True when the page runs scripts a printer must wait for before printing. */
function needsScriptWait(html) {
  return html.includes('class="mermaid"');
}

function mermaidAssets(bodyHtml, theme) {
  if (!needsScriptWait(bodyHtml)) return "";
  const t = resolveTheme(theme);
  const mermaidTheme = t.dark ? "dark" : "default";
  return `
<style>
.markdown-body pre.mermaid {
  background: transparent; border: 0; padding: 0; margin: 16px 0; text-align: center;
  -webkit-print-color-adjust: exact; print-color-adjust: exact;
}
.markdown-body pre.mermaid svg {
  max-width: 100%;
  max-height: 250mm;
  width: auto; height: auto;
  display: block; margin: 0 auto;
}
.markdown-body pre.mermaid:not([data-processed]) { color: transparent; }
.markdown-body pre.mermaid.mermaid-failed {
  color: inherit; text-align: left; padding: 12px 14px;
  background: #fff8e6; border: 1px solid #f0d58c; border-radius: 6px;
  white-space: pre-wrap;
}
.markdown-body pre.mermaid.mermaid-failed::before {
  content: "Diagram could not be rendered. Showing source.";
  display: block; margin-bottom: 8px; color: #9a6700;
  font-family: -apple-system,BlinkMacSystemFont,"Segoe UI",Helvetica,Arial,sans-serif;
}
</style>
<script type="module">
try {
  const { default: mermaid } = await import('https://cdn.jsdelivr.net/npm/mermaid@11/dist/mermaid.esm.min.mjs');
  mermaid.initialize({ startOnLoad: false, theme: '${mermaidTheme}', securityLevel: 'strict' });
  await mermaid.run({ querySelector: '.mermaid' });
} catch (e) {
  console.error('mermaid render error', e);
}
for (const el of document.querySelectorAll('pre.mermaid:not([data-processed])')) {
  el.classList.add('mermaid-failed');
}
window.${MERMAID_DONE_FLAG} = true;
document.documentElement.setAttribute('data-mermaid-ready', '1');
</script>`;
}

module.exports = {
  MERMAID_DONE_FLAG,
  mermaidCodeBlocks,
  needsScriptWait,
  mermaidAssets,
};
