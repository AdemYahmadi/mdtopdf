import { esc } from "../shared/html.js";

function inlineHi(s) {
  const codes = [];
  s = s.replace(/(`+)([^`]*?)\1/g, (m) => {
    codes.push(m);
    return "\u0000C" + (codes.length - 1) + "\u0000";
  });
  s = s.replace(
    /(\$\$[^$]+\$\$|\$[^$\n]+\$)/g,
    '<span class="tok-math">$1</span>',
  );
  s = s.replace(/(\*\*|__)(.+?)\1/g, '<span class="tok-strong">$1$2$1</span>');
  s = s.replace(
    /(^|[^*_])([*_])([^*_\s][^*_]*?)\2/g,
    '$1<span class="tok-em">$2$3$2</span>',
  );
  s = s.replace(
    /\[([^\]]+)\]\(([^)]+)\)/g,
    '<span class="tok-punct">[</span><span class="tok-link">$1</span><span class="tok-punct">](</span><span class="tok-url">$2</span><span class="tok-punct">)</span>',
  );
  s = s.replace(
    /\u0000C(\d+)\u0000/g,
    (_, i) => '<span class="tok-code">' + codes[Number(i)] + "</span>",
  );
  return s;
}
export function highlightMd(src) {
  const lines = src.split("\n");
  let inFence = false;
  const out = lines.map((line) => {
    const raw = esc(line);
    if (/^\s*(```|~~~)/.test(line)) {
      inFence = !inFence;
      return '<span class="tok-fence">' + raw + "</span>";
    }
    if (inFence) return '<span class="tok-code">' + raw + "</span>";
    if (/^\s*#{1,6}\s/.test(line))
      return '<span class="tok-head">' + raw + "</span>";
    if (/^\s*>/.test(line))
      return '<span class="tok-quote">' + inlineHi(raw) + "</span>";
    if (/^\s*([-*+]|\d+\.)\s/.test(line))
      return raw
        .replace(
          /^(\s*)([-*+]|\d+\.)(\s)/,
          '$1<span class="tok-list">$2</span>$3',
        )
        .replace(
          /(<\/span>\s)([\s\S]*)$/,
          (m, p1, rest) => p1 + inlineHi(rest),
        );
    if (/^\s*([-*_])\1{2,}\s*$/.test(line))
      return '<span class="tok-hr">' + raw + "</span>";
    return inlineHi(raw);
  });
  return out.join("\n") + "\n";
}
