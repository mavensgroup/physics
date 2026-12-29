// Turns Courses/*/pc_u*.tex into data for the studio's questions page.
//
// The files use a small, strict part of LaTeX. Anything else stops the build with the file
// and line, so a mistake can never reach students as raw code.
import { held, holdVerbatim } from "./verbatim.mjs";
import { readFileSync } from "node:fs";
import katex from "katex";

const macros = JSON.parse(readFileSync(new URL("../src/studio/mathMacros.json", import.meta.url), "utf8"));
const KINDS = ["conceptual", "audit", "lab", "try", "exam"];
const LISTS = ["parts", "choices", "steps"];
export const SYMBOLS = { "\\,": "\u2009", "\\%": "%", "\\&": "&", "\\$": "$", "\\_": "_", "\\#": "#", "\\ ": " ", "\\'": "\u2019" };

/** LaTeX's typing habits as real characters. Not \s, which would also swallow non-breaking and thin spaces. */
export const typography = (text) =>
  text.replace(/[ \t\r\n]+/g, " ").replace(/---/g, "\u2014").replace(/--/g, "\u2013")
    .replace(/``/g, "\u201c").replace(/''/g, "\u201d").replace(/`/g, "\u2018").replace(/'/g, "\u2019");

export function parseQuestions(source, file = "questions") {
  let pos = 0;
  const verbatim = holdVerbatim(source);
  const piece = (c) => verbatim.pieces[held(c ?? " ")];
  // Blank out comments but keep positions, so line numbers in errors stay right
  const text = verbatim.text.replace(/(^|[^\\])%.*$/gm, (m, before) => before + " ".repeat(m.length - before.length));

  const fail = (message, at = pos) => {
    throw new Error(`${file}:${text.slice(0, at).split("\n").length}: ${message}`);
  };
  const skipSpace = () => {
    while (/\s/.test(text[pos] ?? "")) pos++;
  };
  const accept = (token) => text.startsWith(token, pos) && ((pos += token.length), true);
  const expect = (token) => accept(token) || fail(`expected ${token}`);

  function braced() {
    expect("{");
    const start = pos;
    for (let depth = 1; pos < text.length; pos++) {
      if (text[pos] === "\\") pos++;
      else if (text[pos] === "{") depth++;
      else if (text[pos] === "}" && --depth === 0) return text.slice(start, pos++);
    }
    return fail("missing }", start);
  }

  function math(latex, display, at) {
    const value = latex.trim().replace(/\s+/g, " ");
    try {
      katex.renderToString(value, { displayMode: display, macros: { ...macros }, throwOnError: true, strict: "error" });
    } catch (e) {
      fail(`bad formula: ${e.message}`, at);
    }
    return value;
  }

  /** Reads running text until `stop` says so. */
  function inline(stop, typewriter = false) {
    const out = [];
    let run = "";
    const flush = () => {
      const plain = run.replaceAll("\u0003", "");
      // Typewriter text keeps its -- and quotes as typed
      const value = typewriter ? plain.replace(/\s+/g, " ") : typography(plain);
      if (value) out.push({ type: "text", value });
      run = "";
    };
    while (pos < text.length && !stop()) {
      const at = pos;
      if (piece(text[pos])) {
        flush();
        out.push({ type: "code", content: [{ type: "text", value: piece(text[pos++]).value }] });
      } else if (accept("$")) {
        const end = text.indexOf("$", pos);
        if (end < 0) fail("missing closing $", at);
        flush();
        out.push({ type: "math", value: math(text.slice(pos, end), false, at) });
        pos = end + 1;
      } else if (text[pos] === "~") {
        run += "\u00a0";
        pos++;
      } else if (text[pos] === "\\") {
        const symbol = Object.keys(SYMBOLS).find((s) => text.startsWith(s, pos));
        const command = /^\\([a-z]+)/.exec(text.slice(pos, pos + 20))?.[1];
        if (symbol) {
          run += SYMBOLS[symbol];
          pos += symbol.length;
        } else if (command === "emph" || command === "textbf") {
          pos += command.length + 1;
          flush();
          out.push({ type: command === "emph" ? "em" : "strong", content: nested(braced()) });
        } else if (command === "texttt") {
          pos += command.length + 1;
          flush();
          out.push({ type: "code", content: nested(braced(), true) });
        } else if (command === "href") {
          pos += 5;
          const href = braced();
          if (!href.startsWith("https://")) fail("links must start with https://", at);
          flush();
          out.push({ type: "link", href, content: nested(braced()) });
        } else fail(`\\${command ?? text[pos + 1]} is not supported here`, at);
      } else if ("{}#^&".includes(text[pos])) fail(`unexpected ${text[pos]}`, at);
      else run += text[pos++];
    }
    flush();
    return out;
  }

  function nested(fragment, typewriter) {
    const outer = pos;
    pos = outer - fragment.length - 1;
    const end = outer - 1;
    const content = inline(() => pos >= end, typewriter);
    pos = outer;
    return content;
  }

  const trimEnds = (content) => {
    const first = content[0];
    const last = content.at(-1);
    if (first?.type === "text") first.value = first.value.replace(/^ /, "");
    if (last?.type === "text") last.value = last.value.replace(/ $/, "");
    return content.filter((c) => c.type !== "text" || c.value);
  };

  /** Reads paragraphs, displayed formulas and lists until one of the `ends` tokens. */
  function blocks(ends) {
    const out = [];
    const atEnd = () => ends.some((e) => text.startsWith(e, pos));
    for (skipSpace(); !atEnd(); skipSpace()) {
      if (pos >= text.length) fail(`expected ${ends[0]}`);
      const at = pos;
      const list = LISTS.find((l) => accept(`\\begin{${l}}`));
      if (piece(text[pos])?.block) {
        const { language, value } = piece(text[pos++]);
        out.push({ type: "code", language, value });
      } else if (list) {
        const items = [];
        const close = `\\end{${list}}`;
        for (skipSpace(); !accept(close); skipSpace()) {
          expect("\\item");
          items.push(blocks(["\\item", close]));
        }
        if (items.length === 0) fail(`empty ${list}`, at);
        out.push({ type: list, items });
      } else if (accept("\\[")) {
        const end = text.indexOf("\\]", pos);
        if (end < 0) fail("missing \\]", at);
        out.push({ type: "math", value: math(text.slice(pos, end), true, at) });
        pos = end + 2;
      } else {
        const breaks = () =>
          atEnd() || piece(text[pos])?.block || text.startsWith("\\[", pos) || text.startsWith("\\begin{", pos) || /^\n\s*\n/.test(text.slice(pos, pos + 80));
        const content = trimEnds(inline(breaks));
        if (content.length) out.push({ type: "paragraph", content });
        else if (pos === at) fail(`unexpected ${text.slice(pos, pos + 20)}`);
      }
    }
    return out;
  }

  const sections = [];
  const titles = new Set();
  for (skipSpace(); pos < text.length; skipSpace()) {
    expect("\\begin{questions}");
    const section = { title: braced(), questions: [] };
    for (skipSpace(); !accept("\\end{questions}"); skipSpace()) {
      const at = pos;
      expect("\\begin{question}");
      expect("[");
      const kind = text.slice(pos, text.indexOf("]", pos));
      if (!KINDS.includes(kind)) fail(`"${kind}" is not one of ${KINDS.join(", ")}`);
      pos += kind.length + 1;
      const title = trimEnds(nested(braced()));
      const key = JSON.stringify(title);
      if (titles.has(key)) fail("two questions share this title", at);
      titles.add(key);
      const body = blocks(["\\begin{answer}", "\\end{question}"]);
      if (!accept("\\begin{answer}")) fail("this question has no answer", at);
      const answer = blocks(["\\end{answer}"]);
      expect("\\end{answer}");
      skipSpace();
      expect("\\end{question}");
      section.questions.push({ kind, title, body, answer });
    }
    sections.push(section);
  }
  return { sections };
}

const plain = (content) => content.map((c) => c.value ?? plain(c.content ?? [])).join("");

/** Whether course.ts names a real question, with a real step, for "Can you catch the AI?". Returns what is wrong. */
export function checkCatch(info, readSet) {
  const { unit, question, wrongStep } = info.catchTheAI ?? {};
  if (!info.catchTheAI) return [];
  const n = info.units.findIndex((u) => u.id === unit) + 1;
  if (n === 0) return [`catchTheAI names the unit "${unit}", which is not in the list of units`];
  const found = readSet(n)?.sections.flatMap((s) => s.questions).find((q) => plain(q.title) === question);
  if (!found) return [`catchTheAI names "${question}", but pc_u${n}.tex has no question with this title`];
  const steps = found.body.find((b) => b.type === "steps")?.items.length ?? 0;
  if (!Number.isInteger(wrongStep) || wrongStep < 1 || wrongStep > steps) return [`catchTheAI: "${question}" has ${steps} steps, so wrongStep cannot be ${wrongStep}`];
  return [];
}

/** Vite plugin: `import set from "./unit.tex"` gives the parsed questions. */
export function questionsPlugin() {
  return {
    name: "questions",
    transform(code, id) {
      if (!id.endsWith(".tex")) return null;
      return { code: `export default ${JSON.stringify(parseQuestions(code, `Courses/${id.split("/Courses/")[1]}`))}`, map: null };
    },
  };
}
