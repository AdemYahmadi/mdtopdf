import test from "node:test";
import assert from "node:assert/strict";
import { highlightMd } from "../../public/js/editor/highlight.js";
import { countWords, suggestedName } from "../../public/js/editor/doc-text.js";
import { esc } from "../../public/js/shared/html.js";

test("esc escapes HTML special characters", () => {
  assert.equal(esc('<a href="x">&</a>'), '&lt;a href="x"&gt;&amp;&lt;/a&gt;');
});

test("highlightMd marks headings, lists, quotes and rules", () => {
  assert.equal(highlightMd("# Title"), '<span class="tok-head"># Title</span>\n');
  assert.match(highlightMd("- item"), /<span class="tok-list">-<\/span> item/);
  assert.match(highlightMd("> quote"), /^<span class="tok-quote">&gt; quote<\/span>/);
  assert.equal(highlightMd("---"), '<span class="tok-hr">---</span>\n');
});

test("highlightMd marks inline math, emphasis, code and links", () => {
  const html = highlightMd("$x$ **b** *i* `c` [t](u)");
  assert.match(html, /<span class="tok-math">\$x\$<\/span>/);
  assert.match(html, /<span class="tok-strong">\*\*b\*\*<\/span>/);
  assert.match(html, /<span class="tok-em">\*i\*<\/span>/);
  assert.match(html, /<span class="tok-code">`c`<\/span>/);
  assert.match(html, /<span class="tok-link">t<\/span>/);
});

test("highlightMd treats fenced code as code and escapes it", () => {
  const html = highlightMd("```\n# not a heading <b>\n```");
  assert.equal(
    html,
    '<span class="tok-fence">```</span>\n' +
      '<span class="tok-code"># not a heading &lt;b&gt;</span>\n' +
      '<span class="tok-fence">```</span>\n',
  );
});

test("countWords counts words with apostrophes and digits", () => {
  assert.equal(countWords("It's 2 o’clock, isn't it?"), 5);
  assert.equal(countWords(""), 0);
});

test("suggestedName uses the first heading outside code", () => {
  assert.equal(
    suggestedName("```\n# not this\n```\n# Maximum Likelihood: Simple *Linear*"),
    "Maximum Likelihood - Simple Linear",
  );
  assert.equal(suggestedName("# A [link](http://x) / b?"), "A link b");
  assert.equal(suggestedName("no heading"), "");
});
