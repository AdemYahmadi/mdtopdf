"use strict";

const { test, expect } = require("./support/test");
const {
  openApp,
  previewFrame,
  setMarkdown,
  readLocalStorage,
  waitForPreview,
} = require("./support/app");

test("restores the local draft and filename after a reload", async ({ page }) => {
  await openApp(page);
  await setMarkdown(page, "# Draft in progress\n\nunsaved words");
  await page.locator("#filename").fill("my-draft");

  await page.reload();
  await waitForPreview(page);

  await expect(page.locator("#editor")).toHaveValue(
    "# Draft in progress\n\nunsaved words",
  );
  await expect(page.locator("#filename")).toHaveValue("my-draft");
  await expect(previewFrame(page).locator("h1")).toHaveText("Draft in progress");
  const draft = JSON.parse(await readLocalStorage(page, "mdtopdf-draft"));
  expect(draft).toMatchObject({
    content: "# Draft in progress\n\nunsaved words",
    filename: "my-draft",
    docId: null,
  });
});

test("stores no draft while the sample is untouched", async ({ page }) => {
  await openApp(page);
  await page.reload();
  await waitForPreview(page);

  expect(await readLocalStorage(page, "mdtopdf-draft")).toBeNull();
  await expect(page.locator("#editor")).toHaveValue(/^# Maximum Likelihood/);
});

test("remembers the code theme and applies it to the preview", async ({
  page,
}) => {
  await openApp(page);

  await page.locator("#themeTrigger").click();
  await page.locator('.theme-option[data-theme="github-dark"]').click();

  const codeBlock = previewFrame(page).locator("pre").first();
  await expect(codeBlock).toHaveCSS("background-color", "rgb(13, 17, 23)");
  await expect(page.locator("#themeCurrent")).toHaveText("GitHub Dark");

  await page.reload();
  await expect(page.locator("#themeCurrent")).toHaveText("GitHub Dark");
  await expect(codeBlock).toHaveCSS("background-color", "rgb(13, 17, 23)");
  expect(await readLocalStorage(page, "mdtopdf-theme")).toBe("github-dark");
});

test("remembers the view mode and PDF text size", async ({ page }) => {
  test.slow();
  await openApp(page);
  await page.locator("#viewPages").click();
  await expect(page.locator("#sizeVal")).toHaveText("14");

  const convert = page.waitForRequest(
    (r) => r.url().endsWith("/api/convert") && r.postDataJSON().fontSize === 15,
  );
  await page.locator("#sizeUp").click();
  await convert;
  await expect(page.locator("#sizeVal")).toHaveText("15");

  await page.reload();
  await expect(page.locator("#viewPages")).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("#proof")).toBeVisible();
  await expect(page.locator("#sizeVal")).toHaveText("15");
  expect(await readLocalStorage(page, "mdtopdf-view")).toBe("pages");
  expect(await readLocalStorage(page, "mdtopdf-size")).toBe("15");
});

test("remembers the split position and focus mode", async ({ page }) => {
  await openApp(page);
  const splitter = page.locator("#splitter");
  const main = page.locator(".app-body > main");

  await splitter.focus();
  await page.keyboard.press("ArrowRight");
  await expect(splitter).toHaveAttribute("aria-valuenow", "52");

  await page.keyboard.press("Alt+Digit1");
  await expect(main).toHaveClass(/focus-source/);

  await page.reload();
  await expect(splitter).toHaveAttribute("aria-valuenow", "52");
  await expect(main).toHaveClass(/focus-source/);

  await page.keyboard.press("Alt+Digit2");
  await expect(main).not.toHaveClass(/focus-/);
  expect(await readLocalStorage(page, "mdtopdf-split")).toBe("52");
  expect(await readLocalStorage(page, "mdtopdf-focus")).toBe("both");
});

test("remembers the light/dark appearance", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await openApp(page);

  await page.locator("#appearanceBtn").click();
  await expect(page.locator("html")).toHaveAttribute("data-appearance", "dark");

  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-appearance", "dark");
  await expect(page.locator("#appearanceBtn")).toHaveAttribute(
    "aria-label",
    "Switch to light mode",
  );
});

test.describe("first-run guide", () => {
  test.use({ skipGuide: false });

  test("shows once and stays dismissed", async ({ page }) => {
    await openApp(page);
    await expect(page.locator("#guide")).toBeVisible();

    await page.locator("#guideDismiss").click();
    await expect(page.locator("#guide")).toBeHidden();

    await page.reload();
    await waitForPreview(page);
    await expect(page.locator("#guide")).toBeHidden();

    await page.locator("#helpBtn").click();
    await expect(page.locator("#guide")).toBeVisible();
  });
});
