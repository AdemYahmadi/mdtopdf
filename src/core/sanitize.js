"use strict";

const xss = require("xss");
const cssfilter = require("cssfilter");

const MATHML_TAGS = [
  "math", "semantics", "annotation", "mrow", "mi", "mo", "mn", "ms", "mtext",
  "mspace", "msup", "msub", "msubsup", "munder", "mover", "munderover",
  "mfrac", "msqrt", "mroot", "mstyle", "mpadded", "mphantom", "menclose",
  "mtable", "mtr", "mtd", "mlabeledtr", "merror",
];
const MATHML_ATTRS = [
  "xmlns", "display", "mathvariant", "fence", "stretchy", "minsize",
  "maxsize", "lspace", "rspace", "separator", "movablelimits", "largeop",
  "symmetric", "accent", "accentunder", "linethickness", "mathcolor",
  "mathbackground", "scriptlevel", "displaystyle", "width", "height", "depth",
  "voffset", "notation", "rowspacing", "columnalign", "columnspacing",
  "columnlines", "rowlines", "frame", "encoding",
];
const GLOBAL_ATTRS = new Set(["class", "style", "aria-hidden"]);

function sanitizerWhiteList() {
  const list = xss.getDefaultWhiteList();
  for (const tag of MATHML_TAGS) list[tag] = MATHML_ATTRS;
  list.svg = ["xmlns", "width", "height", "viewbox", "preserveaspectratio"];
  list.path = ["d"];
  list.line = ["x1", "y1", "x2", "y2", "stroke-width"];
  list.input = ["type", "checked", "disabled"];
  return list;
}

const cssWhiteList = Object.assign(cssfilter.getDefaultWhiteList(), {
  "vertical-align": true,
  top: true,
  left: true,
  position: true,
});

const htmlSanitizer = new xss.FilterXSS({
  whiteList: sanitizerWhiteList(),
  css: {
    whiteList: cssWhiteList,
    onAttr(name, value) {
      if (name === "position" && !/^\s*(relative|absolute)\s*$/.test(value))
        return "";
    },
  },
  stripIgnoreTagBody: ["script", "style"],
  onIgnoreTagAttr(tag, name, value) {
    if (
      GLOBAL_ATTRS.has(name) ||
      (name === "data-source-line" && /^\d+$/.test(value))
    ) {
      const safe = xss.safeAttrValue(tag, name, value, htmlSanitizer.cssFilter);
      return `${name}="${safe}"`;
    }
  },
  onTagAttr(tag, name, value) {
    if (tag === "input" && name === "type" && value !== "checkbox") return "";
  },
});

function sanitizeHtml(html) {
  return htmlSanitizer.process(html);
}

module.exports = { sanitizeHtml };
