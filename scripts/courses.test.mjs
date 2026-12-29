import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, utimesSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { checkCourse, updatePdfs } from "./courses.mjs";

const info = (extra = {}) => ({
  id: "c",
  reading: [{ file: "notes.pdf" }],
  units: [{ id: "a", title: "A", chapter: 1 }, { id: "b", title: "B" }],
  ...extra,
});
const files = (...names) => Object.fromEntries(["course.ts", "cover.ts", "notes.pdf", ...names].map((n) => [n, 10]));
const errors = (f, i = info()) => checkCourse("Courses/C", f, i).errors.join("\n");

test("accepts the naming scheme", () => {
  assert.equal(errors(files("demo_u1-1.ts", "demo_u2-1_a-name.ts", "pc_u1.tex", "pc_u2.tex", "cover.ts")), "");
});

test("explains misnamed, empty and duplicate files", () => {
  assert.match(errors(files("pc_u1.ext")), /pc_u1\.ext: practice questions are named like pc_u2\.tex/);
  assert.match(errors(files("demo_u1.ts")), /demos are named like/);
  assert.match(errors({ ...files(), "pc_u1.tex": 0 }), /is empty/);
  assert.match(errors(files("demo_u1-1.ts", "demo_u1-1_x.ts")), /same number as demo_u1-1\.ts/);
  assert.match(errors(files("pc_u3.tex")), /no unit 3, only 1 to 2/);
});

test("checks what course.ts promises", () => {
  assert.match(errors({ "course.ts": 10 }), /lists notes\.pdf, which is not in the folder/);
  assert.match(errors(files(), info({ units: [{ id: "a", title: "A", alsoShow: ["u2-3"] }] })), /no demo_u2-3 file/);
  assert.match(errors(files("colab/chapter-1.ipynb"), info({ notebooks: { chapters: [1, 2] } })), /notebook for chapter 2/);
  assert.match(errors(files(), null), /course\.ts: is missing/);
});

test("checks that every unit's further study is a listed book", () => {
  const study = (book) => [{ book, where: "Ch. 1" }];
  const course = (a, b) => info({ references: [{ id: "gold" }], units: [{ id: "a", title: "A", furtherStudy: a }, { id: "b", title: "B", furtherStudy: b }] });
  assert.match(errors(files(), course(study("gold"), study("landau"))), /"B" sends students to "landau", which is not under references/);
  assert.deepEqual(checkCourse("Courses/C", files(), course(study("gold"))).warnings, ['Courses/C/course.ts: "B" has no further study']);
  assert.match(checkCourse("Courses/C", files(), info()).warnings.join(), /has no references yet/);
});

test("only warns about files the site does not use", () => {
  const read = [{ book: "x", where: "Ch. 1" }];
  const complete = info({ references: [{ id: "x" }], units: [{ id: "a", title: "A", furtherStudy: read }] });
  const r = checkCourse("Courses/C", files("old.pdf", "todo.txt"), complete);
  assert.equal(r.errors.length, 0);
  assert.equal(r.warnings.length, 2);
});

test("copies a newly compiled PDF out of notes/, but never a half-written or older one", async () => {
  const root = mkdtempSync(join(tmpdir(), "courses-"));
  try {
    const dir = join(root, "C");
    mkdirSync(join(dir, "notes"), { recursive: true });
    writeFileSync(join(dir, "course.ts"), 'export default { id: "c", reading: [{ file: "n.pdf" }], units: [] };');
    const put = (path, text, seconds) => {
      writeFileSync(join(dir, path), text);
      utimesSync(join(dir, path), seconds, seconds);
    };
    const published = () => readFileSync(join(dir, "n.pdf"), "utf8");
    put("n.pdf", "old %%EOF", 1000);
    put("notes/n.pdf", "half", 2000);
    assert.deepEqual(await updatePdfs(root), []);
    put("notes/n.pdf", "new %%EOF", 2000);
    assert.equal((await updatePdfs(root)).length, 1);
    assert.equal(published(), "new %%EOF");
    put("notes/n.pdf", "stale %%EOF", 500);
    assert.deepEqual(await updatePdfs(root), []);
    assert.equal(published(), "new %%EOF");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("reminds you of a missing opening figure", () => {
  const { "cover.ts": _, ...without } = files();
  assert.match(checkCourse("Courses/C", without, info()).warnings.join(), /no cover\.ts yet/);
});
