"use strict";

const { expect } = require("@playwright/test");
const { USER } = require("./fake-supabase");

/**
 * Opens the app and waits until the session check and the first preview
 * render have finished, so later status messages are not overwritten by it.
 */
async function openApp(page) {
  await page.goto("/");
  await expect(page.locator("#accountSkeleton")).toBeHidden();
  await waitForPreview(page);
}

async function waitForPreview(page) {
  await page.waitForFunction(
    () => {
      const status = document.getElementById("status").textContent;
      const frame = document.querySelector(
        "#proofContinuous iframe.continuous-frame.active",
      );
      const rendered =
        document.querySelector("#proof .page img.loaded") ||
        (frame && frame.hasAttribute("srcdoc")) ||
        document.querySelector(".empty.show");
      return status === "Ready" && rendered;
    },
    null,
    { timeout: 30_000 },
  );
}

/**
 * Records every status bar message from now on. Flash messages are replaced
 * by "Rendering…" once the preview updates, so assert on the history.
 */
async function recordStatus(page) {
  await page.evaluate(() => {
    window.__statusLog = [];
    new MutationObserver(() =>
      window.__statusLog.push(document.getElementById("status").textContent),
    ).observe(document.getElementById("status"), {
      childList: true,
      characterData: true,
      subtree: true,
    });
  });
  return () => page.evaluate(() => window.__statusLog);
}

/** The continuous preview iframe currently on screen. */
function previewFrame(page) {
  return page.frameLocator("#proofContinuous iframe.continuous-frame.active");
}

async function setMarkdown(page, markdown) {
  await page.locator("#editor").fill(markdown);
}

async function signIn(page) {
  await page.locator("#signinTrigger").click();
  await page.locator("#accountEmail").fill(USER.email);
  await page.locator("#accountPassword").fill(USER.password);
  await page.locator("#accountSubmitBtn").click();
  await expect(page.locator("#accountControl")).toBeVisible();
}

async function readLocalStorage(page, key) {
  return page.evaluate((k) => localStorage.getItem(k), key);
}

module.exports = {
  openApp,
  previewFrame,
  setMarkdown,
  signIn,
  readLocalStorage,
  recordStatus,
  waitForPreview,
};
