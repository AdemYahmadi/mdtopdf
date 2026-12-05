<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="public/brand/mdtopdf-logo-dark.png">
    <img src="public/brand/mdtopdf-logo.png" alt="mdtopdf" height="40">
  </picture>
</p>

<p align="center">
  Convert Markdown to clean, print-ready PDFs — with LaTeX math, syntax-highlighted code, and diagrams.
</p>

<p align="center">
  <a href="#installation">Install</a> ·
  <a href="#usage">Usage</a> ·
  <a href="#math">Math</a> ·
  <a href="#code-highlighting">Highlighting</a> ·
  <a href="#diagrams">Diagrams</a> ·
  <a href="#web-app">Web app</a>
</p>

---

## Overview

`mdtopdf` turns a Markdown file into a PDF from the command line — no GUI, no
online service, one command:

```bash
mdtopdf notes.md
```

## Features

- **LaTeX math** rendered with [KaTeX](https://katex.org) — fonts embedded, no network needed
- **Syntax highlighting** for ~200 languages via [highlight.js](https://highlightjs.org), with selectable themes
- **Diagrams** from [Mermaid](https://mermaid.js.org) — flowcharts, sequence diagrams, and more
- **Adjustable text size**, proportional across body, headings, code, and math

## Requirements

- **Node.js** 20 or newer
- **Python 3** (the `mdtopdf` command is a Python script)
- A **Chromium-based browser**: Chrome, Brave, or Edge (macOS) · Chrome or Chromium (Linux)
- No `pip` packages required (standard library only)

## Installation

### Linux / macOS

```bash
git clone https://github.com/AdemYahmadi/mdtopdf.git
cd mdtopdf
npm install
chmod +x mdtopdf

# install the command globally
sudo cp mdtopdf render.js mdtohtml.js /usr/local/bin/
sudo rm -rf /usr/local/bin/src /usr/local/bin/node_modules
sudo cp -r src node_modules /usr/local/bin/
```

The renderer lives in `src/`, so copy it along with the scripts; when
updating an older install, run all of these commands again.

After this, `mdtopdf` is available from anywhere in your terminal.

## Usage

```bash
# convert to a PDF of the same name (notes.md -> notes.pdf)
mdtopdf notes.md

# choose the output file
mdtopdf notes.md -o report.pdf

# pick a code highlighting theme (default: light)
mdtopdf notes.md --theme github-dark
mdtopdf notes.md -t one-dark

# set the base text size in px (default: 13)
mdtopdf notes.md --size 16
mdtopdf notes.md -s 11

# options combine freely
mdtopdf notes.md --theme tokyo-night --size 16 -o report.pdf
```

### Options

| Option | Alias | Description | Default |
| ------ | ----- | ----------- | ------- |
| `--output` | `-o` | Output PDF path | same name as input |
| `--theme` | `-t` | Code highlighting theme (see below) | `light` |
| `--size` | `-s` | Base text size in px (8–28) | `13` |
| `--help` | `-h` | Show help | — |

## Math

LaTeX math is rendered with KaTeX at build time.
Four delimiter styles are supported:

| Style        | Inline      | Display       |
| ------------ | ----------- | ------------- |
| Dollar signs | `$ ... $`   | `$$ ... $$`   |
| LaTeX native | `\( ... \)` | `\[ ... \]`   |

For example, this Markdown:

```markdown
The identity $e^{i\pi} + 1 = 0$ appears inline.

$$\int_{-\infty}^{\infty} e^{-x^2}\,dx = \sqrt{\pi}$$
```

renders as:

> The identity $e^{i\pi} + 1 = 0$ appears inline.
>
> $$\int_{-\infty}^{\infty} e^{-x^2}\ dx = \sqrt{\pi}$$

## Code highlighting

Fenced code blocks are syntax-highlighted (~200 languages, auto-detected).

Choose a theme with `--theme`:

| Theme         | Style           |
| ------------- | --------------- |
| `light`       | light (default) |
| `github`      | light           |
| `github-dark` | dark            |
| `one-dark`    | dark            |
| `tokyo-night` | dark            |

```bash
mdtopdf notes.md --theme tokyo-night
```

## Diagrams

Fenced `mermaid` blocks are rendered as diagrams — flowcharts, sequence
diagrams, class diagrams, state diagrams, and more (see the
[Mermaid docs](https://mermaid.js.org) for the full syntax).

````markdown
```mermaid
graph LR
    A[Start] --> B{Valid?}
    B -->|Yes| C[Process]
    B -->|No| D[Reject]
    C --> E([Done])
```
````

renders as:

```mermaid
graph LR
    A[Start] --> B{Valid?}
    B -->|Yes| C[Process]
    B -->|No| D[Reject]
    C --> E([Done])
```

Diagrams follow the selected `--theme` (dark themes render dark diagrams).

> [!NOTE]
> Diagram rendering fetches the Mermaid library at build time, so it requires an
> internet connection. Without one, diagrams fall back to their source text with
> a short notice. Math, code highlighting, and everything else stay fully
> offline.

## Text size

The base text size can be changed with `--size` (8–28 px, default 13).

```bash
mdtopdf notes.md --size 16
```

## Web app

A browser-based editor with **live preview** and one-click PDF download runs the
**same pipeline** as the CLI.

**Try it now:** **[mdtopdf.ademyahmadi.com](https://mdtopdf.ademyahmadi.com/)**

Or run it locally:

```bash
npm start
```

Then open <http://localhost:3000>

## Development

The test suites need Node.js 22 or newer.

```bash
npm test            # unit and CLI tests (node:test)
npm run test:e2e    # browser smoke tests (Playwright)
```

Before the first E2E run, download Playwright's Chromium once:

```bash
npx playwright install chromium
```

The E2E suite starts `node server.js` on port 4319 and uses Playwright's
Chromium both as the test browser and as the PDF renderer, so no local Chrome
is needed. It runs offline: pdf.js and supabase-js are served from
`node_modules`, and Supabase auth and the `drafts` table are replaced by an
in-memory fake (`e2e/support/fake-supabase.js`). Any other external request
fails the test.

The Python CLI tests need `python3`; its full PDF conversion test is skipped
when the CLI cannot find a Chrome installation.
