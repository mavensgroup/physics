import { readdirSync, readFileSync } from "node:fs";
import { checkSource } from "./architecture-rules.mjs";
import { checkCourses } from "./courses.mjs";

const root = new URL("../", import.meta.url);
const read = (f) => readFileSync(new URL(f, root), "utf8");
const files = ["src", "Courses"].flatMap((dir) =>
  readdirSync(new URL(`${dir}/`, root), { recursive: true })
    .map((f) => `${dir}/${String(f).replaceAll("\\", "/")}`)
    .filter((f) => /\.(tsx?|jsx?|css)$/.test(f)),
);

// The ids of every course and lab: the shared code may not mention any of them
const contentIds = files
  .filter((f) => /^Courses\/.*\/(course|demo_[^/]*)\.ts$/.test(f))
  .flatMap((f) => /^  id: "([^"]+)"/m.exec(read(f))?.[1] ?? []);

const courses = await checkCourses();
const problems = [...courses.errors, ...files.flatMap((f) => checkSource(f, read(f), contentIds))];

for (const w of courses.warnings) console.warn(`Note: ${w}`);
if (problems.length > 0) {
  console.error(`Please fix:\n${problems.map((v) => `  - ${v}`).join("\n")}`);
  process.exit(1);
}
console.log(`Check passed: ${courses.count} course(s), ${contentIds.length - courses.count} demos, ${files.length} files.`);
