const FENCED_CODE = /^(```|~~~)[^\n]*\n[\s\S]*?^\1[ \t]*$/gm;
const WORD = /[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)*/gu;

export function countWords(md) {
  return (md.match(WORD) || []).length;
}

/** A filename suggestion from the first top-level heading, or "". */
export function suggestedName(md) {
  const heading = md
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
