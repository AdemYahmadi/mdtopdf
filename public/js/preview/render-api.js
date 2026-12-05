async function responseError(res) {
  const err = new Error((await res.text()) || "HTTP " + res.status);
  err.status = res.status;
  return err;
}

async function post(path, body) {
  const res = await fetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw await responseError(res);
  return res;
}

/** Resolves with the preview page HTML. */
export async function fetchPreviewHtml({ markdown, fontSize, theme }) {
  return (await post("/api/preview", { markdown, fontSize, theme })).text();
}

/** Resolves with the PDF as a Blob. */
export async function fetchPdf({ markdown, fontSize, theme }) {
  return (await post("/api/convert", { markdown, fontSize, theme })).blob();
}

/** "Title — detail" for an empty state, from a failed request. */
export function describeFailure(title, err) {
  if (err && err.status === 429)
    return (
      title + " — the PDF renderer is busy, wait a few seconds and try again"
    );
  let detail = String((err && err.message) || "").trim();
  if (!detail || detail.startsWith("<") || detail.length > 200)
    detail = "try again, or simplify the document if it has large diagrams";
  return title + " — " + detail.replace(/^(Conversion|Preview) failed:\s*/, "");
}
