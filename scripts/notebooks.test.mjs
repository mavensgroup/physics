import assert from "node:assert/strict";
import { test } from "node:test";
import { labsOf, makeNotebook, programsOf } from "./notebooks.mjs";

const program = "program hello\n  write (*, *) 1\nend program hello";
const chapter = { body: [{ type: "listing", body: [{ type: "code", value: `${program}\n` }] }, { type: "code", value: "x = 1" }] };
const make = (p) =>
  makeNotebook({
    site: "https://x.org/", course: "c", chapter: 1, title: "T", unit: "u", labs: ["A lab"], programs: programsOf(chapter),
    spec: { programs: [{ name: "hello", title: "Hello", about: "Says 1.", tries: ["Change it."], ...p }] },
  }).cells.map((c) => c.source.join(""));

test("takes complete programs from a chapter, and labs from a practice page", () => {
  assert.deepEqual([...programsOf(chapter)], [["hello", program]]);
  assert.deepEqual(labsOf("\\begin{question}[lab]{One}\n\\begin{question}[exam]{Two}"), ["One"]);
});

test("a program gets a cell to save it and a cell to run it", () => {
  const cells = make({ typed: "it's 2\nend" });
  assert.ok(cells.includes(`%%writefile hello.f90\n${program}`));
  assert.ok(cells.includes("!gfortran $FLAGS hello.f90 -o hello && printf '%s\\n' 'it'\\''s 2' 'end' | ./hello"));
  assert.ok(cells.some((c) => c.includes("https://x.org/#/course/c/questions/u")));
});

test("writes the files that a program reads", () => {
  assert.ok(make({ data: { "in.txt": "1 2" } }).includes("%%writefile in.txt\n1 2"));
});

test("names a program that the chapter does not have", () => {
  assert.throws(() => make({ name: "lost" }), /no program or module "lost"/);
});
