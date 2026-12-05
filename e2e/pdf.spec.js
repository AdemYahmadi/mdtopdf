"use strict";

const fs = require("node:fs");
const { test, expect } = require("./support/test");
const { openApp, setMarkdown } = require("./support/app");
const { readPdf, compact } = require("./support/pdf");

test.slow();
const PDF_READY = { timeout: 30_000 };

test("pages view renders the generated PDF and counts its pages", async ({
  page,
}) => {
  await openApp(page);

  await page.locator("#viewPages").click();

  await expect(page.locator("#viewPages")).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("#proof .page img.loaded").first()).toBeVisible(PDF_READY);
  const pages = await page.locator("#proof .page").count();
  expect(pages).toBeGreaterThan(0);
  await expect(page.locator("#docStats")).toHaveText(
    new RegExp(`words · ${pages} pages?$`),
  );
  await expect(page.locator("#status")).toHaveText("Ready");
});

test("pages view re-renders after an edit", async ({ page }) => {
  await openApp(page);
  await page.locator("#viewPages").click();
  await expect(page.locator("#proof .page img.loaded").first()).toBeVisible(PDF_READY);

  const long = Array.from({ length: 120 }, (_, i) => `Paragraph ${i}.`).join("\n\n");
  await setMarkdown(page, "# Long\n\n" + long);

  await expect(page.locator("#docStats")).toHaveText(
    /· ([2-9]|\d{2,}) pages$/,
    PDF_READY,
  );
});

test("downloads a PDF named after the first heading", async ({ page }) => {
  await openApp(page);

  const [download] = await Promise.all([
    page.waitForEvent("download", PDF_READY),
    page.locator("#download").click(),
  ]);

  expect(download.suggestedFilename()).toBe(
    "Maximum Likelihood - Simple Linear Regression.pdf",
  );
  const filePath = await download.path();
  expect(fs.readFileSync(filePath).subarray(0, 5).toString()).toBe("%PDF-");
  const pdf = await readPdf(filePath);
  expect(pdf.pageCount).toBeGreaterThan(0);
  expect(pdf.text).toContain(compact("Maximum Likelihood"));
  expect(pdf.text).toContain(compact("mle_linear_regression"));
  await expect(page.locator("#status")).toHaveText(/Saved Maximum Likelihood/);
});

test("uses the typed filename and current content for the download", async ({
  page,
}) => {
  await openApp(page);
  await setMarkdown(page, "# Report\n\nQuarterly numbers: 42.");
  await page.locator("#filename").fill("q3-report.pdf");

  const [download] = await Promise.all([
    page.waitForEvent("download", PDF_READY),
    page.keyboard.press("ControlOrMeta+s"),
  ]);

  expect(download.suggestedFilename()).toBe("q3-report.pdf");
  const pdf = await readPdf(await download.path());
  expect(pdf.text).toContain(compact("Quarterly numbers: 42."));
  expect(pdf.text).not.toContain(compact("Maximum Likelihood"));
});

test("download reuses the PDF the pages view rendered", async ({ page }) => {
  await openApp(page);
  await page.locator("#viewPages").click();
  await expect(page.locator("#proof .page img.loaded").first()).toBeVisible(PDF_READY);

  let conversions = 0;
  page.on("request", (r) => {
    if (r.url().endsWith("/api/convert")) conversions++;
  });
  const [download] = await Promise.all([
    page.waitForEvent("download", PDF_READY),
    page.locator("#download").click(),
  ]);

  expect(conversions).toBe(0);
  expect((await readPdf(await download.path())).text).toContain(
    compact("Maximum Likelihood"),
  );
});

test("download after an edit uses the edited content", async ({ page }) => {
  await openApp(page);
  await page.locator("#viewPages").click();
  await expect(page.locator("#proof .page img.loaded").first()).toBeVisible(PDF_READY);

  await setMarkdown(page, "# Edited\n\nFresh content.");
  const [download] = await Promise.all([
    page.waitForEvent("download", PDF_READY),
    page.locator("#download").click(),
  ]);

  const pdf = await readPdf(await download.path());
  expect(pdf.text).toContain(compact("Fresh content."));
  expect(pdf.text).not.toContain(compact("Maximum Likelihood"));
});

test("refuses to download an empty document", async ({ page }) => {
  await openApp(page);
  await setMarkdown(page, "   ");

  await page.locator("#download").click();

  await expect(page.locator("#status")).toHaveText("Nothing to download");
});

test("shows a readable error when conversion fails", async ({ page }) => {
  await openApp(page);
  await page.route("/api/convert", (route) =>
    route.fulfill({ status: 500, body: "Conversion failed: renderer crashed" }),
  );

  await page.locator("#viewPages").click();

  await expect(page.locator("#empty .empty-title")).toHaveText(
    "Couldn't generate PDF preview",
  );
  await expect(page.locator("#empty .empty-sub")).toHaveText("renderer crashed");
  await expect(page.locator("#status")).toHaveText("Conversion failed");
});
