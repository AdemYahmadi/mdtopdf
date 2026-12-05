import test from "node:test";
import assert from "node:assert/strict";
import { createRenderLoop } from "../../public/js/preview/render-loop.js";

function deferred() {
  let resolve, reject;
  const promise = new Promise((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

/** A view whose content key is `state.key`; render() waits for release. */
function fakeView(state) {
  const calls = [];
  let pending = null;
  return {
    calls,
    release: (err) => (err ? pending.reject(err) : pending.resolve()),
    isEmpty: () => state.key === "",
    showEmpty: () => calls.push("empty"),
    currentKey: () => state.key,
    isCurrent: () => state.rendered === state.key,
    render(key) {
      calls.push("render " + key);
      pending = deferred();
      return pending.promise.then(() => {
        state.rendered = key;
      });
    },
    forget: () => {
      calls.push("forget");
      state.rendered = null;
    },
    showError: (err) => calls.push("error " + err.message),
  };
}

function setup(state) {
  const statuses = [];
  const view = fakeView(state);
  let rerenders = 0;
  const run = createRenderLoop({
    rerender: () => {
      rerenders++;
      run(view);
    },
    setStatus: (text) => statuses.push(text),
  });
  return { run, view, statuses, rerenders: () => rerenders };
}

const tick = () => new Promise((r) => setImmediate(r));

test("shows the empty state for empty content", async () => {
  const { run, view, statuses } = setup({ key: "" });
  await run(view);
  assert.deepEqual(view.calls, ["empty"]);
  assert.deepEqual(statuses, ["Ready"]);
});

test("skips content that is already rendered", async () => {
  const { run, view, statuses } = setup({ key: "a", rendered: "a" });
  await run(view);
  assert.deepEqual(view.calls, []);
  assert.deepEqual(statuses, ["Ready"]);
});

test("renders once and reports progress", async () => {
  const { run, view, statuses } = setup({ key: "a" });
  const done = run(view);
  view.release();
  await done;
  assert.deepEqual(view.calls, ["render a"]);
  assert.deepEqual(statuses, ["Rendering…", "Ready"]);
});

test("an edit during a render triggers exactly one more pass", async () => {
  const state = { key: "a" };
  const { run, view, rerenders } = setup(state);
  const first = run(view);
  state.key = "b";
  run(view);
  run(view);
  view.release();
  await first;
  await tick();
  view.release();
  await tick();
  assert.deepEqual(view.calls, ["render a", "render b"]);
  assert.equal(rerenders(), 1);
});

test("a failure shows the error unless the content changed meanwhile", async () => {
  const state = { key: "a" };
  const { run, view, statuses } = setup(state);
  const failed = run(view);
  view.release(new Error("boom"));
  await failed;
  assert.deepEqual(view.calls, ["render a", "forget", "error boom"]);
  assert.equal(statuses.at(-1), "Conversion failed");

  const changing = { key: "a" };
  const stale = setup(changing);
  const run2 = stale.run(stale.view);
  changing.key = "b";
  stale.view.release(new Error("late"));
  await run2;
  assert.deepEqual(stale.view.calls, ["render a", "forget", "render b"]);
});
