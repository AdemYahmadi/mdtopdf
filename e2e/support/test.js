"use strict";

const base = require("@playwright/test");
const { serveCdnLocally } = require("./offline");
const { FakeSupabase } = require("./fake-supabase");

const test = base.test.extend({
  skipGuide: [true, { option: true }],

  supabase: async ({}, use) => {
    const supabase = new FakeSupabase();
    await use(supabase);
  },

  context: async ({ context, skipGuide }, use) => {
    if (skipGuide) {
      await context.addInitScript(() => {
        if (!localStorage.getItem("mdtopdf-guide-seen"))
          localStorage.setItem("mdtopdf-guide-seen", "1");
      });
    }
    await use(context);
  },

  page: async ({ context, page, supabase }, use) => {
    const blocked = await serveCdnLocally(context);
    await supabase.install(context);
    const pageErrors = [];
    page.on("pageerror", (err) => pageErrors.push(err.message));
    await use(page);
    base.expect(blocked, "unexpected external requests").toEqual([]);
    base.expect(pageErrors, "uncaught errors in the page").toEqual([]);
  },
});

module.exports = { test, expect: base.expect };
