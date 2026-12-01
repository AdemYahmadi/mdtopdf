const docStats = document.getElementById("docStats");

const FENCED_CODE = /^(```|~~~)[^\n]*\n[\s\S]*?^\1[ \t]*$/gm;
const WORD = /[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)*/gu;

function countWords(md) {
  return (md.match(WORD) || []).length;
}

function suggestedName() {
  const heading = editor.value
    .replace(FENCED_CODE, "")
    .match(/^ {0,3}#[ \t]+(.+?)[ \t#]*$/m);
  if (!heading) return "";
  return heading[1]
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[*_`~$\\]/g, "")
    .replace(/\s*:\s*/g, " - ")
    .replace(/[\/?%*|"<>]+/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 80)
    .trim();
}

function updateDocInfo() {
  const words = countWords(editor.value);
  let text = words.toLocaleString() + (words === 1 ? " word" : " words");
  if (viewMode === "pages" && shownPageCount && renderedKey === keyOf())
    text +=
      " · " + shownPageCount + (shownPageCount === 1 ? " page" : " pages");
  docStats.textContent = words ? text : "";
  filename.placeholder = suggestedName() || "document";
}

let docInfoTimer = null;
function scheduleDocInfo() {
  clearTimeout(docInfoTimer);
  docInfoTimer = setTimeout(updateDocInfo, 250);
}
filename.addEventListener("input", scheduleDocInfo);
updateDocInfo();
