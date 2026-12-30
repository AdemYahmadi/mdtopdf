const FENCE = "```";

const TEMPLATES = {
  "inline-math": {
    inline: true,
    body: "E = mc^2",
    wrap: (body) => ["$", body, "$"],
    clean: (text) => unwrapMath(text).trim().replace(/\s*\n\s*/g, " "),
  },
  "math-block": {
    body: "\\sum_{i=1}^{n} i = \\frac{n(n+1)}{2}",
    wrap: (body) => ["$$\n", body, "\n$$"],
    clean: (text) => unwrapMath(text).trim(),
  },
  flowchart: {
    parts: [
      FENCE + "mermaid\nflowchart LR\n    A[",
      "Start",
      "] --> B{Ready?}\n    B -->|Yes| C[Publish]\n    B -->|No| D[Edit]\n    D --> B\n" +
        FENCE,
    ],
  },
  sequence: {
    parts: [
      FENCE + "mermaid\nsequenceDiagram\n    Alice->>Bob: ",
      "Can you review this?",
      "\n    Bob-->>Alice: Looks good\n" + FENCE,
    ],
  },
  "code-block": {
    body: 'print("Hello, world!")',
    wrap: (body, selected) => {
      const fence = fenceFor(body);
      return [fence + (selected ? "" : "python") + "\n", body, "\n" + fence];
    },
    clean: (text) => text.replace(/^(?:[ \t]*\n)+/, "").trimEnd(),
  },
  table: {
    parts: [
      "| ",
      "Item",
      "   | Price |\n| ------ | ----- |\n| Coffee | 3.50  |\n| Tea    | 2.80  |",
    ],
  },
};

function unwrapMath(text) {
  const match = text.trim().match(/^(\$\$?)([^$]*[^$\\])\1$/);
  return match ? match[2] : text;
}

function fenceFor(code) {
  if (!code.includes(FENCE)) return FENCE;
  if (!code.includes("~~~")) return "~~~";
  const runs = code.match(/`+/g).map((run) => run.length);
  return "`".repeat(Math.max(...runs) + 1);
}

function trimRange(value, start, end, { keepIndent }) {
  while (end > start && /\s/.test(value[end - 1])) end--;
  while (start < end && /\s/.test(value[start])) start++;
  if (keepIndent) {
    const lineStart = value.lastIndexOf("\n", start - 1) + 1;
    if (!value.slice(lineStart, start).trim()) start = lineStart;
  }
  return { start, end };
}

function inlineGaps(before, after) {
  return {
    lead: /(^|[ \n*|])$/.test(before) ? "" : " ",
    trail: /^($|[\s?!.,:*|])/.test(after) ? "" : " ",
  };
}

function blockGaps(before, after) {
  let lead = "\n\n";
  if (!before.trim() || /\n[ \t]*\n$/.test(before)) lead = "";
  else if (before.endsWith("\n")) lead = "\n";

  let trail = "\n\n";
  if (!after.trim() || /^\n[ \t]*\n/.test(after)) trail = "";
  else if (after.startsWith("\n")) trail = "\n";
  return { lead, trail };
}

function expandOverBlankLineEnds(value, start, end) {
  const before = value.slice(0, start).match(/(^|\n)[ \t]*$/);
  if (before) start = before.index + before[1].length;
  const after = value.slice(end).match(/^[ \t]*(?=\n|$)/);
  if (after) end += after[0].length;
  return { start, end };
}

function multilineBlocks(value) {
  const blocks = [];
  let open = null;
  let table = null;
  let offset = 0;
  for (const line of value.split("\n")) {
    const end = offset + line.length;
    const marker = line.match(/^ {0,3}(`{3,}|~{3,}|\$\$(?=\s*$))/);
    if (open) {
      const closes =
        marker &&
        marker[1].startsWith(open.marker) &&
        line.trim() === marker[1];
      if (closes) {
        blocks.push({ start: open.start, end });
        open = null;
      }
    } else if (marker) {
      open = { marker: marker[1], start: offset };
      table = null;
    } else if (/^ {0,3}\|/.test(line)) {
      if (table) table.end = end;
      else blocks.push((table = { start: offset, end, isTable: true }));
    } else {
      table = null;
    }
    offset = end + 1;
  }
  return blocks;
}

function inlineMathSpans(value) {
  const spans = value.matchAll(
    /(\$\$?)(?![\s$])[^$\n]*[^$\s]\1(?=[\s?!.,:*|]|$)/g,
  );
  return Array.from(spans, (m) => ({
    start: m.index,
    end: m.index + m[0].length,
  }));
}

function findEnclosing(value, position, inline) {
  const blocks = multilineBlocks(value).filter((b) => !(inline && b.isTable));
  const inside = (range) => range.start < position && position < range.end;
  const block = blocks.find(inside);
  if (block) return { end: block.end, isBlock: true };
  const span = inlineMathSpans(value).find(inside);
  return span ? { end: span.end, isBlock: false } : null;
}

export function buildInsertion(kind, value, selectionStart, selectionEnd) {
  const template = TEMPLATES[kind];
  let start = selectionStart;
  let end = selectionEnd;
  let selected = "";
  const enclosing = findEnclosing(value, start, template.inline);
  const inline = template.inline && !enclosing?.isBlock;

  if (enclosing) {
    start = end = enclosing.end;
  } else if (template.wrap) {
    const range = trimRange(value, start, end, {
      keepIndent: kind === "code-block",
    });
    selected = template.clean(value.slice(range.start, range.end));
    if (selected) ({ start, end } = range);
    else start = end;
  } else {
    start = end;
  }

  if (!inline)
    ({ start, end } = expandOverBlankLineEnds(value, start, end));

  const [open, editable, close] = template.wrap
    ? template.wrap(selected || template.body, !!selected)
    : template.parts;
  const gapsFor = inline ? inlineGaps : blockGaps;
  const { lead, trail } = gapsFor(value.slice(0, start), value.slice(end));
  const selectFrom = start + lead.length + open.length;

  return {
    start,
    end,
    text: lead + open + editable + close + trail,
    selectFrom,
    selectTo: selectFrom + editable.length,
  };
}
