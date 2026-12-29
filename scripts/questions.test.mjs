import assert from "node:assert/strict";
import { test } from "node:test";
import { checkCatch, parseQuestions } from "./questions.mjs";

const wrap = (body, answer = "Yes.") =>
  `\\begin{questions}{Test}\n\\begin{question}[audit]{A title}\n${body}\n\\begin{answer}\n${answer}\n\\end{answer}\n\\end{question}\n\\end{questions}`;
const only = (body) => parseQuestions(wrap(body)).sections[0].questions[0];

test("reads text, formulas, emphasis and lists", () => {
  const q = only("Is $E = mc^2$ \\emph{always} true?\n\n\\[ x = 1 \\]\n\\begin{choices}\\item yes \\item no, $a$\\end{choices}");
  assert.deepEqual(q.body.map((b) => b.type), ["paragraph", "math", "choices"]);
  assert.deepEqual(q.body[0].content.map((c) => c.type), ["text", "math", "text", "em", "text"]);
  assert.equal(q.body[2].items.length, 2);
});

test("keeps typographic characters and ignores comments", () => {
  const q = only("2~m --- it's 5\\% % a comment with $ in it");
  assert.equal(q.body[0].content[0].value, "2\u00a0m \u2014 it\u2019s 5%");
});

test("knows the notes' own macros", () => only("$\\lag = \\pbr{q}{p}\\,\\dv{x}{t}\\,\\vb{r}$"));

test("rejects mistakes, naming the line", () => {
  assert.throws(() => only("Bad $\\frac{1}$ here"), /questions:3: bad formula/);
  assert.throws(() => only("Open $x"), /missing closing \$/);
  assert.throws(() => only("\\ref{eq:1}"), /questions:3: \\ref is not supported/);
  assert.throws(() => only("\\begin{parts}\\end{parts}"), /empty parts/);
  assert.throws(() => parseQuestions("\\begin{questions}{T}\\begin{question}[audit]{X} Hi \\end{question}\\end{questions}"), /no answer/);
  assert.throws(() => parseQuestions(wrap("Hi").replace("[audit]", "[quiz]")), /"quiz" is not one of/);
});

test("knows every kind of question", () => {
  for (const kind of ["conceptual", "audit", "lab", "try", "exam"]) {
    assert.equal(parseQuestions(wrap("Hi").replace("[audit]", `[${kind}]`)).sections[0].questions[0].kind, kind);
  }
});

test("checks the question of the course page", () => {
  const set = parseQuestions(wrap("Look:\\begin{steps}\\item one \\item two\\end{steps}"));
  const check = (catchTheAI) => checkCatch({ units: [{ id: "a" }], catchTheAI }, () => set);
  assert.deepEqual(check(undefined), []);
  assert.deepEqual(check({ unit: "a", question: "A title", wrongStep: 2 }), []);
  assert.match(check({ unit: "b", question: "A title", wrongStep: 2 })[0], /not in the list/);
  assert.match(check({ unit: "a", question: "Another", wrongStep: 2 })[0], /no question/);
  assert.match(check({ unit: "a", question: "A title", wrongStep: 3 })[0], /has 2 steps/);
});

test("keeps code as typed", () => {
  const q = only("Run \\mnt{a%b} with \\texttt{--fast}:\n\\begin{minted}{fortran}\n  x = 1  ! {$\n\\end{minted}");
  assert.deepEqual(q.body.map((b) => b.type), ["paragraph", "code"]);
  assert.equal(q.body[1].value, "x = 1  ! {$");
  assert.deepEqual(q.body[0].content.filter((c) => c.type === "code").map((c) => c.content[0].value), ["a%b", "--fast"]);
});
