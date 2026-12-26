// Code in LaTeX sources, read by both the notes and the practice questions.

/** Index just after the bracket that closes the one at `at`. */
export function closing(s, at, open = "{", close = "}") {
  for (let depth = 0, i = at; i < s.length; i++) {
    if (s[i] === "\\") i++;
    else if (s[i] === open) depth++;
    else if (s[i] === close && --depth === 0) return i + 1;
  }
  return -1;
}

/** Fills the rest of a place where verbatim text was taken out. It shows nothing. */
export const FILL = "\u0003";
const HELD = 0xe000;
export const held = (c) => (c >= "\ue000" && c <= "\uf8ff" ? c.charCodeAt(0) - HELD : -1);

/**
 * Takes code out of the source before anything else reads it: `%`, `$` and braces mean nothing there.
 * Each piece leaves one private character in its place, and the text keeps its length and line breaks.
 */
export function holdVerbatim(source) {
  const pieces = [];
  const found = /\\begin\{minted\}(?:\[[^\]]*\])?\{(\w+)\}[ \t]*\n([\s\S]*?)\n?[ \t]*\\end\{minted\}|\\mnt\{/g;
  let text = "";
  let from = 0;
  for (let m; (m = found.exec(source)); ) {
    const before = source.slice(source.lastIndexOf("\n", m.index) + 1, m.index);
    if (/(^|[^\\])%/.test(before)) continue;
    let stop = found.lastIndex;
    if (m[1]) {
      const lines = m[2].split("\n");
      const indent = Math.min(...lines.filter((l) => l.trim()).map((l) => /^[ \t]*/.exec(l)[0].length));
      pieces.push({ block: true, language: m[1], value: lines.map((l) => l.slice(indent).replace(/\t/g, "  ")).join("\n") });
    } else {
      stop = closing(source, found.lastIndex - 1);
      pieces.push({ block: false, value: source.slice(found.lastIndex, stop - 1) });
    }
    text += source.slice(from, m.index) + String.fromCharCode(HELD + pieces.length - 1) + source.slice(m.index + 1, stop).replace(/[^\n]/g, FILL);
    found.lastIndex = from = stop;
  }
  return { text: text + source.slice(from), pieces };
}
