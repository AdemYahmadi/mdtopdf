#!/usr/bin/env node

const fs = require('fs');
const {
  renderMarkdownToHtml,
  THEMES,
  MIN_FONT_PX,
  MAX_FONT_PX,
} = require('./mdtohtml');

const args = process.argv.slice(2);
const positional = [];
const opts = {};

for (let i = 0; i < args.length; i++) {
  if (args[i] === '--theme') opts.theme = args[++i];
  else if (args[i] === '--size') opts.fontSize = Number(args[++i]);
  else positional.push(args[i]);
}

const [inputFile, outputFile] = positional;

if (!inputFile || !outputFile) {
  console.error('Usage: node render.js input.md output.html [--theme NAME] [--size N]');
  process.exit(1);
}
if (opts.theme !== undefined && !Object.prototype.hasOwnProperty.call(THEMES, opts.theme)) {
  console.error(`Unknown theme "${opts.theme}". Available: ${Object.keys(THEMES).join(', ')}`);
  process.exit(1);
}
if (
  opts.fontSize !== undefined &&
  !(Number.isInteger(opts.fontSize) && opts.fontSize >= MIN_FONT_PX && opts.fontSize <= MAX_FONT_PX)
) {
  console.error(`Size must be a whole number from ${MIN_FONT_PX} to ${MAX_FONT_PX}.`);
  process.exit(1);
}

const rawMd = fs.readFileSync(inputFile, 'utf8');
fs.writeFileSync(outputFile, renderMarkdownToHtml(rawMd, opts), 'utf8');
