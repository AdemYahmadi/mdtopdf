"use strict";

const { test, expect } = require("./support/test");
const { openApp, setMarkdown, signIn } = require("./support/app");
const { USER } = require("./support/fake-supabase");

const rows = (page) => page.locator("#documentsBody .documents-row");
const rowTitles = (page) => page.locator("#documentsBody .documents-name-title");

async function openDocumentsPage(page) {
  await page.locator("#docsNavBtn").click();
  await expect(page.locator("#documentsPage")).toBeVisible();
}

async function openRowMenu(page, title) {
  await rows(page).filter({ hasText: title }).locator(".documents-kebab").click();
}

test.describe("signed out", () => {
  test("documents page asks to sign in", async ({ page }) => {
    await openApp(page);
    await openDocumentsPage(page);

    await expect(page.locator(".documents-signedout")).toBeVisible();
    await page.locator("#documentsSignInBtn").click();
    await expect(page.locator("#authOverlay")).toHaveClass(/show/);
  });

  test("a wrong password shows an error and keeps the user signed out", async ({
    page,
  }) => {
    await openApp(page);
    await page.locator("#signinTrigger").click();
    await page.locator("#accountEmail").fill(USER.email);
    await page.locator("#accountPassword").fill("wrong");
    await page.locator("#accountSubmitBtn").click();

    await expect(page.locator("#accountHint")).toHaveText(
      "Incorrect email or password.",
    );
    await expect(page.locator("#signinTrigger")).toBeVisible();
  });
});

test("saving while signed out signs in, then saves the document", async ({
  page,
  supabase,
}) => {
  await openApp(page);
  await setMarkdown(page, "# Plan\n\nfirst version");

  await page.locator("#cloudBtn").click();
  await expect(page.locator("#authOverlay")).toHaveClass(/show/);
  await page.locator("#accountEmail").fill(USER.email);
  await page.locator("#accountPassword").fill(USER.password);
  await page.locator("#accountSubmitBtn").click();

  await expect(page.locator("#saveDialogOverlay")).toHaveClass(/show/);
  await page.locator("#saveDialogName").fill("Plan A");
  await page.locator("#saveDialogConfirmBtn").click();

  await expect(page.locator("#cloudBtnLabel")).toHaveText("Saved to Documents");
  await expect(page.locator("#docTitleName")).toHaveText("Plan A");
  expect(supabase.drafts).toHaveLength(1);
  expect(supabase.drafts[0]).toMatchObject({
    title: "Plan A",
    content: "# Plan\n\nfirst version",
    user_id: USER.id,
  });
});

test("saving again updates the same document", async ({ page, supabase }) => {
  await openApp(page);
  await signIn(page);
  await setMarkdown(page, "v1");
  await page.locator("#cloudBtn").click();
  await page.locator("#saveDialogName").fill("Notes");
  await page.locator("#saveDialogConfirmBtn").click();
  await expect(page.locator("#cloudBtnLabel")).toHaveText("Saved to Documents");

  await setMarkdown(page, "v2");
  await expect(page.locator("#cloudBtnLabel")).toHaveText("Save to mdtopdf");
  await page.locator("#cloudBtn").click();

  await expect(page.locator("#cloudBtnLabel")).toHaveText("Saved to Documents");
  expect(supabase.drafts).toHaveLength(1);
  expect(supabase.drafts[0]).toMatchObject({ title: "Notes", content: "v2" });
});

test("a failed save offers a retry", async ({ page, supabase }) => {
  await openApp(page);
  await signIn(page);
  await setMarkdown(page, "content");
  supabase.failWrites = true;

  await page.locator("#cloudBtn").click();
  await page.locator("#saveDialogConfirmBtn").click();
  await expect(page.locator("#cloudBtnLabel")).toHaveText("Couldn't save — Retry");

  supabase.failWrites = false;
  await page.locator("#cloudBtn").click();
  await page.locator("#saveDialogConfirmBtn").click();
  await expect(page.locator("#cloudBtnLabel")).toHaveText("Saved to Documents");
  expect(supabase.drafts).toHaveLength(1);
});

test("lists, searches and opens saved documents", async ({ page, supabase }) => {
  supabase.seedDraft({ title: "Older notes", content: "# Older\n" });
  supabase.seedDraft({ title: "Newest report", content: "# Newest\n\nbody" });
  await openApp(page);
  await signIn(page);

  await openDocumentsPage(page);
  await expect(rowTitles(page)).toHaveText(["Newest report", "Older notes"]);

  await page.locator("#documentsSearchInput").fill("older");
  await expect(rowTitles(page)).toHaveText(["Older notes"]);
  await page.locator("#documentsSearchInput").fill("");

  await rows(page).filter({ hasText: "Newest report" }).click();
  await expect(page.locator("#documentsPage")).toBeHidden();
  await expect(page.locator("#editor")).toHaveValue("# Newest\n\nbody");
  await expect(page.locator("#docTitleName")).toHaveText("Newest report");
  await expect(page.locator("#cloudBtnLabel")).toHaveText("Saved to Documents");
});

test("asks before opening a document over unsaved work", async ({
  page,
  supabase,
}) => {
  supabase.seedDraft({ title: "Saved doc", content: "saved content" });
  await openApp(page);
  await signIn(page);
  await setMarkdown(page, "unsaved work");

  await openDocumentsPage(page);
  await rows(page).filter({ hasText: "Saved doc" }).click();
  await expect(page.locator("#confirmTitle")).toHaveText(
    "Discard unsaved changes?",
  );
  await page.locator("#confirmActionBtn").click();

  await expect(page.locator("#editor")).toHaveValue("saved content");
});

test("renames a document from its row menu", async ({ page, supabase }) => {
  supabase.seedDraft({ title: "Draft", content: "x" });
  await openApp(page);
  await signIn(page);
  await openDocumentsPage(page);

  await openRowMenu(page, "Draft");
  await page.locator('.documents-row-menu [data-act="rename"]').click();
  const input = page.locator(".documents-name-edit");
  await input.fill("Final version");
  await input.press("Enter");

  await expect(rowTitles(page)).toHaveText(["Final version"]);
  expect(supabase.drafts[0].title).toBe("Final version");
});

test("deletes a document after confirmation", async ({ page, supabase }) => {
  supabase.seedDraft({ title: "Keep", content: "k" });
  supabase.seedDraft({ title: "Remove me", content: "r" });
  await openApp(page);
  await signIn(page);
  await openDocumentsPage(page);

  await openRowMenu(page, "Remove me");
  await page.locator('.documents-row-menu [data-act="delete"]').click();
  await page.locator("#confirmActionBtn").click();

  await expect(rowTitles(page)).toHaveText(["Keep"]);
  expect(supabase.drafts.map((d) => d.title)).toEqual(["Keep"]);
});

test("deletes several selected documents at once", async ({
  page,
  supabase,
}) => {
  for (const title of ["One", "Two", "Three"])
    supabase.seedDraft({ title, content: title });
  await openApp(page);
  await signIn(page);
  await openDocumentsPage(page);

  for (const title of ["One", "Three"])
    await rows(page).filter({ hasText: title }).locator("input[type=checkbox]").check();
  await expect(page.locator("#documentsBulkCount")).toHaveText(
    "2 documents selected",
  );
  await page.locator("#documentsBulkDeleteBtn").click();
  await expect(page.locator("#confirmTitle")).toHaveText("Delete 2 documents?");
  await page.locator("#confirmActionBtn").click();

  await expect(rowTitles(page)).toHaveText(["Two"]);
  await expect(page.locator("#documentsBulkBar")).toBeHidden();
  expect(supabase.drafts.map((d) => d.title)).toEqual(["Two"]);
});

test("keeps the link to the saved document after a reload", async ({
  page,
  supabase,
}) => {
  const doc = supabase.seedDraft({ title: "Linked", content: "linked body" });
  await openApp(page);
  await signIn(page);
  await openDocumentsPage(page);
  await rows(page).filter({ hasText: "Linked" }).click();
  await setMarkdown(page, "linked body, edited");

  await page.reload();
  await expect(page.locator("#accountControl")).toBeVisible();

  await expect(page.locator("#editor")).toHaveValue("linked body, edited");
  await expect(page.locator("#docTitleName")).toHaveText("Linked");
  await expect(page.locator("#cloudBtnLabel")).toHaveText("Save to mdtopdf");
  await page.locator("#cloudBtn").click();
  await expect(page.locator("#cloudBtnLabel")).toHaveText("Saved to Documents");
  expect(supabase.drafts).toEqual([
    expect.objectContaining({ id: doc.id, content: "linked body, edited" }),
  ]);
});

test("an opened document stays saved after a reload without edits", async ({
  page,
  supabase,
}) => {
  supabase.seedDraft({ title: "Stable", content: "unchanged body" });
  await openApp(page);
  await signIn(page);
  await openDocumentsPage(page);
  await rows(page).filter({ hasText: "Stable" }).click();
  await expect(page.locator("#cloudBtnLabel")).toHaveText("Saved to Documents");

  await page.reload();
  await expect(page.locator("#accountControl")).toBeVisible();

  await expect(page.locator("#docTitleName")).toHaveText("Stable");
  await expect(page.locator("#cloudBtnLabel")).toHaveText("Saved to Documents");
  await expect(page.locator("#cloudBtn")).toBeDisabled();
});

test("warns before leaving with unsynced changes", async ({ page, supabase }) => {
  supabase.seedDraft({ title: "Doc", content: "saved" });
  await openApp(page);
  await signIn(page);
  await openDocumentsPage(page);
  await rows(page).filter({ hasText: "Doc" }).click();
  await page.locator("#editor").pressSequentially(" more");

  const dialog = new Promise((resolve) =>
    page.once("dialog", async (d) => {
      resolve(d.type());
      await d.dismiss();
    }),
  );
  await page.close({ runBeforeUnload: true });

  expect(await dialog).toBe("beforeunload");
});

test("signing out clears the editor and the document link", async ({
  page,
  supabase,
}) => {
  supabase.seedDraft({ title: "Private", content: "private text" });
  await openApp(page);
  await signIn(page);
  await openDocumentsPage(page);
  await rows(page).filter({ hasText: "Private" }).click();

  await page.locator("#accountTrigger").click();
  await page.locator("#accountSignOut").click();

  await expect(page.locator("#signinTrigger")).toBeVisible();
  await expect(page.locator("#editor")).toHaveValue("");
  await expect(page.locator("#docTitleLabel")).toBeHidden();
  expect(supabase.requests).toContainEqual({
    method: "POST",
    path: "/auth/v1/logout",
  });
});
