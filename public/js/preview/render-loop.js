/**
 * Runs preview renders one at a time, shared by both preview modes. A render
 * requested while one is running, or an edit made during it, triggers one
 * more pass through rerender() when it finishes.
 *
 * A view is { isEmpty, showEmpty, currentKey, isCurrent, render(key),
 * forget, showError(err) }: render() resolves once the content for `key`
 * is on screen, forget() marks nothing as rendered after a failure.
 */
export function createRenderLoop({ rerender, setStatus }) {
  let busy = false,
    again = false;

  return async function runRender(view) {
    if (view.isEmpty()) {
      view.showEmpty();
      setStatus("Ready");
      return;
    }
    if (view.isCurrent()) {
      setStatus("Ready");
      return;
    }
    if (busy) {
      again = true;
      return;
    }
    busy = true;
    const key = view.currentKey();
    setStatus("Rendering…", "busy");
    try {
      await view.render(key);
      setStatus("Ready");
    } catch (err) {
      console.error(err);
      view.forget();
      if (key !== view.currentKey()) return;
      view.showError(err);
      setStatus("Conversion failed", "error");
    } finally {
      busy = false;
      if (again || key !== view.currentKey()) {
        again = false;
        rerender();
      }
    }
  };
}
