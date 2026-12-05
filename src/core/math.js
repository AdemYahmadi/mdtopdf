"use strict";

// Normalizes LaTeX delimiters so marked-katex-extension sees only $…$ and
// $$…$$, leaving code spans and fenced code untouched.
function preprocessMath(src) {
  const stash = [];
  const mask = (s) => {
    stash.push(s);
    return `\u0000MATHMASK${stash.length - 1}\u0000`;
  };

  let out = src
    .replace(/^(```|~~~)[^\n]*\n[\s\S]*?^\1[ \t]*$/gm, mask)
    .replace(/(`+)[^`]*?\1/g, mask);

  out = out
    .replace(/\\\[([\s\S]+?)\\\]/g, (_, body) => `$$${body}$$`)
    .replace(/\\\(([\s\S]+?)\\\)/g, (_, body) => `$${body}$`);

  out = out.replace(/\$\$([\s\S]*?)\$\$/g, (m, body) =>
    body.includes("\n") ? `$$\n${body.trim()}\n$$` : m,
  );

  out = out.replace(/\n(\$(?!\$))/g, "\n $1");

  out = out.replace(/\u0000MATHMASK(\d+)\u0000/g, (_, i) => stash[Number(i)]);
  return out;
}

module.exports = { preprocessMath };
