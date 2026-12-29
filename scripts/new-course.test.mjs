import assert from "node:assert/strict";
import { test } from "node:test";
import { courseFiles } from "./new-course.mjs";
import { usesSharedStyle } from "./notes.mjs";

test("a new book takes its look from the shared style, with or without programs", () => {
  const plain = courseFiles("MMP", "Mathematical Physics");
  assert.match(plain["notes/mmp.tex"], /\\usepackage\{coursebook\}/);
  assert.match(plain["course.ts"], /id: "mathematical-physics"/);
  assert.match(plain["course.ts"], /file: "mmp\.pdf"/);
  const code = courseFiles("Fem", "Finite Elements", "python");
  assert.match(code["notes/fem.tex"], /\\usepackage\[code=python\]\{coursebook\}/);
  assert.ok(usesSharedStyle(plain["notes/mmp.tex"]) && usesSharedStyle(code["notes/fem.tex"]));
});

test("notices a book with a preamble of its own", () => {
  assert.ok(!usesSharedStyle("\\documentclass{scrbook}\n\\usepackage{tikz}\n\\begin{document}"));
  assert.ok(!usesSharedStyle("% \\usepackage{coursebook}\n\\begin{document}"));
});
