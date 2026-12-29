import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { checkSource } from "./architecture-rules.mjs";
import { choiceWarnings } from "./choices.mjs";
import { checkCourses, readCourses, updateChapters, updatePdfs } from "./courses.mjs";
import { updateNotebooks } from "./notebooks.mjs";
import { checkCatch, parseQuestions } from "./questions.mjs";

const root = new URL("../", import.meta.url);
const read = (f) => readFileSync(new URL(f, root), "utf8");
const files = ["src", "Courses"].flatMap((dir) =>
  readdirSync(new URL(`${dir}/`, root), { recursive: true })
    .map((f) => `${dir}/${String(f).replaceAll("\\", "/")}`)
    .filter((f) => /\.(tsx?|jsx?|css)$/.test(f) && !/^Courses\/[^/]+\/notes\//.test(f)),
);

/** The notes' source and the sheets for class are private. .gitignore keeps them out; this catches a file added by force. */
function publishedNotes() {
  try {
    return execFileSync("git", ["ls-files", "--", "Courses/*/notes/*", "Courses/*/class/*"], { cwd: root, encoding: "utf8" })
      .split("\n")
      .filter(Boolean)
      .map((f) => `${f}: is private but would be published. Run: git rm --cached "${f}"`);
  } catch {
    return []; // not a git checkout
  }
}

/** Practice questions, read as the site reads them, so that a broken formula stops the check. */
function questionErrors() {
  return readdirSync(new URL("Courses/", root), { recursive: true })
    .map((f) => `Courses/${String(f).replaceAll("\\", "/")}`)
    .filter((f) => /^Courses\/[^/]+\/pc_[^/]*\.tex$/.test(f))
    .flatMap((f) => {
      try {
        parseQuestions(read(f), f);
        return [];
      } catch (error) {
        return [error.message];
      }
    });
}

/** The question on each course page must exist. A file that can't be read is reported above. */
async function catchErrors() {
  return (await readCourses()).flatMap(({ name, files, info }) => {
    const set = (n) => (`pc_u${n}.tex` in files ? parseQuestions(read(`${name}/pc_u${n}.tex`)) : undefined);
    try {
      return info ? checkCatch(info, set).map((m) => `${name}/course.ts: ${m}`) : [];
    } catch {
      return [];
    }
  });
}

// The ids of every course and lab: the shared code may not mention any of them
const contentIds = files
  .filter((f) => /^Courses\/.*\/(course|demo_[^/]*)\.ts$/.test(f))
  .flatMap((f) => /^  id: "([^"]+)"/m.exec(read(f))?.[1] ?? []);

for (const f of await updatePdfs()) console.log(`Updated ${f} from notes/`);
const chapters = await updateChapters();
for (const f of chapters.updated) console.log(`Made ${f} from notes/`);
const notebooks = await updateNotebooks();
for (const f of notebooks.updated) console.log(`Made ${f} from colab/programs.mjs`);
const courses = await checkCourses();
const problems = [...publishedNotes(), ...chapters.errors, ...notebooks.errors, ...courses.errors, ...questionErrors(), ...(await catchErrors()), ...files.flatMap((f) => checkSource(f, read(f), contentIds))];

for (const w of [...courses.warnings, ...(await choiceWarnings())]) console.warn(`Note: ${w}`);
if (problems.length > 0) {
  console.error(`Please fix:\n${problems.map((v) => `  - ${v}`).join("\n")}`);
  process.exit(1);
}
console.log(`Check passed: ${courses.count} course(s), ${contentIds.length - courses.count} demos, ${files.length} files.`);
