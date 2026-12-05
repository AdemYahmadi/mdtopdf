"use strict";

const { test, expect } = require("./support/test");
const {
  openApp,
  previewFrame,
  setMarkdown,
  recordStatus,
} = require("./support/app");

test("renders the sample document with math in the continuous preview", async ({
  page,
}) => {
  await openApp(page);

  await expect(page.locator("#editor")).toHaveValue(/^# Maximum Likelihood/);
  const frame = previewFrame(page);
  await expect(frame.locator("h1")).toHaveText(
    "Maximum Likelihood: Simple Linear Regression",
  );
  await expect(frame.locator(".katex").first()).toBeVisible();
  await expect(frame.locator("pre code.hljs")).toContainText("import numpy");
  await expect(page.locator("#docStats")).toHaveText(/\d+ words/);
});

test("updates the preview while typing and highlights the source", async ({
  page,
}) => {
  await openApp(page);

  await setMarkdown(page, "# Fresh title\n\nSome **bold** text.");

  await expect(previewFrame(page).locator("h1")).toHaveText("Fresh title");
  await expect(previewFrame(page).locator("strong")).toHaveText("bold");
  await expect(page.locator("#highlight .tok-head")).toHaveText("# Fresh title");
  await expect(page.locator("#docStats")).toHaveText("5 words");
  await expect(page.locator("#filename")).toHaveAttribute(
    "placeholder",
    "Fresh title",
  );
});

test("shows the empty state for an empty document", async ({ page }) => {
  await openApp(page);

  await setMarkdown(page, "");

  await expect(page.locator("#emptyContinuous")).toHaveClass(/show/);
  await expect(page.locator("#emptyContinuous .empty-title")).toHaveText(
    "Empty document",
  );
});

test("sanitizes raw HTML in the preview", async ({ page }) => {
  await openApp(page);

  await setMarkdown(
    page,
    '# Safe\n\n<img src="x" onerror="window.parent.__xss = 1">\n',
  );

  await expect(previewFrame(page).locator("h1")).toHaveText("Safe");
  await expect(previewFrame(page).locator("img")).not.toHaveAttribute(
    "onerror",
    /./,
  );
  expect(await page.evaluate(() => window.__xss)).toBeUndefined();
});

test("Tab indents and Shift+Tab outdents the selected lines", async ({
  page,
}) => {
  await openApp(page);
  const editor = page.locator("#editor");
  await setMarkdown(page, "a\nb");
  await editor.evaluate((el) => el.setSelectionRange(0, 3));

  await editor.press("Tab");
  await expect(editor).toHaveValue("  a\n  b");

  await editor.press("Shift+Tab");
  await expect(editor).toHaveValue("a\nb");
});

async function dropFile(page, name, content) {
  await page.evaluate(
    ([fileName, text]) => {
      const transfer = new DataTransfer();
      transfer.items.add(new File([text], fileName, { type: "text/markdown" }));
      for (const type of ["dragenter", "dragover", "drop"]) {
        window.dispatchEvent(
          new DragEvent(type, { dataTransfer: transfer, bubbles: true, cancelable: true }),
        );
      }
    },
    [name, content],
  );
}

test("opens a dropped Markdown file", async ({ page }) => {
  await openApp(page);
  const statusLog = await recordStatus(page);

  await dropFile(page, "notes.md", "# Dropped notes\n");

  await expect(page.locator("#editor")).toHaveValue("# Dropped notes\n");
  await expect(page.locator("#filename")).toHaveValue("notes");
  expect(await statusLog()).toContain("Opened notes.md");
  await expect(previewFrame(page).locator("h1")).toHaveText("Dropped notes");
});

test("asks before a dropped file replaces unsaved work", async ({ page }) => {
  await openApp(page);
  await setMarkdown(page, "my unsaved work");

  await dropFile(page, "notes.md", "# Dropped notes\n");
  await expect(page.locator("#confirmOverlay")).toHaveClass(/show/);
  await page.locator("#confirmCancelBtn").click();
  await expect(page.locator("#editor")).toHaveValue("my unsaved work");

  await dropFile(page, "notes.md", "# Dropped notes\n");
  await page.locator("#confirmActionBtn").click();
  await expect(page.locator("#editor")).toHaveValue("# Dropped notes\n");
});

test("rejects files that are not Markdown or text", async ({ page }) => {
  await openApp(page);
  const statusLog = await recordStatus(page);

  await page.evaluate(() => {
    const transfer = new DataTransfer();
    transfer.items.add(new File(["x"], "photo.png", { type: "image/png" }));
    window.dispatchEvent(new DragEvent("drop", { dataTransfer: transfer, cancelable: true }));
  });

  await expect
    .poll(statusLog)
    .toContain("Only Markdown or text files can be opened");
  await expect(page.locator("#editor")).toHaveValue(/^# Maximum Likelihood/);
});
