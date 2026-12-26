import assert from "node:assert/strict";
import { test } from "node:test";
import { parseChapter, plainMath, readLabels, readMacros } from "./notes.mjs";

const read = (body, options = {}) =>
  parseChapter(`\\chapter{One}\\label{cha:one}\n${body}`, { file: "n.tex", chapter: 1, ...options });
const blocks = (body, options) => read(body, options).chapter.body;

test("rewrites every form of the physics package's derivatives", () => {
  assert.equal(plainMath("\\dv{x}{t}"), "\\frac{\\mathrm{d}{x}}{\\mathrm{d}{t}}");
  assert.equal(plainMath("\\dv{t}\\qty(v^2)"), "\\frac{\\mathrm{d}}{\\mathrm{d}{t}}\\left(v^2\\right)");
  assert.equal(plainMath("\\dv[2]{u}{\\theta}"), "\\frac{\\mathrm{d}^{2}{u}}{\\mathrm{d}{\\theta}^{2}}");
  assert.equal(plainMath("\\dv*{f}{t}"), "{\\mathrm{d}{f}/\\mathrm{d}{t}}");
  assert.equal(plainMath("\\pdv*{t}"), "{\\partial /\\partial {t}}");
  assert.equal(plainMath("\\pdv{f}{x}{y}"), "\\frac{\\partial ^{2}{f}}{\\partial {x}\\,\\partial {y}}");
});

test("rewrites vectors and brackets, and expands the notes' macros", () => {
  assert.equal(plainMath("\\vb*{\\tau}\\vu{k}"), "\\boldsymbol{\\tau}\\hat{\\mathbf{k}}");
  assert.equal(plainMath("\\qty[\\qty(a)(b)]"), "\\left[\\left(a\\right)(b)\\right]");
  const macros = readMacros("\\newcommand{\\pbr}[2]{\\{ #1, #2 \\}}\n\\newcommand{\\lag}{\\mathscr{L}}");
  assert.equal(plainMath("\\pbr{\\lag}{p}", macros), "{\\{ {\\mathscr{L}}, p \\}}");
});

test("counts as LaTeX does, and refuses to differ from it", () => {
  const body = "\\section{S}\\label{s}\n\\begin{equation} a \\label{e} \\end{equation}\n\\begin{align} b \\\\ c \\end{align}\n\\begin{equation} d \\label{f}\\end{equation}";
  const [heading, first, , last] = blocks(body, { labels: { s: "1.1", e: "1.1", f: "1.4" } });
  assert.deepEqual([heading.number, first.number, last.number], ["1.1", "1.1", "1.4"]);
  assert.throws(() => blocks(body, { labels: { f: "1.3" } }), /f is 1\.3 in the PDF but would be 1\.4/);
});

test("links inside the chapter stay there; others name their chapter", () => {
  const [p] = blocks("See \\ref{cha:one} and \\eqnref{far}.", { labels: { far: "2.7" } });
  const refs = p.content.filter((c) => c.type === "ref");
  assert.equal(refs[0].chapter, undefined);
  assert.equal(refs[1].chapter, 2);
  assert.equal(refs[1].content[0].value, "Eqn\u00a0(2.7)");
});

test("comments never reach the page, nor break a paragraph", () => {
  const { chapter } = read("One % secret\n% another secret\ntwo.\n\nThree.");
  assert.equal(chapter.body.length, 2);
  assert.doesNotMatch(JSON.stringify(chapter), /secret|\\u0001/);
});

test("reads unnumbered headings, accents, and every drawing of a figure", () => {
  const drawing = "\\begin{tikzpicture}\\draw (0,0);\\end{tikzpicture}";
  const { chapter, drawings } = read(`\\subsection*{Schr\\"odinger}\n\\begin{figure}${drawing}\\hfill ${drawing}\\caption{Two}\\end{figure}\n${drawing}`);
  assert.equal(chapter.body[0].number, undefined);
  assert.equal(chapter.body[0].content[0].value, "Schr\u00f6dinger");
  assert.equal(chapter.body[1].panels.length, 2);
  assert.equal(chapter.body[2].number, undefined);
  assert.equal(drawings.length, 3);
});

test("uses a heading's short title for the contents, and skips TeX's spacing", () => {
  const { chapter } = read("\\section[Short]{A long title}\n\\par\\vskip 0pt plus 6\\baselineskip\\penalty-200\\vskip 0pt plus -6\\baselineskip\nText.");
  assert.equal(chapter.contents[0].content[0].value, "Short");
  assert.equal(chapter.body[0].content[0].value, "A long title");
  assert.deepEqual(chapter.body.slice(1).map((b) => b.content[0].value), ["Text."]);
});

test("never leaves out part of a figure or table", () => {
  const drawing = "\\begin{tikzpicture}\\end{tikzpicture}";
  assert.throws(() => blocks(`\\begin{figure}${drawing} A remark.\\caption{C}\\end{figure}`), /would leave out: Aremark/);
  assert.throws(() => blocks("\\begin{table}\\begin{tabular}{l} a \\end{tabular} Note.\\end{table}"), /would leave out: Note/);
});

test("joins answers to their exercise", () => {
  const body = "\\begin{Exercise}[label={x}]\\Question A? \\subQuestion b\\Question C?\\end{Exercise}\\begin{Answer}[ref={x}]\\Question Yes.\\Question No.\\end{Answer}";
  const [exercise] = blocks(body);
  assert.equal(exercise.questions[0].parts.length, 1);
  assert.equal(exercise.questions[1].answer[0].content[0].value, "No.");
  assert.throws(() => blocks(body.replace("\\Question No.", "")), /2 questions but 1 answers/);
});

test("stops at anything it does not know, naming the line", () => {
  assert.throws(() => blocks("Fine.\n\\mystery{x}"), /n\.tex:3: \\mystery is not supported/);
  assert.throws(() => blocks("\\begin{verse}x\\end{verse}"), /environment verse is not supported/);
  assert.throws(() => blocks("$\\undefinedthing$"), /n\.tex:2: bad formula/);
  assert.throws(() => blocks("\\ref{nowhere}"), /nothing is labelled nowhere/);
});

test("reads numbers from LaTeX's own files", () => {
  assert.deepEqual(readLabels("\\newlabel{fig:a}{{1.3a}{4}{T}{figure.1}{}}\n\\newlabel{fig:a@cref}{{x}{y}}"), { "fig:a": "1.3a" });
  // The second label of a box: LaTeX writes the section's number, but links to the box
  assert.deepEqual(readLabels("\\newlabel{ex:b}{{2.5.2}{32}{T}{tcb@cnt@exemple.2.12}{}}"), { "ex:b": "2.12" });
});

test("keeps code as typed, and numbers listings and their panels", () => {
  const listing = "\\begin{listing}\\begin{minipage}{.5\\textwidth}\\begin{minted}{fortran}\n  x = a%b  ! {$\n\\end{minted}\\subcaption{One}\\label{a}\\end{minipage}\\caption{Both}\\label{b}\\end{listing}";
  const [float, p] = blocks(`${listing}\n\\Cref{a} uses \\mnt{a%b} and \\texttt{--help}.`, { kinds: { a: "sublisting" }, labels: { a: "1.1a", b: "1.1" } });
  assert.equal(float.number, "1.1");
  assert.equal(float.body[0].items[0].body[0].value, "x = a%b  ! {$");
  assert.equal(float.body[0].items[0].number, "1.1a");
  assert.equal(p.content[0].value, "Code\u00a0");
  assert.deepEqual(p.content.filter((c) => c.type === "code").map((c) => c.content[0].value), ["a%b", "--help"]);
});
