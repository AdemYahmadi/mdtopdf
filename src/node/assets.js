"use strict";

const fs = require("fs");
const path = require("path");

const packageDir = (name) =>
  path.dirname(require.resolve(`${name}/package.json`));

const nodeAssetLoader = {
  hljsCss(file) {
    return fs.readFileSync(
      path.join(packageDir("highlight.js"), "styles", file),
      "utf8",
    );
  },
  katexCss() {
    const katexDist = path.join(packageDir("katex"), "dist");

    let css = fs.readFileSync(path.join(katexDist, "katex.min.css"), "utf8");

    css = css.replace(/url\(fonts\/([^)]+\.woff2)\)/g, (match, file) => {
      const fontPath = path.join(katexDist, "fonts", file);
      const b64 = fs.readFileSync(fontPath).toString("base64");
      return `url(data:font/woff2;base64,${b64})`;
    });

    css = css.replace(/,url\(fonts\/[^)]+\.woff\) format\("woff"\)/g, "");
    css = css.replace(/,url\(fonts\/[^)]+\.ttf\) format\("truetype"\)/g, "");
    return css;
  },
};

module.exports = { nodeAssetLoader };
