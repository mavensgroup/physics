// Turns chapters of a course's private LaTeX notes into data for the studio's notes page.
//
// Runs only on the teacher's computer, where notes/ is. The result goes to web/<course>/ and is
// published; the source and its comments are not. Drawings and numbers come from LaTeX itself.
// Anything this reader does not know stops the build with the file and line, so nothing can go missing quietly.
import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import katex from "katex";
import { SYMBOLS, typography } from "./questions.mjs";
import { closing, FILL, held, holdVerbatim } from "./verbatim.mjs";

const run = promisify(execFile);

/** Where a course's chapters go when they are web pages: web/<course>/, beside Courses/ and not in it. */
export const webFolder = (dir) => join(dir, "..", "..", "web", basename(dir));

/** The look of every book, and the macros that all of them share. */
export const STYLE_FOLDER = fileURLToPath(new URL("../book-style/", import.meta.url));
export const STYLE_FILE = "coursebook.sty";

/** True if a book takes its look from the shared style file. */
export const usesSharedStyle = (main) => /^[^%\n]*\\usepackage(?:\[[^\]]*\])?\{coursebook\}/m.test(main);

/** Fills the place of a comment: not a blank line, and not text either. */
const GONE = "\u0001";
const stripComments = (s) => s.replace(/(^|[^\\])%.*$/gm, (m, before) => before + GONE.repeat(m.length - before.length));

/** TeX's own spacing and page-break hints, such as \vskip 2pt plus 6\baselineskip and \penalty-200. */
const LENGTH = String.raw`\s*-?[\d.]*\s*(?:pt|em|ex|cm|mm|in|fil+|\\[a-zA-Z]+)`;
const GLUE = new RegExp(String.raw`^\\(?:penalty\s*-?\d+|[vh]skip${LENGTH}(?:\s*plus${LENGTH})?(?:\s*minus${LENGTH})?)`);

// ---- Formulas: from the notes' packages and macros to plain LaTeX that the site can show ----

/** \newcommand definitions of a preamble that can be used inside formulas. */
export function readMacros(preamble) {
  const macros = {};
  for (const m of preamble.matchAll(/\\newcommand\*?\{\\([a-zA-Z]+)\}(?:\[(\d)\])?\{/g)) {
    const from = m.index + m[0].length;
    macros[m[1]] = { count: Number(m[2] ?? 0), body: preamble.slice(from, closing(preamble, from - 1) - 1) };
  }
  return macros;
}

/**
 * Rewrites the `physics` package's commands, whose optional forms (\pdv*, \dv{t}, \dv[2]{x}{t}) a simple
 * macro would get wrong without any error, and expands the notes' own macros.
 */
export function plainMath(latex, macros = {}, refer = (label) => label) {
  const go = (s) => plainMath(s, macros, refer);
  let out = "";
  let i = 0;
  const space = () => {
    while (/\s/.test(latex[i] ?? "")) i++;
  };
  const optional = () => {
    if (latex[i] !== "[") return null;
    const end = closing(latex, i, "[", "]");
    const value = latex.slice(i + 1, end - 1);
    i = end;
    return go(value);
  };
  const argument = (required) => {
    const before = i;
    space();
    if (latex[i] === "{") {
      const end = closing(latex, i);
      if (end < 0) throw new Error("missing }");
      const value = latex.slice(i + 1, end - 1);
      i = end;
      return go(value);
    }
    if (required) throw new Error(`expected { after ${latex.slice(Math.max(0, before - 12), before)}`);
    i = before;
    return null;
  };
  const derivative = (d, star) => {
    const order = optional();
    const first = argument(true);
    const second = argument(false);
    const third = second !== null && d !== "\\mathrm{d}" ? argument(false) : null;
    const power = order ? `^{${order}}` : third !== null ? "^{2}" : "";
    const top = second === null ? `${d}${power}` : `${d}${power}{${first}}`;
    const by = second === null ? first : second;
    const bottom = `${d}{${by}}${order ? power : ""}${third !== null ? `\\,${d}{${third}}` : ""}`;
    return star ? `{${top}/${bottom}}` : `\\frac{${top}}{${bottom}}`;
  };

  while (i < latex.length) {
    const name = /^\\([a-zA-Z]+)/.exec(latex.slice(i, i + 40))?.[1];
    if (!name) {
      const step = latex[i] === "\\" ? 2 : 1;
      out += latex.slice(i, i + step).replaceAll(GONE, " ");
      i += step;
      continue;
    }
    const from = i;
    i += name.length + 1;
    const starred = ["dv", "pdv", "vb", "vu"].includes(name) && latex[i] === "*" && Boolean(++i);
    switch (name) {
      case "dv": out += derivative("\\mathrm{d}", starred); break;
      case "pdv": out += derivative("\\partial ", starred); break;
      case "vb": out += `${starred ? "\\boldsymbol" : "\\mathbf"}{${argument(true)}}`; break;
      case "vu": out += `\\hat{${starred ? "\\boldsymbol" : "\\mathbf"}{${argument(true)}}}`; break;
      case "dd": {
        const order = optional();
        out += order ? `\\mathrm{d}^{${order}}` : "\\mathrm{d}";
        break;
      }
      case "grad": out += "\\boldsymbol{\\nabla}"; break;
      case "curl": out += "\\boldsymbol{\\nabla}\\times "; break;
      case "div": out += "\\boldsymbol{\\nabla}\\cdot "; break;
      case "laplacian": out += "\\nabla^{2}"; break;
      case "qty": {
        const pair = { "(": [")", "(", ")"], "[": ["]", "[", "]"], "{": ["}", "\\{", "\\}"] }[latex[i]];
        if (!pair) throw new Error(`\\qty needs ( [ or {, not ${latex[i]}`);
        const end = closing(latex, i, latex[i], pair[0]);
        if (end < 0) throw new Error(`\\qty is missing its ${pair[0]}`);
        out += `\\left${pair[1]}${go(latex.slice(i + 1, end - 1))}\\right${pair[2]}`;
        i = end;
        break;
      }
      // The notes' colour names mean nothing on the page, whose colours follow light and dark
      case "textcolor": argument(true); out += `{${argument(true)}}`; break;
      case "tr": case "Tr": case "rank": out += `\\operatorname{${name}}`; break;
      case "comm": out += `\\left[${argument(true)},\\,${argument(true)}\\right]`; break;
      case "abs": out += `\\left|${argument(true)}\\right|`; break;
      case "norm": out += `\\left\\|${argument(true)}\\right\\|`; break;
      case "ket": out += `\\left|${argument(true)}\\right\\rangle `; break;
      case "bra": out += `\\left\\langle ${argument(true)}\\right|`; break;
      case "eval": out += `\\left.${argument(true)}\\right|`; break;
      case "qedhere": case "displaystyle": out += name === "displaystyle" ? "\\displaystyle " : ""; break;
      case "ref": out += refer(argument(true)); break;
      case "eqref": out += `(${refer(argument(true))})`; break;
      default: {
        const macro = macros[name];
        if (macro) {
          const args = Array.from({ length: macro.count }, () => argument(true));
          out += `{${go(macro.body.replace(/#(\d)/g, (_, n) => args[n - 1]))}}`;
        } else out += latex.slice(from, i);
      }
    }
  }
  return out;
}

// ---- Text ----

const BOXES = ["whycare", "intuition", "physapp", "advanced", "theorem", "example", "definition", "lemma", "proposition", "corollary", "proof"];
const NUMBERED = { theorem: "Theorem", example: "Example", definition: "Definition", lemma: "Lemma", proposition: "Proposition", corollary: "Corollary" };
const HEADINGS = ["section", "subsection", "subsubsection"];
/** \"o and the like: the letter, then Unicode's combining mark. */
const ACCENTS = { '"': "\u0308", "'": "\u0301", "`": "\u0300", "^": "\u0302", "~": "\u0303", "=": "\u0304" };
/** Layout for paper, which means nothing on a web page. */
const PAPER = new Set(["raggedright", "arraybackslash", "noindent", "small", "footnotesize", "scriptsize", "normalsize", "sffamily", "centering", "hfill", "medskip", "smallskip", "bigskip", "newpage", "clearpage", "vfill", "qedhere"]);

/** What \Cref calls each kind of label. */
const CREF = {
  chapter: "Chapter", section: "Section", subsection: "Section", equation: "Equation", table: "Table",
  figure: "Figure", subfigure: "Figure", listing: "Code", sublisting: "Code", exemple: "Example",
  theorem: "Theorem", Exercise: "Exercise",
};
/** Environments that \caption and \captionof number. */
const FLOATS = { figure: "Figure", listing: "Code" };

/**
 * @param {string} source  the .tex file; only the range `from`..`to` is read
 * @param {{ file: string, chapter: number, from?: number, to?: number, macros?: object, labels?: Record<string, string>,
 *           kinds?: Record<string, string> }} options  `labels` maps every label in the book to the number
 *           LaTeX gave it, and `kinds` to what it numbers
 */
export function parseChapter(source, { file, chapter, from = 0, to = source.length, macros = {}, labels = {}, kinds = {} }) {
  const verbatim = holdVerbatim(source);
  const text = stripComments(verbatim.text);
  const verbatimPieces = verbatim.pieces;
  let pos = from;
  let end = to;
  const counters = {};
  const defined = {};
  const drawings = [];
  const contents = [];
  const used = [];
  const footnotes = [];
  /** The figure, listing or panel being read, which captions and labels belong to. */
  let float = null;

  const fail = (message, at = pos) => {
    throw new Error(`${file}:${text.slice(0, at).split("\n").length}: ${message}`);
  };
  const blank = (c) => c === GONE || c === FILL || /\s/.test(c ?? "x");
  const skipSpace = () => {
    while (pos < end && blank(text[pos])) pos++;
  };
  const at = (token) => pos < end && text.startsWith(token, pos);
  const accept = (token) => at(token) && ((pos += token.length), true);

  /** Runs `read` on a part of the text, then comes back. */
  const within = ([a, b], read) => {
    const [oldPos, oldEnd] = [pos, end];
    [pos, end] = [a, b];
    const result = read();
    [pos, end] = [oldPos, oldEnd];
    return result;
  };
  const group = (open = "{", close = "}") => {
    skipSpace();
    if (text[pos] !== open) fail(`expected ${open}`);
    const stop = closing(text, pos, open, close);
    if (stop < 0 || stop > end) fail(`missing ${close}`);
    const range = [pos + 1, stop - 1];
    pos = stop;
    return range;
  };
  const raw = ([a, b]) => text.slice(a, b).replaceAll(GONE, " ").replaceAll(FILL, "").trim();
  const optional = () => {
    skipSpace();
    return text[pos] === "[" && pos < end ? group("[", "]") : null;
  };
  /** Body of the environment that has just been opened. */
  const environment = (name) => {
    const start = pos;
    const marks = new RegExp(`\\\\(begin|end)\\{${name.replace("*", "\\*")}\\}`, "g");
    marks.lastIndex = pos;
    for (let depth = 1, m; (m = marks.exec(text)) && m.index < end; ) {
      depth += m[1] === "begin" ? 1 : -1;
      if (depth === 0) {
        pos = m.index + m[0].length;
        return [start, m.index];
      }
    }
    return fail(`missing \\end{${name}}`, start);
  };
  /** Cuts a range at each `token` that is not inside a group, formula or inner environment. */
  const split = ([a, b], token) => {
    const cuts = [];
    let depth = 0;
    let inMath = false;
    for (let i = a; i < b; i++) {
      if (depth === 0 && !inMath && text.startsWith(token, i) && !(/[a-zA-Z]$/.test(token) && /[a-zA-Z]/.test(text[i + token.length] ?? ""))) {
        cuts.push(i);
        i += token.length - 1;
      } else if (text.startsWith("\\begin{", i)) depth++, (i += 5);
      else if (text.startsWith("\\end{", i)) depth--, (i += 3);
      else if (text[i] === "\\") i++;
      else if (text[i] === "{") depth++;
      else if (text[i] === "}") depth--;
      else if (text[i] === "$") inMath = !inMath;
    }
    const starts = [a, ...cuts.map((c) => c + token.length)];
    return starts.map((s, i) => [s, cuts[i] ?? b]);
  };

  // Numbers: counted here as LaTeX counts them, then compared with LaTeX's own
  const next = (counter) => `${chapter}.${(counters[counter] = (counters[counter] ?? 0) + 1)}`;
  const define = (label, number, where = pos) => {
    if (defined[label]) fail(`the label ${label} is used twice`, where);
    if (labels[label] !== undefined && labels[label] !== number) {
      fail(`${label} is ${labels[label]} in the PDF but would be ${number} on the page`, where);
    }
    defined[label] = number;
    return label;
  };
  const takeLabels = (s) => [...s.matchAll(/\\label\{([^}]*)\}/g)].map((m) => m[1]);
  const numberOf = (label, where) => labels[label] ?? defined[label] ?? fail(`nothing is labelled ${label}`, where);

  const math = (latex, where, display) => {
    let value;
    try {
      const clean = latex.replace(/\\label\{[^}]*\}/g, "").replaceAll(FILL, "");
      value = plainMath(clean, macros, (label) => numberOf(label, where)).trim().replace(/\s+/g, " ");
      katex.renderToString(value, { displayMode: display, throwOnError: true, strict: "error" });
    } catch (e) {
      if (e.message.startsWith(`${file}:`)) throw e;
      fail(`bad formula: ${e.message}`, where);
    }
    return value;
  };

  /** A reference: a link inside this chapter, or the number of the chapter it leads to. */
  const reference = (label, show, where) => {
    const number = numberOf(label, where);
    used.push([label, where]);
    return { type: "ref", to: label, chapter: Number(number.split(".")[0]) || chapter, content: [{ type: "text", value: show(number) }] };
  };

  /** \ref and its relatives. \Cref also names what it points to, and takes a list. */
  function references(command, where) {
    const names = raw(group()).split(",").map((l) => l.trim());
    if (command === "Cref" || command === "cref") {
      const kind = CREF[kinds[names[0]]] ?? fail(`\\${command} does not know what ${names[0]} labels`, where);
      const out = [{ type: "text", value: `${kind}${names.length > 1 ? "s" : ""}\u00a0` }];
      names.forEach((label, i) => {
        if (i) out.push({ type: "text", value: i === names.length - 1 ? " and " : ", " });
        out.push(reference(label, (n) => (kind === "Equation" ? `(${n})` : n), where));
      });
      return out;
    }
    const show = {
      ref: (n) => n, eqref: (n) => `(${n})`, eqnref: (n) => `Eqn\u00a0(${n})`, subref: (n) => n.replace(/^[\d.]+/, ""),
    }[command];
    return [reference(names[0], show, where)];
  }

  function inline(stop = () => false, verbatim = false) {
    const out = [];
    let run = "";
    const flush = () => {
      const plain = run.replaceAll(GONE, " ").replaceAll(FILL, "");
      // Typewriter text keeps its -- and quotes as typed
      const value = verbatim ? plain.replace(/\s+/g, " ") : typography(plain);
      if (value) out.push({ type: "text", value });
      run = "";
    };
    const wrap = (type) => {
      flush();
      const content = within(group(), () => inline());
      out.push({ type, content });
    };
    while (pos < end && !stop()) {
      const where = pos;
      if (held(text[pos]) >= 0) {
        flush();
        out.push({ type: "code", content: [{ type: "text", value: verbatimPiece(held(text[pos++])) }] });
      } else if (accept("$")) {
        const close = text.indexOf("$", pos);
        if (close < 0 || close >= end) fail("missing closing $", where);
        flush();
        out.push({ type: "math", value: math(text.slice(pos, close), where, false) });
        pos = close + 1;
      } else if (text[pos] === "~") {
        run += "\u00a0";
        pos++;
      } else if (text[pos] === "{") {
        flush();
        out.push(...within(group(), () => inline()));
      } else if (text[pos] === "\\") {
        const symbol = Object.keys(SYMBOLS).find((s) => text.startsWith(s, pos));
        const command = /^\\([a-zA-Z]+)/.exec(text.slice(pos, pos + 30))?.[1];
        const glue = GLUE.exec(text.slice(pos, Math.min(end, pos + 120)));
        if (glue) {
          pos += glue[0].length;
          continue;
        }
        const accent = /^\\(["'`^~=])(?:\{([a-zA-Z])\}|([a-zA-Z]))/.exec(text.slice(pos, pos + 6));
        if (accent) {
          run += ((accent[2] ?? accent[3]) + ACCENTS[accent[1]]).normalize("NFC");
          pos += accent[0].length;
          continue;
        }
        if (at("\\;") || at("\\:")) {
          run += "\u2005";
          pos += 2;
          continue;
        }
        if (!command && symbol) {
          run += SYMBOLS[symbol];
          pos += symbol.length;
          continue;
        }
        if (text[pos + 1] === "\n") {
          run += " ";
          pos++;
          continue;
        }
        if (!command) fail(`\\${text[pos + 1]} is not supported here`);
        pos += command.length + 1;
        if (PAPER.has(command)) {
          while (/[ \t]/.test(text[pos] ?? "")) pos++;
        } else if (command === "emph" || command === "textit") wrap("em");
        else if (command === "textbf") wrap("strong");
        else if (command === "cwarn") wrap("warn");
        else if (command === "enrich") {
          flush();
          out.push({ type: "strong", content: [{ type: "text", value: "\u2605 Enrichment (skip on first reading)." }] });
          run += " ";
        } else if (command === "texorpdfstring") {
          flush();
          out.push(...within(group(), () => inline()));
          group();
        } else if (command === "dots" || command === "ldots") run += "\u2026";
        else if (command === "quad" || command === "qquad") run += "\u2003";
        else if (["ref", "eqref", "eqnref", "subref", "Cref", "cref"].includes(command)) {
          flush();
          out.push(...references(command, where));
        } else if (command === "texttt") {
          flush();
          out.push({ type: "code", content: within(group(), () => inline(undefined, true)) });
        } else if (command === "textcolor") {
          group();
          flush();
          out.push(...within(group(), () => inline(undefined, verbatim)));
        } else if (command === "index" || command === "vspace") group();
        else if (command === "label") {
          flush();
          const label = raw(group());
          out.push({ type: "anchor", id: define(label, labels[label] ?? String(chapter), where) });
        } else if (command === "footnote") {
          flush();
          footnotes.push(words(group()));
          const n = String(footnotes.length);
          out.push({ type: "ref", to: `footnote-${n}`, note: true, content: [{ type: "text", value: n }] });
        } else if (macros[command]?.count === 0 && !macros[command].body.includes("\\")) {
          // The notes' own words, such as \fnew. As in TeX, the command takes the spaces after it
          run += macros[command].body;
          while (/[ \t]/.test(text[pos] ?? "")) pos++;
        } else if (command === "href") {
          flush();
          const address = raw(group()).replaceAll("\\#", "#").replaceAll("\\%", "%");
          if (!address.startsWith("https://")) fail("links must start with https://", where);
          // A link to this very site stays inside it
          const href = address.replace(/^https:\/\/[^#]*\/(#\/course\/)/, "$1");
          out.push({ type: "link", href, content: within(group(), () => inline()) });
        } else fail(`\\${command} is not supported in the web notes yet`, where);
      } else if ("}#^&_".includes(text[pos])) fail(`unexpected ${text[pos]}`);
      else run += text[pos++];
    }
    flush();
    // Spaces at the ends come from line breaks in the source
    if (out[0]?.type === "text") out[0].value = out[0].value.replace(/^ /, "");
    return out;
  }
  const verbatimPiece = (i) => verbatimPieces[i].value;
  const tidy = (content) => {
    const last = content.at(-1);
    if (last?.type === "text") last.value = last.value.replace(/ $/, "");
    return content.filter((c) => c.type !== "text" || c.value);
  };
  const words = (range) => tidy(within(range, () => inline()));

  function equation(name, body, where) {
    const source = text.slice(...body);
    const names = takeLabels(source);
    if (name === "align") {
      // Every row has its own number
      const rows = split(body, "\\\\").map((r) => text.slice(...r).replace(/^\[[^\]]*pt\]/, "")).filter((r) => r.replaceAll(GONE, "").trim());
      const tagged = rows.map((r) => {
        if (/\\(nonumber|notag)/.test(r)) return r.replace(/\\(nonumber|notag)/g, "") + "\\notag ";
        const number = next("equation");
        for (const l of takeLabels(r)) define(l, number, where);
        return `${r}\\tag{${number}}`;
      });
      return { type: "math", value: math(`\\begin{align}${tagged.join("\\\\")}\\end{align}`, where, true), ids: names };
    }
    const inner = name === "align*" ? `\\begin{aligned}${source}\\end{aligned}` : source;
    const number = name === "equation" ? next("equation") : undefined;
    for (const l of names) define(l, number, where);
    return { type: "math", value: math(inner, where, true), number, ids: names };
  }

  const TIKZ = /\\begin\{tikzpicture\}[\s\S]*?\\end\{tikzpicture\}/g;
  const draw = (code) => ({ drawing: drawings.push(code) - 1 });
  /** The drawings of a figure or subfigure. Anything else in it, apart from layout, stops the build. */
  function pictures(range) {
    const found = [...text.slice(...range).matchAll(TIKZ)].map((m) => {
      const start = range[0] + m.index;
      return draw(source.slice(start, start + m[0].length));
    });
    if (found.length === 0) fail("only TikZ drawings can be shown on the web page so far", range[0]);
    nothingElse(text.slice(...range).replace(TIKZ, ""), "figure", range[0]);
    return found;
  }
  /** Content that the page would silently leave out is an error. */
  function nothingElse(s, what, where) {
    const caption = s.indexOf("\\caption{");
    const rest = (caption < 0 ? s : s.slice(0, caption) + s.slice(closing(s, caption + "\\caption".length)))
      .replace(/\\label\{[^}]*\}|\\(?:resizebox\{[^}]*\}\{[^}]*\}|centering|small|footnotesize|scriptsize|hfill|quad|qquad|par|[hv]space\*?\{[^}]*\})(?![a-zA-Z])/g, "")
      .replaceAll(GONE, "").replace(/[{}\s]/g, "");
    if (rest) fail(`this ${what} contains something the page would leave out: ${rest.slice(0, 40)}`, where);
  }
  function caption(range) {
    const m = /\\caption\{/.exec(text.slice(...range));
    if (!m) return [];
    const open = range[0] + m.index + m[0].length - 1;
    return words([open + 1, closing(text, open) - 1]);
  }
  /** Reads a figure, listing or panel. Its captions and labels are collected, not placed. */
  function readFloat(body, state) {
    const outer = float;
    float = { ids: [], caption: [], panels: 0, ...state };
    const content = within(body, blocks);
    const read = float;
    float = outer;
    return { type: "float", name: read.name, number: read.number, letter: read.letter, ids: read.ids, caption: read.caption, body: content };
  }
  /** \caption, \subcaption or \captionof, inside a float. */
  function captioned(command, where) {
    if (command === "captionof") {
      const kind = raw(group());
      float.name = FLOATS[kind] ?? fail(`\\captionof{${kind}} is not supported`, where);
      float.number = next(kind);
    } else if (!float) fail(`\\${command} outside a figure or listing`, where);
    else if (command === "subcaption") {
      const parent = float.parent ?? fail("\\subcaption needs a minipage inside a figure or listing", where);
      float.letter = String.fromCharCode(97 + parent.panels++);
      float.number = `${parent.number}${float.letter}`;
    }
    float.caption = words(group());
  }

  function figure(body, where) {
    const number = next("figure");
    if (text.slice(...body).includes("\\begin{minipage}")) return readFloat(body, { name: "Figure", number });
    const panels = [];
    let rest = text.slice(...body);
    within(body, () => {
      for (;;) {
        const i = text.indexOf("\\begin{subfigure}", pos);
        if (i < 0 || i >= end) break;
        const outer = i;
        pos = i + "\\begin{subfigure}".length;
        optional();
        group();
        const inner = environment("subfigure");
        const letter = String.fromCharCode(97 + panels.length);
        const ids = takeLabels(text.slice(...inner)).map((l) => define(l, `${number}${letter}`, outer));
        const found = pictures(inner);
        if (found.length > 1) fail("a subfigure can hold only one drawing", outer);
        panels.push({ ...found[0], letter, ids, caption: caption(inner) });
        // What is left belongs to the figure as a whole
        rest = rest.replace(text.slice(outer, pos), (s) => GONE.repeat(s.length));
      }
    });
    const ids = takeLabels(rest).map((l) => define(l, number, where));
    if (panels.length === 0) return { type: "figure", number, ids, caption: caption(body), panels: pictures(body) };
    nothingElse(rest, "figure", where);
    const main = rest.lastIndexOf("\\caption{");
    const open = body[0] + main + "\\caption".length;
    return { type: "figure", number, ids, caption: main < 0 ? [] : words([open + 1, closing(text, open) - 1]), panels };
  }

  function tabular() {
    const spec = raw(group());
    const body = environment("tabular");
    const rules = /\\(toprule|midrule|bottomrule|hline|addlinespace(\[[^\]]*\])?)/g;
    const head = [];
    const rows = [];
    const middle = text.slice(...body).indexOf("\\midrule");
    for (const row of split(body, "\\\\")) {
      let start = row[0];
      // Skip the rules drawn before this row
      for (;;) {
        while (start < row[1] && blank(text[start])) start++;
        rules.lastIndex = start;
        const m = rules.exec(text);
        if (!m || m.index !== start) break;
        start += m[0].length;
      }
      if (start >= row[1]) continue;
      const cells = split([start, row[1]], "&").map(words);
      (middle >= 0 && row[0] < body[0] + middle && start < body[0] + middle ? head : rows).push(cells);
    }
    const width = Math.max(...[...head, ...rows].map((r) => r.length));
    if ([...head, ...rows].some((r) => r.length !== width)) fail(`the rows of this table differ in length (${spec})`, body[0]);
    return { type: "table", head, rows };
  }

  const exercises = [];
  /** \Question and \subQuestion, as the `exercise` package writes them. */
  function questions(body) {
    const parts = split(body, "\\Question");
    if (raw(parts[0])) fail("text before the first \\Question", parts[0][0]);
    return parts.slice(1).map((q, i) => {
      const [lead, ...subs] = split(q, "\\subQuestion");
      const ids = within(lead, () => {
        skipSpace();
        return accept("\\label") ? [define(raw(group()), String(i + 1))] : [];
      });
      if (ids.length) lead[0] = text.indexOf("}", lead[0]) + 1;
      return { ids, body: within(lead, blocks), parts: subs.map((s) => within(s, blocks)) };
    });
  }

  function block(name, where) {
    if (["equation", "align", "align*"].includes(name)) return equation(name, environment(name), where);
    if (name === "itemize" || name === "enumerate" || name === "description") {
      if (optional()) fail(`options for ${name} are not supported yet`, where);
      const [lead, ...items] = split(environment(name), "\\item");
      if (raw(lead)) fail("text before the first \\item", lead[0]);
      if (name !== "description") return { type: name === "itemize" ? "bullets" : "numbers", items: items.map((r) => within(r, blocks)) };
      return {
        type: "terms",
        items: items.map((r) => within(r, () => ({ term: words(optional() ?? fail("this \\item needs [a term]")), body: blocks() }))),
      };
    }
    if (name === "center") return within(environment(name), blocks);
    if (name === "tabular") return tabular();
    if (name === "table") {
      optional();
      const body = environment(name);
      const number = next("table");
      const ids = takeLabels(text.slice(...body)).map((l) => define(l, number, where));
      const table = within(body, () => {
        const i = text.indexOf("\\begin{tabular}", pos);
        if (i < 0 || i >= end) fail("a table needs a tabular");
        pos = i + "\\begin{tabular}".length;
        const read = tabular();
        nothingElse(text.slice(body[0], i) + text.slice(pos, end), "table", where);
        return read;
      });
      return { ...table, number, ids, caption: caption(body) };
    }
    if (name === "tikzpicture") {
      environment(name);
      return { type: "figure", panels: [draw(source.slice(where, pos))] };
    }
    if (name === "figure") {
      optional();
      return figure(environment(name), where);
    }
    if (name === "listing") {
      optional();
      return readFloat(environment(name), { name: "Code", number: next("listing") });
    }
    if (name === "minipage") {
      optional();
      group();
      return { ...readFloat(environment(name), { parent: float }), panel: true };
    }
    if (name === "algorithm") {
      environment(name);
      // Set by LaTeX itself, like a drawing
      const code = source.slice(where, pos).replace(/^\\begin\{algorithm\}(\[[^\]]*\])?/, "\\begin{algorithm}[H]");
      return { type: "figure", panels: [draw(`\\begin{tikzpicture}\\node{\\begin{minipage}{6cm}${code}\\end{minipage}};\\end{tikzpicture}`)] };
    }
    if (BOXES.includes(name)) {
      const numbered = NUMBERED[name];
      let title = null;
      if (["whycare", "intuition", "physapp", "advanced"].includes(name)) {
        optional();
        title = words(group());
      } else {
        const range = optional();
        if (range) title = words(range);
      }
      const number = numbered && next(name);
      const ids = [];
      skipSpace();
      while (accept("\\label")) {
        ids.push(define(raw(group()), number, where));
        skipSpace();
      }
      return { type: "box", kind: name, name: numbered ?? (name === "proof" ? "Proof" : undefined), number, ids, title, body: within(environment(name), blocks) };
    }
    if (name === "Exercise") {
      const range = optional();
      const number = next("Exercise");
      const label = range && /label=\{?([^,}]*)\}?/.exec(raw(range))?.[1];
      const ids = label ? [define(label, number, where)] : [];
      for (skipSpace(); accept("\\label"); skipSpace()) ids.push(define(raw(group()), number, where));
      const exercise = { type: "exercise", number, ids, questions: questions(environment(name)) };
      exercises.push(exercise);
      return exercise;
    }
    if (name === "Answer") {
      const range = optional();
      const label = range && /ref=\{?([^,}]*)\}?/.exec(raw(range))?.[1];
      const exercise = exercises.find((e) => e.ids.includes(label)) ?? fail(`no exercise is labelled ${label}`, where);
      const answers = questions(environment(name));
      if (answers.length !== exercise.questions.length) {
        fail(`exercise ${exercise.number} has ${exercise.questions.length} questions but ${answers.length} answers`, where);
      }
      answers.forEach((a, i) => (exercise.questions[i].answer = a.body));
      return [];
    }
    return fail(`the environment ${name} is not supported in the web notes yet`, where);
  }

  /** Minipages that follow each other stand side by side. */
  function sideBySide(list) {
    const out = [];
    let row = null;
    for (const item of list) {
      if (!item.panel) {
        row = null;
        out.push(item);
        continue;
      }
      delete item.panel;
      if (!row) out.push((row = { type: "columns", items: [] }));
      row.items.push(item);
    }
    return out;
  }

  /** Reads everything up to the end of the current range. */
  function blocks() {
    const out = [];
    const startsHeading = (h) => ["{", "*{", "["].some((next) => at(`\\${h}${next}`));
    const paragraphEnd = () =>
      at("\\[") || at("\\begin{") || at("\\par") || verbatimPieces[held(text[pos])]?.block ||
      ["\\caption", "\\subcaption", "\\resizebox"].some(at) || HEADINGS.some(startsHeading) ||
      (text[pos] === "\n" && /^\n[ \t]*\n/.test(text.slice(pos, pos + 200)));
    for (skipSpace(); pos < end; skipSpace()) {
      const where = pos;
      const heading = HEADINGS.find(startsHeading);
      const caption = /^\\(captionof|subcaption|caption)(?![a-zA-Z])/.exec(text.slice(pos, pos + 12))?.[1];
      if (verbatimPieces[held(text[pos])]?.block) {
        const { language, value } = verbatimPieces[held(text[pos++])];
        out.push({ type: "code", language, value });
      } else if (caption === "captionof" && !float) {
        // A caption for what stands just above it, as under a listing inside a box
        pos += caption.length + 1;
        float = { ids: [], caption: [] };
        captioned(caption, where);
        const { name, number, ids, caption: words } = float;
        float = null;
        const above = out.pop() ?? fail("\\captionof needs something above it", where);
        out.push({ type: "float", name, number, ids, caption: words, body: [above] });
        for (skipSpace(); accept("\\label"); skipSpace()) ids.push(define(raw(group()), number, where));
      } else if (caption) {
        pos += caption.length + 1;
        captioned(caption, where);
      } else if (float && accept("\\label")) {
        const label = raw(group());
        float.ids.push(define(label, float.number ?? fail(`${label} comes before its caption`, where), where));
      } else if (accept("\\resizebox")) {
        group();
        group();
        out.push(...within(group(), blocks));
      } else if (/^\\(noindent|hfill|medskip|centering|footnotesize)(?![a-zA-Z])/.test(text.slice(pos, pos + 15))) {
        pos += /^\\[a-zA-Z]+/.exec(text.slice(pos, pos + 15))[0].length;
      } else if (accept("\\vspace")) group();
      else if (heading) {
        pos += heading.length + 1;
        const level = HEADINGS.indexOf(heading) + 1;
        if (accept("*")) {
          out.push({ type: "heading", level, content: words(group()) });
          continue;
        }
        // \section[Short]{Long}: the short title is for the contents
        const short = optional();
        const title = words(group());
        counters[heading] = (counters[heading] ?? 0) + 1;
        for (const lower of HEADINGS.slice(level)) counters[lower] = 0;
        const number = [chapter, ...HEADINGS.slice(0, level).map((h) => counters[h])].join(".");
        skipSpace();
        const ids = [];
        // A label on an unnumbered heading gets the number above it, as in LaTeX
        for (; accept("\\label"); skipSpace()) ids.push(define(raw(group()), number.split(".").slice(0, 3).join("."), where));
        const id = ids[0] ?? `sec:${number}`;
        // scrbook numbers sections and subsections only
        const item = { type: "heading", level, number: level < 3 ? number : undefined, ids: ids.length ? ids : [id], content: title };
        if (level < 3) contents.push({ id, level, number, content: short ? words(short) : title });
        out.push(item);
      } else if (accept("\\[")) {
        const close = text.indexOf("\\]", pos);
        if (close < 0 || close > end) fail("missing \\]", where);
        out.push({ type: "math", value: math(text.slice(pos, close), where, true) });
        pos = close + 2;
      } else if (accept("\\begin{")) {
        const name = text.slice(pos, text.indexOf("}", pos));
        pos += name.length + 1;
        out.push(...[block(name, where)].flat());
      } else if (/^\\par(?![a-zA-Z])/.test(text.slice(pos, pos + 5))) pos += 4;
      else {
        const content = tidy(inline(paragraphEnd));
        if (content.length) out.push({ type: "paragraph", content });
        else if (pos === where) fail(`unexpected ${text.slice(pos, pos + 20)}`);
      }
    }
    return sideBySide(out);
  }

  skipSpace();
  if (!accept("\\chapter")) fail("expected \\chapter");
  const title = words(group());
  skipSpace();
  const ids = accept("\\label") ? [define(raw(group()), String(chapter))] : [];
  const body = blocks();
  // A link must lead somewhere: into this page, or to a chapter LaTeX knows
  const settle = (node) => {
    if (Array.isArray(node)) node.forEach(settle);
    else if (node && typeof node === "object") {
      if (node.type === "ref" && defined[node.to]) delete node.chapter;
      Object.values(node).forEach(settle);
    }
  };
  settle(body);
  return { chapter: { number: chapter, title, ids, contents, body, ...(footnotes.length ? { footnotes } : {}) }, drawings };
}

// ---- LaTeX: drawings and numbers ----

/** Label -> number, from the .aux files of a compiled book. */
export function readLabels(aux) {
  const labels = {};
  for (const m of aux.matchAll(/^\\newlabel\{([^}]*)\}\{\{((?:[^{}]|\{[^{}]*\})*)\}(.*)$/gm)) {
    if (m[1].endsWith("@cref")) continue;
    // A second label on a box gets the section's number by mistake, but its link still names the box
    const box = /\{tcb@cnt@\w+\.([\d.]+)\}/.exec(m[3]);
    labels[m[1]] = box ? box[1] : m[2].replace(/\\[a-zA-Z@]+ ?|[{}()]/g, "").trim();
  }
  return labels;
}

/** Label -> what it numbers, as cleveref records it. */
export function readKinds(aux) {
  return Object.fromEntries([...aux.matchAll(/^\\newlabel\{([^}]*)@cref\}\{\{\[(\w+)\]/gm)].map((m) => [m[1], m[2]]));
}

/** The files a book includes, in order. */
const included = (main) =>
  [...stripComments(main).slice(main.indexOf("\\begin{document}")).matchAll(/\\(?:include|input)\{([^}]*)\}/g)]
    .map(([, name]) => `${name.replace(/\.tex$/, "")}.tex`);

/** Finds chapter `number` among the files the book includes. */
function locate(dir, main, number) {
  let count = 0;
  for (const file of included(main)) {
    const source = readFileSync(join(dir, file), "utf8");
    const starts = [...stripComments(source).matchAll(/\\chapter\{/g)].map((m) => m.index);
    if (number <= count + starts.length) {
      const i = number - count - 1;
      return { file, source, from: starts[i], to: starts[i + 1] ?? source.length };
    }
    count += starts.length;
  }
  throw new Error(`there is no chapter ${number}`);
}

/** With `result`, errors LaTeX can get past are accepted as long as it wrote that file. */
async function latex(cwd, args, what, result) {
  // minted runs Pygments to colour code
  const options = ["-shell-escape", "-interaction=nonstopmode", "-file-line-error", ...(result ? [] : ["-halt-on-error"])];
  try {
    await run("pdflatex", [...options, ...args], {
      cwd,
      maxBuffer: 1 << 28,
      timeout: 180_000,
      env: { ...process.env, TEXINPUTS: `${STYLE_FOLDER}:${process.env.TEXINPUTS ?? ""}` }, // so that it works without the texmf link
    });
  } catch (e) {
    if (e.code === "ENOENT") throw new Error("pdflatex is needed to update the web notes, but it isn't installed");
    if (result && existsSync(join(cwd, result))) return;
    const line = /^(?:\S+:\d+: |! ).*$/m.exec(e.stdout ?? "")?.[0];
    throw new Error(`LaTeX could not ${what}: ${line ?? e.message.slice(0, 300)}`);
  }
}

/** pdftocairo writes far more digits than any screen can show. */
const shorten = (svg) => svg.replace(/-?\d+\.\d{3,}/g, (n) => String(Number(Number(n).toFixed(2))));

/**
 * Brings web/<course>/ up to date with notes/. Does nothing when the source has not changed,
 * or on a computer without notes/, such as the one that publishes the site.
 * @returns {Promise<string[]>} the files it wrote
 */
export async function updateWebNotes({ name, dir, info }) {
  const written = [];
  const notes = join(dir, "notes");
  for (const { file: pdf, web = [] } of info?.reading ?? []) {
    const mainFile = pdf.replace(/\.pdf$/, ".tex");
    if (!existsSync(join(notes, mainFile))) continue;
    const main = readFileSync(join(notes, mainFile), "utf8");
    if (!usesSharedStyle(main)) {
      throw new Error(`${name}/notes/${mainFile}: write \\usepackage{coursebook} in place of a preamble of its own, so that all courses look the same`);
    }
    if (/\[code=/.test(main) && existsSync(join(notes, pdf))) {
      // In the first run of a book, minted leaves a placeholder where the code should be
      const { stdout } = await run("pdftotext", [join(notes, pdf), "-"], { maxBuffer: 1 << 28 });
      if (stdout.includes("<MINTED>")) throw new Error(`${name}/notes/${pdf}: some programs show only <MINTED>. Compile the book once more`);
    }
    if (web.length === 0) continue;
    const style = readFileSync(join(STYLE_FOLDER, STYLE_FILE), "utf8");
    const preamble = main.slice(0, main.indexOf("\\begin{document}"));
    // Remade when the book, or this program, has changed
    const hash = createHash("sha256").update(readFileSync(new URL(import.meta.url))).update(style);
    for (const f of [mainFile, ...included(main)]) hash.update(f).update(readFileSync(join(notes, f)));
    const stamp = hash.digest("hex").slice(0, 16);

    const target = (n) => join(webFolder(dir), `chapter-${n}.json`);
    const stale = web.filter((n) => !existsSync(target(n)) || JSON.parse(readFileSync(target(n), "utf8")).stamp !== stamp);
    if (stale.length === 0) continue;

    const work = mkdtempSync(join(tmpdir(), "web-notes-"));
    try {
      const book = join(work, "book");
      cpSync(notes, book, { recursive: true, filter: (f) => !/\.(zip|pdf|odt|html|log|gz)$/.test(f) || /fig/.test(f) });
      await latex(book, ["-draftmode", mainFile], "compile the notes", mainFile.replace(/\.tex$/, ".aux"));
      const aux = readdirSync(book).filter((f) => f.endsWith(".aux")).map((f) => readFileSync(join(book, f), "utf8")).join("\n");
      const labels = readLabels(aux);
      const kinds = readKinds(aux);
      mkdirSync(webFolder(dir), { recursive: true });

      for (const n of stale) {
        const { file, source, from, to } = locate(notes, main, n);
        const { chapter, drawings } = parseChapter(source, {
          file: `${name}/notes/${file}`, chapter: n, from, to, macros: { ...readMacros(style), ...readMacros(preamble) }, labels, kinds,
        });
        const art = join(work, `art-${n}`);
        cpSync(book, art, { recursive: true });
        const pages = drawings.map((d) => `${d}\n`).join("\n\\clearpage\n");
        writeFileSync(
          join(art, "art.tex"),
          `${preamble}\n\\usepackage[active,tightpage]{preview}\\PreviewEnvironment{tikzpicture}\\setlength\\PreviewBorder{2pt}\n\\begin{document}\n${pages}\n\\end{document}\n`,
        );
        if (drawings.length) await latex(art, ["art.tex"], `draw the figures of chapter ${n}`);
        const sizes = await Promise.all(
          drawings.map(async (_, i) => {
            const svg = join(art, `${i}.svg`);
            await run("pdftocairo", ["-svg", "-f", String(i + 1), "-l", String(i + 1), "art.pdf", svg], { cwd: art });
            const content = shorten(readFileSync(svg, "utf8"));
            const [, w, h] = /<svg[^>]*?width="([\d.]+)(?:pt)?" height="([\d.]+)/.exec(content);
            const image = `chapter-${n}-${i + 1}.svg`;
            writeFileSync(join(webFolder(dir), image), content);
            return { image, width: Math.round(Number(w)), height: Math.round(Number(h)) };
          }),
        );
        const place = (node) => {
          if (Array.isArray(node)) return node.map(place);
          if (!node || typeof node !== "object") return node;
          const { drawing, ...rest } = Object.fromEntries(Object.entries(node).map(([k, v]) => [k, place(v)]));
          return drawing === undefined ? rest : { ...sizes[drawing], ...rest };
        };
        // Drawings that no longer exist
        for (const f of readdirSync(webFolder(dir))) {
          const m = new RegExp(`^chapter-${n}-(\\d+)\\.svg$`).exec(f);
          if (m && Number(m[1]) > drawings.length) rmSync(join(webFolder(dir), f));
        }
        writeFileSync(target(n), `${JSON.stringify({ stamp, ...place(chapter) })}\n`);
        written.push(`web/${basename(dir)}/chapter-${n}.json`);
      }
    } finally {
      rmSync(work, { recursive: true, force: true });
    }
  }
  return written;
}
